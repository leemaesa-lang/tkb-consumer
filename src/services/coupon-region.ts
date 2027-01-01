import { REGIONS } from '../data/mockData';
import type { Coupon, RegionId } from '../data/types';

const REGION_CODE_BY_ID = new Map(REGIONS.map((region) => [region.id, region.code]));

/** 선택한 동 중 하나 이상을 공개 쿠폰의 공식 대상 지역 코드가 포함하면 일치한다. */
export function couponMatchesRegion(
  coupon: Pick<Coupon, 'regionCodes'>,
  selectedRegionIds: readonly RegionId[],
): boolean {
  if (selectedRegionIds.length === 0) return true;

  const selectedCodes = new Set(
    selectedRegionIds
      .map((regionId) => REGION_CODE_BY_ID.get(regionId))
      .filter((code): code is string => code !== undefined),
  );
  if (selectedCodes.size === 0) return false;

  return coupon.regionCodes?.some((code) => selectedCodes.has(code)) ?? false;
}
