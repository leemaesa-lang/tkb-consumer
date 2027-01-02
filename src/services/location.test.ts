import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { DEFAULT_REGION, REGIONS } from '../data/mockData.ts';
import {
  ADMINISTRATIVE_BOUNDARY_VERSION,
  createBoundaryMatcher,
  isValidKoreaPosition,
  requestCurrentPosition,
  watchCurrentPosition,
  watchVisibleCurrentPosition,
  type AdministrativeBoundaryFeature,
  type AdministrativeBoundaryIndex,
} from './location.ts';
import { MockStore } from './store.ts';

const validPosition = {
  lat: 37.5665,
  lng: 126.978,
  accuracy: 20,
};

test('internal mode explains unavailable location and never invokes browser GPS', async () => {
  let gpsRequests = 0;
  let explanationCount = 0;
  const position = await requestCurrentPosition(true, () => { explanationCount += 1; }, async () => {
    gpsRequests += 1;
    return validPosition;
  });
  assert.equal(position, null);
  assert.equal(gpsRequests, 0);
  assert.equal(explanationCount, 1);
});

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

function feature(code: string): AdministrativeBoundaryFeature {
  return {
    code,
    bounds: [37.5, 126.9, 37.6, 127],
    geometry: {
      type: 'Polygon',
      coordinates: [[
        [126.9, 37.5],
        [127, 37.5],
        [127, 37.6],
        [126.9, 37.6],
        [126.9, 37.5],
      ]],
    },
  };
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
  success?.(geolocationFix(validPosition.accuracy));
  failure?.(deniedError);
  assert.deepEqual(received, [validPosition]);
  assert.equal(errors.length, 1);
});

test('고정밀 watcher timeout에만 저정밀 watcher를 한 번 폴백한다', () => {
  const watchers: Array<{ success: PositionCallback; failure?: PositionErrorCallback | null; options?: PositionOptions }> = [];
  const cleared: number[] = [];
  const geolocation = {
    watchPosition(success: PositionCallback, failure?: PositionErrorCallback | null, options?: PositionOptions) {
      watchers.push({ success, failure, options });
      return watchers.length;
    },
    clearWatch(id: number) { cleared.push(id); },
  } as unknown as Geolocation;
  const received: Array<{ lat: number; lng: number; accuracy: number }> = [];
  const errors: Array<GeolocationPositionError | null> = [];
  const stop = watchCurrentPosition((position) => received.push(position), (error) => errors.push(error), geolocation);
  const timeout = { code: 3, message: 'timeout', PERMISSION_DENIED: 1, POSITION_UNAVAILABLE: 2, TIMEOUT: 3 } as GeolocationPositionError;

  assert.equal(watchers.length, 1);
  assert.equal(watchers[0].options?.enableHighAccuracy, true);
  watchers[0].failure?.(timeout);
  assert.deepEqual(cleared, [1]);
  assert.equal(watchers.length, 2);
  assert.equal(watchers[1].options?.enableHighAccuracy, false);
  watchers[1].failure?.(timeout);
  assert.equal(watchers.length, 2);
  assert.deepEqual(errors, [timeout]);
  watchers[1].success(geolocationFix(validPosition.accuracy));
  assert.deepEqual(received, [validPosition]);
  stop();
  assert.deepEqual(cleared, [1, 2]);
});

test('화면이 숨겨지면 GPS 감시를 중지하고 다시 보이면 재개하며 정리 후에는 재구독하지 않는다', () => {
  let visibilityState: DocumentVisibilityState = 'visible';
  let nextWatchId = 1;
  const started: number[] = [];
  const stopped: number[] = [];
  const listeners = new Set<EventListener>();
  const geolocation = {
    watchPosition() {
      const id = nextWatchId++;
      started.push(id);
      return id;
    },
    clearWatch(id: number) {
      stopped.push(id);
    },
  } as unknown as Geolocation;
  const visibility = {
    get visibilityState() { return visibilityState; },
    addEventListener(_type: string, listener: EventListener) { listeners.add(listener); },
    removeEventListener(_type: string, listener: EventListener) { listeners.delete(listener); },
  } as unknown as Pick<Document, 'visibilityState' | 'addEventListener' | 'removeEventListener'>;
  const changeVisibility = (next: DocumentVisibilityState) => {
    visibilityState = next;
    for (const listener of listeners) listener(new Event('visibilitychange'));
  };

  const stop = watchVisibleCurrentPosition(() => undefined, () => undefined, geolocation, visibility);
  assert.deepEqual(started, [1]);
  changeVisibility('hidden');
  assert.deepEqual(stopped, [1]);
  changeVisibility('visible');
  assert.deepEqual(started, [1, 2]);
  stop();
  assert.deepEqual(stopped, [1, 2]);
  assert.equal(listeners.size, 0);
  changeVisibility('hidden');
  changeVisibility('visible');
  assert.deepEqual(started, [1, 2]);
});

