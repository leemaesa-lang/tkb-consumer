import type { Coupon, Experience, MarketItem, Meeting } from '../data/types';
import { ApiError } from './api-error';

const API_BASE_URL = (import.meta.env?.VITE_API_BASE_URL ?? '').trim().replace(/\/+$/, '');

type FeedData = Experience | Coupon | Meeting | MarketItem;

function record(value: unknown, label: string): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new ApiError(`Invalid ${label} record`, 502, 'invalid_response');
  return value as Record<string, unknown>;
}

function string(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value.trim() : fallback;
}

function number(value: unknown, fallback = 0): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

function regionCodes(value: unknown): string[] {
  const codes = Array.isArray(value) ? value : typeof value === 'string' ? value.split(',') : [];
  if (!codes.every((code) => typeof code === 'string' && /^[0-9]{10}$/.test(code)) || new Set(codes).size !== codes.length) {
    throw new ApiError('Invalid regional feed region_codes', 502, 'invalid_region_codes');
  }
  return codes as string[];
}

function queryForRegions(codes: readonly string[]): string {
  if (codes.length > 4000 || codes.some((code) => !/^[0-9]{10}$/.test(code)) || new Set(codes).size !== codes.length) {
    throw new ApiError('Invalid regional feed filter', 400, 'invalid_region_filter');
  }
  return codes.length ? `region_codes=${encodeURIComponent(codes.join(','))}` : '';
}

async function getList<T extends FeedData>(path: string, key: string, signal: AbortSignal | undefined, map: (value: unknown) => T): Promise<T[]> {
  const controller = new AbortController();
  const timeoutId = globalThis.setTimeout(() => controller.abort(), 12_000);
  const abort = () => controller.abort();
  if (signal?.aborted) abort(); else signal?.addEventListener('abort', abort, { once: true });
  try {
    const response = await fetch(`${API_BASE_URL}${path}`, {
      method: 'GET', cache: 'no-store', credentials: 'omit', signal: controller.signal,
      headers: { Accept: 'application/json' },
    });
    let body: unknown = null;
    try { body = await response.json(); } catch { /* invalid body is reported below */ }
    if (!response.ok) {
      const code = body && typeof body === 'object' && typeof (body as { error?: unknown }).error === 'string' ? (body as { error: string }).error : undefined;
      throw new ApiError(`${key} list failed`, response.status, code);
    }
    const rows = body && typeof body === 'object' ? (body as Record<string, unknown>)[key] : undefined;
    if (!Array.isArray(rows)) throw new ApiError(`Invalid ${key} list response`, response.status, 'invalid_response');
    return rows.map(map);
  } finally {
    globalThis.clearTimeout(timeoutId);
    signal?.removeEventListener('abort', abort);
  }
}

function labels(dto: Record<string, unknown>, codes: string[]): string {
  const value = dto.region_labels ?? dto.regionLabel;
  if (Array.isArray(value) && value.every((part) => typeof part === 'string')) return value.join(' · ');
  if (typeof value === 'string') return value;
  return codes.join(' · ');
}

function mapExperience(value: unknown): Experience {
  const dto = record(value, 'experience');
  const codes = regionCodes(dto.region_codes);
  if (dto.kind != null && dto.kind !== 'EXPERIENCE') throw new ApiError('Invalid experience kind', 502, 'invalid_response');
  const periodEnd = string(dto.periodEnd) || undefined;
  const end = periodEnd ? Date.parse(periodEnd) : NaN;
  return {
    id: String(dto.id ?? ''),
    storeName: string(dto.store_name),
    regionId: codes[0] ?? '',
    regionLabel: labels(dto, codes),
    regionCodes: codes,
    ...(string(dto.createdAt) ? { createdAt: string(dto.createdAt) } : {}),
    ...(string(dto.periodStart) ? { periodStart: string(dto.periodStart) } : {}),
    ...(periodEnd ? { periodEnd } : {}),
    categoryId: string(dto.categoryId),
    subCategory: string(dto.subCategory),
    title: string(dto.title),
    benefit: string(dto.benefit),
    ...(Number.isFinite(end) ? { dday: Math.max(0, Math.ceil((end - Date.now()) / 86_400_000)) } : {}),
    recruitCount: number(dto.goal), applicantCount: number(dto.quantity),
    rating: 0, reviewCount: 0, thumbBg: '#F3F4F6', channels: [], description: string(dto.description),
  };
}

