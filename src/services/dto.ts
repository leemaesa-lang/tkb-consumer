import type { MoisAdminDongCode } from '../data/types';

export type { MoisAdminDongCode };
/** @deprecated Use MoisAdminDongCode; retained for source compatibility only. */
export type TkbRegion10 = MoisAdminDongCode;
export type RegionMappingStatus = 'MAPPED' | 'UNMAPPED';
export type RegionMappingSourceSystem = 'JUSO_ADM_CD';

/** Provider mapping row returned by the approved region-code-mappings route. */
export interface RegionCodeMappingDto {
  sourceSystem: RegionMappingSourceSystem;
  sourceCode: string;
  regionCode: MoisAdminDongCode;
  validFrom: string;
  validTo: string | null;
  sourceRevision: string | number;
  isVerified: boolean;
}

/** Canonical region catalog record. It intentionally contains no providerAdmCd. */
export interface RegionDto {
  regionCode: MoisAdminDongCode;
  parentRegionCode: MoisAdminDongCode | null;
  codeSystem: 'MOIS_ADMIN_DONG';
  level: number;
  sidoName: string;
  sigunguName: string;
  dongName: string;
  isActive: boolean;
}

export interface CategorySubcategoryDto {
  subcategoryCode: string;
  subcategoryName: string;
}

export interface CategoryDto {
  categoryCode: string;
  categoryName: string;
  subcategories: CategorySubcategoryDto[];
}

/** Juso-derived data is server-proxied; this client never receives or sends a Juso key. */
export interface AddressSearchResultDto {
  roadAddress: string;
  roadAddressBase: string;
  roadAddressExtra: string | null;
  jibunAddress: string;
  postalCode: string;
  sidoName: string;
  sigunguName: string;
  emdName: string;
  providerAdmCd: string;
  regionCode: MoisAdminDongCode | null;
  regionMappingStatus: RegionMappingStatus;
  roadCode: string | null;
  buildingManagementNumber: string | null;
}

export interface AddressSearchResponseDto {
  items: AddressSearchResultDto[];
  page: number;
  pageSize: number;
  totalCount: number;
}

export interface PublicCouponDto {
  id: string | number;
  title: string;
  status: string;
  image_url?: string | null;
  video_url?: string | null;
  thumbnail_url?: string | null;
  discount_type?: string | null;
  discount_value?: string | number | null;
  expires_at?: string | null;
  issued_count?: number | null;
  claimed_count?: number | null;
  /** Legacy provider/administrative codes. Never treated as canonical MOIS_ADMIN_DONG codes. */
  region_codes?: string[] | null;
  /** Canonical MOIS_ADMIN_DONG coupon targeting contract. */
  targetRegionCodes?: MoisAdminDongCode[] | null;
  categoryCode?: string | null;
  subcategoryCode?: string | null;
  store_name?: string | null;
  /** Legacy display-only fields retained during client transition. */
  address?: string | null;
  category_id?: string | null;
  sub_category?: string | null;
  rules?: unknown;
}

export class ContractParseError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ContractParseError';
  }
}

function record(value: unknown, context: string): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new ContractParseError(`Invalid ${context}`);
  return value as Record<string, unknown>;
}

function requiredString(value: unknown, context: string): string {
  if (typeof value !== 'string' || value.length === 0) throw new ContractParseError(`Invalid ${context}`);
  return value;
}

function nullableString(value: unknown, context: string): string | null {
  if (value === null) return null;
  return requiredString(value, context);
}

function requiredText(value: unknown, context: string): string {
  if (typeof value !== 'string') throw new ContractParseError(`Invalid ${context}`);
  return value;
}

function validityInstant(value: unknown, context: string, isEnd: boolean): string {
  const text = requiredString(value, context);
  let instant: number;
  if (/^\d{4}-\d{2}-\d{2}$/.test(text)) {
    const midnight = Date.parse(`${text}T00:00:00.000Z`);
    if (!Number.isFinite(midnight) || new Date(midnight).toISOString().slice(0, 10) !== text) {
      throw new ContractParseError(`Invalid ${context}`);
    }
    instant = midnight + (isEnd ? 86_399_999 : 0);
  } else if (/^(\d{4}-\d{2}-\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.(\d{1,3}))?(?:Z|[+-](\d{2}):(\d{2}))$/.test(text)) {
    const [, datePart, hourText, minuteText, secondText, , offsetHourText, offsetMinuteText] = text.match(
      /^(\d{4}-\d{2}-\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.(\d{1,3}))?(?:Z|[+-](\d{2}):(\d{2}))$/,
    ) ?? [];
    const dateInstant = Date.parse(`${datePart}T00:00:00.000Z`);
    if (!Number.isFinite(dateInstant) || new Date(dateInstant).toISOString().slice(0, 10) !== datePart ||
        Number(hourText) > 23 || Number(minuteText) > 59 || Number(secondText) > 59 ||
        (offsetHourText !== undefined && (Number(offsetHourText) > 23 || Number(offsetMinuteText) > 59))) {
      throw new ContractParseError(`Invalid ${context}`);
    }
    instant = Date.parse(text);
    if (!Number.isFinite(instant)) throw new ContractParseError(`Invalid ${context}`);
  } else {
    throw new ContractParseError(`Invalid ${context}`);
  }
  return new Date(instant).toISOString();
}

