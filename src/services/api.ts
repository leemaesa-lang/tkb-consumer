import type { ChatRoom, Coupon, CouponStatus, Experience, MarketItem, Meeting } from '../data/types';
import { parseLegacyRegionCodes, parseTargetRegionCodes, type PublicCouponDto } from './dto';
import { ApiError } from './api-error';
import { regionalFeedApi } from './regional-feed-api';
export { ApiError } from './api-error';
import { isInternalVariant, isStagingVariant } from './app-variant';

export const COUPON_EXPOSURE_POLICY = {
  localImmediate: false,
  serverTargetMinSeconds: 3,
  serverTargetMaxSeconds: 5,
} as const;

export interface ConsumerClaimDto {
  id: string;
  coupon_id: string;
  status: 'claimed';
}

export interface ConsumerCancelDto {
  updated: true;
}

export interface ConsumerProfile {
  nickname: string;
  favoriteRegions: string[];
  profilePhotoId: string | null;
}

const PROFILE_PHOTO_MAX_BYTES = 5 * 1024 * 1024;
const PROFILE_PHOTO_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

export interface CouponService {
  listCoupons(regionCodes?: readonly string[], signal?: AbortSignal): Promise<Coupon[]>;
  getCoupon(id: string): Promise<Coupon | undefined>;
  claimCoupon(id: string): Promise<ConsumerClaimDto>;
  cancelClaim(claimId: string): Promise<ConsumerCancelDto>;
}

export function supportsClaimCancellationId(claimId: string): boolean {
  return /^(?:[1-9][0-9]*|[0-9a-fA-F]{8}-(?:[0-9a-fA-F]{4}-){3}[0-9a-fA-F]{12})$/.test(claimId);
}

export interface ExperienceService {
  listExperiences(regionCodes?: readonly string[], signal?: AbortSignal): Promise<Experience[]>;
  listJobs(regionCodes?: readonly string[], signal?: AbortSignal): Promise<Coupon[]>;
}

export interface CommunityService {
  listMeetings(regionCodes?: readonly string[], signal?: AbortSignal): Promise<Meeting[]>;
  listMarketItems(regionCodes?: readonly string[], signal?: AbortSignal): Promise<MarketItem[]>;
  listChats(): Promise<ChatRoom[]>;
}

function mapStatus(value: string): CouponStatus {
  const status = value.toLowerCase();
  if (status === 'published' || status === 'available' || status === 'active') return 'available';
  if (status === 'ended' || status === 'expired' || status === 'closed') return 'ended';
  return 'unavailable';
}

