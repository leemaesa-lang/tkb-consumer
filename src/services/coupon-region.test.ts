import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DEFAULT_REGION, REGIONS } from '../data/mockData';
import { couponMatchesRegion } from './coupon-region';

const defaultDistrict = REGIONS.filter(
  (region) => region.sido === DEFAULT_REGION.sido && region.sigungu === DEFAULT_REGION.sigungu,
);
const anotherDong = defaultDistrict.find((region) => region.code !== DEFAULT_REGION.code);
const outsideDistrict = REGIONS.find((region) => region.sigungu !== DEFAULT_REGION.sigungu);

test('선택 지역이 없으면 지역 코드가 없거나 다른 쿠폰도 목록에 둘 수 있다', () => {
  assert.equal(couponMatchesRegion({}, []), true);
  assert.equal(couponMatchesRegion({ regionCodes: ['9999999999'] }, []), true);
});

test('선택한 행정동과 공식 코드가 같은 쿠폰만 일치한다', () => {
  assert.equal(couponMatchesRegion({ regionCodes: [DEFAULT_REGION.code] }, [DEFAULT_REGION.id]), true);
  assert.equal(couponMatchesRegion({ regionCodes: ['9999999999'] }, [DEFAULT_REGION.id]), false);
});

test('복수 동 선택은 선택된 동 중 하나라도 코드가 겹치면 일치한다', () => {
  assert.ok(anotherDong);
  assert.equal(
    couponMatchesRegion({ regionCodes: [anotherDong.code] }, [DEFAULT_REGION.id, anotherDong.id]),
    true,
  );
  assert.equal(
    couponMatchesRegion({ regionCodes: [outsideDistrict?.code ?? '9999999999'] }, [DEFAULT_REGION.id, anotherDong.id]),
    false,
  );
});

test('구 전체 선택으로 전달된 해당 구의 모든 동 ID 중 하나가 쿠폰 코드와 일치한다', () => {
  const selectedDistrictIds = defaultDistrict.map((region) => region.id);
  assert.ok(selectedDistrictIds.length > 1);
  assert.equal(
    couponMatchesRegion({ regionCodes: [defaultDistrict[defaultDistrict.length - 1]!.code] }, selectedDistrictIds),
    true,
  );
  assert.equal(couponMatchesRegion({}, selectedDistrictIds), false);
});

test('매핑되지 않은 지역 선택과 지역 코드 없는 기존 쿠폰은 실패-닫힘으로 제외한다', () => {
  assert.equal(couponMatchesRegion({}, [DEFAULT_REGION.id]), false);
  assert.equal(couponMatchesRegion({ regionCodes: [DEFAULT_REGION.code] }, ['unknown-region-id']), false);
});