function requiredInteger(value: unknown, context: string, minimum: number): number {
  if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < minimum) {
    throw new ContractParseError(`Invalid ${context}`);
  }
  return value;
}

export function parseMoisAdminDongCode(value: unknown, context = 'regionCode'): MoisAdminDongCode {
  if (typeof value !== 'string' || !/^[0-9]{10}$/.test(value)) {
    throw new ContractParseError(`Invalid ${context}`);
  }
  return value as MoisAdminDongCode;
}

/** @deprecated Use parseMoisAdminDongCode; retained for source compatibility only. */
export const parseTkbRegion10 = parseMoisAdminDongCode;

function parseRegionDto(value: unknown): RegionDto {
  const dto = record(value, 'region record');
  const regionCode = parseMoisAdminDongCode(dto.regionCode);
  const parentRegionCode = dto.parentRegionCode === null ? null : parseMoisAdminDongCode(dto.parentRegionCode, 'parentRegionCode');
  if (dto.codeSystem !== 'MOIS_ADMIN_DONG') throw new ContractParseError('Invalid codeSystem');
  if (typeof dto.isActive !== 'boolean') throw new ContractParseError('Invalid isActive');
  return {
    regionCode,
    parentRegionCode,
    codeSystem: 'MOIS_ADMIN_DONG',
    level: requiredInteger(dto.level, 'level', 1),
    sidoName: requiredText(dto.sidoName, 'sidoName'),
    sigunguName: requiredText(dto.sigunguName, 'sigunguName'),
    dongName: requiredText(dto.dongName, 'dongName'),
    isActive: dto.isActive,
  };
}

export function parseRegionsDto(value: unknown): RegionDto[] {
  const response = record(value, 'regions response');
  if (!Array.isArray(response.regions) || response.regions.length > 10000) {
    throw new ContractParseError('Invalid regions response');
  }
  const regions = response.regions.map(parseRegionDto);
  const regionCodes = new Set<string>();
  for (const region of regions) {
    if (regionCodes.has(region.regionCode)) throw new ContractParseError('Duplicate regionCode');
    regionCodes.add(region.regionCode);
  }
  return regions;
}

function parseRegionCodeMappingDto(value: unknown): RegionCodeMappingDto {
  const dto = record(value, 'region code mapping');
  if (dto.sourceSystem !== 'JUSO_ADM_CD') throw new ContractParseError('Invalid sourceSystem');
  if (typeof dto.isVerified !== 'boolean') throw new ContractParseError('Invalid isVerified');
  const sourceRevision = typeof dto.sourceRevision === 'string'
    ? requiredString(dto.sourceRevision, 'sourceRevision')
    : requiredInteger(dto.sourceRevision, 'sourceRevision', 0);
  const validFrom = validityInstant(dto.validFrom, 'validFrom', false);
  const validTo = dto.validTo === null ? null : validityInstant(dto.validTo, 'validTo', true);
  if (validTo !== null && Date.parse(validTo) < Date.parse(validFrom)) {
    throw new ContractParseError('Invalid mapping validity range');
  }
  return {
    sourceSystem: 'JUSO_ADM_CD',
    sourceCode: requiredString(dto.sourceCode, 'sourceCode'),
    regionCode: parseMoisAdminDongCode(dto.regionCode),
    validFrom,
    validTo,
    sourceRevision,
    isVerified: dto.isVerified,
  };
}

export function parseRegionCodeMappingsDto(value: unknown): RegionCodeMappingDto[] {
  const response = record(value, 'region code mappings response');
  if (!Array.isArray(response.mappings) || response.mappings.length > 100000) {
    throw new ContractParseError('Invalid region code mappings response');
  }
  return response.mappings.map(parseRegionCodeMappingDto);
}

