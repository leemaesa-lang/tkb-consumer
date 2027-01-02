import { useEffect, useRef, useState } from 'react';
import { Loader2 } from 'lucide-react';
import BottomNav from './components/BottomNav';
import ConsumerLoginSheet from './components/ConsumerLoginSheet';
import CouponDetailSheet from './components/CouponDetailSheet';
import CouponMediaViewer from './components/CouponMediaViewer';
import NoticeSheet from './components/NoticeSheet';
import RegionPanel from './components/RegionPanel';
import ReservationSheet from './components/ReservationSheet';
import SearchOverlay from './components/SearchOverlay';
import TopBar from './components/TopBar';
import type { Coupon, MainTab } from './data/types';
import { useAppStore } from './hooks/useAppStore';
import CommunityScreen from './screens/CommunityScreen';
import ExperienceScreen from './screens/ExperienceScreen';
import HomeScreen from './screens/HomeScreen';
import ProfileScreen from './screens/ProfileScreen';
import WalletScreen from './screens/WalletScreen';
import { categoryActions, communityActions, couponActions, noticeActions, regionActions, regionalFeedActions, searchActions } from './services/actions';
import { ApiError, consumerAuth } from './services/api';
import { appStore } from './services/store';
import { regionAtPosition, requestCurrentPosition, watchVisibleCurrentPosition } from './services/location';
import { refreshActions } from './services/actions';
import { appVariant, guestActionsAvailable } from './services/app-variant';

const GPS_PERMISSION_NOTICE = '위치 권한이 거부되어 있습니다. 브라우저 또는 기기 설정에서 위치 권한을 허용해 주세요.';