function mapPublicCoupon(value: unknown): Coupon {
  if (!value || typeof value !== 'object') throw new Error('Invalid coupon record');
  const dto = value as Partial<PublicCouponDto>;
  if ((typeof dto.id !== 'string' && typeof dto.id !== 'number') || typeof dto.title !== 'string' || typeof dto.status !== 'string') {
    throw new Error('Invalid coupon record');
  }
  const legacyRegionCodes = parseLegacyRegionCodes(dto.region_codes);
  const targetRegionCodes = parseTargetRegionCodes(dto.targetRegionCodes);
  if (dto.categoryCode != null && (typeof dto.categoryCode !== 'string' || !dto.categoryCode)) {
    throw new Error('Invalid coupon categoryCode');
  }
  if (dto.subcategoryCode != null && (typeof dto.subcategoryCode !== 'string' || !dto.subcategoryCode)) {
    throw new Error('Invalid coupon subcategoryCode');
  }
  return {
    id: String(dto.id),
    title: dto.title,
    status: mapStatus(dto.status),
    apiStatus: dto.status,
    ...(typeof dto.store_name === 'string' && dto.store_name ? { storeName: dto.store_name } : {}),
    ...(typeof dto.address === 'string' && dto.address.trim() ? { address: dto.address.trim() } : {}),
    ...(typeof dto.category_id === 'string' && dto.category_id ? { categoryId: dto.category_id } : {}),
    ...(typeof dto.sub_category === 'string' && dto.sub_category ? { subCategory: dto.sub_category } : {}),
    ...(typeof dto.image_url === 'string' && dto.image_url ? { imageUrl: dto.image_url } : {}),
    ...(typeof dto.thumbnail_url === 'string' && dto.thumbnail_url ? { thumbnailUrl: dto.thumbnail_url } : {}),
    ...(typeof dto.video_url === 'string' && dto.video_url ? { videoUrl: dto.video_url } : {}),
    ...(legacyRegionCodes !== undefined ? { legacyRegionCodes } : {}),
    ...(targetRegionCodes !== undefined ? { targetRegionCodes } : {}),
    ...(typeof dto.categoryCode === 'string' ? { categoryCode: dto.categoryCode } : {}),
    ...(typeof dto.subcategoryCode === 'string' ? { subcategoryCode: dto.subcategoryCode } : {}),
    ...(dto.discount_type !== undefined ? { discountType: dto.discount_type } : {}),
    ...(dto.discount_value !== undefined ? { discountValue: dto.discount_value } : {}),
    ...(dto.expires_at !== undefined ? { expiresAt: dto.expires_at } : {}),
    ...(dto.issued_count !== undefined ? { issuedCount: dto.issued_count } : {}),
    ...(dto.claimed_count !== undefined ? { claimedCount: dto.claimed_count } : {}),
    ...(dto.rules !== undefined ? { rules: dto.rules } : {}),
  };
}

async function parseBody(response: Response): Promise<unknown> {
  if (response.status === 204) return null;
  try {
    return await response.json();
  } catch {
    return null;
  }
}

const API_BASE_URL = (import.meta.env?.VITE_API_BASE_URL ?? '').trim().replace(/\/+$/, '');

async function requestResponse(
  url: string,
  init: RequestInit,
  externalSignal?: AbortSignal,
): Promise<Response> {
  const controller = new AbortController();
  const timeoutId = globalThis.setTimeout(() => controller.abort(), 12_000);
  const abortFromCaller = () => controller.abort();
  if (externalSignal?.aborted) abortFromCaller();
  else externalSignal?.addEventListener('abort', abortFromCaller, { once: true });
  try {
    return await fetch(`${API_BASE_URL}${url}`, {
      ...init,
      cache: 'no-store',
      credentials: 'omit',
      signal: controller.signal,
    });
  } finally {
    globalThis.clearTimeout(timeoutId);
    externalSignal?.removeEventListener('abort', abortFromCaller);
  }
}

async function requestJson(
  url: string,
  init: RequestInit,
  externalSignal?: AbortSignal,
): Promise<{ response: Response; body: unknown }> {
  const response = await requestResponse(url, init, externalSignal);
  return { response, body: await parseBody(response) };
}

async function getJson(url: string, signal?: AbortSignal): Promise<{ response: Response; body: unknown }> {
  return requestJson(url, { method: 'GET', headers: { Accept: 'application/json' } }, signal);
}

function errorCode(body: unknown): string | undefined {
  if (body && typeof body === 'object' && 'error' in body) {
    const error = (body as { error?: unknown }).error;
    if (typeof error === 'string') return error;
    if (error && typeof error === 'object' && 'code' in error && typeof (error as { code?: unknown }).code === 'string') {
      return (error as { code: string }).code;
    }
  }
  return undefined;
}

