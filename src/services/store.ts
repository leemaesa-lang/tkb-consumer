import type {
  ChatRoom,
  Coupon,
  ChatMessage,
  ChatReturn,
  Experience,
  MarketItem,
  Meeting,
  MeetingEvent,
  NoticeItem,
  Region,
  RegionId,
  RegionSelection,
  SortKey,
  TkbRegion10,
  WalletCoupon,
} from '../data/types';
import { ADMINISTRATIVE_DONGS } from '../data/administrativeRegions';
import type { CategoryDto } from './dto';

/**
 * 소비자앱 공통 상태.
 * - 화면마다 상태를 따로 두지 않고 이 한 곳에서 관리한다.
 * - 브라우저 저장소를 사용하지 않으며, 쿠폰함은 서버 claim 성공 응답만 메모리에 둔다.
 * - PIN 평문은 상태에 보관하지 않는다. 매장 확인 완료 여부만 둔다.
 */
export type WalletHistoryKind = '반환' | '예약 취소' | '사용 완료' | '회수됨' | '만료';

export interface WalletHistoryItem {
  id: string;
  couponId: string;
  storeName?: string;
  benefit?: string;
  kind: WalletHistoryKind;
  date: string;
  thumbBg?: string;
  categoryId?: string;
  subCategory?: string;
}

export interface CouponReview {
  couponId: string;
  text: string;
  rating: number;
}

export interface AppState {
  regions: Region[];
  regionCatalogState: 'idle' | 'loading' | 'loaded' | 'error';
  categories: CategoryDto[];
  categoryCatalogState: 'idle' | 'loading' | 'loaded' | 'error';
  region: Region;
  regionSelection: RegionSelection;
  communityRegionSelection: RegionSelection;
  /** 쿠폰·커뮤니티가 함께 쓰는 하나의 공통 지역 코드(10자리) */
  commonRegionCode: string;
  /** Server-confirmed TKB_REGION10 values keyed by distinct providerAdmCd values. */
  canonicalRegionCodeByProviderAdmCd: Record<string, TkbRegion10>;
  /** 사용자가 직접 고른 지역이 있으면 GPS 자동 갱신이 덮어쓰지 않는다 */
  manualRegionSelected: boolean;
  /** Approved provider-to-canonical GPS mapping is not available in the current API contract. */
  gpsMappingUnavailable: boolean;
  /** 거리순 정렬에만 쓰는 메모리 GPS 좌표(저장·전송하지 않음) */
  gpsPosition: { lat: number; lng: number; accuracy: number } | null;
  experienceRegionId: RegionId | null;
  regionNotice: string;
  categoryId: string;
  subCategory: string | null;
  sort: SortKey;
  /** 당김 새로고침으로 노출 상태를 다시 읽을 때마다 올리는 내부 버전 (로컬 즉시 반영) */
  exposureVersion: number;
  searchKeyword: string;
  searchInput: string;
  recentKeywords: string[];
  notices: NoticeItem[];
  coupons: Coupon[];
  jobs: Coupon[];
  jobLoadState: 'idle' | 'loading' | 'loaded' | 'error';
  jobLoadError: string | null;
  wallet: WalletCoupon[];
  walletHistory: WalletHistoryItem[];
  couponLoadState: 'idle' | 'loading' | 'loaded' | 'error';
  couponLoadError: string | null;
  reservations: Record<string, string>;
  likedIds: string[];
  appliedIds: string[];
  jobAppliedIds: string[];
  cancelledJobIds: string[];
  experiences: Experience[];
  experienceLoadState: 'idle' | 'loading' | 'loaded' | 'error';
  experienceLoadError: string | null;
  meetings: Meeting[];
  meetingLoadState: 'idle' | 'loading' | 'loaded' | 'error';
  meetingLoadError: string | null;
  joinedMeetingIds: string[];
  likedMeetingIds: string[];
  marketItems: MarketItem[];
  marketLoadState: 'idle' | 'loading' | 'loaded' | 'error';
  marketLoadError: string | null;
  chats: ChatRoom[];
  chatMessages: ChatMessage[];
  chatReturn: ChatReturn;
  activeChatId: string | null;
  meetingEvents: MeetingEvent[];
  likedItemIds: string[];
  couponReviews: CouponReview[];
  recommendedCouponIds: string[];
  membershipActive: boolean;
  /** 프로필 사진은 데이터 주소로 메모리에만 보관한다. */
  profilePhotoDataUrl: string | null;
  /** 추가 사진 네 장도 전면 차단 정책에 따라 브라우저 저장소 대신 메모리에만 보관한다. */
  profileExtraPhotos: Array<string | null>;
  nickname: string;
  favoriteRegions: string[];
  alarmSettings: { coupon: boolean; experience: boolean; community: boolean; marketing: boolean };
  /** 홈 화면에 추가 배너를 이 세션에서 닫았는지(메모리 전용, 저장소 미사용) */
  installBannerDismissed: boolean;
  /** 설치 프롬프트 지원 브라우저에서 설치 이벤트를 받았는지 */
  installPromptReady: boolean;
  /** 이미 설치됐거나 standalone으로 열린 상태인지 */
  appInstalled: boolean;
}

