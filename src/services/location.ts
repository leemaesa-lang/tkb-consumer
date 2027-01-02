import type { Region } from '../data/types';

/** 기기 GPS 좌표는 메모리에서만 쓰고, 좌표를 외부 서비스에 보내지 않는다. */
export const MAX_GPS_ACCURACY_METERS = 500;
export const ADMINISTRATIVE_BOUNDARY_VERSION = '2026-07-01';
const KOREA_BOUNDS = { minLat: 33, maxLat: 43, minLng: 124, maxLng: 132 };
const BOUNDARY_ROOT = '/data/administrative-boundaries/2026-07-01';

type Bounds = [number, number, number, number]; // 최소 위도, 최소 경도, 최대 위도, 최대 경도
type GeoJsonPosition = [number, number]; // 경도, 위도
type GeoJsonRing = GeoJsonPosition[];
type GeoJsonPolygon = GeoJsonRing[];
type GeoJsonGeometry =
  | { type: 'Polygon'; coordinates: GeoJsonPolygon }
  | { type: 'MultiPolygon'; coordinates: GeoJsonPolygon[] };

export interface AdministrativeBoundaryIndexEntry {
  code: string;
  bucket: string;
  bounds: Bounds;
}

export interface AdministrativeBoundaryIndex {
  version: string;
  features: AdministrativeBoundaryIndexEntry[];
}

export interface AdministrativeBoundaryFeature {
  code: string;
  bounds: Bounds;
  geometry: GeoJsonGeometry;
}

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

/** 고정밀 위치를 우선 사용하고, 고정밀 watcher의 timeout에만 저정밀 watcher를 한 번 연다. */
export function watchCurrentPosition(
  onPosition: (position: GpsPosition) => void,
  onError: (error: GeolocationPositionError | null) => void,
  geolocation: Geolocation | null = typeof navigator === 'undefined' ? null : navigator.geolocation,
): () => void {
  if (!geolocation) {
    onError(null);
    return () => undefined;
  }

  let active = true;
  let watchId: number | null = null;
  let fallbackAttempted = false;

  const clearActiveWatch = () => {
    if (watchId === null) return;
    geolocation.clearWatch(watchId);
    watchId = null;
  };

  const startWatch = (highAccuracy: boolean) => {
    try {
      watchId = geolocation.watchPosition(
        (result) => {
          if (!active) return;
          const position = {
            lat: result.coords.latitude,
            lng: result.coords.longitude,
            accuracy: result.coords.accuracy,
          };
          if (isValidKoreaPosition(position)) onPosition(position);
        },
        (error) => {
          if (!active) return;
          if (highAccuracy && error.code === 3 && !fallbackAttempted) {
            fallbackAttempted = true;
            clearActiveWatch();
            startWatch(false);
            return;
          }
          onError(error);
        },
        { enableHighAccuracy: highAccuracy, timeout: highAccuracy ? 20000 : 30000, maximumAge: highAccuracy ? 10000 : 30000 },
      );
    } catch {
      onError(null);
    }
  };

  startWatch(true);
  return () => {
    if (!active) return;
    active = false;
    clearActiveWatch();
  };
}

function permissionDeniedError(): GeolocationPositionError {
  return {
    code: 1,
    message: 'Location permission is denied.',
    PERMISSION_DENIED: 1,
    POSITION_UNAVAILABLE: 2,
    TIMEOUT: 3,
  } as GeolocationPositionError;
}

/** 화면이 숨겨지면 watcher를 정리하고, 복귀·권한 허용 시 자동으로 다시 구독한다. */
export function watchVisibleCurrentPosition(
  onPosition: (position: GpsPosition) => void,
  onError: (error: GeolocationPositionError | null) => void,
  geolocation: Geolocation | null = typeof navigator === 'undefined' ? null : navigator.geolocation,
  visibility: Pick<Document, 'visibilityState' | 'addEventListener' | 'removeEventListener'> | null =
    typeof document === 'undefined' ? null : document,
  permissions: Pick<Permissions, 'query'> | null = typeof navigator === 'undefined' ? null : navigator.permissions,
): () => void {
  let stopWatching: (() => void) | null = null;
  let permissionStatus: PermissionStatus | null = null;
  let disposed = false;

  const syncVisibility = () => {
    if (disposed) return;
    if (visibility?.visibilityState === 'hidden') {
      stopWatching?.();
      stopWatching = null;
      return;
    }
    if (!stopWatching) stopWatching = watchCurrentPosition(onPosition, onError, geolocation);
  };

  const onPermissionChange = () => {
    if (permissionStatus?.state === 'denied') {
      stopWatching?.();
      stopWatching = null;
      onError(permissionDeniedError());
      return;
    }
    if (permissionStatus?.state === 'granted' && visibility?.visibilityState !== 'hidden') {
      stopWatching?.();
      stopWatching = null;
      syncVisibility();
    }
  };

  visibility?.addEventListener('visibilitychange', syncVisibility);
  syncVisibility();
  void permissions?.query({ name: 'geolocation' }).then((status) => {
    if (disposed) return;
    permissionStatus = status;
    status.addEventListener('change', onPermissionChange);
    if (status.state === 'denied') onPermissionChange();
  }).catch(() => undefined);

  return () => {
    disposed = true;
    visibility?.removeEventListener('visibilitychange', syncVisibility);
    permissionStatus?.removeEventListener('change', onPermissionChange);
    stopWatching?.();
    stopWatching = null;
  };
}

