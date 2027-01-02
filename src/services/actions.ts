import { appStore } from './store';
import { promptInstall } from './installPrompt';
import { ApiError, communityService, consumerAuth, couponService, experienceService } from './api';
import { commonContractApi } from './common-contract-api';
import { regionCodesForSelection } from './coupon-region';
import { isInternalVariant } from './app-variant';
import type { ChatReturn, Coupon, Experience, MarketItem, Meeting, MeetingEvent, MoisAdminDongCode, Region, RegionId, RegionSelection, SortKey } from '../data/types';
import type { WalletHistoryKind } from './store';

/** 화면 상태 변경과 공개 API 호출을 한 곳에서 관리한다. */

export const regionActions = {
  async loadCatalog(): Promise<boolean> {
    appStore.setRegionCatalogState('loading');
    try {
      const records = await commonContractApi.listRegions();
      const regions: Region[] = records.filter((item) => item.isActive).map((item) => {
        const label = item.dongName || item.sigunguName || item.sidoName;
        const detail = [item.sidoName, item.sigunguName, item.dongName].filter(Boolean).join(' ');
        return {
          id: item.regionCode,
          label,
          detail,
          code: item.regionCode,
          sido: item.sidoName,
          sigungu: item.sigunguName,
          dong: item.dongName,
          level: item.level,
          parentRegionCode: item.parentRegionCode,
        };
      });
      appStore.setRegions(regions);
      return true;
    } catch {
      appStore.setRegionCatalogState('error');
      return false;
    }
  },
  setRegion(region: Region) {
    appStore.setRegion(region);
  },

  setRegionSelection(selection: RegionSelection) {
    appStore.setRegionSelection(selection);
  },

  setCommunityRegionSelection(selection: RegionSelection) {
    appStore.setCommunityRegionSelection(selection);
  },

  resumeGpsFollow() {
    appStore.resumeGpsFollow();
  },

  setExperienceRegion(regionId: RegionId | null) {
    appStore.setExperienceRegion(regionId);
  },
  setNotice(message: string) {
    appStore.setRegionNotice(message);
  },
  async loadCanonicalRegionMappings(): Promise<boolean> {
    appStore.setCanonicalRegionCodeByProviderAdmCd({});
    appStore.setGpsMappingUnavailable(true);
    try {
      const rows = await commonContractApi.listRegionCodeMappings('JUSO_ADM_CD');
      const now = Date.now();
      const targetsBySource = new Map<string, Set<MoisAdminDongCode>>();
      for (const row of rows) {
        if (!row.isVerified || Date.parse(row.validFrom) > now ||
            (row.validTo !== null && Date.parse(row.validTo) < now)) continue;
        const targets = targetsBySource.get(row.sourceCode) ?? new Set<MoisAdminDongCode>();
        targets.add(row.regionCode);
        targetsBySource.set(row.sourceCode, targets);
      }
      const mappings = Object.fromEntries(
        [...targetsBySource].flatMap(([sourceCode, targets]) =>
          targets.size === 1 ? [[sourceCode, [...targets][0] as MoisAdminDongCode]] : []),
      );
      appStore.setCanonicalRegionCodeByProviderAdmCd(mappings);
      // JUSO address-code mappings are not the SGIS boundary-code mapping required for GPS.
      appStore.setGpsMappingUnavailable(true);
      return true;
    } catch {
      appStore.setCanonicalRegionCodeByProviderAdmCd({});
      appStore.setGpsMappingUnavailable(true);
      return false;
    }
  },
};