export function createInitialState(): AppState {
  return {
    regions: [],
    regionCatalogState: 'idle',
    categories: [],
    categoryCatalogState: 'idle',
    region: { id: '', label: '', detail: '', code: '', sido: '', sigungu: '', dong: '' },
    regionSelection: { regionIds: [], wholeGu: false },
    communityRegionSelection: { regionIds: [], wholeGu: false },
    commonRegionCode: '',
    canonicalRegionCodeByProviderAdmCd: {},
    manualRegionSelected: false,
    gpsMappingUnavailable: false,
    gpsPosition: null,
    experienceRegionId: null,
    regionNotice: '',
    categoryId: 'all',
    subCategory: null,
    sort: 'distance',
    exposureVersion: 0,
    searchKeyword: '',
    searchInput: '',
    recentKeywords: [],
    notices: [],
    coupons: [],
    jobs: [],
    jobLoadState: 'idle',
    jobLoadError: null,
    wallet: [],
    walletHistory: [],
    couponLoadState: 'idle',
    couponLoadError: null,
    reservations: {},
    likedIds: [],
    appliedIds: [],
    jobAppliedIds: [],
    cancelledJobIds: [],
    experiences: [],
    experienceLoadState: 'idle',
    experienceLoadError: null,
    meetings: [],
    meetingLoadState: 'idle',
    meetingLoadError: null,
    joinedMeetingIds: [],
    likedMeetingIds: [],
    marketItems: [],
    marketLoadState: 'idle',
    marketLoadError: null,
    chats: [],
    chatMessages: [],
    chatReturn: { kind: '목록' },
    activeChatId: null,
    meetingEvents: [],
    likedItemIds: [],
    couponReviews: [],
    recommendedCouponIds: [],
    membershipActive: false,
    profilePhotoDataUrl: null,
    profileExtraPhotos: [null, null, null, null],
    nickname: '',
    favoriteRegions: [],
    alarmSettings: { coupon: true, experience: true, community: false, marketing: false },
    installBannerDismissed: false,
    installPromptReady: false,
    appInstalled: false,
  };
}

/** 메모리 목업 스토어. 실제 API 연결 시 같은 액션 이름으로 교체한다. */
export class MockStore {
  private state: AppState = createInitialState();
  private listeners = new Set<() => void>();

  getState(): AppState {
    return this.state;
  }

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  private setState(patch: Partial<AppState>) {
    this.state = { ...this.state, ...patch };
    this.listeners.forEach((fn) => fn());
  }

  setRegions(regions: Region[]) {
    const currentRegion = regions.find((region) => region.id === this.state.region.id);
    this.setState({ regions, regionCatalogState: 'loaded', ...(currentRegion ? { region: currentRegion } : {}) });
  }

  setRegionCatalogState(regionCatalogState: AppState['regionCatalogState']) {
    this.setState({ regionCatalogState });
  }

  setGpsMappingUnavailable(gpsMappingUnavailable: boolean) {
    this.setState({ gpsMappingUnavailable });
  }

  setCategories(categories: CategoryDto[]) {
    this.setState({ categories, categoryCatalogState: 'loaded' });
  }