/** [위도, 경도] 순서의 기존 호출부와 테스트를 위한 다각형 검사 함수. */
export function pointInPolygon(lat: number, lng: number, ring: Array<[number, number]>): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [latI, lngI] = ring[i];
    const [latJ, lngJ] = ring[j];
    const crossesLat = latI > lat !== latJ > lat;
    const intersects = crossesLat && lng < ((lngJ - lngI) * (lat - latI)) / (latJ - latI) + lngI;
    if (intersects) inside = !inside;
  }
  return inside;
}

function pointInGeoJsonRing(lat: number, lng: number, ring: GeoJsonRing): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [lngI, latI] = ring[i];
    const [lngJ, latJ] = ring[j];
    const crossesLat = latI > lat !== latJ > lat;
    const intersects = crossesLat && lng < ((lngJ - lngI) * (lat - latI)) / (latJ - latI) + lngI;
    if (intersects) inside = !inside;
  }
  return inside;
}

function pointInGeoJsonPolygon(lat: number, lng: number, polygon: GeoJsonPolygon): boolean {
  if (polygon.length === 0 || !pointInGeoJsonRing(lat, lng, polygon[0])) return false;
  return !polygon.slice(1).some((hole) => pointInGeoJsonRing(lat, lng, hole));
}

function pointInGeometry(lat: number, lng: number, geometry: GeoJsonGeometry): boolean {
  return geometry.type === 'Polygon'
    ? pointInGeoJsonPolygon(lat, lng, geometry.coordinates)
    : geometry.coordinates.some((polygon) => pointInGeoJsonPolygon(lat, lng, polygon));
}

function pointToSegmentMeters(lat: number, lng: number, a: GeoJsonPosition, b: GeoJsonPosition): number {
  const ax = a[0];
  const ay = a[1];
  const bx = b[0];
  const by = b[1];
  const dx = bx - ax;
  const dy = by - ay;
  const len2 = dx * dx + dy * dy;
  const t = len2 === 0 ? 0 : Math.max(0, Math.min(1, ((lng - ax) * dx + (lat - ay) * dy) / len2));
  const px = ax + t * dx;
  const py = ay + t * dy;
  return distanceMeters(lat, lng, py, px);
}

function forEachRing(geometry: GeoJsonGeometry, visit: (ring: GeoJsonRing) => void): void {
  const polygons = geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates;
  polygons.forEach((polygon) => polygon.forEach(visit));
}

function minBoundaryDistanceMeters(pos: GpsPosition, feature: AdministrativeBoundaryFeature): number {
  let min = Number.POSITIVE_INFINITY;
  forEachRing(feature.geometry, (ring) => {
    for (let i = 0; i < ring.length; i++) {
      const d = pointToSegmentMeters(pos.lat, pos.lng, ring[i], ring[(i + 1) % ring.length]);
      if (d < min) min = d;
    }
  });
  return min;
}

function contains(bounds: Bounds, pos: GpsPosition): boolean {
  return pos.lat >= bounds[0] && pos.lng >= bounds[1] && pos.lat <= bounds[2] && pos.lng <= bounds[3];
}

export interface AdministrativeBoundaryLoader {
  loadIndex(): Promise<AdministrativeBoundaryIndex>;
  loadBucket(bucket: string): Promise<AdministrativeBoundaryFeature[]>;
}