let accessToken: string | null = null;
let accessTokenExpiresAt = 0;
const claimKeys = new Map<string, string>();
export const consumerAuth = {
  isAuthenticated(): boolean {
    if (accessToken && Date.now() >= accessTokenExpiresAt) this.clear();
    return Boolean(accessToken) || isInternalVariant();
  },
  clear(): void {
    accessToken = null;
    accessTokenExpiresAt = 0;
  },
  async login(loginId: string, password: string): Promise<void> {
    if (isInternalVariant() || isStagingVariant()) throw new ApiError('Credential login is disabled in test mode', 403, 'login_disabled');
    const { response, body } = await requestJson('/api/v1/auth/login', {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        // Backend's current loopback-only contract marker; this header does not itself provide TLS.
        'X-Forwarded-Proto': 'https',
      },
      body: JSON.stringify({ login_id: loginId, password }),
    });
    const dto = body as { access_token?: unknown; token_type?: unknown; expires_in?: unknown } | null;
    if (!response.ok) throw new ApiError('Login failed', response.status, errorCode(body));
    if (!dto || typeof dto.access_token !== 'string' || dto.token_type !== 'Bearer' || typeof dto.expires_in !== 'number') {
      throw new ApiError('Invalid login response', response.status);
    }
    accessToken = dto.access_token;
    accessTokenExpiresAt = Date.now() + Math.max(0, dto.expires_in) * 1000;
  },
};

function requireConsumerAuthorization(): Headers {
  if (!consumerAuth.isAuthenticated() || !accessToken) {
    throw new ApiError('Unauthorized', 401, 'unauthorized');
  }
  return new Headers({ Authorization: `Bearer ${accessToken}` });
}

function mapConsumerProfile(body: unknown): ConsumerProfile {
  if (!body || typeof body !== 'object' || !('profile' in body)) {
    throw new ApiError('Invalid profile response', 200);
  }
  const profile = (body as { profile?: unknown }).profile;
  if (!profile || typeof profile !== 'object') throw new ApiError('Invalid profile response', 200);
  const dto = profile as { nickname?: unknown; favoriteRegions?: unknown; profilePhotoId?: unknown };
  if (typeof dto.nickname !== 'string' || !Array.isArray(dto.favoriteRegions)
    || !dto.favoriteRegions.every((region) => typeof region === 'string')
    || (dto.profilePhotoId !== null && typeof dto.profilePhotoId !== 'string')) {
    throw new ApiError('Invalid profile response', 200);
  }
  return {
    nickname: dto.nickname,
    favoriteRegions: [...dto.favoriteRegions],
    profilePhotoId: dto.profilePhotoId,
  };
}

function validateProfileInput(profile: Pick<ConsumerProfile, 'nickname' | 'favoriteRegions'>): void {
  const nickname = profile?.nickname;
  const regions = profile?.favoriteRegions;
  const length = typeof nickname === 'string' ? Array.from(nickname.trim()).length : 0;
  if (length < 2 || length > 20 || !Array.isArray(regions) || regions.length > 5
    || !regions.every((region) => typeof region === 'string' && region.trim().length > 0)
    || new Set(regions).size !== regions.length) {
    throw new ApiError('Invalid profile input', 400, 'invalid_profile');
  }
}

class ConsumerProfileService {
  async getProfile(): Promise<ConsumerProfile> {
    const headers = requireConsumerAuthorization();
    headers.set('Accept', 'application/json');
    const { response, body } = await requestJson('/api/v1/me/profile', { method: 'GET', headers });
    if (response.status === 401) consumerAuth.clear();
    if (!response.ok) throw new ApiError('Profile load failed', response.status, errorCode(body));
    return mapConsumerProfile(body);
  }

  async updateProfile(profile: Pick<ConsumerProfile, 'nickname' | 'favoriteRegions'>): Promise<void> {
    validateProfileInput(profile);
    const headers = requireConsumerAuthorization();
    headers.set('Accept', 'application/json');
    headers.set('Content-Type', 'application/json');
    const { response, body } = await requestJson('/api/v1/me/profile', {
      method: 'PUT',
      headers,
      body: JSON.stringify({ nickname: profile.nickname.trim(), favoriteRegions: [...profile.favoriteRegions] }),
    });
    if (response.status === 401) consumerAuth.clear();
    if (!response.ok) throw new ApiError('Profile save failed', response.status, errorCode(body));
  }

