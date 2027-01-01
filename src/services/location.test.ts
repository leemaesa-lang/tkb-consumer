import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DEFAULT_REGION, REGIONS } from '../data/mockData.ts';
import { isValidKoreaPosition, watchCurrentPosition } from './location.ts';
import { MockStore } from './store.ts';

const validPosition = {
  lat: 37.5665,
  lng: 126.978,
  accuracy: 20,
};

function geolocationFix(accuracy: number): GeolocationPosition {
  return {
    coords: {
      latitude: validPosition.lat,
      longitude: validPosition.lng,
      accuracy,
      altitude: null,
      altitudeAccuracy: null,
      heading: null,
      speed: null,
    },
    timestamp: 1,
  } as GeolocationPosition;
}

test('위치 관찰은 정확한 국내 좌표만 메모리 콜백으로 전달하고 해제 시 watch를 정리한다', () => {
  let success: PositionCallback | undefined;
  let failure: PositionErrorCallback | null | undefined;
  let options: PositionOptions | undefined;
  let clearedWatchId = 0;
  const geolocation = {
    watchPosition(
      onSuccess: PositionCallback,
      onFailure?: PositionErrorCallback | null,
      watchOptions?: PositionOptions,
    ) {
      success = onSuccess;
      failure = onFailure;
      options = watchOptions;
      return 42;
    },
    clearWatch(watchId: number) {
      clearedWatchId = watchId;
    },
  } as unknown as Geolocation;

  const received: Array<{ lat: number; lng: number; accuracy: number }> = [];
  const errors: Array<GeolocationPositionError | null> = [];
  const stop = watchCurrentPosition((position) => received.push(position), (error) => errors.push(error), geolocation);

  assert.equal(options?.enableHighAccuracy, true);
  assert.equal(options?.maximumAge, 10000);
  success?.(geolocationFix(800));
  assert.equal(received.length, 0);
  success?.(geolocationFix(validPosition.accuracy));
  assert.deepEqual(received, [validPosition]);
  assert.equal(isValidKoreaPosition(validPosition), true);
  const deniedError = {
    code: 1,
    message: 'denied',
    PERMISSION_DENIED: 1,
    POSITION_UNAVAILABLE: 2,
    TIMEOUT: 3,
  } as GeolocationPositionError;
  failure?.(deniedError);
  assert.equal(errors.length, 1);
  assert.equal(errors[0], deniedError);

  stop();
  assert.equal(clearedWatchId, 42);
});

test('사용자가 지역을 직접 선택하면 GPS가 탐색 지역을 덮어쓰지 않고 좌표만 메모리에 갱신한다', () => {
  const store = new MockStore();
  const otherRegion = REGIONS.find((region) => region.id !== DEFAULT_REGION.id);
  assert.ok(otherRegion);

  store.setRegionSelection({ regionIds: [DEFAULT_REGION.id], wholeGu: false });
  const nextPosition = { lat: 35.1796, lng: 129.0756, accuracy: 25 };
  const applied = store.updateGpsPosition(nextPosition, otherRegion);

  assert.equal(applied, false);
  assert.equal(store.getState().region.id, DEFAULT_REGION.id);
  assert.deepEqual(store.getState().gpsPosition, nextPosition);
});
