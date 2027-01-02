export type MainTab = 'home' | 'wallet' | 'experience' | 'community' | 'profile';
export type RegionId = string;
/** Canonical 10-digit MOIS administrative-dong code from KIKcd_H.20270101. */
export type MoisAdminDongCode = string & { readonly __moisAdminDongCode: unique symbol };
/** @deprecated Use MoisAdminDongCode; retained for source compatibility only. */
export type TkbRegion10 = MoisAdminDongCode;
export type CouponStatus = 'available' | 'owned' | 'ended' | 'unavailable';
export type SortKey = 'distance' | 'discount' | 'popular' | 'deadline' | 'jobs';

export interface Region {
  id: RegionId;
  label: string;
  detail: string;
  /** MOIS 행정동 정본 10자리 코드 */
  code: string;
  /** 시·도 이름 */
  sido: string;
  /** 시·군·구 이름 */
  sigungu: string;
  /** 동 이름 */
  dong: string;
  /** Canonical catalog hierarchy level. */
  level?: number;
  /** Canonical parent region from GET /api/v1/regions. */
  parentRegionCode?: string | null;
  /** 동네 중심 좌표(거리 근사·폴백 판정용) */
  lat?: number;
  lng?: number;
  /** 내장 행정동 경계 다각형 [위도, 경도][] 목록 */
  boundary?: Array<Array<[number, number]>>;
}

/** 탐색 지역 선택: 같은 구 최대 3동 또는 구 전체. 비어 있으면 선택 없음. */
export interface RegionSelection {
  regionIds: RegionId[];
  wholeGu: boolean;
}

export interface Category {
  id: string;
  label: string;
  subs: string[];
}

export interface Coupon {
  id: string;
  title?: string;
  apiStatus?: string;
  storeName?: string;
  discountType?: string | null;
  discountValue?: string | number | null;
  expiresAt?: string | null;
  issuedCount?: number | null;
  claimedCount?: number | null;
  rules?: unknown;
  regionId?: RegionId;
  regionLabel?: string;
  /** Canonical MOIS_ADMIN_DONG targeting codes, distinct from legacy provider region_codes. */
  targetRegionCodes?: MoisAdminDongCode[];
  /** Preserved legacy public-coupon region_codes; never used for canonical filtering. */
  legacyRegionCodes?: string[];
  /** 지역 피드의 공개 region_codes 원본. 쿠폰 정본 타깃 매칭에는 사용하지 않는다. */
  regionCodes?: string[];
  periodStart?: string;
  periodEnd?: string;
  createdAt?: string;
  goal?: number | null;
  quantity?: number | null;
  hourlyWage?: number | string | null;
  alwaysHiring?: boolean;
  mediaType?: string | null;
  mediaUrl?: string | null;
  categoryCode?: string;
  subcategoryCode?: string;
  categoryId?: string;
  subCategory?: string;
  benefit?: string;
  originalPrice?: number;
  salePrice?: number;
  discountRate?: number;
  distanceKm?: number;
  rating?: number;
  reviewCount?: number;
  usageStartDate?: string;
  usageEndDate?: string;
  popularity?: number;
  status: CouponStatus;
  thumbBg?: string;
  imageUrl?: string;
  thumbnailUrl?: string;
  videoUrl?: string;
  phone?: string;
  address?: string;
  description?: string;
  notice?: string;
  isJob?: boolean;
  jobPay?: string;
  jobTime?: string;
  stock?: number;
  closedWeekdays?: number[];
  openTime?: string;
  closeTime?: string;
}

export interface WalletCoupon extends Coupon {
  /** Server-issued public claim ID; the wallet GET API is not implemented yet. */
  claimId: string;
  pinVerified?: boolean;
}

export interface Experience {
  id: string;
  storeName: string;
  regionId: RegionId;
  regionLabel: string;
  categoryId: string;
  subCategory: string;
  title: string;
  benefit: string;
  dday?: number;
  recruitCount: number;
  applicantCount: number;
  rating: number;
  reviewCount: number;
  thumbBg: string;
  channels: string[];
  description: string;
  regionCodes?: string[];
  periodStart?: string;
  periodEnd?: string;
  createdAt?: string;
}

export interface NoticeItem {
  id: string;
  title: string;
  body: string;
  time: string;
  read: boolean;
  kind: 'coupon' | 'experience' | 'community' | 'system';
}

export interface MeetingEvent {
  id: string;
  meetingId: string;
  title: string;
  date: string;
  time: string;
  place: string;
  capacity: number;
  attendeeCount: number;
  attending: boolean;
}

export interface ChatMessage {
  id: string;
  roomId: string;
  from: 'me' | 'other';
  text: string;
  kind: '글' | '사진' | '일정';
  photoLabel?: string;
  photoUrl?: string;
  scheduleTitle?: string;
  scheduleWhen?: string;
  schedulePlace?: string;
  scheduleCapacity?: number;
  scheduleEventId?: string;
}

export type ChatReturn =
  | { kind: '목록' }
  | { kind: '모임상세'; meetingId: string }
  | { kind: '쿠폰함'; tab: string }
  | { kind: '장터목록' };

export interface Meeting {
  id: string;
  regionCodes?: string[];
  title: string;
  topic: string;
  regionLabel: string;
  memberCount: number;
  maxMembers: number;
  host?: boolean;
  description?: string;
  nextDate: string;
  place: string;
  distanceKm: number;
  createdOrder: number;
  joined: boolean;
  genderLimit?: '전체' | '남성' | '여성';
  partnerPlace?: boolean;
  partnerStore?: string;
  photos?: string[];
  videoUrl?: string;
  videoSeconds?: number;
}

export interface MarketItem {
  id: string;
  regionCodes?: string[];
  createdAt?: string;
  photos?: string[];
  likeCount?: number;
  chatCount?: number;
  mine?: boolean;
  free?: boolean;
  title: string;
  category: string;
  price: number;
  regionLabel: string;
  timeAgo: string;
  bg: string;
  status: '판매중' | '예약중' | '판매완료';
  description: string;
  seller: string;
}

export interface ChatRoom {
  id: string;
  type: '모임' | '중고거래' | '완료';
  title: string;
  lastMessage: string;
  time: string;
  unread: number;
  meetingId?: string;
  itemId?: string;
  couponId?: string;
  experienceId?: string;
  blocked?: boolean;
  seller?: boolean;
}