  setCategoryCatalogState(categoryCatalogState: AppState['categoryCatalogState']) {
    this.setState({ categoryCatalogState });
  }

  setRegion(region: Region) {
    this.setState({ region });
  }

  setCanonicalRegionCodeByProviderAdmCd(canonicalRegionCodeByProviderAdmCd: Record<string, TkbRegion10>) {
    this.setState({ canonicalRegionCodeByProviderAdmCd });
  }

  setRegionSelection(selection: RegionSelection) {
    const first = this.state.regions.find((r) => r.id === selection.regionIds[0])
      ?? ADMINISTRATIVE_DONGS.find((r) => r.id === selection.regionIds[0]);
    this.setState({
      regionSelection: selection,
      communityRegionSelection: selection,
      ...(first ? { region: first, commonRegionCode: first.code } : selection.regionIds.length === 0 ? {
        region: { id: '', label: '', detail: '', code: '', sido: '', sigungu: '', dong: '' }, commonRegionCode: '',
      } : {}),
      manualRegionSelected: true,
      gpsMappingUnavailable: false,
    });
  }

  setCommunityRegionSelection(selection: RegionSelection) {
    const first = this.state.regions.find((r) => r.id === selection.regionIds[0])
      ?? ADMINISTRATIVE_DONGS.find((r) => r.id === selection.regionIds[0]);
    this.setState({
      communityRegionSelection: selection,
      regionSelection: selection,
      ...(first ? { region: first, commonRegionCode: first.code } : {}),
      manualRegionSelected: true,
    });
  }

  /** 현 위치를 직접 요청한 사용자의 선택에 따라 GPS 자동 갱신을 다시 허용한다. */
  resumeGpsFollow() {
    if (this.state.manualRegionSelected) this.setState({ manualRegionSelected: false });
  }

  /**
   * GPS 판정 결과를 쿠폰·커뮤니티 공통 지역으로 함께 적용한다.
   * 사용자가 직접 고른 지역이 있으면 덮어쓰지 않는다(수동 선택 우선).
   * 원시 좌표는 거리순 정렬에만 쓰고 저장소에 두지 않는다.
   */
  updateGpsPosition(position: { lat: number; lng: number; accuracy: number }, mappedRegion: Region | null): boolean {
    if (this.state.manualRegionSelected || !mappedRegion) {
      this.setState({ gpsPosition: position });
      return false;
    }
    const selection: RegionSelection = { regionIds: [mappedRegion.id], wholeGu: false };
    this.setState({
      regionSelection: selection,
      communityRegionSelection: selection,
      region: mappedRegion,
      commonRegionCode: mappedRegion.code,
      gpsPosition: position,
    });
    return true;
  }

  applyGpsRegion(region: Region, position: { lat: number; lng: number; accuracy: number }): boolean {
    return this.updateGpsPosition(position, region);
  }

  setExperienceRegion(regionId: RegionId | null) {
    this.setState({ experienceRegionId: regionId });
  }

  setRegionNotice(regionNotice: string) {
    this.setState({ regionNotice });
  }

  setCategory(categoryId: string) {
    this.setState({ categoryId, subCategory: null });
  }

  setSubCategory(subCategory: string | null) {
    this.setState({ subCategory });
  }

  setSort(sort: SortKey) {
    this.setState({ sort });
  }

  setCoupons(coupons: Coupon[]) {
    this.setState({ coupons, couponLoadState: 'loaded', couponLoadError: null });
  }

  setJobs(jobs: Coupon[]) {
    this.setState({ jobs, jobLoadState: 'loaded', jobLoadError: null });
  }

  setJobLoadState(jobLoadState: AppState['jobLoadState'], jobLoadError: string | null = null) {
    this.setState({ jobLoadState, jobLoadError, ...(jobLoadState === 'loading' ? { jobs: [] } : {}) });
  }

  setExperiences(experiences: Experience[]) {
    this.setState({ experiences, experienceLoadState: 'loaded', experienceLoadError: null });
  }

  setExperienceLoadState(experienceLoadState: AppState['experienceLoadState'], experienceLoadError: string | null = null) {
    this.setState({ experienceLoadState, experienceLoadError, ...(experienceLoadState === 'loading' ? { experiences: [] } : {}) });
  }

