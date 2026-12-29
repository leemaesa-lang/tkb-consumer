import { useEffect, useRef, useState } from 'react';
import BottomNav from './components/BottomNav';
import CouponDetailSheet from './components/CouponDetailSheet';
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

export default function App() {
  const state = useAppStore();
  const [tab, setTab] = useState<MainTab>('home');
  const [regionOpen, setRegionOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [noticeOpen, setNoticeOpen] = useState(false);
  const [detailCouponId, setDetailCouponId] = useState<string | null>(null);
  const [detailScrollToReview, setDetailScrollToReview] = useState(false);
  const [walletTab, setWalletTab] = useState<string>('사용가능');
  const [reserveCouponId, setReserveCouponId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [toastAction, setToastAction] = useState<{ label: string; onClick: () => void } | null>(null);
  const toastTimer = useRef<number | null>(null);

  const unreadCount = state.notices.filter((n) => !n.read).length;
  const detailCoupon = detailCouponId ? (state.coupons.find((c) => c.id === detailCouponId) ?? null) : null;
  const reserveCoupon = reserveCouponId
    ? (state.wallet.find((c) => c.id === reserveCouponId) ?? state.coupons.find((c) => c.id === reserveCouponId) ?? null)
    : null;

  const showToast = (message: string) => {
    setToast(message);
    setToastAction(null);
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 2400);
  };

  const showClaimToast = (message: string) => {
    setToast(message);
    setToastAction({
      label: '쿠폰함 보기',
      onClick: () => {
        setDetailCouponId(null);
        setTab('wallet');
        setToast(null);
        setToastAction(null);
      },
    });
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => {
      setToast(null);
      setToastAction(null);
    }, 4000);
  };

  useEffect(() => {
    return () => {
      if (toastTimer.current) window.clearTimeout(toastTimer.current);
    };
  }, []);

  const handleLocation = () => {
    regionActions.setRegion(DEFAULT_REGION);
    showToast('산본동으로 맞췄어요.');
    if (tab === 'profile') setTab('home');
  };

  const handleSearchSubmit = (value: string) => {
    searchActions.submit(value);
    if (value.trim() && tab !== 'home') setTab('home');
  };

  return (
    <div className="flex min-h-dvh items-center justify-center bg-[#e9edf2] sm:py-6">
      <div className="phone-frame relative flex h-dvh w-full max-w-[430px] flex-col overflow-hidden bg-canvas max-[430px]:h-dvh sm:h-[844px] sm:max-h-[92dvh] sm:rounded-[40px] sm:border-[10px] sm:border-[#111827] sm:shadow-2xl">
        <TopBar
          region={state.region}
          hideRegion={tab === 'profile'}
          unreadCount={unreadCount}
          onRegionClick={() => setRegionOpen(true)}
          onLocationClick={handleLocation}
          onSearchClick={() => setSearchOpen(true)}
          onNoticeClick={() => setNoticeOpen(true)}
        />

        <main className="smooth-scroll min-h-0 flex-1 overflow-y-auto overscroll-contain">
          {tab === 'home' ? (
            <HomeScreen
              onOpenCoupon={(coupon) => { setDetailScrollToReview(false); setDetailCouponId(coupon.id); }}
              onToast={showToast}
              onClaimToast={showClaimToast}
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
              onOpenCoupon={(coupon) => { setDetailScrollToReview(false); setDetailCouponId(coupon.id); }}
              onOpenReview={(coupon) => { setDetailScrollToReview(true); setDetailCouponId(coupon.id); }}
              onExperienceChat={(exp) => {
                const roomId = communityActions.ensureExperienceChat(exp);
                communityActions.openChat(roomId, { kind: '쿠폰함', tab: '체험단' });
                setTab('community');
              }}
              walletTab={walletTab}
              onWalletTabChange={setWalletTab}
              onToast={showToast}
            />
          ) : null}

          {tab === 'experience' ? (
            <ExperienceScreen
              onToast={showToast}
              onOpenChat={(roomId) => {
                communityActions.openChat(roomId, { kind: '쿠폰함', tab: '체험단' });
                setTab('community');
              }}
            />
          ) : null}

          {tab === 'community' ? (
            <CommunityScreen
              onToast={showToast}
              onReturnToWallet={(walletTabName) => { setWalletTab(walletTabName); setTab('wallet'); }}
            />
          ) : null}

          {tab === 'profile' ? <ProfileScreen onToast={showToast} /> : null}
        </main>

        <BottomNav active={tab} onChange={setTab} />

        <RegionPanel
          open={regionOpen}
          region={state.region}
          onClose={() => setRegionOpen(false)}
          onSelect={regionActions.setRegion}
        />

        <SearchOverlay
          open={searchOpen}
          query={state.searchInput}
          recent={state.recentKeywords}
          onClose={() => setSearchOpen(false)}
          onQueryChange={searchActions.setInput}
          onSubmit={handleSearchSubmit}
          onClearRecent={searchActions.clearRecent}
        />

        <NoticeSheet
          open={noticeOpen}
          notices={state.notices}
          onClose={() => setNoticeOpen(false)}
          onMarkAllRead={noticeActions.markAllRead}
        />

        <CouponDetailSheet
          coupon={detailCoupon}
          scrollToReview={detailScrollToReview}
          reviews={state.couponReviews.filter((r) => r.couponId === detailCoupon?.id)}
          liked={detailCoupon ? state.likedIds.includes(detailCoupon.id) : false}
          owned={detailCoupon ? state.wallet.some((c) => c.id === detailCoupon.id) : false}
          recommended={detailCoupon ? state.recommendedCouponIds.includes(detailCoupon.id) : false}
          onToggleRecommend={couponActions.toggleRecommend}
          jobApplied={detailCoupon ? state.jobAppliedIds.includes(detailCoupon.id) : false}
          onClose={() => { setDetailCouponId(null); setDetailScrollToReview(false); }}
          onToggleLike={couponActions.toggleLike}
          onClaim={(coupon: Coupon) => {
            couponActions.claim(coupon);
            showClaimToast(`${coupon.storeName} 쿠폰을 받았어요.`);
          }}
          onApplyJob={(coupon: Coupon) => couponActions.applyJob(coupon.id)}
          onCancelJob={(coupon: Coupon) => couponActions.cancelJob(coupon.id)}
          onReserve={(coupon) => setReserveCouponId(coupon.id)}
          onToast={showToast}
        />

        <ReservationSheet
          coupon={reserveCoupon}
          onClose={() => setReserveCouponId(null)}
          onConfirm={showToast}
        />

        {toast ? (
          <div className="animate-pop absolute bottom-[96px] left-1/2 z-[60] w-[calc(100%-40px)] max-w-[350px] -translate-x-1/2 rounded-xl bg-ink px-4 py-3 text-center text-[15px] font-extrabold leading-relaxed text-white shadow-sheet" style={{ marginBottom: 'env(safe-area-inset-bottom)' }}>
            <span className="block">{toast}</span>
            {toastAction ? (
              <button
                type="button"
                onClick={toastAction.onClick}
                className="mt-2 inline-flex h-10 items-center justify-center rounded-xl bg-white px-4 text-[15px] font-extrabold text-ink"
              >
                {toastAction.label}
              </button>
            ) : null}
          </div>
        ) : null}
      </div>
    </div>
  );
}