export const categoryActions = {
  async loadCatalog(): Promise<boolean> {
    appStore.setCategoryCatalogState('loading');
    try {
      appStore.setCategories(await commonContractApi.listCategories());
      return true;
    } catch {
      appStore.setCategoryCatalogState('error');
      return false;
    }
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

let couponListRequestSequence = 0;
let couponListRequestController: AbortController | null = null;

export const couponActions = {
  async loadPublicCoupons(regionCodes?: readonly string[]): Promise<boolean> {
    const sequence = ++couponListRequestSequence;
    couponListRequestController?.abort();
    couponListRequestController = null;
    const state = appStore.getState();
    const resolvedRegionCodes = regionCodes ?? regionCodesForSelection(state.regionSelection, state.regions);
    const hasRegionSelection = state.regionSelection.regionIds.length > 0;
    if (hasRegionSelection && (state.regionCatalogState !== 'loaded' || resolvedRegionCodes.length === 0)) {
      appStore.setCoupons([]);
      appStore.setCouponLoadState('error', '선택한 지역의 정본 코드를 확인할 수 없어요.');
      return false;
    }
    const controller = new AbortController();
    couponListRequestController = controller;
    appStore.setCouponLoadState('loading');
    try {
      const coupons = await couponService.listCoupons(resolvedRegionCodes, controller.signal);
      if (sequence !== couponListRequestSequence) return false;
      appStore.setCoupons(coupons);
      return true;
    } catch {
      if (sequence !== couponListRequestSequence || controller.signal.aborted) return false;
      appStore.setCouponLoadState('error', '쿠폰 정보를 불러오지 못했어요.');
      return false;
    } finally {
      if (couponListRequestController === controller) couponListRequestController = null;
    }
  },
  async loadPublicCouponDetail(id: string): Promise<boolean> {
    try {
      const coupon = await couponService.getCoupon(id);
      if (!coupon) return false;
      appStore.upsertCoupon(coupon);
      return true;
    } catch {
      return false;
    }
  },
  toggleLike(id: string) {
    appStore.toggleLike(id);
  },
  async claim(coupon: Coupon): Promise<boolean> {
    if (!consumerAuth.isAuthenticated() || coupon.status !== 'available' || coupon.isJob) return false;
    if (appStore.getState().wallet.some((item) => item.id === coupon.id)) return false;
    try {
      const claim = await couponService.claimCoupon(coupon.id);
      return appStore.claimCoupon(coupon, claim.id, claim.coupon_id);
    } catch (error) {
      if (isInternalVariant()) {
        const detail = error instanceof ApiError
          ? ` (HTTP ${error.status}${error.code ? `: ${error.code}` : ''})`
          : '';
        appStore.setRegionNotice(`쿠폰을 받지 못했어요${detail}. 서버 응답을 확인해 주세요.`);
      }
      return false;
    }
  },
  async cancelOwned(id: string, kind: WalletHistoryKind = '반환'): Promise<boolean> {
    const target = appStore.getState().wallet.find((coupon) => coupon.id === id);
    if (!target) return false;
    if (kind !== '반환') {
      appStore.cancelWalletCoupon(id, kind);
      return true;
    }
    await couponService.cancelClaim(target.claimId);
    appStore.cancelWalletCoupon(id, kind);
    return true;
  },
  completeOwned(id: string) {
    appStore.completeWalletCoupon(id);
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

type RegionalFeed = 'experience' | 'job' | 'meeting' | 'market';
const regionalFeedSequences: Record<RegionalFeed, number> = { experience: 0, job: 0, meeting: 0, market: 0 };
const regionalFeedControllers: Record<RegionalFeed, AbortController | null> = { experience: null, job: null, meeting: null, market: null };

async function loadRegionalFeed<T>(
  feed: RegionalFeed,
  load: (codes: readonly string[], signal: AbortSignal) => Promise<T[]>,
  setLoading: () => void,
  setSuccess: (items: T[]) => void,
  setFailure: () => void,
): Promise<boolean> {
  const sequence = ++regionalFeedSequences[feed];
  regionalFeedControllers[feed]?.abort();
  const controller = new AbortController();
  regionalFeedControllers[feed] = controller;
  const state = appStore.getState();
  const codes = regionCodesForSelection(state.regionSelection, state.regions);
  if (state.regionSelection.regionIds.length > 0 && (state.regionCatalogState !== 'loaded' || codes.length === 0)) {
    setSuccess([]);
    return false;
  }
  setLoading();
  try {
    const items = await load(codes, controller.signal);
    if (sequence !== regionalFeedSequences[feed] || controller.signal.aborted) return false;
    setSuccess(items);
    return true;
  } catch {
    if (sequence !== regionalFeedSequences[feed] || controller.signal.aborted) return false;
    setFailure();
    return false;
  } finally {
    if (regionalFeedControllers[feed] === controller) regionalFeedControllers[feed] = null;
  }
}

export const regionalFeedActions = {
  loadExperiences() {
    return loadRegionalFeed('experience', (codes, signal) => experienceService.listExperiences(codes, signal),
      () => appStore.setExperienceLoadState('loading'), appStore.setExperiences.bind(appStore),
      () => appStore.setExperienceLoadState('error', '체험단 피드를 불러오지 못했어요.'));
  },
  loadJobs() {
    return loadRegionalFeed('job', (codes, signal) => experienceService.listJobs(codes, signal),
      () => appStore.setJobLoadState('loading'), appStore.setJobs.bind(appStore),
      () => appStore.setJobLoadState('error', '알바 피드를 불러오지 못했어요.'));
  },
  loadMeetings() {
    return loadRegionalFeed('meeting', (codes, signal) => communityService.listMeetings(codes, signal),
      () => appStore.setMeetingLoadState('loading'), appStore.setMeetings.bind(appStore),
      () => appStore.setMeetingLoadState('error', '모임 피드를 불러오지 못했어요.'));
  },
  loadMarketItems() {
    return loadRegionalFeed('market', (codes, signal) => communityService.listMarketItems(codes, signal),
      () => appStore.setMarketLoadState('loading'), appStore.setMarketItems.bind(appStore),
      () => appStore.setMarketLoadState('error', '장터 피드를 불러오지 못했어요.'));
  },
  reload() {
    return Promise.all([this.loadExperiences(), this.loadJobs(), this.loadMeetings(), this.loadMarketItems()]);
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
  sendPhoto(roomId: string, photoUrl: string, label: string) {
    appStore.appendChatPhoto(roomId, photoUrl, label);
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
    const loaded = await couponActions.loadPublicCoupons();
    if (loaded) appStore.refreshExposure();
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