  setMeetings(meetings: Meeting[]) {
    this.setState({ meetings, meetingLoadState: 'loaded', meetingLoadError: null });
  }

  setMeetingLoadState(meetingLoadState: AppState['meetingLoadState'], meetingLoadError: string | null = null) {
    this.setState({ meetingLoadState, meetingLoadError, ...(meetingLoadState === 'loading' ? { meetings: [] } : {}) });
  }

  setMarketItems(marketItems: MarketItem[]) {
    this.setState({ marketItems, marketLoadState: 'loaded', marketLoadError: null });
  }

  setMarketLoadState(marketLoadState: AppState['marketLoadState'], marketLoadError: string | null = null) {
    this.setState({ marketLoadState, marketLoadError, ...(marketLoadState === 'loading' ? { marketItems: [] } : {}) });
  }

  upsertCoupon(coupon: Coupon) {
    const exists = this.state.coupons.some((item) => item.id === coupon.id);
    this.setState({
      coupons: exists
        ? this.state.coupons.map((item) => item.id === coupon.id ? { ...item, ...coupon } : item)
        : [coupon, ...this.state.coupons],
    });
  }

  setCouponLoadState(couponLoadState: AppState['couponLoadState'], couponLoadError: string | null = null) {
    this.setState({ couponLoadState, couponLoadError });
  }

  /**
   * 노출 상태 다시 읽기.
   * 로컬 메모리 스토어에서는 즉시 반영하고, 향후 서버 연동 시에도
   * 발행 후 3~5초 이내 노출 목표(COUPON_EXPOSURE_POLICY)를 같은 함수로 처리한다.
   */
  refreshExposure() {
    this.setState({ exposureVersion: this.state.exposureVersion + 1 });
  }

  setSearchInput(searchInput: string) {
    this.setState({ searchInput });
  }

  submitSearch(keywordRaw: string) {
    const keyword = keywordRaw.trim();
    this.setState({
      searchKeyword: keyword,
      searchInput: keyword,
      sort: 'distance',
      recentKeywords: keyword
        ? [keyword, ...this.state.recentKeywords.filter((k) => k !== keyword)].slice(0, 8)
        : this.state.recentKeywords,
    });
  }

  clearSearch() {
    this.setState({ searchKeyword: '', searchInput: '' });
  }

  clearRecentKeywords() {
    this.setState({ recentKeywords: [] });
  }

  markAllNoticesRead() {
    this.setState({ notices: this.state.notices.map((n) => ({ ...n, read: true })) });
  }

  markNoticesReadByKind(kind: NoticeItem['kind']) {
    this.setState({ notices: this.state.notices.map((n) => (n.kind === kind ? { ...n, read: true } : n)) });
  }

  toggleLike(id: string) {
    const likedIds = this.state.likedIds.includes(id)
      ? this.state.likedIds.filter((v) => v !== id)
      : [...this.state.likedIds, id];
    this.setState({ likedIds });
  }

  /** 서버에서 발급된 claim ID만 쿠폰함에 반영한다. */
  claimCoupon(coupon: Coupon, claimId: string, responseCouponId: string): boolean {
    if (!claimId || responseCouponId !== coupon.id || this.state.wallet.some((item) => item.id === coupon.id)) return false;
    if (coupon.status !== 'available' || coupon.isJob) return false;
    const walletCoupon: WalletCoupon = {
      ...coupon,
      id: responseCouponId,
      claimId,
      status: 'owned',
      ...(coupon.expiresAt ? { expiresAt: coupon.expiresAt } : {}),
    };
    this.setState({ wallet: [walletCoupon, ...this.state.wallet] });
    return true;
  }