  async uploadProfilePhoto(image: Blob): Promise<string> {
    if (!(image instanceof Blob) || image.size > PROFILE_PHOTO_MAX_BYTES || !PROFILE_PHOTO_TYPES.has(image.type.toLowerCase())) {
      throw new ApiError('Invalid profile photo', 400, 'invalid_profile_photo');
    }
    const headers = requireConsumerAuthorization();
    headers.set('Accept', 'application/json');
    headers.set('Content-Type', image.type.toLowerCase());
    const { response, body } = await requestJson('/api/v1/me/profile/photo', {
      method: 'PUT',
      headers,
      body: image,
    });
    if (response.status === 401) consumerAuth.clear();
    if (!response.ok) throw new ApiError('Profile photo upload failed', response.status, errorCode(body));
    const profilePhotoId = body && typeof body === 'object' ? (body as { profilePhotoId?: unknown }).profilePhotoId : undefined;
    if (typeof profilePhotoId !== 'string' || profilePhotoId.length === 0) {
      throw new ApiError('Invalid profile photo response', response.status);
    }
    return profilePhotoId;
  }

  async deleteProfilePhoto(): Promise<void> {
    const headers = requireConsumerAuthorization();
    headers.set('Accept', 'application/json');
    const { response, body } = await requestJson('/api/v1/me/profile/photo', { method: 'DELETE', headers });
    if (response.status === 401) consumerAuth.clear();
    if (!response.ok) throw new ApiError('Profile photo deletion failed', response.status, errorCode(body));
    if (!body || typeof body !== 'object' || (body as { deleted?: unknown }).deleted !== true) {
      throw new ApiError('Invalid profile photo deletion response', response.status);
    }
  }

  async getProfilePhoto(): Promise<Blob> {
    const headers = requireConsumerAuthorization();
    headers.set('Accept', 'image/jpeg, image/png, image/webp');
    const response = await requestResponse('/api/v1/me/profile/photo', { method: 'GET', headers });
    if (response.status === 401) consumerAuth.clear();
    if (!response.ok) {
      const body = await parseBody(response);
      throw new ApiError('Profile photo load failed', response.status, errorCode(body));
    }
    const contentType = response.headers.get('Content-Type')?.split(';', 1)[0].trim().toLowerCase() ?? '';
    if (!PROFILE_PHOTO_TYPES.has(contentType)) throw new ApiError('Invalid profile photo content type', response.status);
    return response.blob();
  }
}

export const profileService = new ConsumerProfileService();

class PublicCouponService implements CouponService {
  async listCoupons(regionCodes?: readonly string[], signal?: AbortSignal): Promise<Coupon[]> {
    const query = new URLSearchParams();
    if (regionCodes?.length) {
      if (regionCodes.length > 4000 || regionCodes.some((code) => !/^[0-9]{10}$/.test(code)) || new Set(regionCodes).size !== regionCodes.length) {
        throw new ApiError('Invalid coupon region filter', 400, 'invalid_region_filter');
      }
      query.set('region_codes', regionCodes.join(','));
    }
    const queryString = query.toString();
    const { response, body } = await getJson(`/api/public/coupons${queryString ? `?${queryString}` : ''}`, signal);
    if (!response.ok) throw new ApiError('Public coupon list failed', response.status, errorCode(body));
    if (!body || typeof body !== 'object' || !Array.isArray((body as { coupons?: unknown }).coupons)) {
      throw new ApiError('Invalid public coupon list response', response.status);
    }
    return (body as { coupons: unknown[] }).coupons.map(mapPublicCoupon);
  }

  async getCoupon(id: string): Promise<Coupon | undefined> {
    const { response, body } = await getJson(`/api/public/coupons/${encodeURIComponent(id)}`);
    if (response.status === 404) return undefined;
    if (!response.ok) throw new ApiError('Public coupon detail failed', response.status, errorCode(body));
    if (!body || typeof body !== 'object' || !('coupon' in body)) {
      throw new ApiError('Invalid public coupon detail response', response.status);
    }
    return mapPublicCoupon((body as { coupon: unknown }).coupon);
  }

