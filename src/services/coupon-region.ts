import type { Coupon, Region, RegionId, RegionSelection } from '../data/types';

/** Expand a server-backed region selection to canonical TKB_REGION10 leaf codes. */
export function regionCodesForSelection(
  selection: RegionSelection,
  regions: readonly Region[],
): string[] {
  const selectedIds = new Set(selection.regionIds);
  if (selectedIds.size === 0) return [];

  const byId = new Map(
    regions
      .filter((region) => /^[0-9]{10}$/.test(region.code) && region.id === region.code)
      .map((region) => [region.id, region]),
  );
  const selected = [...selectedIds].map((id) => byId.get(id)).filter((region): region is Region => region !== undefined);
  const leaves = regions.filter((region) => region.level === 3 && /^[0-9]{10}$/.test(region.code) && region.id === region.code);

  const descendsFrom = (region: Region, ancestorCode: string): boolean => {
    let parentCode = region.parentRegionCode ?? null;
    const visited = new Set<string>();
    while (parentCode && !visited.has(parentCode)) {
      if (parentCode === ancestorCode) return true;
      visited.add(parentCode);
      parentCode = byId.get(parentCode)?.parentRegionCode ?? null;
    }
    return false;
  };

  const codes = new Set<string>();
  for (const selectedRegion of selected) {
    if (selectedRegion.level === 3) {
      codes.add(selectedRegion.code);
      continue;
    }
    for (const leaf of leaves) {
      if (descendsFrom(leaf, selectedRegion.code)) codes.add(leaf.code);
    }
  }
  return [...codes].sort();
}

/** Match only canonical target codes; legacy provider codes are never inferred. */
export function couponMatchesRegion(
  coupon: Pick<Coupon, 'targetRegionCodes' | 'legacyRegionCodes'>,
  selectedRegionIds: readonly RegionId[],
): boolean {
  const targetRegionCodes = coupon.targetRegionCodes;
  if (!targetRegionCodes || targetRegionCodes.length === 0) {
    return !coupon.legacyRegionCodes?.length;
  }
  if (selectedRegionIds.length === 0) return false;
  const selectedCodes = new Set(selectedRegionIds.filter((code) => /^[0-9]{10}$/.test(code)));
  if (selectedCodes.size === 0) return false;
  return targetRegionCodes.some((code) => selectedCodes.has(code));
}
