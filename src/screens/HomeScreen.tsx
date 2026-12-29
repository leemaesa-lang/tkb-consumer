import { useMemo, useState } from 'react';
import { Briefcase, SearchX, X } from 'lucide-react';
import CouponCard from '../components/CouponCard';
import InstallBanner from '../components/InstallBanner';
import { CATEGORIES, REGIONS } from '../data/mockData';
import { distanceMeters } from '../services/location';
import type { Coupon, SortKey } from '../data/types';
import { useAppStore } from '../hooks/useAppStore';
import { couponActions, filterActions, regionActions, searchActions } from '../services/actions';
import { daysUntilLocalDate, localDateKey } from '../utils/format';

interface Props {
  onOpenCoupon: (coupon: Coupon) => void;
  onOpenMedia?: (coupon: Coupon) => void;
  onGoWallet: () => void;
}

const SORTS: Array<{ id: SortKey; label: string }> = [
  { id: 'distance', label: '거리순' },
  { id: 'discount', label: '할인순' },
  { id: 'popular', label: '인기순' },
  { id: 'deadline', label: '마감순' },
  { id: 'jobs', label: '알바 모집' },
];

export default function HomeScreen({ onOpenCoupon, onOpenMedia, onGoWallet }: Props) {
  const state = useAppStore();
  const { region, regionSelection, regionNotice, categoryId, subCategory, sort, searchKeyword, coupons, likedIds, wallet, jobAppliedIds, cancelledJobIds, gpsPosition } = state;
  const [showDealFab, setShowDealFab] = useState(true);

  const activeCategory = CATEGORIES.find((cat) => cat.id === categoryId) ?? CATEGORIES[0];
  const todayKey = localDateKey();

  const filtered = useMemo(() => {
    let list = coupons.filter((coupon) => {
      if (!regionSelection.wholeGu && regionSelection.regionIds.length > 0 && !regionSelection.regionIds.includes(coupon.regionId) && coupon.regionId !== 'sanbon') return false;
      if (!regionSelection.wholeGu && regionSelection.regionIds.length === 0 && coupon.regionId !== 'sanbon' && !coupon.regionLabel.includes('전국')) return false;
      if (!coupon.regionLabel.includes('산본')) return false;
      if (categoryId !== 'all' && coupon.categoryId !== categoryId) return false;
      if (subCategory && coupon.subCategory !== subCategory) return false;
      if (searchKeyword) {
        const haystack = `${coupon.storeName} ${coupon.benefit} ${coupon.subCategory} ${coupon.regionLabel}`.toLowerCase();
        if (!haystack.includes(searchKeyword.toLowerCase())) return false;
      }
      return true;
    });

    if (!searchKeyword) {
      if (sort === 'jobs') {
        list = list.filter((c) => c.isJob);
      } else {
        list = list.filter((c) => !c.isJob);
      }
    }
    if (sort === 'distance') {
      if (gpsPosition) {
        const regionById = new Map(REGIONS.map((r) => [r.id, r]));
        list = [...list].sort((a, b) => {
          const ra = regionById.get(a.regionId);
          const rb = regionById.get(b.regionId);
          const da = ra ? distanceMeters(gpsPosition.lat, gpsPosition.lng, ra.lat, ra.lng) : a.distanceKm * 1000;
          const db = rb ? distanceMeters(gpsPosition.lat, gpsPosition.lng, rb.lat, rb.lng) : b.distanceKm * 1000;
          return da - db;
        });
      } else {
        list = [...list].sort((a, b) => a.distanceKm - b.distanceKm);
      }
    } else if (sort === 'discount') {
      list = [...list].sort((a, b) => b.discountRate - a.discountRate);
    } else if (sort === 'popular') {
      list = [...list].sort((a, b) => b.popularity - a.popularity);
    } else if (sort === 'deadline') {
      list = [...list].sort((a, b) => (daysUntilLocalDate(a.usageEndDate) ?? Number.MAX_SAFE_INTEGER) - (daysUntilLocalDate(b.usageEndDate) ?? Number.MAX_SAFE_INTEGER));
    }
    return list;
  }, [coupons, region.id, categoryId, subCategory, sort, searchKeyword, gpsPosition, todayKey]);

  // 홈 카드 받기: 상세를 열지 않고 발급한다. 성공하면 바로 쿠폰함 사용가능으로 이동한다.
  const handleClaim = (coupon: Coupon) => {
    if (couponActions.claim(coupon)) {
      onGoWallet();
    } else if (coupon.originalPrice - coupon.salePrice >= 10000) {
      regionActions.setNotice('혜택액 1만 원 이상 쿠폰은 정회원 멤버십이 필요해요. 설정에서 정회원으로 가입해 주세요.');
    }
  };

  return (
    <div className="relative pb-28">
      {regionNotice ? (
        <div className="border-b border-line bg-white px-4 py-2.5">
          <div className="flex items-center justify-between gap-3 rounded-2xl bg-soft px-4 py-3 ring-1 ring-line">
            <p className="text-[15px] font-extrabold text-gray-800">{regionNotice}</p>
            <button
              type="button"
              onClick={() => regionActions.setNotice('')}
              aria-label="지역 안내 닫기"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sub active:bg-gray-200"
            >
              <X size={17} />
            </button>
          </div>
        </div>
      ) : null}
      <InstallBanner />
      <div className="border-b border-line bg-white px-4 pb-2 pt-3">
        <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-1" aria-label="대분류">
          {CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => filterActions.setCategory(cat.id)}
              aria-pressed={categoryId === cat.id}
              className={`flex min-h-9 shrink-0 items-center justify-center rounded-full px-3 py-2 text-[15px] font-bold leading-[1.2] ${
                categoryId === cat.id ? 'bg-[#212529] text-white' : 'border border-line bg-[#F8F9FA] font-semibold text-[#333D4B]'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        {categoryId !== 'all' && activeCategory.subs.length > 0 ? (
          <div className="no-scrollbar mt-1.5 flex gap-1.5 overflow-x-auto pb-1" aria-label="소분류">
            {activeCategory.subs.map((sub) => (
              <button
                key={sub}
                type="button"
                onClick={() => filterActions.setSubCategory(subCategory === sub ? null : sub)}
                aria-pressed={subCategory === sub}
                className={`flex min-h-9 shrink-0 items-center justify-center rounded-full px-3 py-2 text-[14px] font-bold leading-[1.2] ${
                  subCategory === sub ? 'bg-[#212529] text-white' : 'border border-line bg-[#F8F9FA] font-semibold text-[#333D4B]'
                }`}
              >
                {sub}
              </button>
            ))}
          </div>
        ) : null}
      </div>

      <div className="border-b border-line bg-white px-0.5">
        <div className="grid grid-cols-5 gap-0.5" role="tablist" aria-label="정렬">
          {SORTS.map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={sort === item.id}
              onClick={() => filterActions.setSort(item.id)}
              className={`flex min-h-11 w-full items-center justify-center border-b-2 px-1 pb-2 pt-2.5 text-[14px] leading-[1.2] ${
                sort === item.id ? 'border-ink font-extrabold text-ink' : 'border-transparent font-semibold text-[#333D4B]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      <section className="bg-white">
        {searchKeyword ? (
          <div className="px-4 pt-3">
            <div className="flex items-center justify-between rounded-2xl bg-soft px-4 py-3 ring-1 ring-line">
              <p className="text-[16px] text-gray-700">
                ‘<b>{searchKeyword}</b>’ 검색 결과
              </p>
              <button type="button" onClick={searchActions.clear} className="flex h-10 items-center gap-1 text-[15px] font-extrabold text-ink">
                <X size={16} /> 지우기
              </button>
            </div>
          </div>
        ) : null}

        {filtered.length === 0 ? (
          <div className="flex flex-col items-center px-4 py-16 text-center">
            <SearchX size={44} className="text-sub" />
            <p className="mt-3 text-[17px] font-extrabold text-gray-700">조건에 맞는 쿠폰이 없어요.</p>
          </div>
        ) : (
          <ul className="bg-white">
            {filtered.map((coupon) => (
              <li key={coupon.id}>
                <CouponCard
                  coupon={coupon}
                  liked={likedIds.includes(coupon.id)}
                  owned={wallet.some((c) => c.id === coupon.id)}
                  jobApplied={jobAppliedIds.includes(coupon.id)}
                  jobCancelled={cancelledJobIds.includes(coupon.id)}
                  onToggleLike={couponActions.toggleLike}
                  onOpen={onOpenCoupon}
                  onOpenMedia={onOpenMedia}
                  onClaim={handleClaim}
                  onApplyJob={(c) => couponActions.applyJob(c.id)}
                  onCancelJob={(c) => couponActions.cancelJob(c.id)}
                />
              </li>
            ))}
          </ul>
        )}
      </section>

      {showDealFab ? (
        <div className="absolute bottom-3 right-3 z-20 flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              filterActions.setSort('deadline');
              onOpenCoupon(coupons.find((c) => daysUntilLocalDate(c.usageEndDate) === 0) ?? coupons[0]);
            }}
            className="flex h-[52px] items-center gap-1.5 rounded-full bg-brand px-5 text-[16px] font-extrabold text-white shadow-fab"
          >
            <Briefcase size={17} className="text-brand" />
            오늘의 마감 특가
          </button>
          <button
            type="button"
            aria-label="마감 특가 닫기"
            onClick={() => setShowDealFab(false)}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white text-gray-600 shadow ring-1 ring-line"
          >
            <X size={17} />
          </button>
        </div>
      ) : null}
    </div>
  );
}
