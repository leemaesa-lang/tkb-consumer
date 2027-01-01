import {
  CHATS,
  EXPERIENCES,
  MARKET_ITEMS,
  MEETINGS,
} from '../data/mockData';
import type { Experience } from '../data/types';

/**
 * 소비자 쿠폰 API의 실제 공개 DTO.
 * 서버가 제공하지 않는 가격·매장·지역 정보를 임의 생성하지 않습니다.
 */
export type ConsumerCouponStatus = 'published' | 'claimed' | 'cancelled';

export interface ConsumerCoupon {
  id: number;
  title: string;
  status: ConsumerCouponStatus;
  createdAt: string;
}

export interface ConsumerClaim {
  id: number;
  couponId: number;
  status: 'claimed';
}

export interface ConsumerCancellation {
  id: number;
  status: 'cancelled';
}

export type CouponApiErrorCode =
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'CONFLICT'
  | 'SERVICE_UNAVAILABLE'
  | 'BAD_RESPONSE'
  | 'NETWORK_ERROR'
  | 'API_NOT_CONFIGURED';

export class CouponApiError extends Error {
  readonly status: number;
  readonly code: CouponApiErrorCode;
  readonly serverCode?: string;

  constructor(
    status: number,
    code: CouponApiErrorCode,
    message: string,
    serverCode?: string,
  ) {
    super(message);
    this.name = 'CouponApiError';
    this.status = status;
    this.code = code;
    this.serverCode = serverCode;
  }
}

export type AccessTokenProvider = () => string | null | Promise<string | null>;

export interface CouponService {
  listCoupons(): Promise<ConsumerCoupon[]>;
  getCoupon(id: string): Promise<ConsumerCoupon | undefined>;
  claimCoupon(couponId: number | string): Promise<ConsumerClaim>;
  cancelClaim(claimId: number | string): Promise<ConsumerCancellation>;
}

export interface HttpCouponServiceOptions {
  baseUrl?: string;
  getAccessToken?: AccessTokenProvider;
  fetchFn?: typeof fetch;
}

function configuredApiBaseUrl(): string {
  return import.meta.env?.VITE_API_BASE_URL?.trim() ?? '';
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
    ? value as Record<string, unknown>
    : null;
}

function positiveInteger(value: unknown): number | null {
  const number = typeof value === 'number' ? value : Number(value);
  return Number.isSafeInteger(number) && number > 0 ? number : null;
}

function normalizeStatus(value: unknown): ConsumerCouponStatus | null {
  if (typeof value !== 'string') return null;
  const status = value.trim().toLowerCase();
  return status === 'published' || status === 'claimed' || status === 'cancelled'
    ? status
    : null;
}

function couponDto(value: unknown): ConsumerCoupon | null {
  const row = asRecord(value);
  if (!row) return null;
  const id = positiveInteger(row.id);
  const status = normalizeStatus(row.status);
  if (id === null || typeof row.title !== 'string' || !row.title.trim()
      || status !== 'published' || typeof row.created_at !== 'string' || !row.created_at.trim()) {
    return null;
  }
  return { id, title: row.title.trim(), status, createdAt: row.created_at };
}

function errorCode(status: number): CouponApiErrorCode {
  switch (status) {
    case 401: return 'UNAUTHORIZED';
    case 403: return 'FORBIDDEN';
    case 404: return 'NOT_FOUND';
    case 409: return 'CONFLICT';
    case 503: return 'SERVICE_UNAVAILABLE';
    default: return 'BAD_RESPONSE';
  }
}

function numericPathId(value: number | string, label: string): number {
  const id = positiveInteger(value);
  if (id === null) throw new CouponApiError(400, 'BAD_RESPONSE', `${label}는 양의 정수여야 합니다.`);
  return id;
}

/** 실제 소비자 API 어댑터. 토큰이 없으면 네트워크 요청을 보내지 않습니다. */
export class HttpCouponService implements CouponService {
  private readonly baseUrl: string;
  private readonly getAccessToken: AccessTokenProvider;
  private readonly fetchFn: typeof fetch;

  constructor(options: HttpCouponServiceOptions = {}) {
    this.baseUrl = (options.baseUrl ?? configuredApiBaseUrl()).replace(/\/+$/, '');
    this.getAccessToken = options.getAccessToken ?? (async () => null);
    this.fetchFn = options.fetchFn ?? fetch;
  }