  async claimCoupon(id: string): Promise<ConsumerClaimDto> {
    if (!isInternalVariant() && !isStagingVariant() && (!consumerAuth.isAuthenticated() || !accessToken)) {
      throw new ApiError('Unauthorized', 401, 'unauthorized');
    }
    let idempotencyKey = claimKeys.get(id);
    if (!idempotencyKey) {
      if (!globalThis.crypto?.randomUUID) throw new Error('Secure UUID generation is unavailable');
      idempotencyKey = globalThis.crypto.randomUUID();
      claimKeys.set(id, idempotencyKey);
    }
    const { response, body } = await requestJson(`/api/v1/coupons/${encodeURIComponent(id)}/claims`, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        ...(accessToken && Date.now() < accessTokenExpiresAt ? { Authorization: `Bearer ${accessToken}` } : {}),
        'Idempotency-Key': idempotencyKey,
      },
      body: '{}',
    });
    if (response.status === 401) consumerAuth.clear();
    if (!response.ok) throw new ApiError('Coupon claim failed', response.status, errorCode(body));
    const dto = body as { id?: unknown; coupon_id?: unknown; status?: unknown } | null;
    const claimId = dto && (typeof dto.id === 'string' || (typeof dto.id === 'number' && Number.isSafeInteger(dto.id)))
      ? String(dto.id)
      : '';
    if (!dto || !claimId || typeof dto.coupon_id !== 'string' || dto.status !== 'claimed') {
      throw new ApiError('Invalid claim response', response.status);
    }
    claimKeys.delete(id);
    return { id: claimId, coupon_id: dto.coupon_id, status: 'claimed' };
  }

  async cancelClaim(claimId: string): Promise<ConsumerCancelDto> {
    if (!supportsClaimCancellationId(claimId)) {
      throw new ApiError('Unsupported claim ID', 400, 'invalid_claim_id');
    }
    if (!isInternalVariant() && !isStagingVariant() && (!consumerAuth.isAuthenticated() || !accessToken)) {
      throw new ApiError('Unauthorized', 401, 'unauthorized');
    }
    const { response, body } = await requestJson(`/api/v1/claims/${claimId}/cancel`, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        ...(accessToken && Date.now() < accessTokenExpiresAt ? { Authorization: `Bearer ${accessToken}` } : {}),
      },
    });
    if (response.status === 401) consumerAuth.clear();
    if (!response.ok) throw new ApiError('Coupon cancellation failed', response.status, errorCode(body));
    const dto = body as { updated?: unknown } | null;
    if (!dto || dto.updated !== true) {
      throw new ApiError('Invalid cancellation response', response.status);
    }
    return { updated: true };
  }
}

const unsupportedService = (name: string): ApiError => new ApiError(`${name} API is not implemented`, 501, 'not_implemented');

class PublicExperienceService implements ExperienceService {
  listExperiences(regionCodes: readonly string[] = [], signal?: AbortSignal): Promise<Experience[]> {
    return regionalFeedApi.listExperiences(regionCodes, signal);
  }
  listJobs(regionCodes: readonly string[] = [], signal?: AbortSignal): Promise<Coupon[]> {
    return regionalFeedApi.listJobs(regionCodes, signal);
  }
}

class PublicCommunityService implements CommunityService {
  listMeetings(regionCodes: readonly string[] = [], signal?: AbortSignal): Promise<Meeting[]> {
    return regionalFeedApi.listMeetings(regionCodes, signal);
  }
  listMarketItems(regionCodes: readonly string[] = [], signal?: AbortSignal): Promise<MarketItem[]> {
    return regionalFeedApi.listMarketItems(regionCodes, signal);
  }
  async listChats(): Promise<ChatRoom[]> { throw unsupportedService('Community chat'); }
}

export const couponService: CouponService = new PublicCouponService();
export const experienceService: ExperienceService = new PublicExperienceService();
export const communityService: CommunityService = new PublicCommunityService();
