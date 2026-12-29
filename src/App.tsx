import { useEffect, useMemo, useRef, useState } from 'react';
import BottomNav from './components/BottomNav';
import CouponDetailSheet from './components/CouponDetailSheet';
import NoticeSheet from './components/NoticeSheet';
import RegionPanel from './components/RegionPanel';
import ReservationSheet from './components/ReservationSheet';
import SearchOverlay from './components/SearchOverlay';
import TopBar from './components/TopBar';
import { COUPONS, DEFAULT_REGION, INITIAL_NOTICES, INITIAL_WALLET } from './data/mockData';
import type { Coupon, MainTab, NoticeItem, Region, WalletCoupon } from './data/types';
import CommunityScreen from './screens/CommunityScreen';
import ExperienceScreen from './screens/ExperienceScreen';
import HomeScreen from './screens/HomeScreen';
import ProfileScreen from './screens/ProfileScreen';
import WalletScreen from './screens/WalletScreen';

export default function App() {
  const [tab, setTab] = useState<MainTab>('home');
  const [region, setRegion] = useState<Region>(DEFAULT_REGION);
  const [regionOpen, setRegionOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [noticeOpen, setNoticeOpen] = useState(false);
  const [searchInput, setSearchInput] = useState('');
  const [searchKeyword, setSearchKeyword] = useState('');
  const [recentKeywords, setRecentKeywords] = useState<string[]>(['산본역 맛집']);
  const [notices, setNotices] = useState<NoticeItem[]>(INITIAL_NOTICES);
  const [likedIds, setLikedIds] = useState<Set<string>>(() => new Set(['c2']));
  const [wallet, setWallet] = useState<WalletCoupon[]>(INITIAL_WALLET);
  const [detailCoupon, setDetailCoupon] = useState<Coupon | null>(null);
  const [reserveCoupon, setReserveCoupon] = useState<Coupon | null>(null);
  const [appliedIds, setAppliedIds] = useState<Set<string>>(() => new Set());
  const [nickname, setNickname] = useState('산본주민');
  const [favoriteRegions, setFavoriteRegions] = useState<string[]>(['산본동']);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<number | null>(null);

  const unreadCount = notices.filter((n) => !n.read).length;
  const ownedIds = useMemo(() => new Set(wallet.map((c) => c.id)), [wallet]);

  const showToast = (message: string) => {
    setToast(message);
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 2400);
  };

  useEffect(() => {
    return () => {
      if (toastTimer.current) window.clearTimeout(toastTimer.current);
    };
  }, []);

  const toggleLike = (id: string) => {
    setLikedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const claimCoupon = (coupon: Coupon) => {
    setWallet((prev) => {
      if (prev.some((c) => c.id === coupon.id)) return prev;
      return [{ ...coupon, expiresAt: '2027-01-31', pinVerified: false }, ...prev];
    });
    showToast(`${coupon.storeName} 쿠폰을 받았어요. 쿠폰함에서 확인하세요.`);
  };

  const handleLocation = () => {
    setRegion(DEFAULT_REGION);
    showToast('현 위치를 산본동 권역으로 맞췄어요.');
    if (tab === 'profile') setTab('home');
  };

  const handleSearchSubmit = (value: string) => {
    const keyword = value.trim();
    setSearchKeyword(keyword);
    setSearchInput(keyword);
    if (keyword) {
      setRecentKeywords((prev) => [keyword, ...prev.filter((k) => k !== keyword)].slice(0, 8));
      if (tab !== 'home') setTab('home');
    }
  };

  const handleTabChange = (next: MainTab) => {
    setTab(next);
  };

  const toggleFavoriteRegion = (label: string) => {
    setFavoriteRegions((prev) => {
      if (prev.includes(label)) return prev.filter((r) => r !== label);
      if (prev.length >= 10) {
        showToast('관심 지역은 최대 10곳까지 선택할 수 있어요.');
        return prev;
      }
      return [...prev, label];
    });
  };

  return (
    <div className="flex min-h-dvh items-center justify-center bg-[#e9edf2] sm:py-6">
      <div className="phone-frame relative flex h-dvh w-full max-w-[430px] flex-col overflow-hidden bg-[#f7f8fa] max-[430px]:h-dvh sm:h-[844px] sm:max-h-[92dvh] sm:rounded-[40px] sm:border-[10px] sm:border-[#111827] sm:shadow-2xl">
        <TopBar
          region={region}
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
              region={region}
              coupons={COUPONS}
              likedIds={likedIds}
              ownedIds={ownedIds}
              searchKeyword={searchKeyword}
              onToggleLike={toggleLike}
              onOpenCoupon={setDetailCoupon}
              onClaimCoupon={claimCoupon}
              onClearSearch={() => {
                setSearchKeyword('');
                setSearchInput('');
              }}
            />
          ) : null}

          {tab === 'wallet' ? (
            <WalletScreen
              wallet={wallet}
              likedIds={likedIds}
              onVerifyPin={(id) =>
                setWallet((prev) => prev.map((c) => (c.id === id ? { ...c, pinVerified: true } : c)))
              }
              onCancel={(id) => {
                setWallet((prev) => prev.filter((c) => c.id !== id));
                showToast('쿠폰 보유가 취소됐어요.');
              }}
              onReserve={(coupon) => setReserveCoupon(coupon)}
              onChat={(coupon) => {
                setTab('community');
                showToast(`${coupon.storeName} 채팅으로 이동했어요.`);
              }}
              onToast={showToast}
            />
          ) : null}

          {tab === 'experience' ? (
            <ExperienceScreen
              region={region}
              appliedIds={appliedIds}
              onApply={(id) =>
                setAppliedIds((prev) => {
                  const next = new Set(prev);
                  next.add(id);
                  return next;
                })
              }
              onToast={showToast}
            />
          ) : null}

          {tab === 'community' ? <CommunityScreen onToast={showToast} /> : null}

          {tab === 'profile' ? (
            <ProfileScreen
              nickname={nickname}
              favoriteRegions={favoriteRegions}
              onNicknameChange={setNickname}
              onToggleFavoriteRegion={toggleFavoriteRegion}
              onToast={showToast}
            />
          ) : null}
        </main>

        <BottomNav active={tab} onChange={handleTabChange} />

        <RegionPanel open={regionOpen} region={region} onClose={() => setRegionOpen(false)} onSelect={setRegion} />

        <SearchOverlay
          open={searchOpen}
          query={searchInput}
          recent={recentKeywords}
          onClose={() => setSearchOpen(false)}
          onQueryChange={setSearchInput}
          onSubmit={handleSearchSubmit}
          onClearRecent={() => setRecentKeywords([])}
        />

        <NoticeSheet
          open={noticeOpen}
          notices={notices}
          onClose={() => setNoticeOpen(false)}
          onMarkAllRead={() => setNotices((prev) => prev.map((n) => ({ ...n, read: true })))}
        />

        <CouponDetailSheet
          coupon={detailCoupon}
          liked={detailCoupon ? likedIds.has(detailCoupon.id) : false}
          owned={detailCoupon ? ownedIds.has(detailCoupon.id) : false}
          onClose={() => setDetailCoupon(null)}
          onToggleLike={toggleLike}
          onClaim={claimCoupon}
          onReserve={(coupon) => setReserveCoupon(coupon)}
          onToast={showToast}
        />

        <ReservationSheet coupon={reserveCoupon} onClose={() => setReserveCoupon(null)} onConfirm={showToast} />

        {toast ? (
          <div className="animate-pop absolute bottom-[96px] left-1/2 z-[60] w-[calc(100%-40px)] max-w-[350px] -translate-x-1/2 rounded-full bg-ink px-4 py-3 text-center text-[13px] font-semibold leading-relaxed text-white shadow-sheet" style={{ marginBottom: 'env(safe-area-inset-bottom)' }}>
            {toast}
          </div>
        ) : null}
      </div>
    </div>
  );
}