  cancelWalletCoupon(id: string, kind: WalletHistoryKind = '회수됨') {
    const target = this.state.wallet.find((c) => c.id === id);
    // 보유 취소와 예약 취소는 별도 동작이다. 보유 취소는 예약 정보를 건드리지 않는다.
    const patch: Partial<AppState> = {
      wallet: this.state.wallet.filter((c) => c.id !== id),
      jobAppliedIds: this.state.jobAppliedIds.filter((v) => v !== id),
    };
    if (kind === '사용 완료') {
      const nextReservations = { ...this.state.reservations };
      delete nextReservations[id];
      patch.reservations = nextReservations;
    }
    if (kind === '회수됨') {
      patch.coupons = this.state.coupons.map((c) =>
        c.id === id && typeof c.stock === 'number' ? { ...c, stock: c.stock + 1 } : c,
      );
    }
    if (target) {
      patch.walletHistory = [
        {
          id: `${id}-${Date.now()}`,
          couponId: target.id,
          storeName: target.storeName,
          benefit: target.benefit,
          kind,
          date: '방금 전',
          thumbBg: target.thumbBg,
          categoryId: target.categoryId,
          subCategory: target.subCategory,
        },
        ...this.state.walletHistory,
      ];
    }
    this.setState(patch);
  }

  completeWalletCoupon(id: string) {
    this.cancelWalletCoupon(id, '사용 완료');
  }

  setStateReserved(couponId: string, label: string) {
    this.setState({ reservations: { ...this.state.reservations, [couponId]: label } });
  }

  cancelReservation(couponId: string) {
    const next = { ...this.state.reservations };
    delete next[couponId];
    this.setState({ reservations: next });
  }

  /** 예약만 취소하고 쿠폰 보유는 유지한다. 완료 탭에 예약 취소 이력을 남긴다. */
  cancelReservationOnly(couponId: string) {
    const target = this.state.wallet.find((c) => c.id === couponId);
    const next = { ...this.state.reservations };
    delete next[couponId];
    const patch: Partial<AppState> = { reservations: next };
    if (target) {
      patch.walletHistory = [
        {
          id: `${couponId}-res-${Date.now()}`,
          couponId: target.id,
          storeName: target.storeName,
          benefit: target.benefit,
          kind: '예약 취소',
          date: '방금 전',
          thumbBg: target.thumbBg,
          categoryId: target.categoryId,
          subCategory: target.subCategory,
        },
        ...this.state.walletHistory,
      ];
    }
    this.setState(patch);
  }

  /** 완료 이력 한 건을 화면에서만 숨긴다. 쿠폰 상태는 되돌리지 않는다. */
  removeWalletHistory(historyId: string) {
    this.setState({ walletHistory: this.state.walletHistory.filter((h) => h.id !== historyId) });
  }

  clearWalletHistory() {
    this.setState({ walletHistory: [] });
  }

  toggleRecommend(couponId: string) {
    const ids = this.state.recommendedCouponIds.includes(couponId)
      ? this.state.recommendedCouponIds.filter((v) => v !== couponId)
      : [...this.state.recommendedCouponIds, couponId];
    this.setState({
      recommendedCouponIds: ids,
      coupons: this.state.coupons.map((c) =>
      c.id === couponId
          ? { ...c, popularity: Math.max(0, (c.popularity ?? 0) + (ids.includes(couponId) ? 1 : -1)) }
          : c,
      ),
    });
  }

  saveProfile(profile: {
    nickname: string;
    photoDataUrl: string | null;
    extraPhotos: Array<string | null>;
    favoriteRegions: string[];
  }) {
    this.setState({
      nickname: profile.nickname,
      profilePhotoDataUrl: profile.photoDataUrl,
      profileExtraPhotos: profile.extraPhotos.slice(0, 4),
      favoriteRegions: profile.favoriteRegions.slice(0, 5),
    });
  }

  ensureExperienceChat(exp: Experience): string {
    const existing = this.state.chats.find((c) => c.experienceId === exp.id);
    if (existing) return existing.id;
    const room: ChatRoom = {
      id: `ch-exp-${exp.id}`,
      type: '모임',
      title: `${exp.storeName} 체험단 문의`,
      lastMessage: '체험단 관련 문의 대화입니다.',
      time: '방금 전',
      unread: 0,
      experienceId: exp.id,
    };
    this.setState({ chats: [room, ...this.state.chats] });
    return room.id;
  }

  addCouponReview(couponId: string, text: string, rating: number) {
    this.setState({
      couponReviews: [{ couponId, text, rating }, ...this.state.couponReviews],
    });
  }