export default function App() {
  const state = useAppStore();
  const isInternal = appVariant === 'internal';
  const permissionDeniedNoticeShown = useRef(false);
  const isStaging = appVariant === 'staging';
  useEffect(() => {
    void regionActions.loadCatalog();
    void regionActions.loadCanonicalRegionMappings();
    void categoryActions.loadCatalog();
  }, [isStaging]);

  const gpsPositionKey = state.gpsPosition
    ? `${state.gpsPosition.lat.toFixed(5)},${state.gpsPosition.lng.toFixed(5)}`
    : 'no-gps-fix';
  const couponRegionKey = `${state.regionSelection.regionIds.length === 0
    ? 'all-regions'
    : `${state.regionSelection.wholeGu ? 'whole:' : 'selected:'}${state.regionSelection.regionIds.join(',')}:${state.regionCatalogState}:${state.regions.length}`}|gps:${gpsPositionKey}`;
  useEffect(() => {
    void couponActions.loadPublicCoupons();
    void regionalFeedActions.reload();
  }, [couponRegionKey]);
  const [tab, setTab] = useState<MainTab>('home');
  const [regionOpen, setRegionOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [noticeOpen, setNoticeOpen] = useState(false);
  const [detailCouponId, setDetailCouponId] = useState<string | null>(null);
  useEffect(() => {
    if (detailCouponId) void couponActions.loadPublicCouponDetail(detailCouponId);
  }, [detailCouponId]);
  const [mediaCouponId, setMediaCouponId] = useState<string | null>(null);
  const [walletTab, setWalletTab] = useState<string>('사용가능');
  const [reserveCouponId, setReserveCouponId] = useState<string | null>(null);
  const [loginOpen, setLoginOpen] = useState(false);
  const [pendingClaim, setPendingClaim] = useState<Coupon | null>(null);
  const [locating, setLocating] = useState(false);

  // GPS 추적은 로그인·휴대폰 인증과 독립적으로 앱 진입 즉시 시작한다.
  // 내부 Preview만 기존 정책대로 제외하며, staging에서는 게스트 상태와 무관하게 실행한다.
  useEffect(() => {
    if (isInternal) return undefined;
    let active = true;
    const stop = watchVisibleCurrentPosition(
      (position) => {
        if (!active) return;
        permissionDeniedNoticeShown.current = false;
        if (appStore.getState().regionNotice === GPS_PERMISSION_NOTICE) regionActions.setNotice('');
        appStore.updateGpsPosition(position, null);
      },
      (error) => {
        if (!active || error?.code !== 1 || permissionDeniedNoticeShown.current) return;
        permissionDeniedNoticeShown.current = true;
        regionActions.setNotice(GPS_PERMISSION_NOTICE);
      },
    );
    return () => {
      active = false;
      stop();
    };
  }, [isInternal]);

  // 위치 catalog 준비 전 첫 GPS fix도 보관한 뒤 정본 행정동 코드로 다시 매핑한다.
  useEffect(() => {
    const position = state.gpsPosition;
    if (!position || state.regionCatalogState !== 'loaded' || state.regions.length === 0) return undefined;
    let active = true;
    void regionAtPosition(position, state.regions).then((region) => {
      if (!active || !region) return;
      const latest = appStore.getState();
      if (!latest.manualRegionSelected) {
        if (latest.gpsMappingUnavailable) appStore.setGpsMappingUnavailable(false);
        if (latest.region.id !== region.id) appStore.updateGpsPosition(position, region);
      }
    });
    return () => {
      active = false;
    };
  }, [state.gpsPosition, state.regionCatalogState, state.regions, state.manualRegionSelected, state.gpsMappingUnavailable]);

  const unreadCount = state.notices.filter((n) => !n.read).length;
  const regionLabel = state.gpsPosition && !state.manualRegionSelected
    ? state.region.label
    : state.regionSelection.wholeGu
      ? `${state.region.sigungu || state.region.sido} 전체`
      : state.regionSelection.regionIds.length > 0
        ? state.region.label
        : '동네 선택';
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

  const handleClaim = async (coupon: Coupon): Promise<boolean> => {
    if (!guestActionsAvailable(appVariant, consumerAuth.isAuthenticated())) {
      setPendingClaim(coupon);
      setLoginOpen(true);
      return false;
    }
    const ok = await couponActions.claim(coupon);
    if (ok) return true;
    if (!consumerAuth.isAuthenticated()) {
      if (!isStaging) {
        setPendingClaim(coupon);
        setLoginOpen(true);
      } else {
        regionActions.setNotice('쿠폰을 받지 못했습니다. 스테이징 API 응답을 확인해 주세요.');
      }
    }
    return false;
  };

  const handleClaimAndOpenWallet = async (coupon: Coupon): Promise<boolean> => {
    const claimed = await handleClaim(coupon);
    if (claimed) goWallet();
    return claimed;
  };

  const handleLogin = async (loginId: string, password: string): Promise<string | null> => {
    if (isInternal) return '내부 빌드에서는 일반 계정 로그인을 사용할 수 없어요.';
    try {
      await consumerAuth.login(loginId, password);
      setLoginOpen(false);
      const coupon = pendingClaim;
      setPendingClaim(null);
      if (coupon) {
        const claimed = await couponActions.claim(coupon);
        if (claimed) goWallet();
        else if (!consumerAuth.isAuthenticated()) {
          setPendingClaim(coupon);
          setLoginOpen(true);
        }
      }
      return null;
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) return '아이디 또는 비밀번호를 확인해 주세요.';
      if (error instanceof ApiError && error.status === 403 && error.code === 'secure_transport_required') return '현재 접속은 로그인 조건을 충족하지 않아요.';
      return '로그인할 수 없어요. 잠시 후 다시 시도해 주세요.';
    }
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
    if (locating) return;
    if (isInternal) {
      void requestCurrentPosition(true, () => regionActions.setNotice('내부 빌드에서는 브라우저 GPS를 요청하지 않습니다. 지역 매핑을 사용할 수 없어 쿠폰은 수동으로 지역을 선택해 확인해 주세요.'));
      if (tab === 'profile') setTab('home');
      return;
    }
    appStore.resumeGpsFollow();
    setLocating(true);
    void requestCurrentPosition(false).then((position) => {
      if (position) {
        appStore.updateGpsPosition(position, null);
      }
    }).finally(() => setLocating(false));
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
          regionLabel={regionLabel}
          staging={isStaging}
          internalVariant={isInternal}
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
              onClaim={handleClaim}
            />
          ) : null}

          {tab === 'wallet' ? (
            <WalletScreen
              onReserve={(coupon) => setReserveCouponId(coupon.id)}
              onChat={(coupon) => regionActions.setNotice(`${coupon.storeName} 쿠폰 문의는 확인된 채팅 API가 없어 연결할 수 없습니다.`)}
              onOpenCoupon={(coupon) => setDetailCouponId(coupon.id)}
              onClaim={handleClaim}
              onExperienceChat={(experience) => regionActions.setNotice(`${experience.storeName} 체험단 채팅은 확인된 서버 API가 없어 연결할 수 없습니다.`)}
              walletTab={walletTab}
              onWalletTabChange={setWalletTab}
            />
          ) : null}

          {tab === 'experience' ? (
            <ExperienceScreen
              onOpenCoupon={(coupon) => setDetailCouponId(coupon.id)}
              onOpenMedia={(coupon) => setMediaCouponId(coupon.id)}
              onClaim={handleClaim}
              onOpenChat={(roomId) => {
                communityActions.openChat(roomId, { kind: '목록' });
                setTab('community');
              }}
            />
          ) : null}

          {tab === 'community' ? (
            <CommunityScreen
              onReturnToWallet={(nextWalletTab) => {
                setWalletTab(nextWalletTab);
                setTab('wallet');
              }}
              onRequireLogin={() => setLoginOpen(true)}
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
          regions={state.regions}
          catalogState={state.regionCatalogState}
          onClose={() => setRegionOpen(false)}
          onApply={regionActions.setRegionSelection}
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
          onClaim={handleClaimAndOpenWallet}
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
          onClaim={handleClaimAndOpenWallet}
        />

        <ReservationSheet
          coupon={reserveCoupon}
          onClose={() => setReserveCouponId(null)}
          onConfirm={goWallet}
        />

        <ConsumerLoginSheet
          open={loginOpen && !isInternal}
          onClose={() => {
            setLoginOpen(false);
            setPendingClaim(null);
          }}
          onSubmit={handleLogin}
        />
      </div>
    </div>
  );
}
