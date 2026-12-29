import { REGIONS } from '../data/mockData';
import type { Region } from '../data/types';

/**
 * 기기 GPS(브라우저 위치)로 현재 동을 고르는 서비스.
 * - 좌표를 저장소에 저장하지 않고 메모리에서만 계산한다.
 * - 산본동 권역 고정 규칙을 지키기 위해 가장 가까운 산본 권역 동으로만 적용한다.
 * - 위치를 읽을 수 없으면 null을 반환하고 기존 선택을 유지한다.
 */
function distanceKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const r = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  return 2 * r * Math.asin(Math.sqrt(a));
}

export function nearestSanbonRegion(lat: number, lng: number): Region {
  let best = REGIONS[0];
  let bestDist = Number.POSITIVE_INFINITY;
  for (const region of REGIONS) {
    const d = distanceKm(lat, lng, region.lat, region.lng);
    if (d < bestDist) {
      bestDist = d;
      best = region;
    }
  }
  return best;
}

export function getCurrentRegion(): Promise<Region | null> {
  return new Promise((resolve) => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      resolve(null);
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve(nearestSanbonRegion(pos.coords.latitude, pos.coords.longitude)),
      () => resolve(null),
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 30000 },
    );
  });
}