/** 로딩 지연·중복 경계·경계 불확실성을 실제 판정과 분리해 테스트할 수 있는 matcher. */
export function createBoundaryMatcher(
  loader: AdministrativeBoundaryLoader,
  regions: readonly Region[] = [],
): { findRegion(position: GpsPosition): Promise<Region | null> } {
  const regionsByCode = new Map(regions.map((region) => [region.code, region]));
  const bucketPromises = new Map<string, Promise<AdministrativeBoundaryFeature[]>>();
  let indexPromise: Promise<AdministrativeBoundaryIndex> | null = null;

  const getIndex = () => {
    if (!indexPromise) {
      indexPromise = loader.loadIndex().catch((error: unknown) => {
        indexPromise = null;
        throw error;
      });
    }
    return indexPromise;
  };

  const getBucket = (bucket: string) => {
    let pending = bucketPromises.get(bucket);
    if (!pending) {
      pending = loader.loadBucket(bucket).catch((error: unknown) => {
        bucketPromises.delete(bucket);
        throw error;
      });
      bucketPromises.set(bucket, pending);
    }
    return pending;
  };

  return {
    async findRegion(position) {
      if (!isValidKoreaPosition(position)) return null;
      try {
        const index = await getIndex();
        if (index.version !== ADMINISTRATIVE_BOUNDARY_VERSION || !Array.isArray(index.features)) return null;
        const candidates = index.features.filter((entry) => contains(entry.bounds, position));
        if (candidates.length === 0) return null;

        const bucketIds = [...new Set(candidates.map((entry) => entry.bucket))];
        const loaded = await Promise.all(bucketIds.map(async (bucket) => [bucket, await getBucket(bucket)] as const));
        const featuresByCode = new Map(loaded.flatMap(([, features]) => features.map((feature) => [feature.code, feature] as const)));
        const hits: AdministrativeBoundaryFeature[] = [];

        for (const candidate of candidates) {
          if (!regionsByCode.has(candidate.code)) continue;
          const feature = featuresByCode.get(candidate.code);
          if (feature && contains(feature.bounds, position) && pointInGeometry(position.lat, position.lng, feature.geometry)) {
            hits.push(feature);
          }
        }

        if (hits.length !== 1) return null;
        const hit = hits[0];
        // Accuracy is an uncertainty radius, not evidence that the reported
        // center belongs to multiple dongs. Preserve only an exact-edge guard;
        // unique center matches should work with ordinary 100-200m mobile fixes.
        if (minBoundaryDistanceMeters(position, hit) <= 1) return null;
        return regionsByCode.get(hit.code) ?? null;
      } catch {
        return null;
      }
    },
  };
}

async function fetchBoundaryJson<T>(url: string): Promise<T> {
  const response = await fetch(url, { method: 'GET', credentials: 'omit' });
  if (!response.ok) throw new Error(`Boundary data request failed: ${response.status}`);
  return response.json() as Promise<T>;
}

const bundledBoundaryLoader: AdministrativeBoundaryLoader = {
  loadIndex: () => fetchBoundaryJson<AdministrativeBoundaryIndex>(`${BOUNDARY_ROOT}/index.json`),
  async loadBucket(bucket) {
    if (!/^\d{2}$/.test(bucket)) throw new Error('Invalid administrative boundary bucket');
    const data = await fetchBoundaryJson<{ version: string; features: AdministrativeBoundaryFeature[] }>(`${BOUNDARY_ROOT}/${bucket}.json`);
    if (data.version !== ADMINISTRATIVE_BOUNDARY_VERSION || !Array.isArray(data.features)) throw new Error('Invalid administrative boundary data');
    return data.features;
  },
};

const EMPTY_REGIONS: readonly Region[] = Object.freeze([]);
const bundledBoundaryMatchers = new WeakMap<readonly Region[], ReturnType<typeof createBoundaryMatcher>>();

function boundaryMatcherFor(regions: readonly Region[]): ReturnType<typeof createBoundaryMatcher> {
  let matcher = bundledBoundaryMatchers.get(regions);
  if (!matcher) {
    matcher = createBoundaryMatcher(bundledBoundaryLoader, regions);
    bundledBoundaryMatchers.set(regions, matcher);
  }
  return matcher;
}

/** 경계 자료의 10자리 행정기관코드가 유일하게 일치할 때만 지역을 확정한다. */
export function regionAtPosition(pos: GpsPosition, regions: readonly Region[] = EMPTY_REGIONS): Promise<Region | null> {
  return boundaryMatcherFor(regions).findRegion(pos);
}

export async function getCurrentPosition(): Promise<GpsPosition | null> {
  if (typeof navigator === 'undefined' || !navigator.geolocation) return null;
  try {
    if (navigator.permissions?.query) {
      const status = await navigator.permissions.query({ name: 'geolocation' as PermissionName });
      if (status.state === 'denied') return null;
    }
  } catch {
    // 권한 상태 조회를 지원하지 않아도 실제 위치 요청으로 권한을 확인한다.
  }
  return new Promise((resolve) => {
    navigator.geolocation.getCurrentPosition(
      (p) => {
        const position = { lat: p.coords.latitude, lng: p.coords.longitude, accuracy: p.coords.accuracy };
        resolve(isValidKoreaPosition(position) ? position : null);
      },
      () => resolve(null),
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 10000 },
    );
  });
}

/** Internal builds disable GPS at the call boundary, before querying browser permission or location. */
export async function requestCurrentPosition(
  internalMode: boolean,
  onInternalUnavailable?: () => void,
  requestPosition: () => Promise<GpsPosition | null> = getCurrentPosition,
): Promise<GpsPosition | null> {
  if (internalMode) {
    onInternalUnavailable?.();
    return null;
  }
  return requestPosition();
}

export async function getCurrentRegion(regions: readonly Region[] = EMPTY_REGIONS): Promise<{ region: Region; position: GpsPosition } | null> {
  const position = await getCurrentPosition();
  if (!position) return null;
  const region = await regionAtPosition(position, regions);
  return region ? { region, position } : null;
}
