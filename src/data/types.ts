export type MainTab = 'home' | 'wallet' | 'experience' | 'community' | 'profile';
export type RegionId = 'sanbon' | 'sanbon1' | 'sanbon2';
export type CouponStatus = 'available' | 'owned' | 'ended';
export type SortKey = 'distance' | 'discount' | 'popular' | 'deadline' | 'jobs';

export interface Region {
  id: RegionId;
  label: string;
  detail: string;
}

export interface Category {
  id: string;
  label: string;
  emoji: string;
  subs: string[];
}

export interface Coupon {
  id: string;
  storeName: string;
  regionId: RegionId;
  regionLabel: string;
  categoryId: string;
  subCategory: string;
  benefit: string;
  originalPrice: number;
  salePrice: number;
  discountRate: number;
  distanceKm: number;
  rating: number;
  reviewCount: number;
  dday: number;
  popularity: number;
  status: CouponStatus;
  thumbEmoji: string;
  thumbBg: string;
  phone: string;
  address: string;
  description: string;
  notice: string;
  isJob?: boolean;
  jobPay?: string;
  jobTime?: string;
}

export interface WalletCoupon extends Coupon {
  expiresAt: string;
  pinVerified: boolean;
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
  dday: number;
  recruitCount: number;
  applicantCount: number;
  rating: number;
  reviewCount: number;
  thumbEmoji: string;
  thumbBg: string;
  channels: string[];
  description: string;
}

export interface NoticeItem {
  id: string;
  title: string;
  body: string;
  time: string;
  read: boolean;
  kind: 'coupon' | 'experience' | 'community' | 'system';
}

export interface Meeting {
  id: string;
  title: string;
  topic: string;
  regionLabel: string;
  memberCount: number;
  maxMembers: number;
  nextDate: string;
  place: string;
  emoji: string;
  joined: boolean;
}

export interface MarketItem {
  id: string;
  title: string;
  category: string;
  price: number;
  regionLabel: string;
  timeAgo: string;
  emoji: string;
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
  emoji: string;
}