  applyExperience(id: string) {
    if (this.state.appliedIds.includes(id)) return;
    this.setState({ appliedIds: [...this.state.appliedIds, id] });
  }

  cancelExperience(id: string) {
    this.setState({ appliedIds: this.state.appliedIds.filter((v) => v !== id) });
  }

  applyJob(id: string) {
    if (this.state.jobAppliedIds.includes(id)) return;
    // 취소한 지원 기록이 남으면 같은 공고에 다시 지원할 수 없다.
    if (this.state.cancelledJobIds.includes(id)) return;
    this.setState({ jobAppliedIds: [...this.state.jobAppliedIds, id] });
  }

  cancelJob(id: string) {
    if (!this.state.jobAppliedIds.includes(id)) return;
    this.setState({
      jobAppliedIds: this.state.jobAppliedIds.filter((v) => v !== id),
      cancelledJobIds: [...this.state.cancelledJobIds, id],
    });
  }

  toggleJoinMeeting(id: string) {
    const joined = this.state.joinedMeetingIds.includes(id);
    const meeting = this.state.meetings.find((m) => m.id === id);
    if (!joined && meeting && meeting.memberCount >= meeting.maxMembers) return;
    this.setState({
      joinedMeetingIds: joined
        ? this.state.joinedMeetingIds.filter((v) => v !== id)
        : [...this.state.joinedMeetingIds, id],
      meetings: this.state.meetings.map((m) =>
        m.id === id ? { ...m, memberCount: Math.max(0, m.memberCount + (joined ? -1 : 1)) } : m,
      ),
      meetingEvents: joined
        ? this.state.meetingEvents.map((e) =>
            e.meetingId === id && e.attending
              ? { ...e, attending: false, attendeeCount: Math.max(0, e.attendeeCount - 1) }
              : e,
          )
        : this.state.meetingEvents,
    });
  }

  /** 모임 찜은 상세 진입과 분리된 별도 상태다. */
  toggleLikeMeeting(id: string) {
    const liked = this.state.likedMeetingIds.includes(id);
    this.setState({
      likedMeetingIds: liked
        ? this.state.likedMeetingIds.filter((v) => v !== id)
        : [...this.state.likedMeetingIds, id],
    });
  }

  /** 미가입 모임의 일정 카드에서 가입과 일정 참석을 함께 처리한다. */
  joinAndAttendMeetingEvent(meetingId: string, eventId: string) {
    const joined = this.state.joinedMeetingIds.includes(meetingId);
    const meeting = this.state.meetings.find((m) => m.id === meetingId);
    if (!joined && meeting && meeting.memberCount >= meeting.maxMembers) return;
    this.setState({
      joinedMeetingIds: joined ? this.state.joinedMeetingIds : [...this.state.joinedMeetingIds, meetingId],
      meetings: this.state.meetings.map((m) =>
        m.id === meetingId && !joined ? { ...m, memberCount: m.memberCount + 1 } : m,
      ),
      meetingEvents: this.state.meetingEvents.map((e) =>
        e.id === eventId && !e.attending
          ? { ...e, attending: true, attendeeCount: e.attendeeCount + 1 }
          : e,
      ),
    });
  }

  updateMeeting(meeting: Meeting) {
    this.setState({ meetings: this.state.meetings.map((m) => (m.id === meeting.id ? meeting : m)) });
  }

  /** 모임 해제: 참여·일정·관련 채팅 상태를 함께 정리한다. */
  dissolveMeeting(id: string) {
    const roomIds = this.state.chats.filter((c) => c.meetingId === id).map((c) => c.id);
    this.setState({
      meetings: this.state.meetings.filter((m) => m.id !== id),
      joinedMeetingIds: this.state.joinedMeetingIds.filter((v) => v !== id),
      meetingEvents: this.state.meetingEvents.filter((e) => e.meetingId !== id),
      chats: this.state.chats.filter((c) => c.meetingId !== id),
      chatMessages: this.state.chatMessages.filter((m) => !roomIds.includes(m.roomId)),
    });
  }

  addMeetingEvent(event: MeetingEvent) {
    this.setState({ meetingEvents: [event, ...this.state.meetingEvents] });
  }

