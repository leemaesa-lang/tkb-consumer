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
        <ul className="mt-3 divide-y divide-line">
          {REGIONS.map((item) => {
            const active = item.id === region.id;
            return (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => handleSelect(item.id)}
                  className="flex min-h-[64px] w-full items-center gap-3 rounded-2xl px-2 text-left active:bg-gray-50"
                >
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-light text-brand">
                    <MapPin size={20} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[18px] font-extrabold text-ink">{item.label}</span>
                    <span className="block truncate text-[15px] font-semibold text-sub">{item.detail}</span>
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
