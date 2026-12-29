import { Gift, Home, Settings, Ticket, Users } from 'lucide-react';
import type { MainTab } from '../data/types';
import { useAppStore } from '../hooks/useAppStore';

interface Props {
  active: MainTab;
  onChange: (tab: MainTab) => void;
}

const ITEMS: Array<{ id: MainTab; label: string; Icon: typeof Home }> = [
  { id: 'home', label: '쿠폰&알바', Icon: Home },
  { id: 'wallet', label: '쿠폰함', Icon: Ticket },
  { id: 'experience', label: '체험단', Icon: Gift },
  { id: 'community', label: '커뮤니티', Icon: Users },
  { id: 'profile', label: '설정', Icon: Settings },
];

export default function BottomNav({ active, onChange }: Props) {
  const state = useAppStore();
  // 배지는 쿠폰함·체험단만 표시한다. 커뮤니티 버튼 자체에는 배지를 두지 않는다.
  const couponBadge = state.notices.filter((n) => n.kind === 'coupon' && !n.read).length;
  const experienceBadge = state.notices.some((n) => n.kind === 'experience' && !n.read) ? 1 : 0;

  const badgeFor = (id: MainTab) => {
    if (id === 'wallet') return couponBadge;
    if (id === 'experience') return experienceBadge;
    return 0;
  };

  return (
    <nav
      className="z-30 shrink-0 border-t border-line bg-white"
      style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
      aria-label="주요 메뉴"
    >
      <div className="flex h-[76px] px-1 pt-1">
        {ITEMS.map(({ id, label, Icon }) => {
          const isActive = active === id;
          const badge = badgeFor(id);
          return (
            <button
              key={id}
              type="button"
              onClick={() => onChange(id)}
              aria-current={isActive ? 'page' : undefined}
              aria-label={id === 'profile' ? '내 정보 열기' : label}
              className="flex flex-1 flex-col items-center justify-center gap-[3px] px-0.5 py-1.5"
            >
              <span className="relative">
                <Icon size={20} strokeWidth={isActive ? 2.2 : 1.9} className={isActive ? 'text-ink' : 'text-faint'} />
                {badge > 0 ? (
                  <span className="absolute -right-[6px] -top-[4px] flex h-4 min-w-4 items-center justify-center rounded-full bg-brand px-1 text-[14px] font-black leading-none text-white ring-2 ring-white">
                    {badge}
                  </span>
                ) : null}
              </span>
              <span className={`whitespace-nowrap text-[14px] leading-[1.2] tracking-[-0.02em] ${isActive ? 'font-extrabold text-ink' : 'font-bold text-faint'}`}>{label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
