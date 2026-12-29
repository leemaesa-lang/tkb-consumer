import { appStore } from './store';
import { promptInstall } from './installPrompt';
import type { ChatReturn, Coupon, Experience, MarketItem, Meeting, MeetingEvent, Region, RegionId, RegionSelection, SortKey } from '../data/types';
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

  setRegionSelection(selection: RegionSelection) {
    appStore.setRegionSelection(selection);
  },

  setCommunityRegionSelection(selection: RegionSelection) {
    appStore.setCommunityRegionSelection(selection);
  },

  setExperienceRegion(regionId: RegionId | null) {
    appStore.setExperienceRegion(regionId);
  },
  setNotice(message: string) {
    appStore.setRegionNotice(message);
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
  markReadByKind(kind: 'coupon' | 'experience') {
    appStore.markNoticesReadByKind(kind);
  },
};

export const couponActions = {
  toggleLike(id: string) {
    appStore.toggleLike(id);
  },
  claim(coupon: Coupon): boolean {
    return appStore.claimCoupon(coupon);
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
  cancelReservationOnly(id: string) {
    appStore.cancelReservationOnly(id);
  },
  removeHistory(historyId: string) {
    appStore.removeWalletHistory(historyId);
  },
  clearHistory() {
    appStore.clearWalletHistory();
  },
  addReview(couponId: string, text: string, rating: number) {
    appStore.addCouponReview(couponId, text, rating);
  },
  ensureCouponChatRoom(couponId: string, title: string) {
    return appStore.ensureCouponChat(couponId, title);
  },
  toggleRecommend(id: string) {
    appStore.toggleRecommend(id);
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
  toggleLikeMeeting(id: string) {
    appStore.toggleLikeMeeting(id);
  },
  joinAndAttendMeetingEvent(meetingId: string, eventId: string) {
    appStore.joinAndAttendMeetingEvent(meetingId, eventId);
  },
  createMeeting(meeting: Meeting) {
    appStore.addMeeting(meeting);
  },
  updateMeeting(meeting: Meeting) {
    appStore.updateMeeting(meeting);
  },
  dissolveMeeting(id: string) {
    appStore.dissolveMeeting(id);
  },
  addMeetingEvent(event: MeetingEvent) {
    appStore.addMeetingEvent(event);
  },
  toggleEventAttending(id: string) {
    appStore.toggleEventAttending(id);
  },
  createMarketItem(item: MarketItem) {
    appStore.addMarketItem(item);
  },
  updateMarketItem(item: MarketItem) {
    appStore.updateMarketItem(item);
  },
  deleteMarketItem(id: string) {
    appStore.deleteMarketItem(id);
  },
  setMarketItemStatus(id: string, status: MarketItem['status']) {
    appStore.setMarketItemStatus(id, status);
  },
  toggleLikeItem(id: string) {
    appStore.toggleLikeItem(id);
  },
  openChat(roomId: string, ret: ChatReturn) {
    appStore.openChat(roomId, ret);
  },
  closeChat() {
    appStore.closeChat();
  },
  ensureMarketChat(item: MarketItem) {
    return appStore.ensureMarketChat(item);
  },
  ensureMeetingChat(meeting: Meeting) {
    return appStore.ensureMeetingChat(meeting);
  },
  ensureCouponChat(couponId: string, title: string) {
    return appStore.ensureCouponChat(couponId, title);
  },
  ensureExperienceChat(exp: Experience) {
    return appStore.ensureExperienceChat(exp);
  },
  sendChat(roomId: string, text: string) {
    appStore.appendChatMessage(roomId, text);
  },
  receiveChat(roomId: string, text: string) {
    appStore.appendChatReply(roomId, text);
  },
  sendPhoto(roomId: string, label: string) {
    appStore.appendChatPhoto(roomId, label);
  },
  sendSchedule(roomId: string, title: string, when: string, place: string, capacity: number) {
    appStore.appendChatSchedule(roomId, title, when, place, capacity);
  },
  setBlocked(roomId: string, blocked: boolean) {
    appStore.setChatBlocked(roomId, blocked);
  },
  deleteCompletedChat(roomId: string) {
    appStore.deleteCompletedChat(roomId);
  },
};

export const profileActions = {
  save(profile: {
    nickname: string;
    photoDataUrl: string | null;
    extraPhotos: Array<string | null>;
    favoriteRegions: string[];
  }) {
    appStore.saveProfile(profile);
  },
  startMembership() {
    appStore.startMembership();
  },
  toggleFavoriteRegion(label: string): boolean {
    return appStore.toggleFavoriteRegion(label);
  },
  setAlarmSettings(patch: Partial<{ coupon: boolean; experience: boolean; community: boolean; marketing: boolean }>) {
    appStore.setAlarmSettings(patch);
  },
};

/**
 * 당김 새로고침 전용 액션.
 * 로컬 메모리 스토어에서는 즉시 반영하되, 상단 인디케이터가 짧게 보이도록
 * 아주 짧게 대기한 뒤 노출 상태를 다시 읽는다. 안내 문구는 화면에 띄우지 않는다.
 * 향후 서버 연동 시 발행 후 3~5초 이내 노출(COUPON_EXPOSURE_POLICY)도 이 함수에서 처리한다.
 */
export const refreshActions = {
  async refreshExposure(): Promise<void> {
    await new Promise((resolve) => setTimeout(resolve, 450));
    appStore.refreshExposure();
  },
};

/**
 * 홈 화면에 추가(앱 설치) 배너 액션.
 * 지원 브라우저에서는 브라우저 설치 확인창을 열고, 미지원 브라우저에서는
 * false를 반환해 배너 안 수동 안내를 보여 준다. 상태는 메모리 스토어에만 둔다.
 */
export const installActions = {
  dismissBanner() {
    appStore.dismissInstallBanner();
  },
  async prompt(): Promise<boolean> {
    return promptInstall();
  },
};
