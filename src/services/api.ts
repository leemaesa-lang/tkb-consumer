import type { ChatRoom, Coupon, CouponStatus, Experience, MarketItem, Meeting } from '../data/types';
import { parseLegacyRegionCodes, parseTargetRegionCodes, type PublicCouponDto } from './dto';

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
  id: string;
  status: 'cancelled';
}

export interface CouponService {
  listCoupons(): Promise<Coupon[]>;
  getCoupon(id: string): Promise<Coupon | undefined>;
  claimCoupon(id: string): Promise<ConsumerClaimDto>;
  cancelClaim(claimId: string): Promise<ConsumerCancelDto>;
}

export interface ExperienceService {
  listExperiences(): Promise<Experience[]>;
}

export interface CommunityService {
  listMeetings(): Promise<Meeting[]>;
  listMarketItems(): Promise<MarketItem[]>;
  listChats(): Promise<ChatRoom[]>;
}

export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly code?: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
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

async function requestJson(
  url: string,
  init: RequestInit,
): Promise<{ response: Response; body: unknown }> {
  const controller = new AbortController();
  const timeoutId = globalThis.setTimeout(() => controller.abort(), 12_000);
  try {
    const response = await fetch(url, {
      ...init,
      cache: 'no-store',
      credentials: 'omit',
      signal: controller.signal,
    });
    return { response, body: await parseBody(response) };
  } finally {
    globalThis.clearTimeout(timeoutId);
  }
}

async function getJson(url: string): Promise<{ response: Response; body: unknown }> {
  return requestJson(url, { method: 'GET', headers: { Accept: 'application/json' } });
}

function errorCode(body: unknown): string | undefined {
  if (body && typeof body === 'object' && 'error' in body && typeof (body as { error?: unknown }).error === 'string') {
    return (body as { error: string }).error;
  }
  return undefined;
}

let accessToken: string | null = null;
let accessTokenExpiresAt = 0;
const claimKeys = new Map<string, string>();
let guestSessionRequest: Promise<void> | null = null;

export const consumerAuth = {
  isAuthenticated(): boolean {
    if (!accessToken || Date.now() >= accessTokenExpiresAt) {
      this.clear();
      return false;
    }
    return true;
  },
  clear(): void {
    accessToken = null;
    accessTokenExpiresAt = 0;
  },
  async ensureGuestSession(): Promise<void> {
    if (this.isAuthenticated()) return;
    if (guestSessionRequest) return guestSessionRequest;
    guestSessionRequest = (async () => {
      const { response, body } = await requestJson('/api/v1/staging/consumer/guest-session', {
        method: 'POST',
        headers: { Accept: 'application/json' },
      });
      const dto = body as {
        access_token?: unknown;
        token_type?: unknown;
        expires_in?: unknown;
        store_public_id?: unknown;
      } | null;
      if (!response.ok) throw new ApiError('Staging guest session failed', response.status, errorCode(body));
      if (
        !dto || typeof dto.access_token !== 'string' || !dto.access_token || dto.token_type !== 'Bearer' ||
        typeof dto.expires_in !== 'number' || !Number.isSafeInteger(dto.expires_in) || dto.expires_in <= 0 ||
        dto.store_public_id !== 'stg-store-0001'
      ) {
        throw new ApiError('Invalid staging guest session response', response.status, 'invalid_response');
      }
      accessToken = dto.access_token;
      accessTokenExpiresAt = Date.now() + dto.expires_in * 1000;
    })().finally(() => {
      guestSessionRequest = null;
    });
    return guestSessionRequest;
  },
  async login(loginId: string, password: string): Promise<void> {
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

class PublicCouponService implements CouponService {
  async listCoupons(): Promise<Coupon[]> {
    const { response, body } = await getJson('/api/public/coupons');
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
    if (!consumerAuth.isAuthenticated() || !accessToken) throw new ApiError('Unauthorized', 401, 'unauthorized');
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
        Authorization: `Bearer ${accessToken}`,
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
    if (!/^[1-9][0-9]*$/.test(claimId)) {
      throw new ApiError('Unsupported claim ID', 400, 'invalid_claim_id');
    }
    if (!consumerAuth.isAuthenticated() || !accessToken) throw new ApiError('Unauthorized', 401, 'unauthorized');
    const { response, body } = await requestJson(`/api/v1/claims/${claimId}/cancel`, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        Authorization: `Bearer ${accessToken}`,
      },
      body: '{}',
    });
    if (response.status === 401) consumerAuth.clear();
    if (!response.ok) throw new ApiError('Coupon cancellation failed', response.status, errorCode(body));
    const dto = body as { id?: unknown; status?: unknown } | null;
    if (!dto || String(dto.id) !== claimId || dto.status !== 'cancelled') {
      throw new ApiError('Invalid cancellation response', response.status);
    }
    return { id: claimId, status: 'cancelled' };
  }
}

const unsupportedService = (name: string): ApiError => new ApiError(`${name} API is not implemented`, 501, 'not_implemented');

class UnsupportedExperienceService implements ExperienceService {
  async listExperiences(): Promise<Experience[]> {
    throw unsupportedService('Experience');
  }
}

class UnsupportedCommunityService implements CommunityService {
  async listMeetings(): Promise<Meeting[]> { throw unsupportedService('Community'); }
  async listMarketItems(): Promise<MarketItem[]> { throw unsupportedService('Community'); }
  async listChats(): Promise<ChatRoom[]> { throw unsupportedService('Community'); }
}

export const couponService: CouponService = new PublicCouponService();
export const experienceService: ExperienceService = new UnsupportedExperienceService();
export const communityService: CommunityService = new UnsupportedCommunityService();
