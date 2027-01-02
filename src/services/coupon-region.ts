import type { Coupon, Region, RegionId, RegionSelection } from '../data/types';
import { ADMINISTRATIVE_REGION_CODES, LEGAL_TO_ADMIN_CODES } from '../data/regionCodeCrosswalk';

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

/** Prefer canonical coupon targets; legacy public codes match only via the explicit code crosswalk. */
export function couponMatchesRegion(
  coupon: Pick<Coupon, 'targetRegionCodes' | 'legacyRegionCodes'>,
  selectedRegionIds: readonly RegionId[],
): boolean {
  const targetRegionCodes = coupon.targetRegionCodes;
  if (targetRegionCodes?.length) {
    if (selectedRegionIds.length === 0) return false;
    const selectedCodes = new Set(selectedRegionIds.filter((code) => /^[0-9]{10}$/.test(code)));
    if (selectedCodes.size === 0) return false;
    return targetRegionCodes.some((code) => selectedCodes.has(code));
  }

  const legacyCodes = coupon.legacyRegionCodes;
  if (!legacyCodes?.length) return true;
  if (selectedRegionIds.length === 0) return false;
  const selectedCodes = new Set(selectedRegionIds.filter((code) => /^[0-9]{10}$/.test(code)));
  if (selectedCodes.size === 0) return false;
  return legacyCodes.some((code) => {
    if (!/^[0-9]{10}$/.test(code)) return false;
    const normalized = ADMINISTRATIVE_REGION_CODES.has(code) ? [code] : LEGAL_TO_ADMIN_CODES[code] ?? [];
    return normalized.some((canonical) => selectedCodes.has(canonical));
  });
}

/** 체험단·알바·모임·장터의 레거시 공개 region_codes를 공식 행정동 코드로만 정규화한다. */
export function regionalFeedMatchesRegion(
  regionCodes: readonly string[] | undefined,
  selectedRegionIds: readonly RegionId[],
): boolean {
  if (selectedRegionIds.length === 0) return true;
  if (!regionCodes?.length) return false;
  const selected = new Set(selectedRegionIds.filter((code) => /^[0-9]{10}$/.test(code)));
  if (!selected.size) return false;
  return regionCodes.some((code) => {
    if (!/^[0-9]{10}$/.test(code)) return false;
    const normalized = ADMINISTRATIVE_REGION_CODES.has(code) ? [code] : LEGAL_TO_ADMIN_CODES[code] ?? [];
    return normalized.some((canonical) => selected.has(canonical));
  });
}