export function parseCategoriesDto(value: unknown): CategoryDto[] {
  const response = record(value, 'categories response');
  if (!Array.isArray(response.categories) || response.categories.length > 1000) {
    throw new ContractParseError('Invalid categories response');
  }
  const categoryCodes = new Set<string>();
  return response.categories.map((item) => {
    const dto = record(item, 'category record');
    const categoryCode = requiredString(dto.categoryCode, 'categoryCode');
    const categoryName = requiredString(dto.categoryName, 'categoryName');
    if (!Array.isArray(dto.subcategories) || dto.subcategories.length > 1000) {
      throw new ContractParseError('Invalid subcategories');
    }
    if (categoryCodes.has(categoryCode)) throw new ContractParseError('Duplicate categoryCode');
    categoryCodes.add(categoryCode);
    const subcategoryCodes = new Set<string>();
    const subcategories = dto.subcategories.map((subcategoryValue) => {
      const subcategory = record(subcategoryValue, 'subcategory record');
      const subcategoryCode = requiredString(subcategory.subcategoryCode, 'subcategoryCode');
      const subcategoryName = requiredString(subcategory.subcategoryName, 'subcategoryName');
      if (subcategoryCodes.has(subcategoryCode)) throw new ContractParseError('Duplicate subcategoryCode');
      subcategoryCodes.add(subcategoryCode);
      return { subcategoryCode, subcategoryName };
    });
    return { categoryCode, categoryName, subcategories };
  });
}

export function parseAddressSearchResultsDto(value: unknown): AddressSearchResponseDto {
  const response = record(value, 'address search response');
  if (!Array.isArray(response.items) || response.items.length > 1000) {
    throw new ContractParseError('Invalid address search response');
  }
  const items = response.items.map((item) => {
    const dto = record(item, 'address search result');
    if (dto.regionMappingStatus !== 'MAPPED' && dto.regionMappingStatus !== 'UNMAPPED') {
      throw new ContractParseError('Invalid regionMappingStatus');
    }
    const regionMappingStatus: RegionMappingStatus = dto.regionMappingStatus;
    const providerAdmCd = requiredString(dto.providerAdmCd, 'providerAdmCd');
    const regionCode = dto.regionCode === null ? null : parseMoisAdminDongCode(dto.regionCode);
    if (regionMappingStatus === 'MAPPED') {
      if (regionCode === null) {
        throw new ContractParseError('Mapped address result requires regionCode and providerAdmCd');
      }
    } else if (regionCode !== null) {
      throw new ContractParseError('Unmapped address result must not include regionCode');
    }
    return {
      roadAddress: requiredText(dto.roadAddress, 'roadAddress'),
      roadAddressBase: requiredText(dto.roadAddressBase, 'roadAddressBase'),
      roadAddressExtra: dto.roadAddressExtra === null ? null : requiredText(dto.roadAddressExtra, 'roadAddressExtra'),
      jibunAddress: requiredText(dto.jibunAddress, 'jibunAddress'),
      postalCode: requiredText(dto.postalCode, 'postalCode'),
      sidoName: requiredText(dto.sidoName, 'sidoName'),
      sigunguName: requiredText(dto.sigunguName, 'sigunguName'),
      emdName: requiredText(dto.emdName, 'emdName'),
      providerAdmCd,
      regionCode,
      regionMappingStatus,
      roadCode: dto.roadCode === null ? null : requiredText(dto.roadCode, 'roadCode'),
      buildingManagementNumber: dto.buildingManagementNumber === null ? null : requiredText(dto.buildingManagementNumber, 'buildingManagementNumber'),
    };
  });
  return {
    items,
    page: requiredInteger(response.page, 'page', 1),
    pageSize: (() => {
      const pageSize = requiredInteger(response.pageSize, 'pageSize', 1);
      if (pageSize > 100) throw new ContractParseError('Invalid pageSize');
      return pageSize;
    })(),
    totalCount: requiredInteger(response.totalCount, 'totalCount', 0),
  };
}

export function parseLegacyRegionCodes(value: unknown): string[] | undefined {
  if (value == null) return undefined;
  if (!Array.isArray(value) || value.length > 4000 || !value.every((code) => typeof code === 'string' && code.length > 0 && code.length <= 128)) {
    throw new ContractParseError('Invalid legacy coupon region_codes');
  }
  return [...value] as string[];
}

export function parseTargetRegionCodes(value: unknown): MoisAdminDongCode[] | undefined {
  if (value == null) return undefined;
  if (!Array.isArray(value) || value.length > 4000) throw new ContractParseError('Invalid coupon targetRegionCodes');
  const codes = value.map((code) => parseMoisAdminDongCode(code, 'coupon targetRegionCodes'));
  if (new Set(codes).size !== codes.length) throw new ContractParseError('Invalid coupon targetRegionCodes');
  return codes;
}
