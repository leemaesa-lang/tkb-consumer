import { useMemo, useState } from 'react';
import { Briefcase, X } from 'lucide-react';
import CouponCard from '../components/CouponCard';
import { CATEGORIES } from '../data/mockData';
import { distanceMeters } from '../services/location';
import { couponMatchesRegion } from '../services/coupon-region';
import type { Coupon, SortKey } from '../data/types';
import { useAppStore } from '../hooks/useAppStore';
import { couponActions, filterActions, regionActions, searchActions } from '../services/actions';
import { couponDday } from '../utils/format';

interface Props {
  onOpenCoupon: (coupon: Coupon) => void;
  onOpenMedia?: (coupon: Coupon) => void;
  onGoWallet: () => void;
  onClaim: (coupon: Coupon) => Promise<boolean>;
}

const SORTS: Array<{ id: SortKey; label: string }> = [
  { id: 'distance', label: '거리순' },
  { id: 'discount', label: '할인순' },
  { id: 'popular', label: '인기순' },
  { id: 'deadline', label: '마감순' },
];

export default function HomeScreen({ onOpenCoupon, onOpenMedia, onGoWallet, onClaim }: Props) {
  const state = useAppStore();
  const { regions, categories, regionSelection, gpsMappingUnavailable, manualRegionSelected, categoryId, subCategory, sort, searchKeyword, coupons, likedIds, wallet, jobAppliedIds, cancelledJobIds, gpsPosition } = state;
  const [showDealFab, setShowDealFab] = useState(true);

  const categoryOptions = categories.length > 0 ? categories : CATEGORIES.slice(1).map((category) => ({
    categoryCode: category.id,
    categoryName: category.label,
    subcategories: category.subs.map((subcategoryCode) => ({ subcategoryCode, subcategoryName: subcategoryCode })),
  }));
  const activeCategory = categoryOptions.find((cat) => cat.categoryCode === categoryId);
  const effectiveRegionIds = gpsMappingUnavailable && !manualRegionSelected ? ['__GPS_REGION_MAPPING_UNAVAILABLE__'] : regionSelection.regionIds;

  const filtered = useMemo(() => {
    let list = coupons.filter((coupon) => {
      if (!couponMatchesRegion(coupon, effectiveRegionIds)) return false;
      if (categoryId !== 'all' && coupon.categoryCode !== categoryId) return false;
      if (subCategory && coupon.subcategoryCode !== subCategory) return false;
      if (searchKeyword) {
        const haystack = `${coupon.title ?? ''} ${coupon.storeName ?? ''} ${coupon.benefit ?? ''} ${coupon.subCategory ?? ''} ${coupon.regionLabel ?? ''}`.toLowerCase();
        if (!haystack.includes(searchKeyword.toLowerCase())) return false;
      }
      return true;
    });

    list = list.filter((c) => !c.isJob);
    if (sort === 'distance') {
      if (gpsPosition) {
        const regionById = new Map(regions.map((r) => [r.id, r]));
        list = [...list].sort((a, b) => {
          const ra = a.regionId ? regionById.get(a.regionId) : undefined;
          const rb = b.regionId ? regionById.get(b.regionId) : undefined;
          const da = ra?.lat != null && ra.lng != null ? distanceMeters(gpsPosition.lat, gpsPosition.lng, ra.lat, ra.lng) : (a.distanceKm ?? Number.POSITIVE_INFINITY) * 1000;
          const db = rb?.lat != null && rb.lng != null ? distanceMeters(gpsPosition.lat, gpsPosition.lng, rb.lat, rb.lng) : (b.distanceKm ?? Number.POSITIVE_INFINITY) * 1000;
          return da - db;
        });
      } else {
        list = [...list].sort((a, b) => (a.distanceKm ?? Number.POSITIVE_INFINITY) - (b.distanceKm ?? Number.POSITIVE_INFINITY));
      }
    } else if (sort === 'discount') {
      list = [...list].sort((a, b) => (b.discountRate ?? 0) - (a.discountRate ?? 0));
    } else if (sort === 'popular') {
      list = [...list].sort((a, b) => (b.popularity ?? 0) - (a.popularity ?? 0));
    } else if (sort === 'deadline') {
      list = [...list].sort((a, b) => (couponDday(a) ?? Number.POSITIVE_INFINITY) - (couponDday(b) ?? Number.POSITIVE_INFINITY));
    }
    return list;
  }, [coupons, regions, regionSelection, effectiveRegionIds, gpsPosition, categoryId, subCategory, sort, searchKeyword]);

  const closingTodayCoupon = coupons.find((coupon) =>
    couponMatchesRegion(coupon, effectiveRegionIds) && couponDday(coupon) === 0,
  );

  // 홈 카드 받기: 상세를 열지 않고 발급한다. 성공하면 바로 쿠폰함 사용가능으로 이동한다.
  const handleClaim = async (coupon: Coupon) => {
    if (await onClaim(coupon)) {
      onGoWallet();
    } else if (coupon.originalPrice != null && coupon.salePrice != null && coupon.originalPrice - coupon.salePrice >= 10000) {
      regionActions.setNotice('혜택액 1만 원 이상 쿠폰은 정회원 멤버십이 필요해요. 설정에서 정회원으로 가입해 주세요.');
    }
  };

  return (
    <div className="relative pb-28">
      <div className="border-b border-line bg-white px-4 pb-2 pt-3">
        <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-1" aria-label="대분류">
          {[{ categoryCode: 'all', categoryName: '전체', subcategories: [] }, ...categoryOptions].map((cat) => (
            <button
              key={cat.categoryCode}
              type="button"
              onClick={() => filterActions.setCategory(cat.categoryCode)}
              aria-pressed={categoryId === cat.categoryCode}
              className={`flex min-h-9 shrink-0 items-center justify-center rounded-full px-3 py-2 text-[15px] font-bold leading-[1.2] ${
                categoryId === cat.categoryCode ? 'bg-[#212529] text-white' : 'border border-line bg-[#F8F9FA] font-semibold text-[#333D4B]'
              }`}
            >
              {cat.categoryName}
            </button>
          ))}
        </div>

        {categoryId !== 'all' && activeCategory && activeCategory.subcategories.length > 0 ? (
          <div className="no-scrollbar mt-1.5 flex gap-1.5 overflow-x-auto pb-1" aria-label="소분류">
            {activeCategory.subcategories.map((sub) => (
              <button
                key={sub.subcategoryCode}
                type="button"
                onClick={() => filterActions.setSubCategory(subCategory === sub.subcategoryCode ? null : sub.subcategoryCode)}
                aria-pressed={subCategory === sub.subcategoryCode}
                className={`flex min-h-9 shrink-0 items-center justify-center rounded-full px-3 py-2 text-[14px] font-bold leading-[1.2] ${
                  subCategory === sub.subcategoryCode ? 'bg-[#212529] text-white' : 'border border-line bg-[#F8F9FA] font-semibold text-[#333D4B]'
                }`}
              >
                {sub.subcategoryName}
              </button>
            ))}
          </div>
        ) : null}
      </div>

      <div className="border-b border-line bg-white px-0.5">
        <div className="grid grid-cols-4 gap-0.5" role="tablist" aria-label="정렬">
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

        {filtered.length > 0 ? (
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
        ) : null}
      </section>

      {showDealFab && closingTodayCoupon ? (
        <div className="absolute bottom-3 right-3 z-20 flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              filterActions.setSort('deadline');
              onOpenCoupon(closingTodayCoupon);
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