  async listCoupons(): Promise<ConsumerCoupon[]> {
    const payload = await this.request('/api/v1/coupons');
    const response = asRecord(payload);
    if (!response || !Array.isArray(response.coupons)) {
      throw new CouponApiError(502, 'BAD_RESPONSE', '쿠폰 목록 응답 형식이 올바르지 않습니다.');
    }
    const coupons = response.coupons.map(couponDto);
    if (coupons.some((coupon) => coupon === null)) {
      throw new CouponApiError(502, 'BAD_RESPONSE', '쿠폰 항목 응답 형식이 올바르지 않습니다.');
    }
    return coupons as ConsumerCoupon[];
  }

  async getCoupon(id: string): Promise<ConsumerCoupon | undefined> {
    const couponId = numericPathId(id, '쿠폰 ID');
    return (await this.listCoupons()).find((coupon) => coupon.id === couponId);
  }

  async claimCoupon(couponId: number | string): Promise<ConsumerClaim> {
    const id = numericPathId(couponId, '쿠폰 ID');
    const payload = asRecord(await this.request(`/api/v1/coupons/${id}/claims`, { method: 'POST' }));
    const claimId = positiveInteger(payload?.id);
    const returnedCouponId = positiveInteger(payload?.coupon_id);
    const status = normalizeStatus(payload?.status);
    if (!payload || claimId === null || returnedCouponId !== id || status !== 'claimed') {
      throw new CouponApiError(502, 'BAD_RESPONSE', '쿠폰 청구 응답 형식이 올바르지 않습니다.');
    }
    return { id: claimId, couponId: returnedCouponId, status };
  }

  async cancelClaim(claimId: number | string): Promise<ConsumerCancellation> {
    const id = numericPathId(claimId, '청구 ID');
    const payload = asRecord(await this.request(`/api/v1/claims/${id}/cancel`, { method: 'POST' }));
    if (!payload || payload.updated !== true) {
      throw new CouponApiError(502, 'BAD_RESPONSE', '청구 취소 응답 형식이 올바르지 않습니다.');
    }
    return { id, status: 'cancelled' };
  }

  private async request(path: string, init: { method?: 'GET' | 'POST' } = {}): Promise<unknown> {
    if (!this.baseUrl) {
      throw new CouponApiError(503, 'API_NOT_CONFIGURED', '소비자 API 주소가 설정되지 않았습니다.');
    }
    const token = await this.getAccessToken();
    if (typeof token !== 'string' || !token.trim()) {
      throw new CouponApiError(401, 'UNAUTHORIZED', '소비자 인증 토큰이 없어 요청을 보내지 않았습니다.');
    }

    let response: Response;
    try {
      response = await this.fetchFn(`${this.baseUrl}${path}`, {
        method: init.method ?? 'GET',
        headers: { Accept: 'application/json', Authorization: `Bearer ${token.trim()}` },
        credentials: 'omit',
      });
    } catch {
      throw new CouponApiError(0, 'NETWORK_ERROR', '네트워크에 연결할 수 없습니다.');
    }

    const text = await response.text();
    let body: unknown = null;
    if (text) {
      try { body = JSON.parse(text); } catch { body = null; }
    }
    if (!response.ok) {
      const record = asRecord(body);
      const serverMessage = typeof record?.message === 'string' ? record.message : '';
      const serverCode = typeof record?.code === 'string' ? record.code : undefined;
      const code = errorCode(response.status);
      throw new CouponApiError(response.status, code, serverMessage || `쿠폰 API 요청 실패 (${response.status})`, serverCode);
    }
    return body;
  }
}

let accessTokenProvider: AccessTokenProvider = async () => null;

/** 인증 모듈 연결 시 토큰 공급자를 명시적으로 주입합니다. */
export function configureCouponApiAccessTokenProvider(provider: AccessTokenProvider): void {
  accessTokenProvider = provider;
}

/** 기본 URL은 VITE_API_BASE_URL에서만 읽으며, 임의 운영·스테이징 호스트를 지정하지 않습니다. */
export const couponService: CouponService = new HttpCouponService({
  getAccessToken: () => accessTokenProvider(),
});

export interface ExperienceService {
  listExperiences(): Promise<Experience[]>;
}

export interface CommunityService {
  listMeetings(): Promise<typeof MEETINGS>;
  listMarketItems(): Promise<typeof MARKET_ITEMS>;
  listChats(): Promise<typeof CHATS>;
}

class MockExperienceService implements ExperienceService {
  async listExperiences() {
    return EXPERIENCES;
  }
}

class MockCommunityService implements CommunityService {
  async listMeetings() {
    return MEETINGS;
  }
  async listMarketItems() {
    return MARKET_ITEMS;
  }
  async listChats() {
    return CHATS;
  }
}

export const experienceService: ExperienceService = new MockExperienceService();
export const communityService: CommunityService = new MockCommunityService();
