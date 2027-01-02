import type { Coupon, RegionId } from '../data/types';

/** A selected region id is itself the server-confirmed canonical TKB_REGION10 code. */
export function couponMatchesRegion(
  coupon: Pick<Coupon, 'targetRegionCodes' | 'legacyRegionCodes'>,
  selectedRegionIds: readonly RegionId[],
): boolean {
  const targetRegionCodes = coupon.targetRegionCodes;
  if (!targetRegionCodes || targetRegionCodes.length === 0) {
    // Legacy provider codes indicate targeting but cannot safely be interpreted as TKB_REGION10.
    return !coupon.legacyRegionCodes?.length;
  }
  if (selectedRegionIds.length === 0) return false;
  const selectedCodes = new Set(selectedRegionIds.filter((code) => /^[0-9]{10}$/.test(code)));
  if (selectedCodes.size === 0) return false;
  return targetRegionCodes.some((code) => selectedCodes.has(code));
}