  toggleEventAttending(id: string) {
    const event = this.state.meetingEvents.find((item) => item.id === id);
    if (!event || (!event.attending && event.attendeeCount >= event.capacity)) return;
    this.setState({
      meetingEvents: this.state.meetingEvents.map((e) =>
        e.id === id
          ? { ...e, attending: !e.attending, attendeeCount: Math.max(0, e.attendeeCount + (e.attending ? -1 : 1)) }
          : e,
      ),
    });
  }

  addMeeting(meeting: Meeting) {
    this.setState({
      meetings: [meeting, ...this.state.meetings],
      joinedMeetingIds: [...this.state.joinedMeetingIds, meeting.id],
    });
  }

  addMarketItem(item: MarketItem) {
    this.setState({ marketItems: [item, ...this.state.marketItems] });
  }

  updateMarketItem(item: MarketItem) {
    this.setState({ marketItems: this.state.marketItems.map((m) => (m.id === item.id ? item : m)) });
  }

  deleteMarketItem(id: string) {
    const roomIds = this.state.chats.filter((c) => c.itemId === id).map((c) => c.id);
    this.setState({
      marketItems: this.state.marketItems.filter((m) => m.id !== id),
      likedItemIds: this.state.likedItemIds.filter((v) => v !== id),
      chats: this.state.chats.filter((c) => c.itemId !== id),
      chatMessages: this.state.chatMessages.filter((m) => !roomIds.includes(m.roomId)),
    });
  }

  setMarketItemStatus(id: string, status: MarketItem['status']) {
    this.setState({
      marketItems: this.state.marketItems.map((m) => (m.id === id ? { ...m, status } : m)),
    });
  }

  toggleLikeItem(id: string) {
    const liked = this.state.likedItemIds.includes(id);
    this.setState({
      likedItemIds: liked ? this.state.likedItemIds.filter((v) => v !== id) : [...this.state.likedItemIds, id],
      marketItems: this.state.marketItems.map((m) =>
        m.id === id ? { ...m, likeCount: Math.max(0, (m.likeCount ?? 0) + (liked ? -1 : 1)) } : m,
      ),
    });
  }

  appendChatMessage(roomId: string, text: string) {
    if (this.state.chats.find((c) => c.id === roomId)?.blocked) return;
    const msg: ChatMessage = { id: `cm-${Date.now()}`, roomId, from: 'me', text, kind: '글' };
    this.setState({
      chatMessages: [...this.state.chatMessages, msg],
      chats: this.state.chats.map((c) => (c.id === roomId ? { ...c, lastMessage: text, time: '방금 전' } : c)),
    });
  }

  appendChatPhoto(roomId: string, photoUrl: string, label: string) {
    if (this.state.chats.find((c) => c.id === roomId)?.blocked) return;
    const msg: ChatMessage = { id: `cm-p-${Date.now()}`, roomId, from: 'me', text: label, kind: '사진', photoLabel: label, photoUrl };
    this.setState({
      chatMessages: [...this.state.chatMessages, msg],
      chats: this.state.chats.map((c) => (c.id === roomId ? { ...c, lastMessage: '사진을 보냈어요.', time: '방금 전' } : c)),
    });
  }

  appendChatSchedule(roomId: string, title: string, when: string, place: string, capacity: number) {
    const room = this.state.chats.find((c) => c.id === roomId);
    if (!room || room.blocked || !Number.isFinite(capacity) || capacity < 1) return;
    const eventId = room?.meetingId ? `ev-chat-${Date.now()}` : undefined;
    const spaceAt = when.lastIndexOf(' ');
    const eventDate = spaceAt > 0 ? when.slice(0, spaceAt) : when;
    const eventTime = spaceAt > 0 ? when.slice(spaceAt + 1) : '';
    const msg: ChatMessage = {
      id: `cm-s-${Date.now()}`, roomId, from: 'me', text: title, kind: '일정',
      scheduleTitle: title, scheduleWhen: when, schedulePlace: place, scheduleCapacity: capacity,
      ...(eventId ? { scheduleEventId: eventId } : {}),
    };
    this.setState({
      chatMessages: [...this.state.chatMessages, msg],
      chats: this.state.chats.map((c) => (c.id === roomId ? { ...c, lastMessage: `일정 제안: ${title}`, time: '방금 전' } : c)),
      meetingEvents:
        eventId && room?.meetingId
          ? [
              {
                id: eventId,
                meetingId: room.meetingId,
                title,
                date: eventDate,
                time: eventTime,
                place,
                capacity,
                attendeeCount: 0,
                attending: false,
              },
              ...this.state.meetingEvents,
            ]
          : this.state.meetingEvents,
    });
  }

