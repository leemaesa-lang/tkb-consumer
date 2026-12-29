import {
  CHATS,
  COUPONS,
  EXPERIENCES,
  MARKET_ITEMS,
  MEETINGS,
} from '../data/mockData';
import type { Coupon, Experience } from '../data/types';

/**
 * 쿠폰 노출 반영 정책 (당김 새로고침·발행 반영 공통 기준)
 * - 로컬 메모리 스토어: 즉시 반영 (발급·반환·등록이 화면에 바로 나타난다)
 * - 향후 서버 연동 시: 발행 후 소비자 노출 목표는 3~5초 이내로 맞춘다.
 *   (캐시 무효화 또는 짧은 폴링 간격으로 같은 인터페이스를 유지한다)
 */
export const COUPON_EXPOSURE_POLICY = {
  localImmediate: true,
  serverTargetMinSeconds: 3,
  serverTargetMaxSeconds: 5,
} as const;

export interface CouponService {
  listCoupons(): Promise<Coupon[]>;
  getCoupon(id: string): Promise<Coupon | undefined>;
}

export interface ExperienceService {
  listExperiences(): Promise<Experience[]>;
}

export interface CommunityService {
  listMeetings(): Promise<typeof MEETINGS>;
  listMarketItems(): Promise<typeof MARKET_ITEMS>;
  listChats(): Promise<typeof CHATS>;
}

class MockCouponService implements CouponService {
  async listCoupons() {
    return COUPONS;
  }
  async getCoupon(id: string) {
    return COUPONS.find((c) => c.id === id);
  }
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

export const couponService: CouponService = new MockCouponService();
export const experienceService: ExperienceService = new MockExperienceService();
export const communityService: CommunityService = new MockCommunityService();
