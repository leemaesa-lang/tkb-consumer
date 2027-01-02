import { useEffect, useRef } from 'react';
import { Clock, Search, Trash2, TrendingUp, X } from 'lucide-react';
import { POPULAR_KEYWORDS } from '../data/searchSuggestions';
import type { Coupon } from '../data/types';
import { useAppStore } from '../hooks/useAppStore';
import { formatWon } from '../utils/format';

interface Props {
  open: boolean;
  query: string;
  recent: string[];
  onClose: () => void;
  onQueryChange: (value: string) => void;
  onSubmit: (value: string) => void;
  onClearRecent: () => void;
  onOpenCoupon?: (coupon: Coupon) => void;
}

export default function SearchOverlay({ open, query, recent, onClose, onQueryChange, onSubmit, onClearRecent, onOpenCoupon }: Props) {
  const state = useAppStore();
  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    if (scrollRef.current) scrollRef.current.scrollTop = 0;
    window.scrollTo(0, 0);
  }, [open]);

  if (!open) return null;

  const submit = (value: string) => {
    onSubmit(value.trim());
    onClose();
  };

  const q = query.trim().toLowerCase();
  const results = q
      ? state.coupons.filter((coupon) =>
        `${coupon.title ?? ''} ${coupon.storeName ?? ''} ${coupon.benefit ?? ''} ${coupon.subCategory ?? ''} ${coupon.regionLabel ?? ''} ${coupon.address ?? ''}`.toLowerCase().includes(q),
      )
    : [];

  return (
    <div className="absolute inset-0 z-50 bg-black/30" style={{ paddingTop: 'env(safe-area-inset-top)' }}>
      <form
        className="absolute left-[14px] right-[14px] top-[52px] flex min-h-[48px] items-center gap-2 rounded-[14px] border border-[#D1D5DB] bg-white px-[11px] shadow-[0_8px_18px_rgba(17,24,39,0.12)]"
        onSubmit={(e) => {
          e.preventDefault();
          submit(query);
        }}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="검색 닫기"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full active:bg-gray-100"
        >
          <X size={20} />
        </button>
        <div className="relative min-w-0 flex-1">
          <input
            autoFocus
            value={query}
            onChange={(e) => onQueryChange(e.target.value)}
            placeholder="지역, 매장, 메뉴, 쿠폰 검색"
            className="h-11 w-full min-w-0 text-[16px] font-bold leading-[1.4] outline-none placeholder:font-semibold placeholder:text-sub"
          />
          {query ? (
            <button
              type="button"
              aria-label="검색어 지우기"
              onClick={() => onQueryChange('')}
              className="absolute right-0 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full text-sub active:bg-gray-200"
            >
              <X size={16} />
            </button>
          ) : null}
        </div>
        <button type="submit" aria-label="검색" className="flex h-9 w-9 shrink-0 items-center justify-center text-ink">
          <Search size={20} />
        </button>
      </form>

      <div ref={scrollRef} className="smooth-scroll absolute inset-x-0 bottom-0 top-[116px] overflow-y-auto bg-white px-5 pb-6 pt-2">
        {q ? (
          <section className="mt-4">
            <h3 className="text-[17px] font-extrabold text-ink">검색 결과</h3>
            {results.length === 0 ? (
              <p className="mt-3 text-[16px] font-extrabold text-sub">일치하는 쿠폰이 없어요.</p>
            ) : (
              <ul className="mt-2 divide-y divide-line">
                {results.map((coupon) => (
                  <li key={coupon.id}>
                    <button
                      type="button"
                      onClick={() => {
                        submit(query);
                        onOpenCoupon?.(coupon);
                      }}
                      className="flex w-full items-center gap-3 py-3 text-left"
                    >
                      <span className="min-w-0 flex-1">
                        {coupon.storeName ? <span className="block truncate text-[17px] font-extrabold text-ink">{coupon.storeName}</span> : null}
                        {coupon.title || coupon.benefit ? <span className="block truncate text-[15px] font-semibold text-sub">{coupon.title || coupon.benefit}</span> : null}
                      </span>
                      {coupon.salePrice != null ? <span className="shrink-0 text-[16px] font-extrabold text-ink">{coupon.isJob ? '알바 모집' : formatWon(coupon.salePrice)}</span> : null}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        ) : null}

        <section className="mt-4">
          <h3 className="flex items-center gap-1.5 text-[17px] font-extrabold text-ink">
            <TrendingUp size={17} className="text-brand" /> 인기 검색어
          </h3>
          <div className="mt-3 flex flex-wrap gap-2">
            {POPULAR_KEYWORDS.map((kw, i) => (
              <button
                key={kw}
                type="button"
                onClick={() => submit(kw)}
                className="flex h-10 items-center gap-1.5 rounded-full border border-gray-200 px-3.5 text-[16px] font-semibold active:bg-brand-light"
              >
                <span className="font-extrabold text-brand">{i + 1}</span> {kw}
              </button>
            ))}
          </div>
        </section>

        <section className="mt-7">
          <div className="flex items-center justify-between">
            <h3 className="flex items-center gap-1.5 text-[17px] font-extrabold text-ink">
              <Clock size={17} className="text-sub" /> 최근 검색어
            </h3>
            {recent.length > 0 ? (
              <button type="button" onClick={onClearRecent} className="flex h-10 items-center gap-1 text-[15px] font-extrabold text-sub">
                <Trash2 size={15} /> 전체 삭제
              </button>
            ) : null}
          </div>
          {recent.length === 0 ? (
            <p className="mt-3 text-[16px] font-extrabold text-sub">최근 검색어가 없습니다.</p>
          ) : (
            <ul className="mt-2 divide-y divide-line">
              {recent.map((kw) => (
                <li key={kw}>
                  <button type="button" onClick={() => submit(kw)} className="flex h-12 w-full items-center text-left text-[17px] font-semibold active:bg-gray-50">
                    {kw}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