  openChat(roomId: string, ret: ChatReturn) {
    this.setState({
      activeChatId: roomId,
      chatReturn: ret,
      chats: this.state.chats.map((c) => (c.id === roomId ? { ...c, unread: 0 } : c)),
    });
  }

  closeChat() {
    this.setState({ activeChatId: null });
  }

  ensureMarketChat(item: MarketItem): string {
    const existing = this.state.chats.find((c) => c.itemId === item.id);
    if (existing) return existing.id;
    const room: ChatRoom = {
      id: `ch-item-${item.id}`,
      type: '중고거래',
      title: `${item.title} 판매자님`,
      lastMessage: '안녕하세요. 문의드려요.',
      time: '방금 전',
      unread: 0,
      itemId: item.id,
    };
    this.setState({ chats: [room, ...this.state.chats] });
    return room.id;
  }

  ensureMeetingChat(meeting: Meeting): string {
    const existing = this.state.chats.find((c) => c.meetingId === meeting.id);
    if (existing) return existing.id;
    const room: ChatRoom = {
      id: `ch-meet-${meeting.id}`,
      type: '모임',
      title: meeting.title,
      lastMessage: '모임 대화방에 들어왔어요.',
      time: '방금 전',
      unread: 0,
      meetingId: meeting.id,
    };
    this.setState({ chats: [room, ...this.state.chats] });
    return room.id;
  }

  ensureCouponChat(couponId: string, title: string): string {
    const existing = this.state.chats.find((c) => c.couponId === couponId);
    if (existing) return existing.id;
    const room: ChatRoom = {
      id: `ch-coupon-${couponId}`,
      type: '모임',
      title,
      lastMessage: '방문 예약 문의 대화입니다.',
      time: '방금 전',
      unread: 0,
      couponId,
    };
    this.setState({ chats: [room, ...this.state.chats] });
    return room.id;
  }

  setChatBlocked(roomId: string, blocked: boolean) {
    this.setState({ chats: this.state.chats.map((c) => (c.id === roomId ? { ...c, blocked } : c)) });
  }

  deleteCompletedChat(roomId: string) {
    this.setState({
      chats: this.state.chats.filter((c) => c.id !== roomId),
      chatMessages: this.state.chatMessages.filter((m) => m.roomId !== roomId),
      activeChatId: this.state.activeChatId === roomId ? null : this.state.activeChatId,
    });
  }

  setNickname(nickname: string) {
    this.setState({ nickname });
  }

  toggleFavoriteRegion(label: string): boolean {
    if (this.state.favoriteRegions.includes(label)) {
      this.setState({ favoriteRegions: this.state.favoriteRegions.filter((r) => r !== label) });
      return true;
    }
    if (this.state.favoriteRegions.length >= 5) return false;
    this.setState({ favoriteRegions: [...this.state.favoriteRegions, label] });
    return true;
  }

  setAlarmSettings(patch: Partial<AppState['alarmSettings']>) {
    this.setState({ alarmSettings: { ...this.state.alarmSettings, ...patch } });
  }

  /** 설치 배너 닫기: 메모리 상태에만 기록해 현재 세션 동안 다시 보이지 않는다. */
  dismissInstallBanner() {
    this.setState({ installBannerDismissed: true });
  }

  setInstallPromptReady(ready: boolean) {
    this.setState({ installPromptReady: ready });
  }

  markInstalled() {
    this.setState({ appInstalled: true, installPromptReady: false });
  }
}

/** 앱 전역에서 쓰는 단일 스토어 인스턴스. */
export const appStore = new MockStore();
