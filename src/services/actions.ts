import { appStore } from './store';
import type { Coupon, MarketItem, Meeting, Region, SortKey } from '../data/types';
import type { WalletHistoryKind } from './store';

/**
 * 화면이 데이터를 읽고 쓰는 유일한 통로.
 * 지금은 안전 플래그 기반 목업 스토어로 동작하고,
 * 실제 API 연결 시 이 함수들만 서버 호출로 갈아끼우면 화면 코드는 그대로 둔다.
 */
export const USE_MOCK_API = true;

export const regionActions = {
  setRegion(region: Region) {
    appStore.setRegion(region);
  },
};

export const filterActions = {
  setCategory(categoryId: string) {
    appStore.setCategory(categoryId);
  },
  setSubCategory(subCategory: string | null) {
    appStore.setSubCategory(subCategory);
  },
  setSort(sort: SortKey) {
    appStore.setSort(sort);
  },
};

export const searchActions = {
  setInput(value: string) {
    appStore.setSearchInput(value);
  },
  submit(keyword: string) {
    appStore.submitSearch(keyword);
  },
  clear() {
    appStore.clearSearch();
  },
  clearRecent() {
    appStore.clearRecentKeywords();
  },
};

export const noticeActions = {
  markAllRead() {
    appStore.markAllNoticesRead();
  },
};

export const couponActions = {
  toggleLike(id: string) {
    appStore.toggleLike(id);
  },
  claim(coupon: Coupon) {
    appStore.claimCoupon(coupon);
  },
  cancelOwned(id: string, kind: WalletHistoryKind = '반환') {
    appStore.cancelWalletCoupon(id, kind);
  },
  completeOwned(id: string) {
    appStore.completeWalletCoupon(id);
  },
  verifyPin(id: string) {
    appStore.verifyPin(id);
  },
  reserve(id: string, label: string) {
    appStore.setStateReserved(id, label);
  },
  cancelReservation(id: string) {
    appStore.cancelReservation(id);
  },
  applyJob(id: string) {
    appStore.applyJob(id);
  },
  cancelJob(id: string) {
    appStore.cancelJob(id);
  },
};

export const experienceActions = {
  apply(id: string) {
    appStore.applyExperience(id);
  },
  cancel(id: string) {
    appStore.cancelExperience(id);
  },
};

export const communityActions = {
  toggleJoin(id: string) {
    appStore.toggleJoinMeeting(id);
  },
  createMeeting(meeting: Meeting) {
    appStore.addMeeting(meeting);
  },
  createMarketItem(item: MarketItem) {
    appStore.addMarketItem(item);
  },
  sendChat(text: string) {
    appStore.appendChatMessage(text);
  },
  receiveChat(text: string) {
    appStore.appendChatReply(text);
  },
};

export const profileActions = {
  setNickname(nickname: string) {
    appStore.setNickname(nickname);
  },
  toggleFavoriteRegion(label: string): boolean {
    return appStore.toggleFavoriteRegion(label);
  },
  setAlarmSettings(patch: Partial<{ coupon: boolean; experience: boolean; community: boolean; marketing: boolean }>) {
    appStore.setAlarmSettings(patch);
  },
};
