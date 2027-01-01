import { REGIONS } from '../data/mockData';
import type { Region } from '../data/types';

/**
 * 기기 GPS → 행정동 경계 판정 서비스 (전면 차단: 외부 전송·저장소 사용 없음)
 * - 권한 확인 후 현재 위치를 읽고, 국내 범위·오차(500m 이하)를 검사한다.
 * - 가장 가까운 동이 아니라 좌표가 들어간 행정동 경계 다각형으로 판정한다.
 * - 경계 걸침·불안정·코드 연결 실패면 null을 반환해 기존 지역을 유지한다.
 * - 원시 좌표는 판정과 거리순 정렬에만 메모리에서 쓰고 폐기한다.
 */
export const MAX_GPS_ACCURACY_METERS = 500;
const KOREA_BOUNDS = { minLat: 33, maxLat: 43, minLng: 124, maxLng: 132 };
const REGIONS_WITH_BOUNDARIES = REGIONS.filter((region) => Boolean(region.boundary?.length));

export interface GpsPosition {
  lat: number;
  lng: number;
  accuracy: number;
}

function distanceKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const r = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  return 2 * r * Math.asin(Math.sqrt(a));
}

export function distanceMeters(lat1: number, lng1: number, lat2: number, lng2: number): number {
  return distanceKm(lat1, lng1, lat2, lng2) * 1000;
}

export function isValidKoreaPosition(pos: GpsPosition): boolean {
  return (
    Number.isFinite(pos.lat) &&
    Number.isFinite(pos.lng) &&
    Number.isFinite(pos.accuracy) &&
    pos.lat >= KOREA_BOUNDS.minLat &&
    pos.lat <= KOREA_BOUNDS.maxLat &&
    pos.lng >= KOREA_BOUNDS.minLng &&
    pos.lng <= KOREA_BOUNDS.maxLng &&
    pos.accuracy >= 0 &&
    pos.accuracy <= MAX_GPS_ACCURACY_METERS
  );
}

/** 앱이 열린 동안만 위치를 구독한다. 좌표는 호출자 메모리에서만 사용한다. */
export function watchCurrentPosition(
  onPosition: (position: GpsPosition) => void,
  onError: (error: GeolocationPositionError | null) => void,
  geolocation: Geolocation | null = typeof navigator === 'undefined' ? null : navigator.geolocation,
): () => void {
  if (!geolocation) {
    onError(null);
    return () => undefined;
  }

  let watchId: number;
  try {
    watchId = geolocation.watchPosition(
      (result) => {
        const position = {
          lat: result.coords.latitude,
          lng: result.coords.longitude,
          accuracy: result.coords.accuracy,
        };
        if (isValidKoreaPosition(position)) onPosition(position);
      },
      onError,
      { enableHighAccuracy: true, timeout: 20000, maximumAge: 10000 },
    );
  } catch {
    onError(null);
    return () => undefined;
  }

  return () => geolocation.clearWatch(watchId);
}

/** 점이 다각형 안에 있는지 검사한다(경계 위는 걸침으로 본다). */
export function pointInPolygon(lat: number, lng: number, ring: Array<[number, number]>): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [latI, lngI] = ring[i];
    const [latJ, lngJ] = ring[j];
    const crossesLng = lngI > lng !== lngJ > lng;
    const intersects = crossesLng && lat < ((latJ - latI) * (lng - lngI)) / (lngJ - lngI) + latI;
    if (intersects) inside = !inside;
  }
  return inside;
}

function pointToSegmentMeters(lat: number, lng: number, a: [number, number], b: [number, number]): number {
  const ax = a[1];
  const ay = a[0];
  const bx = b[1];
  const by = b[0];
  const dx = bx - ax;
  const dy = by - ay;
  const len2 = dx * dx + dy * dy;
  const t = len2 === 0 ? 0 : Math.max(0, Math.min(1, ((lng - ax) * dx + (lat - ay) * dy) / len2));
  const px = ax + t * dx;
  const py = ay + t * dy;
  return distanceMeters(lat, lng, py, px);
}

function minBoundaryDistanceMeters(pos: GpsPosition, region: Region): number {
  let min = Number.POSITIVE_INFINITY;
  for (const ring of region.boundary ?? []) {
    for (let i = 0; i < ring.length; i++) {
      const d = pointToSegmentMeters(pos.lat, pos.lng, ring[i], ring[(i + 1) % ring.length]);
      if (d < min) min = d;
    }
  }
  return min;
}

/**
 * 좌표가 속한 행정동 하나만 고른다.
 * 오차 반경이 경계에 닿거나 두 동에 함께 걸치면 불안정으로 보고 null을 반환한다.
 */
export function regionAtPosition(pos: GpsPosition): Region | null {
  if (!isValidKoreaPosition(pos)) return null;
  // 경계 자료가 있는 행정동만 판정한다. 경계·좌표가 없는 지역은 임의 지정하지 않는다.
  const hits = REGIONS_WITH_BOUNDARIES.filter((region) => (region.boundary ?? []).some((ring) => pointInPolygon(pos.lat, pos.lng, ring)));
  if (hits.length !== 1) return null;
  const hit = hits[0];
  if (!/^\d{10}$/.test(hit.code)) return null;
  if (minBoundaryDistanceMeters(pos, hit) <= pos.accuracy) return null;
  return REGIONS.find((r) => r.code === hit.code) ?? null;
}

export async function getCurrentPosition(): Promise<GpsPosition | null> {
  if (typeof navigator === 'undefined' || !navigator.geolocation) return null;
  try {
    if (navigator.permissions?.query) {
      const status = await navigator.permissions.query({ name: 'geolocation' as PermissionName });
      if (status.state === 'denied') return null;
    }
  } catch {
    // 권한 상태를 확인할 수 없어도 아래 위치 조회에서 최종 판정한다.
  }
  return new Promise((resolve) => {
    navigator.geolocation.getCurrentPosition(
      (p) => resolve({ lat: p.coords.latitude, lng: p.coords.longitude, accuracy: p.coords.accuracy }),
      () => resolve(null),
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 30000 },
    );
  });
}

export async function getCurrentRegion(): Promise<{ region: Region; position: GpsPosition } | null> {
  const pos = await getCurrentPosition();
  if (!pos) return null;
  const region = regionAtPosition(pos);
  return region ? { region, position: pos } : null;
}
