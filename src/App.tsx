import { useEffect, useRef, useState } from 'react';
import { Loader2 } from 'lucide-react';
import BottomNav from './components/BottomNav';
import CouponDetailSheet from './components/CouponDetailSheet';
import CouponMediaViewer from './components/CouponMediaViewer';
import NoticeSheet from './components/NoticeSheet';
import RegionPanel from './components/RegionPanel';
import ReservationSheet from './components/ReservationSheet';
import SearchOverlay from './components/SearchOverlay';
import TopBar from './components/TopBar';
import { DEFAULT_REGION } from './data/mockData';
import type { Coupon, MainTab } from './data/types';
import { useAppStore } from './hooks/useAppStore';
import CommunityScreen from './screens/CommunityScreen';
import ExperienceScreen from './screens/ExperienceScreen';
import HomeScreen from './screens/HomeScreen';
import ProfileScreen from './screens/ProfileScreen';
import WalletScreen from './screens/WalletScreen';
import { communityActions, couponActions, noticeActions, regionActions, searchActions } from './services/actions';
import { appStore } from './services/store';
import { getCurrentRegion } from './services/location';
import { refreshActions } from './services/actions';
import { localDateKey } from './utils/format';

export default function App() {
  const state = useAppStore();
  const [, setLocalDay] = useState(() => localDateKey());
  const [tab, setTab] = useState<MainTab>('home');
  const [regionOpen, setRegionOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [noticeOpen, setNoticeOpen] = useState(false);
  const [detailCouponId, setDetailCouponId] = useState<string | null>(null);
  const [mediaCouponId, setMediaCouponId] = useState<string | null>(null);
  const [walletTab, setWalletTab] = useState<string>('사용가능');
  const [reserveCouponId, setReserveCouponId] = useState<string | null>(null);
  const [locating, setLocating] = useState(false);

  const unreadCount = state.notices.filter((n) => !n.read).length;
  const detailCoupon = detailCouponId ? (state.coupons.find((c) => c.id === detailCouponId) ?? null) : null;
  const mediaCoupon = mediaCouponId ? (state.coupons.find((c) => c.id === mediaCouponId) ?? null) : null;
  const reserveCoupon = reserveCouponId
    ? (state.wallet.find((c) => c.id === reserveCouponId) ?? state.coupons.find((c) => c.id === reserveCouponId) ?? null)
    : null;

  const goWallet = () => {
    setDetailCouponId(null);
    setMediaCouponId(null);
    setWalletTab('사용가능');
    setTab('wallet');
  };

  const handleMediaClaim = (coupon: Coupon) => {
    const ok = couponActions.claim(coupon);
    if (ok) goWallet();
    return ok;
  };

  // 하단 메뉴를 누르면 알림·검색·상세 등 열려 있던 패널을 닫고 해당 탭으로 이동한다.
  // 쿠폰함·체험단은 진입 시 미확인 배지를 해제한다.
  const handleMainTab = (next: MainTab) => {
    setRegionOpen(false);
    setSearchOpen(false);
    setNoticeOpen(false);
    setDetailCouponId(null);
    setMediaCouponId(null);
    setReserveCouponId(null);
    if (next === 'wallet') {
      setWalletTab('사용가능');
      noticeActions.markReadByKind('coupon');
    }
    if (next === 'experience') noticeActions.markReadByKind('experience');
    if (next === 'community') communityActions.closeChat();
    setTab(next);
  };

  const handleLocation = () => {
    // GPS 좌표를 행정동 경계로 판정해 쿠폰·커뮤니티 공통 지역으로 함께 적용한다.
    // 권한 거부·오차 초과·경계 걸침이면 기존 지역을 그대로 유지한다.
    if (locating) return;
    setLocating(true);
    void getCurrentRegion()
      .then((found) => {
        if (found) {
          appStore.applyGpsRegion(found.region, found.position);
          regionActions.setNotice('');
        } else {
          regionActions.setNotice('위치를 확인할 수 없어요. 기기 위치 권한을 허용해 주세요. 검색 지역은 유지됩니다.');
        }
      })
      .finally(() => setLocating(false));
    if (tab === 'profile') setTab('home');
  };

  const handleSearchSubmit = (value: string) => {
    searchActions.submit(value);
    if (value.trim() && tab !== 'home') setTab('home');
  };

  // 당김 새로고침: 맨 위에서 아래로 당겼을 때만 상단 인디케이터만 짧게 보인다.
  // 안내 문구·토스트·모달은 띄우지 않고, 화면 이동 없이 현재 스크롤 위치를 유지한다.
  const mainRef = useRef<HTMLElement | null>(null);
  const pullStartYRef = useRef<number | null>(null);
  const [pullDistance, setPullDistance] = useState(0);
  const [pullArmed, setPullArmed] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const PULL_THRESHOLD = 64;

  useEffect(() => {
    let timerId: number | undefined;
    const scheduleNextLocalDay = () => {
      const now = new Date();
      const nextMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
      timerId = window.setTimeout(() => {
        setLocalDay(localDateKey());
        scheduleNextLocalDay();
      }, Math.max(1, nextMidnight.getTime() - now.getTime() + 20));
    };
    const refreshWhenVisible = () => {
      if (document.visibilityState === 'visible') setLocalDay(localDateKey());
    };
    scheduleNextLocalDay();
    document.addEventListener('visibilitychange', refreshWhenVisible);
    return () => {
      if (timerId !== undefined) window.clearTimeout(timerId);
      document.removeEventListener('visibilitychange', refreshWhenVisible);
    };
  }, []);

  const pullStart = (clientY: number) => {
    if (refreshing) return;
    const el = mainRef.current;
    if (!el || el.scrollTop > 0) return;
    pullStartYRef.current = clientY;
  };

  const pullMove = (clientY: number) => {
    if (pullStartYRef.current === null || refreshing) return;
    const el = mainRef.current;
    if (!el || el.scrollTop > 0) {
      pullStartYRef.current = null;
      setPullDistance(0);
      setPullArmed(false);
      return;
    }
    const dist = clientY - pullStartYRef.current;
    if (dist <= 0) {
      setPullDistance(0);
      setPullArmed(false);
      return;
    }
    setPullDistance(Math.min(dist, 84));
    setPullArmed(dist >= PULL_THRESHOLD);
  };

  const pullEnd = () => {
    const armed = pullArmed;
    pullStartYRef.current = null;
    setPullDistance(0);
    setPullArmed(false);
    if (!armed || refreshing) return;
    const el = mainRef.current;
    const pos = el ? el.scrollTop : 0;
    setRefreshing(true);
    void refreshActions.refreshExposure().then(() => {
      if (el) el.scrollTop = pos;
      setRefreshing(false);
    });
  };

  return (
    <div className="flex min-h-dvh items-center justify-center bg-white sm:py-6">
      <div className="phone-frame relative flex h-dvh w-full max-w-[390px] flex-col overflow-hidden bg-canvas max-[430px]:h-dvh max-[430px]:max-w-none sm:h-[844px] sm:max-h-[90dvh] sm:rounded-[40px] sm:border-[10px] sm:border-[#111827] sm:shadow-2xl">
        <TopBar
          region={state.region}
          regionLabel={state.regionSelection.wholeGu ? '군포시 전체' : (state.regionSelection.regionIds.length > 0 ? state.region.label : '동네 선택')}
          hideRegion={tab === 'profile'}
          unreadCount={unreadCount}
          onRegionClick={() => setRegionOpen(true)}
          onLocationClick={handleLocation}
          onSearchClick={() => setSearchOpen(true)}
          onNoticeClick={() => setNoticeOpen(true)}
        />

        <main
          ref={mainRef}
          className="smooth-scroll min-h-0 flex-1 overflow-y-auto overscroll-contain"
          onTouchStart={(e) => pullStart(e.touches[0].clientY)}
          onTouchMove={(e) => pullMove(e.touches[0].clientY)}
          onTouchEnd={pullEnd}
          onTouchCancel={pullEnd}
          onMouseDown={(e) => pullStart(e.clientY)}
          onMouseMove={(e) => pullMove(e.clientY)}
          onMouseUp={pullEnd}
          onMouseLeave={pullEnd}
        >
          {tab === 'home' ? (
            <HomeScreen
              onOpenCoupon={(coupon) => setDetailCouponId(coupon.id)}
              onOpenMedia={(coupon) => setMediaCouponId(coupon.id)}
              onGoWallet={goWallet}
            />
          ) : null}

          {tab === 'wallet' ? (
            <WalletScreen
              onReserve={(coupon) => setReserveCouponId(coupon.id)}
              onChat={(coupon) => {
                const roomId = couponActions.ensureCouponChatRoom(coupon.id, `${coupon.storeName} 예약 문의`);
                communityActions.openChat(roomId, { kind: '쿠폰함', tab: '사용가능' });
                setTab('community');
              }}
              onOpenCoupon={(coupon) => setDetailCouponId(coupon.id)}
              onOpenReview={(coupon) => setDetailCouponId(coupon.id)}
              onExperienceChat={(exp) => {
                const roomId = communityActions.ensureExperienceChat(exp);
                communityActions.openChat(roomId, { kind: '쿠폰함', tab: '체험단' });
                setTab('community');
              }}
              walletTab={walletTab}
              onWalletTabChange={setWalletTab}
            />
          ) : null}

          {tab === 'experience' ? (
            <ExperienceScreen
              onOpenChat={(roomId) => {
                communityActions.openChat(roomId, { kind: '쿠폰함', tab: '체험단' });
                setTab('community');
              }}
            />
          ) : null}

          {tab === 'community' ? (
            <CommunityScreen
              onReturnToWallet={(walletTabName) => { setWalletTab(walletTabName); setTab('wallet'); }}
            />
          ) : null}

          {tab === 'profile' ? <ProfileScreen /> : null}
        </main>

        {(pullDistance > 0 || refreshing) ? (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 z-40 flex items-center justify-center gap-2 py-2"
            style={{
              top: 'calc(env(safe-area-inset-top) + 58px)',
              opacity: refreshing ? 1 : Math.min(1, pullDistance / PULL_THRESHOLD),
            }}
          >
            <Loader2
              size={18}
              className={`text-brand ${refreshing ? 'animate-spin' : ''}`}
              style={refreshing ? undefined : { transform: `rotate(${pullDistance * 4}deg)` }}
            />
            <span
              className="block h-[3px] w-16 rounded-full bg-brand"
              style={{
                transform: `scaleX(${refreshing ? 1 : Math.max(0.2, pullDistance / PULL_THRESHOLD)})`,
                transformOrigin: 'left center',
              }}
            />
          </div>
        ) : null}

        <BottomNav active={tab} onChange={handleMainTab} />

        <RegionPanel
          open={regionOpen}
          selection={state.regionSelection}
          onClose={() => setRegionOpen(false)}
          onApply={regionActions.setRegionSelection}
          onNotice={regionActions.setNotice}
        />

        <SearchOverlay
          open={searchOpen}
          query={state.searchInput}
          recent={state.recentKeywords}
          onClose={() => setSearchOpen(false)}
          onQueryChange={searchActions.setInput}
          onSubmit={handleSearchSubmit}
          onClearRecent={searchActions.clearRecent}
          onOpenCoupon={(coupon) => {
            setDetailCouponId(coupon.id);
            setTab('home');
          }}
        />

        <NoticeSheet
          open={noticeOpen}
          notices={state.notices}
          onClose={() => setNoticeOpen(false)}
          onMarkAllRead={noticeActions.markAllRead}
        />

        <CouponDetailSheet
          coupon={detailCoupon}
          reviews={state.couponReviews.filter((r) => r.couponId === detailCoupon?.id)}
          liked={detailCoupon ? state.likedIds.includes(detailCoupon.id) : false}
          owned={detailCoupon ? state.wallet.some((c) => c.id === detailCoupon.id) : false}
          recommended={detailCoupon ? state.recommendedCouponIds.includes(detailCoupon.id) : false}
          onToggleRecommend={couponActions.toggleRecommend}
          jobApplied={detailCoupon ? state.jobAppliedIds.includes(detailCoupon.id) : false}
          jobCancelled={detailCoupon ? state.cancelledJobIds.includes(detailCoupon.id) : false}
          onClose={() => setDetailCouponId(null)}
          onToggleLike={couponActions.toggleLike}
          onClaim={(coupon: Coupon) => {
            const ok = couponActions.claim(coupon);
            if (ok) goWallet();
            return ok;
          }}
          onGoWallet={goWallet}
          onApplyJob={(coupon: Coupon) => couponActions.applyJob(coupon.id)}
          onCancelJob={(coupon: Coupon) => couponActions.cancelJob(coupon.id)}
          onGoJobHistory={() => {
            setDetailCouponId(null);
            setWalletTab('지원알바');
            setTab('wallet');
          }}
          onReserve={(coupon) => setReserveCouponId(coupon.id)}
        />

        <CouponMediaViewer
          coupon={mediaCoupon}
          owned={mediaCoupon ? state.wallet.some((c) => c.id === mediaCoupon.id) : false}
          onClose={() => setMediaCouponId(null)}
          onClaim={handleMediaClaim}
        />

        <ReservationSheet
          coupon={reserveCoupon}
          onClose={() => setReserveCouponId(null)}
          onConfirm={goWallet}
        />
      </div>
    </div>
  );
}