test('위치 권한이 거부 상태에서 허용으로 바뀌면 버튼 없이 watcher를 다시 시작한다', async () => {
  let permissionState: PermissionState = 'denied';
  const permissionListeners = new Set<EventListener>();
  const permissionStatus = {
    get state() { return permissionState; },
    addEventListener(_type: string, listener: EventListener) { permissionListeners.add(listener); },
    removeEventListener(_type: string, listener: EventListener) { permissionListeners.delete(listener); },
  } as unknown as PermissionStatus;
  const permissions = { query: async () => permissionStatus } as unknown as Pick<Permissions, 'query'>;
  const watchers: PositionOptions[] = [];
  const cleared: number[] = [];
  const errors: Array<GeolocationPositionError | null> = [];
  const geolocation = {
    watchPosition(_success: PositionCallback, _failure?: PositionErrorCallback | null, options?: PositionOptions) {
      if (options) watchers.push(options);
      return watchers.length;
    },
    clearWatch(id: number) { cleared.push(id); },
  } as unknown as Geolocation;
  const stop = watchVisibleCurrentPosition(() => undefined, (error) => errors.push(error), geolocation, null, permissions);
  await new Promise((resolve) => setTimeout(resolve, 0));

  assert.equal(errors.some((error) => error?.code === 1), true);
  assert.deepEqual(cleared, [1]);
  permissionState = 'granted';
  for (const listener of permissionListeners) listener(new Event('change'));
  assert.equal(watchers.length, 2);
  assert.equal(watchers[1].enableHighAccuracy, true);
  stop();
  assert.deepEqual(cleared, [1, 2]);
  assert.equal(permissionListeners.size, 0);
});

test('수동 지역을 GPS가 덮어쓰지 않지만 현 위치를 직접 요청하면 유효한 GPS 동네를 적용한다', () => {
  const store = new MockStore();
  store.setRegions(REGIONS);
  const otherRegion = REGIONS.find((region) => region.id !== DEFAULT_REGION.id);
  assert.ok(otherRegion);

  store.setRegionSelection({ regionIds: [DEFAULT_REGION.id], wholeGu: false });
  const nextPosition = { lat: 35.1796, lng: 129.0756, accuracy: 25 };
  const protectedUpdate = store.updateGpsPosition(nextPosition, otherRegion);
  assert.equal(protectedUpdate, false);
  assert.equal(store.getState().region.id, DEFAULT_REGION.id);
  assert.deepEqual(store.getState().gpsPosition, nextPosition);

  store.resumeGpsFollow();
  const resumedUpdate = store.updateGpsPosition(nextPosition, otherRegion);
  assert.equal(resumedUpdate, true);
  assert.equal(store.getState().region.id, otherRegion.id);
  assert.deepEqual(store.getState().regionSelection.regionIds, [otherRegion.id]);
  assert.equal(store.getState().manualRegionSelected, false);

  const noMatchStore = new MockStore();
  const unmappedPosition = { lat: 37.5665, lng: 126.978, accuracy: 20 };
  assert.equal(noMatchStore.updateGpsPosition(unmappedPosition, null), false);
  assert.equal(noMatchStore.getState().region.id, '');
  assert.deepEqual(noMatchStore.getState().regionSelection.regionIds, []);
});

