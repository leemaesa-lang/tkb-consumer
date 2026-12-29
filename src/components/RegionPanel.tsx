import { useEffect, useState } from 'react';
import { Check, MapPin, Search } from 'lucide-react';
import { REGIONS } from '../data/mockData';
import type { Region } from '../data/types';
import BottomSheet from './BottomSheet';

interface Props {
  open: boolean;
  region: Region;
  onClose: () => void;
  onSelect: (region: Region) => void;
  onNotice?: (message: string) => void;
}

export default function RegionPanel({ open, region, onClose, onSelect, onNotice }: Props) {
  const [draftId, setDraftId] = useState(region.id);
  const [query, setQuery] = useState('');

  useEffect(() => {
    if (open) {
      setDraftId(region.id);
      setQuery('');
    }
  }, [open, region.id]);

  const results = REGIONS.filter((item) => {
    const q = query.trim();
    if (!q) return true;
    return `${item.label} ${item.detail}`.includes(q);
  });

  const apply = () => {
    const next = REGIONS.find((r) => r.id === draftId) ?? REGIONS[0];
    onSelect(next);
    onNotice?.(`${next.label}으로 쿠폰 탐색 지역을 적용했어요.`);
    onClose();
  };

  return (
    <BottomSheet open={open} onClose={onClose} title="동네를 바꿔볼까요?">
      <div className="px-5 pb-6">
        <div className="mt-3 flex h-12 items-center gap-2 rounded-2xl border border-gray-200 px-3">
          <Search size={18} className="shrink-0 text-sub" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="동네명이나 도로명 검색"
            aria-label="동네 이름 검색"
            className="min-w-0 flex-1 text-[16px] font-semibold outline-none placeholder:font-semibold placeholder:text-sub"
          />
        </div>

        {results.length === 0 ? (
          <p className="py-10 text-center text-[16px] font-extrabold text-sub">
            결과가 없어요. 시·도·구·동 이름으로 다시 검색해 주세요.
          </p>
        ) : (
          <ul className="mt-3 grid grid-cols-2 gap-[7px]" aria-label="동네 목록">
            {results.map((item) => {
              const active = item.id === draftId;
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => setDraftId(item.id)}
                    aria-pressed={active}
                    className={`flex min-h-[60px] w-full items-center gap-2 rounded-2xl border px-3 py-2 text-left ${
                      active ? 'border-brand bg-brand-light' : 'border-line bg-white'
                    }`}
                  >
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-brand">
                      <MapPin size={18} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[16px] font-extrabold text-ink">{item.label}</span>
                      <span className="block truncate text-[13px] font-semibold text-sub">{item.detail}</span>
                    </span>
                    {active ? <Check size={20} className="shrink-0 text-brand" /> : null}
                  </button>
                </li>
              );
            })}
          </ul>
        )}

        <button
          type="button"
          onClick={apply}
          className="mt-5 flex h-[52px] w-full items-center justify-center rounded-xl bg-brand text-[17px] font-extrabold text-white"
        >
          설정 완료
        </button>
      </div>
    </BottomSheet>
  );
}
