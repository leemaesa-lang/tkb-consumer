import {
  CHATS,
  COUPONS,
  EXPERIENCES,
  MARKET_ITEMS,
  MEETINGS,
} from '../data/mockData';
import type { Coupon, Experience } from '../data/types';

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