test('실제 2026-07-01 경계 파일에서 무악동과 역삼1·2동 GPS 좌표를 구분한다', async () => {
  const dataRoot = new URL('../../public/data/administrative-boundaries/2026-07-01/', import.meta.url);
  const loader = {
    async loadIndex(): Promise<AdministrativeBoundaryIndex> {
      return JSON.parse(await readFile(new URL('index.json', dataRoot), 'utf8')) as AdministrativeBoundaryIndex;
    },
    async loadBucket(bucket: string): Promise<AdministrativeBoundaryFeature[]> {
      const data = JSON.parse(await readFile(new URL(`${bucket}.json`, dataRoot), 'utf8')) as {
        version: string;
        features: AdministrativeBoundaryFeature[];
      };
      assert.equal(data.version, ADMINISTRATIVE_BOUNDARY_VERSION);
      return data.features;
    },
  };
  const matcher = createBoundaryMatcher(loader, REGIONS);
  const region = await matcher.findRegion({
    lat: 37.577473100164376,
    lng: 126.96000885242213,
    accuracy: 1,
  });

  assert.equal(region?.code, '1111057000');
  assert.equal(region?.sido, '서울특별시');
  assert.equal(region?.sigungu, '종로구');
  assert.equal(region?.label, '무악동');

  const yeoksamCases = [
    { lat: 37.49057623625858, lng: 127.03180794636695, code: '1168064000', label: '역삼1동' },
    { lat: 37.493012779608065, lng: 127.04096533819498, code: '1168065000', label: '역삼2동' },
  ];
  for (const position of yeoksamCases) {
    const matched = await matcher.findRegion({ lat: position.lat, lng: position.lng, accuracy: 1 });
    assert.equal(matched?.code, position.code);
    assert.equal(matched?.label, position.label);
  }

  const cachedMobileFix = await matcher.findRegion({
    lat: 37.44986,
    lng: 126.90675856422345,
    accuracy: 162,
  });
  assert.equal(cachedMobileFix?.code, '1154571000');
  assert.equal(cachedMobileFix?.label, '시흥제5동');
});

test('경계에 가깝거나 둘 이상의 행정동 경계에 걸친 GPS 좌표는 임의로 확정하지 않는다', async () => {
  const codeA = '1111051500';
  const codeB = '1111051501';
  const regions = [
    { ...DEFAULT_REGION, id: 'boundary-a', code: codeA },
    { ...DEFAULT_REGION, id: 'boundary-b', code: codeB },
  ];
  const singleMatcher = createBoundaryMatcher({
    async loadIndex() {
      return { version: ADMINISTRATIVE_BOUNDARY_VERSION, features: [{ code: codeA, bucket: '11', bounds: [37.5, 126.9, 37.6, 127] }] };
    },
    async loadBucket() { return [feature(codeA)]; },
  }, regions);
  assert.equal(await singleMatcher.findRegion({ lat: 37.5, lng: 126.95, accuracy: 20 }), null);

  const overlapMatcher = createBoundaryMatcher({
    async loadIndex() {
      return {
        version: ADMINISTRATIVE_BOUNDARY_VERSION,
        features: [
          { code: codeA, bucket: '11', bounds: [37.5, 126.9, 37.6, 127] },
          { code: codeB, bucket: '11', bounds: [37.5, 126.9, 37.6, 127] },
        ],
      };
    },
    async loadBucket() { return [feature(codeA), feature(codeB)]; },
  }, regions);
  assert.equal(await overlapMatcher.findRegion({ lat: 37.55, lng: 126.95, accuracy: 20 }), null);
});

test('공용 지역 목록을 전달하지 않으면 정적 provider 경계 코드만으로 canonical 지역을 추정하지 않는다', async () => {
  const matcher = createBoundaryMatcher({
    async loadIndex() {
      return { version: ADMINISTRATIVE_BOUNDARY_VERSION, features: [{ code: '1111057000', bucket: '11', bounds: [37.5, 126.9, 37.6, 127] }] };
    },
    async loadBucket() { return [feature('1111057000')]; },
  });

  assert.equal(await matcher.findRegion({ lat: 37.55, lng: 126.95, accuracy: 20 }), null);
});