function mapJob(value: unknown): Coupon {
  const dto = record(value, 'job campaign');
  const codes = regionCodes(dto.region_codes);
  if (dto.kind != null && dto.kind !== 'JOB') throw new ApiError('Invalid job campaign kind', 502, 'invalid_response');
  const status = string(dto.status).toLowerCase();
  const couponStatus = ['published', 'available', 'active'].includes(status) ? 'available' : ['ended', 'expired', 'closed'].includes(status) ? 'ended' : 'unavailable';
  const periodStart = string(dto.periodStart);
  const periodEnd = string(dto.periodEnd);
  const mediaUrl = string(dto.mediaUrl) || string(dto.image_url) || string(dto.imageUrl);
  const wage = typeof dto.hourlyWage === 'number' && Number.isFinite(dto.hourlyWage) ? String(dto.hourlyWage) : string(dto.hourlyWage);
  return {
    id: String(dto.id ?? ''), storeName: string(dto.store_name), title: string(dto.title), status: couponStatus,
    apiStatus: string(dto.status), isJob: true, benefit: string(dto.benefit), description: string(dto.description),
    regionCodes: codes, legacyRegionCodes: codes, regionLabel: labels(dto, codes),
    categoryId: string(dto.categoryId), subCategory: string(dto.subCategory),
    ...(wage ? { jobPay: wage } : {}),
    ...(periodStart || periodEnd ? { jobTime: [periodStart, periodEnd].filter(Boolean).join(' ~ ') } : {}),
    ...(mediaUrl ? { imageUrl: mediaUrl } : {}),
    ...(string(dto.thumbnailUrl) ? { thumbnailUrl: string(dto.thumbnailUrl) } : {}),
    ...(string(dto.createdAt) ? { createdAt: string(dto.createdAt) } : {}),
  };
}

function mapMeeting(value: unknown): Meeting {
  const dto = record(value, 'meeting');
  if ((typeof dto.id !== 'string' && typeof dto.id !== 'number') || typeof dto.memberCount !== 'number' || typeof dto.maxMembers !== 'number') {
    throw new ApiError('Invalid meeting record', 502, 'invalid_response');
  }
  const codes = regionCodes(dto.region_codes);
  const gender = dto.genderLimit;
  if (gender != null && !['전체', '남성', '여성'].includes(String(gender))) throw new ApiError('Invalid meeting gender', 502, 'invalid_response');
  const createdAt = string(dto.createdAt);
  const photos = dto.photos;
  if (photos != null && (!Array.isArray(photos) || !photos.every((photo) => typeof photo === 'string'))) throw new ApiError('Invalid meeting photos', 502, 'invalid_response');
  return {
    id: String(dto.id), title: string(dto.title), topic: string(dto.topic), regionCodes: codes, regionLabel: labels(dto, codes),
    memberCount: number(dto.memberCount), maxMembers: number(dto.maxMembers), host: dto.host === true,
    description: string(dto.description), nextDate: string(dto.nextDate), place: string(dto.place), distanceKm: 0,
    createdOrder: createdAt ? Date.parse(createdAt) || 0 : 0, joined: dto.joined === true,
    ...(gender ? { genderLimit: gender as Meeting['genderLimit'] } : {}),
    ...(typeof dto.partnerPlace === 'boolean' ? { partnerPlace: dto.partnerPlace } : {}),
    ...(string(dto.partnerStore) ? { partnerStore: string(dto.partnerStore) } : {}),
    ...(Array.isArray(photos) ? { photos: photos as string[] } : {}),
  };
}

function mapMarketItem(value: unknown): MarketItem {
  const dto = record(value, 'market item');
  if ((typeof dto.id !== 'string' && typeof dto.id !== 'number') || typeof dto.price !== 'number' || !Number.isFinite(dto.price)) {
    throw new ApiError('Invalid market item record', 502, 'invalid_response');
  }
  const codes = regionCodes(dto.region_codes);
  const statusMap: Record<string, MarketItem['status']> = { 판매중: '판매중', 예약중: '예약중', 판매완료: '판매완료', available: '판매중', reserved: '예약중', sold: '판매완료' };
  if (typeof dto.status !== 'string' || !statusMap[dto.status]) throw new ApiError('Invalid market item status', 502, 'invalid_response');
  const photos = dto.photos ?? [];
  if (!Array.isArray(photos) || !photos.every((photo) => typeof photo === 'string')) throw new ApiError('Invalid market item photos', 502, 'invalid_response');
  const createdAt = string(dto.createdAt);
  return {
    id: String(dto.id), title: string(dto.title), category: string(dto.category), price: dto.price, free: dto.price === 0,
    photos: photos as string[], regionCodes: codes, regionLabel: labels(dto, codes),
    ...(createdAt ? { createdAt, timeAgo: createdAt } : { timeAgo: '' }), bg: '#F3F4F6',
    status: statusMap[dto.status], description: string(dto.description), seller: string(dto.seller), mine: dto.mine === true,
  };
}

export const regionalFeedApi = {
  listExperiences(codes: readonly string[], signal?: AbortSignal) {
    const query = queryForRegions(codes);
    return getList(`/api/public/campaigns?kind=EXPERIENCE${query ? `&${query}` : ''}`, 'campaigns', signal, mapExperience);
  },
  listJobs(codes: readonly string[], signal?: AbortSignal) {
    const query = queryForRegions(codes);
    return getList(`/api/public/campaigns?kind=JOB${query ? `&${query}` : ''}`, 'campaigns', signal, mapJob);
  },
  listMeetings(codes: readonly string[], signal?: AbortSignal) {
    const query = queryForRegions(codes);
    return getList(`/api/public/meetings${query ? `?${query}` : ''}`, 'meetings', signal, mapMeeting);
  },
  listMarketItems(codes: readonly string[], signal?: AbortSignal) {
    const query = queryForRegions(codes);
    return getList(`/api/public/market-items${query ? `?${query}` : ''}`, 'items', signal, mapMarketItem);
  },
};
