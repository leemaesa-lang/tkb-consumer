import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { MoisAdminDongCode, Region } from '../data/types';
import { LEGAL_TO_ADMIN_CODES } from '../data/regionCodeCrosswalk';
import { couponMatchesRegion, regionalFeedMatchesRegion, regionCodesForSelection } from './coupon-region';
import { regionActions } from './actions';
import { commonContractApi } from './common-contract-api';
import { appStore } from './store';

const canonicalA = '9912345678' as MoisAdminDongCode;
const canonicalB = '9912345679' as MoisAdminDongCode;
const canonicalC = '9912345680' as MoisAdminDongCode;

test('선택 지역이 없으면 비지역 쿠폰은 유지하고 지역 타깃 쿠폰은 fail-closed 처리한다', () => {
  assert.equal(couponMatchesRegion({}, []), true);
  assert.equal(couponMatchesRegion({ targetRegionCodes: [] }, []), true);
  assert.equal(couponMatchesRegion({ targetRegionCodes: [canonicalC] }, []), false);
});

test('지역 선택 코드는 canonical MOIS_ADMIN_DONG 그대로 targetRegionCodes와 비교한다', () => {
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

test('공개 legacy 쿠폰 지역 코드는 승인된 법정동 교차표로만 canonical 선택 지역과 매칭한다', () => {
  const [legalCode, adminCodes] = Object.entries(LEGAL_TO_ADMIN_CODES)[0] ?? [];
  assert.ok(legalCode && adminCodes?.length);
  assert.equal(regionalFeedMatchesRegion([legalCode], [adminCodes[0]]), true);
  assert.equal(regionalFeedMatchesRegion([legalCode], ['9999999999']), false);
  assert.equal(couponMatchesRegion({ legacyRegionCodes: [legalCode] }, [adminCodes[0]]), true);
  assert.equal(couponMatchesRegion({ legacyRegionCodes: [legalCode] }, ['9999999999']), false);
  assert.equal(couponMatchesRegion({ legacyRegionCodes: ['9999999999'] }, [adminCodes[0]]), false);
  assert.equal(couponMatchesRegion({ targetRegionCodes: [canonicalC], legacyRegionCodes: [legalCode] }, [adminCodes[0]]), false);
  assert.deepEqual(LEGAL_TO_ADMIN_CODES['4141010100'], ['4141051000', '4141052000']);
  assert.equal(couponMatchesRegion({ legacyRegionCodes: ['4141010100'] }, ['4141051000']), true);
  assert.equal(couponMatchesRegion({ legacyRegionCodes: ['4141010100'] }, ['4141052000']), true);
});

test('승인된 provider 매핑 API가 없으면 추정 매핑을 비우고 GPS 타깃을 fail-closed 한다', async () => {
  appStore.setCanonicalRegionCodeByProviderAdmCd({ 'provider-unit-code': canonicalA });
  appStore.setGpsMappingUnavailable(false);
  assert.equal(await regionActions.loadCanonicalRegionMappings(), false);
  assert.deepEqual(appStore.getState().canonicalRegionCodeByProviderAdmCd, {});
  assert.equal(appStore.getState().gpsMappingUnavailable, true);
  appStore.setGpsMappingUnavailable(false);
});

test('JUSO mapping action retains only verified current sources with exactly one canonical target; GPS stays unavailable', async () => {
  const originalLookup = commonContractApi.listRegionCodeMappings;
  const mappings = [
    { sourceSystem: 'JUSO_ADM_CD' as const, sourceCode: '1101051500', regionCode: canonicalA, validFrom: '2020-01-01', validTo: null, sourceRevision: 'r1', isVerified: true },
    { sourceSystem: 'JUSO_ADM_CD' as const, sourceCode: '1101051501', regionCode: canonicalB, validFrom: '2020-01-01', validTo: '2099-12-31', sourceRevision: 'r1', isVerified: true },
    { sourceSystem: 'JUSO_ADM_CD' as const, sourceCode: '1101051501', regionCode: canonicalB, validFrom: '2020-01-01', validTo: '2099-12-31', sourceRevision: 'r2', isVerified: true },
    { sourceSystem: 'JUSO_ADM_CD' as const, sourceCode: '1101051502', regionCode: canonicalA, validFrom: '2020-01-01', validTo: null, sourceRevision: 'r1', isVerified: true },
    { sourceSystem: 'JUSO_ADM_CD' as const, sourceCode: '1101051502', regionCode: canonicalB, validFrom: '2020-01-01', validTo: null, sourceRevision: 'r2', isVerified: true },
    { sourceSystem: 'JUSO_ADM_CD' as const, sourceCode: '1101051503', regionCode: canonicalA, validFrom: '2020-01-01', validTo: null, sourceRevision: 'r1', isVerified: false },
    { sourceSystem: 'JUSO_ADM_CD' as const, sourceCode: '1101051504', regionCode: canonicalA, validFrom: '2000-01-01', validTo: '2000-12-31', sourceRevision: 'r1', isVerified: true },
    { sourceSystem: 'JUSO_ADM_CD' as const, sourceCode: '1101051505', regionCode: canonicalA, validFrom: '2099-01-01', validTo: null, sourceRevision: 'r1', isVerified: true },
  ];
  commonContractApi.listRegionCodeMappings = async () => mappings;
  try {
    appStore.setCanonicalRegionCodeByProviderAdmCd({ 'stale-provider-code': canonicalC });
    appStore.setGpsMappingUnavailable(false);
    assert.equal(await regionActions.loadCanonicalRegionMappings(), true);
    assert.deepEqual(appStore.getState().canonicalRegionCodeByProviderAdmCd, {
      '1101051500': canonicalA,
      '1101051501': canonicalB,
    });
    assert.equal(appStore.getState().gpsMappingUnavailable, true);
  } finally {
    commonContractApi.listRegionCodeMappings = originalLookup;
  }
});

test('빈 JUSO 매핑 목록은 매핑을 추정하지 않고 stale 값을 지워 UNMAPPED/fail-closed로 유지한다', async () => {
  const originalLookup = commonContractApi.listRegionCodeMappings;
  commonContractApi.listRegionCodeMappings = async () => [];
  try {
    appStore.setCanonicalRegionCodeByProviderAdmCd({ 'stale-provider-code': canonicalA });
    appStore.setGpsMappingUnavailable(false);
    assert.equal(await regionActions.loadCanonicalRegionMappings(), true);
    assert.deepEqual(appStore.getState().canonicalRegionCodeByProviderAdmCd, {});
    assert.equal(appStore.getState().gpsMappingUnavailable, true);
    assert.equal(couponMatchesRegion({ targetRegionCodes: [canonicalA] }, []), false);
    assert.equal(couponMatchesRegion({ legacyRegionCodes: ['1101051500'] }, [canonicalA]), false);
  } finally {
    commonContractApi.listRegionCodeMappings = originalLookup;
    appStore.setCanonicalRegionCodeByProviderAdmCd({});
    appStore.setGpsMappingUnavailable(false);
  }
});

test('JUSO mapping request failure clears stale values and keeps GPS mapping unavailable', async () => {
  const originalLookup = commonContractApi.listRegionCodeMappings;
  commonContractApi.listRegionCodeMappings = async () => { throw new Error('lookup failed'); };
  try {
    appStore.setCanonicalRegionCodeByProviderAdmCd({ 'stale-provider-code': canonicalA });
    appStore.setGpsMappingUnavailable(false);
    assert.equal(await regionActions.loadCanonicalRegionMappings(), false);
    assert.deepEqual(appStore.getState().canonicalRegionCodeByProviderAdmCd, {});
    assert.equal(appStore.getState().gpsMappingUnavailable, true);
  } finally {
    commonContractApi.listRegionCodeMappings = originalLookup;
  }
});

test('지역 쿠폰 필터는 canonical catalog 계층에서만 구 전체를 MOIS_ADMIN_DONG leaf 코드로 확장한다', () => {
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
