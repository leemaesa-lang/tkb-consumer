import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Region, TkbRegion10 } from '../data/types';
import { LEGAL_TO_ADMIN_CODES } from '../data/regionCodeCrosswalk';
import { couponMatchesRegion, regionalFeedMatchesRegion, regionCodesForSelection } from './coupon-region';
import { regionActions } from './actions';
import { appStore } from './store';

const canonicalA = '9912345678' as TkbRegion10;
const canonicalB = '9912345679' as TkbRegion10;
const canonicalC = '9912345680' as TkbRegion10;

test('선택 지역이 없으면 비지역 쿠폰은 유지하고 지역 타깃 쿠폰은 fail-closed 처리한다', () => {
  assert.equal(couponMatchesRegion({}, []), true);
  assert.equal(couponMatchesRegion({ targetRegionCodes: [] }, []), true);
  assert.equal(couponMatchesRegion({ targetRegionCodes: [canonicalC] }, []), false);
});

test('지역 선택 코드는 canonical TKB_REGION10 그대로 targetRegionCodes와 비교한다', () => {
  assert.equal(couponMatchesRegion({ targetRegionCodes: [canonicalA] }, [canonicalA]), true);
  assert.equal(couponMatchesRegion({ targetRegionCodes: [canonicalC] }, [canonicalA]), false);
});

test('복수 읍면동 및 시군구 전체 선택은 canonical 코드 집합과 직접 비교한다', () => {
  assert.equal(couponMatchesRegion({ targetRegionCodes: [canonicalB] }, [canonicalA, canonicalB]), true);
  assert.equal(couponMatchesRegion({ targetRegionCodes: [canonicalC] }, [canonicalA, canonicalB]), false);
});

test('provider 코드와 매핑 없는 legacy 지역 타깃 쿠폰은 선택 지역에서 fail-closed 처리한다', () => {
  assert.equal(couponMatchesRegion({ targetRegionCodes: [canonicalA] }, ['1101051500']), false);
  assert.equal(couponMatchesRegion({ targetRegionCodes: [canonicalA] }, ['unknown-region-id']), false);
  assert.equal(couponMatchesRegion({ legacyRegionCodes: ['1168010100'] }, [canonicalA]), false);
  assert.equal(couponMatchesRegion({ legacyRegionCodes: ['1168010100'] }, []), false);
  assert.equal(couponMatchesRegion({}, [canonicalA]), true);
});

test('공개 법정동 region_codes 교차표는 지역 피드에만 적용하고 쿠폰 정본 계약은 fail-closed로 유지한다', () => {
  const [legalCode, adminCodes] = Object.entries(LEGAL_TO_ADMIN_CODES)[0] ?? [];
  assert.ok(legalCode && adminCodes?.length);
  assert.equal(regionalFeedMatchesRegion([legalCode], [adminCodes[0]]), true);
  assert.equal(regionalFeedMatchesRegion([legalCode], ['9999999999']), false);
  assert.equal(couponMatchesRegion({ legacyRegionCodes: [legalCode] }, [adminCodes[0]]), false);
});

test('승인된 provider 매핑 API가 없으면 추정 매핑을 비우고 GPS 타깃을 fail-closed 한다', async () => {
  appStore.setCanonicalRegionCodeByProviderAdmCd({ 'provider-unit-code': canonicalA });
  appStore.setGpsMappingUnavailable(false);
  assert.equal(await regionActions.loadCanonicalRegionMappings(), false);
  assert.deepEqual(appStore.getState().canonicalRegionCodeByProviderAdmCd, {});
  assert.equal(appStore.getState().gpsMappingUnavailable, true);
  appStore.setGpsMappingUnavailable(false);
});

test('지역 쿠폰 필터는 canonical catalog 계층에서만 구 전체를 TKB_REGION10 leaf 코드로 확장한다', () => {
  const regions: Region[] = [
    { id: '1100000000', code: '1100000000', label: '서울', detail: '서울', sido: '서울', sigungu: '', dong: '', level: 1, parentRegionCode: null },
    { id: '1168000000', code: '1168000000', label: '강남구', detail: '서울 강남구', sido: '서울', sigungu: '강남구', dong: '', level: 2, parentRegionCode: '1100000000' },
    { id: '1168010100', code: '1168010100', label: '역삼1동', detail: '서울 강남구 역삼1동', sido: '서울', sigungu: '강남구', dong: '역삼1동', level: 3, parentRegionCode: '1168000000' },
    { id: '1168010200', code: '1168010200', label: '역삼2동', detail: '서울 강남구 역삼2동', sido: '서울', sigungu: '강남구', dong: '역삼2동', level: 3, parentRegionCode: '1168000000' },
  ];

  assert.deepEqual(
    regionCodesForSelection({ regionIds: ['1168000000'], wholeGu: true }, regions),
    ['1168010100', '1168010200'],
  );
  assert.deepEqual(
    regionCodesForSelection({ regionIds: ['1168010100'], wholeGu: false }, regions),
    ['1168010100'],
  );
  assert.deepEqual(
    regionCodesForSelection({ regionIds: ['unknown-region'], wholeGu: true }, regions),
    [],
  );
});
