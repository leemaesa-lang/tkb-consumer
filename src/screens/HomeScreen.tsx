import { useMemo, useState } from 'react';
import { Briefcase, SearchX, X } from 'lucide-react';
import CouponCard from '../components/CouponCard';
import { CATEGORIES } from '../data/mockData';
import type { Coupon, Region, SortKey } from '../data/types';

interface Props {
  region: Region;
  coupons: Coupon[];
  likedIds: Set<string>;
  ownedIds: Set<string>;
  searchKeyword: string;
  onToggleLike: (id: string) => void;
  onOpenCoupon: (coupon: Coupon) => void;
  onClaimCoupon: (coupon: Coupon) => void;
  onClearSearch: () => void;
}

const SORTS: Array<{ id: SortKey; label: string }> = [
  { id: 'distance', label: '거리순' },
  { id: 'discount', label: '할인순' },
  { id: 'popular', label: '인기순' },
  { id: 'deadline', label: '마감순' },
  { id: 'jobs', label: '알바 모집' },
];

export default function HomeScreen({
  region,
  coupons,
  likedIds,
  ownedIds,
  searchKeyword,
  onToggleLike,
  onOpenCoupon,
  onClaimCoupon,
  onClearSearch,
}: Props) {
  const [categoryId, setCategoryId] = useState('all');
  const [sub, setSub] = useState('전체');
  const [sort, setSort] = useState<SortKey>('distance');
  const [showDealFab, setShowDealFab] = useState(true);

  const activeCategory = CATEGORIES.find((c) => c.id === categoryId) ?? CATEGORIES[0];
  const subs = activeCategory.subs;

  const filtered = useMemo(() => {
    let list = coupons.filter((coupon) => {
      if (region.id !== 'sanbon' && coupon.regionId !== region.id && coupon.regionId !== 'sanbon') return false;
      if (!coupon.regionLabel.includes('산본')) return false;
      if (categoryId !== 'all' && coupon.categoryId !== categoryId) return false;
      if (sub !== '전체' && coupon.subCategory !== sub) return false;
      if (searchKeyword) {
        const haystack = `${coupon.storeName} ${coupon.benefit} ${coupon.subCategory} ${coupon.regionLabel}`.toLowerCase();
        if (!haystack.includes(searchKeyword.toLowerCase())) return false;
      }
      return true;
    });

    if (sort === 'jobs') {
      list = list.filter((c) => c.isJob);
    } else if (sort === 'distance') {
      list = [...list].sort((a, b) => a.distanceKm - b.distanceKm);
    } else if (sort === 'discount') {
      list = [...list].sort((a, b) => b.discountRate - a.discountRate);
    } else if (sort === 'popular') {
      list = [...list].sort((a, b) => b.popularity - a.popularity);
    } else if (sort === 'deadline') {
      list = [...list].sort((a, b) => a.dday - b.dday);
    }
    return list;
  }, [coupons, region.id, categoryId, sub, sort, searchKeyword]);

  const selectCategory = (id: string) => {
    setCategoryId(id);
    setSub('전체');
  };

  return (
    <div className="relative pb-24">
      <section className="bg-white px-4 pb-3 pt-3">
        <div className="grid grid-cols-4 gap-y-3">
          {CATEGORIES.slice(0, 8).map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => selectCategory(cat.id)}
              className="flex min-h-[78px] flex-col items-center justify-start gap-1.5 pt-1"
              aria-pressed={categoryId === cat.id}
            >
              <span
                className={`flex h-[52px] w-[52px] items-center justify-center rounded-full text-[26px] transition ${
                  categoryId === cat.id ? 'bg-brand text-white shadow-fab' : 'bg-gray-100'
                }`}
              >
                {cat.emoji}
              </span>
              <span className={`text-[12px] leading-tight ${categoryId === cat.id ? 'font-extrabold text-brand' : 'font-medium text-gray-600'}`}>
                {cat.label}
              </span>
            </button>
          ))}
        </div>

        <div className="no-scrollbar mt-3 flex h-11 gap-2 overflow-x-auto">
          {subs.map((chip) => (
            <button
              key={chip}
              type="button"
              onClick={() => setSub(chip)}
              className={`flex h-11 shrink-0 items-center rounded-full px-4 text-[14px] font-semibold ${
                sub === chip ? 'bg-ink text-white' : 'bg-gray-100 text-gray-600'
              }`}
            >
              {chip}
            </button>
          ))}
        </div>
      </section>

      <div className="sticky top-0 z-20 border-y border-gray-100 bg-white/95 backdrop-blur">
        <div className="no-scrollbar flex gap-1 overflow-x-auto px-3 py-2">
          {SORTS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setSort(item.id)}
              className={`flex h-10 shrink-0 items-center rounded-full px-3.5 text-[14px] font-bold ${
                sort === item.id ? 'text-brand' : 'text-gray-500'
              }`}
            >
              {item.label}
              {sort === item.id ? <span className="ml-1.5 h-1.5 w-1.5 rounded-full bg-brand" /> : null}
            </button>
          ))}
        </div>
      </div>

      <section className="px-4 pt-4">
        <div className="flex items-baseline justify-between">
          <h2 className="text-[17px] font-extrabold text-ink">
            {region.label} 쿠폰 <span className="text-brand">{filtered.length}</span>
          </h2>
          <span className="text-[12px] font-medium text-gray-400">산본1동 · 산본2동만 노출</span>
        </div>

        {searchKeyword ? (
          <div className="mt-3 flex items-center justify-between rounded-2xl bg-brand-light px-4 py-3">
            <p className="text-[14px] text-gray-700">
              ‘<b>{searchKeyword}</b>’ 검색 결과
            </p>
            <button type="button" onClick={onClearSearch} className="flex h-10 items-center gap-1 text-[13px] font-bold text-brand">
              <X size={16} /> 지우기
            </button>
          </div>
        ) : null}

        {filtered.length === 0 ? (
          <div className="flex flex-col items-center py-16 text-center">
            <SearchX size={44} className="text-gray-300" />
            <p className="mt-3 text-[15px] font-bold text-gray-600">조건에 맞는 쿠폰이 없어요.</p>
            <p className="mt-1 text-[13px] text-gray-400">산본동 권역의 다른 카테고리를 선택해 보세요.</p>
          </div>
        ) : (
          <ul className="mt-3 space-y-3">
            {filtered.map((coupon) => (
              <li key={coupon.id}>
                <CouponCard
                  coupon={coupon}
                  liked={likedIds.has(coupon.id)}
                  owned={ownedIds.has(coupon.id)}
                  onToggleLike={onToggleLike}
                  onOpen={onOpenCoupon}
                  onClaim={onClaimCoupon}
                />
              </li>
            ))}
          </ul>
        )}
      </section>

      {showDealFab ? (
        <div className="pointer-events-none absolute bottom-4 right-3 z-20 flex items-start gap-1">
          <button
            type="button"
            onClick={() => {
              setSort('deadline');
              onOpenCoupon(coupons.find((c) => c.dday === 0) ?? coupons[0]);
            }}
            className="pointer-events-auto flex h-[52px] items-center gap-1.5 rounded-full bg-ink px-4 text-[13px] font-extrabold text-white shadow-sheet"
          >
            <Briefcase size={17} className="text-brand" />
            오늘의 마감 특가
          </button>
          <button
            type="button"
            aria-label="마감 특가 닫기"
            onClick={() => setShowDealFab(false)}
            className="pointer-events-auto flex h-9 w-9 items-center justify-center rounded-full bg-white text-gray-600 shadow"
          >
            <X size={17} />
          </button>
        </div>
      ) : null}
    </div>
  );
}
