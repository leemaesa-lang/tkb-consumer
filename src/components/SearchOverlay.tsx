import { Clock, Search, Trash2, TrendingUp, X } from 'lucide-react';
import { POPULAR_KEYWORDS } from '../data/mockData';

interface Props {
  open: boolean;
  query: string;
  recent: string[];
  onClose: () => void;
  onQueryChange: (value: string) => void;
  onSubmit: (value: string) => void;
  onClearRecent: () => void;
}

export default function SearchOverlay({ open, query, recent, onClose, onQueryChange, onSubmit, onClearRecent }: Props) {
  if (!open) return null;

  const submit = (value: string) => {
    onSubmit(value.trim());
    onClose();
  };

  return (
    <div className="absolute inset-0 z-50 flex flex-col bg-white" style={{ paddingTop: 'env(safe-area-inset-top)' }}>
      <form
        className="flex h-[58px] items-center gap-2 px-3"
        onSubmit={(e) => {
          e.preventDefault();
          submit(query);
        }}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="검색 닫기"
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full active:bg-gray-100"
        >
          <X size={22} />
        </button>
        <div className="relative flex-1">
          <Search size={18} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sub" />
          <input
            autoFocus
            value={query}
            onChange={(e) => onQueryChange(e.target.value)}
            placeholder="산본동 매장, 메뉴, 쿠폰 검색"
            className="h-11 w-full rounded-full bg-gray-100 pl-10 pr-10 text-[18px] outline-none focus:bg-gray-50 focus:ring-2 focus:ring-brand/40"
          />
          {query ? (
            <button
              type="button"
              aria-label="검색어 지우기"
              onClick={() => onQueryChange('')}
              className="absolute right-1 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-xl text-sub active:bg-gray-200"
            >
              <X size={18} />
            </button>
          ) : null}
        </div>
        <button type="submit" className="flex h-11 shrink-0 items-center rounded-xl bg-brand px-4 text-[17px] font-extrabold text-white">
          검색
        </button>
      </form>

      <div className="smooth-scroll flex-1 overflow-y-auto px-5 pb-6">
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
                className="flex h-10 items-center gap-1.5 rounded-xl border border-gray-200 px-3.5 text-[16px] font-semibold active:bg-brand-light"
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
