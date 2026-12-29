import { ClipboardList, Home, MessageCircle, Settings, Ticket } from 'lucide-react';
import type { MainTab } from '../data/types';

interface Props {
  active: MainTab;
  onChange: (tab: MainTab) => void;
}

const ITEMS: Array<{ id: MainTab; label: string; Icon: typeof Home }> = [
  { id: 'home', label: '쿠폰&알바', Icon: Home },
  { id: 'wallet', label: '쿠폰함', Icon: Ticket },
  { id: 'experience', label: '체험단', Icon: ClipboardList },
  { id: 'community', label: '커뮤니티', Icon: MessageCircle },
  { id: 'profile', label: '설정', Icon: Settings },
];

export default function BottomNav({ active, onChange }: Props) {
  return (
    <nav
      className="z-30 shrink-0 border-t border-line bg-white"
      style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
      aria-label="주요 메뉴"
    >
      <div className="flex h-[76px]">
        {ITEMS.map(({ id, label, Icon }) => {
          const isActive = active === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onChange(id)}
              aria-current={isActive ? 'page' : undefined}
              className={`flex flex-1 flex-col items-center justify-center gap-1 ${isActive ? 'text-brand' : 'text-sub'}`}
            >
              <Icon size={24} strokeWidth={isActive ? 2.4 : 2} className={isActive ? 'text-[#111111]' : undefined} />
              <span className={`text-[14px] leading-none ${isActive ? 'font-extrabold text-[#111111]' : 'font-semibold'}`}>{label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
