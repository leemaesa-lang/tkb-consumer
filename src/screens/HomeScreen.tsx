import { useMemo, useState } from 'react';
import { Briefcase, SearchX, X } from 'lucide-react';
import CouponCard from '../components/CouponCard';
import { CATEGORIES } from '../data/mockData';
import type { Coupon, SortKey } from '../data/types';
import { useAppStore } from '../hooks/useAppStore';
import { couponActions, filterActions, searchActions } from '../services/actions';

interface Props {
  onOpenCoupon: (coupon: Coupon) => void;
  onToast: (message: string) => void;
  onClaimToast: (message: string) => void;
}

const SORTS: Array<{ id: SortKey; label: string }> = [
  { id: 'distance', label: '거리순' },
  { id: 'discount', label: '할인순' },
  { id: 'popular', label: '인기순' },
  { id: 'deadline', label: '마감순' },
  { id: 'jobs', label: '알바 모집' },
];

export default function HomeScreen({ onOpenCoupon, onToast, onClaimToast }: Props) {
  const state = useAppStore();
  const { region, categoryId, subCategory, sort, searchKeyword, coupons, likedIds, wallet, jobAppliedIds } = state;
  const [showDealFab, setShowDealFab] = useState(true);

  const activeCategory = CATEGORIES.find((cat) => cat.id === categoryId) ?? CATEGORIES[0];

  const filtered = useMemo(() => {
    let list = coupons.filter((coupon) => {
      if (region.id !== 'sanbon' && coupon.regionId !== region.id && coupon.regionId !== 'sanbon') return false;
      if (!coupon.regionLabel.includes('산본')) return false;
      if (categoryId !== 'all' && coupon.categoryId !== categoryId) return false;
      if (subCategory && coupon.subCategory !== subCategory) return false;
      if (searchKeyword) {
        const haystack = `${coupon.storeName} ${coupon.benefit} ${coupon.subCategory} ${coupon.regionLabel}`.toLowerCase();
        if (!haystack.includes(searchKeyword.toLowerCase())) return false;
      }
      return true;
    });

    if (sort === 'jobs') {
      list = list.filter((c) => c.isJob);
    } else {
      list = list.filter((c) => !c.isJob);
    }
    if (sort === 'distance') {
      list = [...list].sort((a, b) => a.distanceKm - b.distanceKm);
    } else if (sort === 'discount') {
      list = [...list].sort((a, b) => b.discountRate - a.discountRate);
    } else if (sort === 'popular') {
      list = [...list].sort((a, b) => b.popularity - a.popularity);
    } else if (sort === 'deadline') {
      list = [...list].sort((a, b) => a.dday - b.dday);
    }
    return list;
  }, [coupons, region.id, categoryId, subCategory, sort, searchKeyword]);

  const handleClaim = (coupon: Coupon) => {
    couponActions.claim(coupon);
    onClaimToast(`${coupon.storeName} 쿠폰을 받았어요.`);
  };

  return (
    <div className="relative pb-28">
      <div className="border-b border-line bg-white px-4 py-3">
        <div className="no-scrollbar flex gap-1 overflow-x-auto" aria-label="대분류">
          {CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => filterActions.setCategory(cat.id)}
              aria-pressed={categoryId === cat.id}
              className={`relative flex h-11 shrink-0 items-center px-2.5 text-[17px] leading-none ${
                categoryId === cat.id ? 'font-extrabold text-[#111111]' : 'font-extrabold text-sub'
              }`}
            >
              {cat.label}
              {categoryId === cat.id ? <span className="absolute inset-x-2.5 bottom-0 h-[2px] bg-[#111111]" /> : null}
            </button>
          ))}
        </div>

        {categoryId !== 'all' && activeCategory.subs.length > 0 ? (
          <div className="no-scrollbar mt-1 flex gap-1 overflow-x-auto" aria-label="소분류">
            {activeCategory.subs.map((sub) => (
              <button
                key={sub}
                type="button"
                onClick={() => filterActions.setSubCategory(subCategory === sub ? null : sub)}
                aria-pressed={subCategory === sub}
                className={`relative flex h-11 shrink-0 items-center px-2.5 text-[16px] leading-none ${
                  subCategory === sub ? 'font-extrabold text-[#111111]' : 'font-extrabold text-sub'
                }`}
              >
                {sub}
                {subCategory === sub ? <span className="absolute inset-x-2.5 bottom-0 h-[2px] bg-[#111111]" /> : null}
              </button>
            ))}
          </div>
        ) : null}
      </div>

      <div className="border-b border-line bg-white px-4">
        <div className="flex" role="tablist" aria-label="정렬">
          {SORTS.map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={sort === item.id}
              onClick={() => filterActions.setSort(item.id)}
              className={`relative flex h-11 min-w-0 flex-1 items-center justify-center whitespace-nowrap px-0.5 text-[14px] leading-none ${
                sort === item.id ? 'font-extrabold text-[#111111]' : 'font-extrabold text-sub'
              }`}
            >
              {item.label}
              {sort === item.id ? <span className="absolute inset-x-3 bottom-0 h-[2px] bg-[#111111]" /> : null}
            </button>
          ))}
        </div>
      </div>

      <section className="bg-white">
        {searchKeyword ? (
          <div className="px-4 pt-3">
            <div className="flex items-center justify-between rounded-2xl bg-canvas px-4 py-3 ring-1 ring-line">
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
                  onToggleLike={couponActions.toggleLike}
                  onOpen={onOpenCoupon}
                  onClaim={handleClaim}
                  onApplyJob={(c) => {
                    couponActions.applyJob(c.id);
                    onToast('알바 지원이 접수됐어요.');
                  }}
                  onCancelJob={(c) => {
                    couponActions.cancelJob(c.id);
                    onToast('알바 지원이 취소됐어요.');
                  }}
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
              onOpenCoupon(coupons.find((c) => c.dday === 0) ?? coupons[0]);
            }}
            className="flex h-[48px] items-center gap-1.5 rounded-xl bg-ink px-4 text-[15px] font-extrabold text-white shadow-sheet"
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
