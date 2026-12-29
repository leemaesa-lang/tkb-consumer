import {
  CHATS,
  COUPONS,
  DEFAULT_REGION,
  EXPERIENCES,
  INITIAL_NOTICES,
  INITIAL_WALLET,
  MARKET_ITEMS,
  MEETINGS,
} from '../data/mockData';
import type {
  ChatRoom,
  Coupon,
  Experience,
  MarketItem,
  Meeting,
  NoticeItem,
  Region,
  SortKey,
  WalletCoupon,
} from '../data/types';

/**
 * 소비자앱 공통 상태.
 * - 화면마다 상태를 따로 두지 않고 이 한 곳에서 관리한다.
 * - 실제 서버 연결 전에는 메모리 목업으로 동작한다 (브라우저 저장소 미사용).
 * - PIN 평문은 상태에 보관하지 않는다. 매장 확인 완료 여부만 둔다.
 */
export type WalletHistoryKind = '반환' | '예약 취소' | '사용 완료';

export interface WalletHistoryItem {
  id: string;
  couponId: string;
  storeName: string;
  benefit: string;
  kind: WalletHistoryKind;
  date: string;
  thumbBg: string;
  categoryId: string;
  subCategory: string;
}

export interface AppState {
  region: Region;
  categoryId: string;
  subCategory: string | null;
  sort: SortKey;
  searchKeyword: string;
  searchInput: string;
  recentKeywords: string[];
  notices: NoticeItem[];
  coupons: Coupon[];
  wallet: WalletCoupon[];
  walletHistory: WalletHistoryItem[];
  reservations: Record<string, string>;
  likedIds: string[];
  appliedIds: string[];
  jobAppliedIds: string[];
  experiences: Experience[];
  meetings: Meeting[];
  joinedMeetingIds: string[];
  marketItems: MarketItem[];
  chats: ChatRoom[];
  chatMessages: Array<{ from: 'me' | 'other'; text: string }>;
  nickname: string;
  favoriteRegions: string[];
  alarmSettings: { coupon: boolean; experience: boolean; community: boolean; marketing: boolean };
}

export function createInitialState(): AppState {
  return {
    region: DEFAULT_REGION,
    categoryId: 'all',
    subCategory: null,
    sort: 'distance',
    searchKeyword: '',
    searchInput: '',
    recentKeywords: ['산본역 맛집'],
    notices: INITIAL_NOTICES,
    coupons: COUPONS,
    wallet: INITIAL_WALLET,
    walletHistory: [],
    reservations: {},
    likedIds: ['c2'],
    appliedIds: [],
    jobAppliedIds: [],
    experiences: EXPERIENCES,
    meetings: MEETINGS,
    joinedMeetingIds: MEETINGS.filter((m) => m.joined).map((m) => m.id),
    marketItems: MARKET_ITEMS,
    chats: CHATS,
    chatMessages: [{ from: 'other', text: '안녕하세요! 이번 모임 일정 확인했어요.' }],
    nickname: '산본주민',
    favoriteRegions: ['산본동'],
    alarmSettings: { coupon: true, experience: true, community: false, marketing: false },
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

  setRegion(region: Region) {
    this.setState({ region });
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

  setSearchInput(searchInput: string) {
    this.setState({ searchInput });
  }

  submitSearch(keywordRaw: string) {
    const keyword = keywordRaw.trim();
    this.setState({
      searchKeyword: keyword,
      searchInput: keyword,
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

  toggleLike(id: string) {
    const likedIds = this.state.likedIds.includes(id)
      ? this.state.likedIds.filter((v) => v !== id)
      : [...this.state.likedIds, id];
    this.setState({ likedIds });
  }

  claimCoupon(coupon: Coupon) {
    if (this.state.wallet.some((c) => c.id === coupon.id)) return;
    this.setState({
      wallet: [{ ...coupon, expiresAt: '2027-01-31', pinVerified: false }, ...this.state.wallet],
    });
  }

  cancelWalletCoupon(id: string, kind: WalletHistoryKind = '반환') {
    const target = this.state.wallet.find((c) => c.id === id);
    const nextReservations = { ...this.state.reservations };
    delete nextReservations[id];
    const patch: Partial<AppState> = {
      wallet: this.state.wallet.filter((c) => c.id !== id),
      jobAppliedIds: this.state.jobAppliedIds.filter((v) => v !== id),
      reservations: nextReservations,
    };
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

  verifyPin(id: string) {
    this.setState({
      wallet: this.state.wallet.map((c) => (c.id === id ? { ...c, pinVerified: true } : c)),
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
    this.setState({ jobAppliedIds: [...this.state.jobAppliedIds, id] });
  }

  cancelJob(id: string) {
    this.setState({ jobAppliedIds: this.state.jobAppliedIds.filter((v) => v !== id) });
  }

  toggleJoinMeeting(id: string) {
    const joined = this.state.joinedMeetingIds.includes(id);
    this.setState({
      joinedMeetingIds: joined
        ? this.state.joinedMeetingIds.filter((v) => v !== id)
        : [...this.state.joinedMeetingIds, id],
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

  appendChatMessage(text: string) {
    this.setState({ chatMessages: [...this.state.chatMessages, { from: 'me' as const, text }] });
  }

  appendChatReply(text: string) {
    this.setState({ chatMessages: [...this.state.chatMessages, { from: 'other' as const, text }] });
  }

  setNickname(nickname: string) {
    this.setState({ nickname });
  }

  toggleFavoriteRegion(label: string): boolean {
    if (this.state.favoriteRegions.includes(label)) {
      this.setState({ favoriteRegions: this.state.favoriteRegions.filter((r) => r !== label) });
      return true;
    }
    if (this.state.favoriteRegions.length >= 10) return false;
    this.setState({ favoriteRegions: [...this.state.favoriteRegions, label] });
    return true;
  }

  setAlarmSettings(patch: Partial<AppState['alarmSettings']>) {
    this.setState({ alarmSettings: { ...this.state.alarmSettings, ...patch } });
  }
}

/** 앱 전역에서 쓰는 단일 스토어 인스턴스. */
export const appStore = new MockStore();
