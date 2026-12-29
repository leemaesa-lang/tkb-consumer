import { Check, MapPin } from 'lucide-react';
import { REGIONS } from '../data/mockData';
import type { Region, RegionId } from '../data/types';
import BottomSheet from './BottomSheet';

interface Props {
  open: boolean;
  region: Region;
  onClose: () => void;
  onSelect: (region: Region) => void;
}

export default function RegionPanel({ open, region, onClose, onSelect }: Props) {
  const handleSelect = (id: RegionId) => {
    const next = REGIONS.find((r) => r.id === id) ?? REGIONS[0];
    onSelect(next);
    onClose();
  };

  return (
    <BottomSheet open={open} onClose={onClose} title="지역 선택">
      <div className="px-5 pb-6">
        <p className="rounded-2xl bg-brand-light px-4 py-3 text-[13px] leading-relaxed text-gray-700">
          이 앱은 <b>산본동 권역</b> 전용입니다. 산본1동·산본2동 매장만 노출됩니다.
        </p>
        <ul className="mt-3 divide-y divide-gray-100">
          {REGIONS.map((item) => {
            const active = item.id === region.id;
            return (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => handleSelect(item.id)}
                  className="flex min-h-[64px] w-full items-center gap-3 rounded-2xl px-2 text-left active:bg-gray-50"
                >
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brand-light text-brand">
                    <MapPin size={20} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[16px] font-bold text-ink">{item.label}</span>
                    <span className="block truncate text-[13px] text-gray-500">{item.detail}</span>
                  </span>
                  {active ? <Check size={22} className="shrink-0 text-brand" /> : null}
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </BottomSheet>
  );
}
