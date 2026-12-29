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
  const chatUnread = state.chats.reduce((sum, chat) => sum + (chat.unread ?? 0), 0);

  return (
    <nav
      className="z-30 shrink-0 border-t border-line bg-white"
      style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
      aria-label="주요 메뉴"
    >
      <div className="flex h-[76px] px-1 pt-1">
        {ITEMS.map(({ id, label, Icon }) => {
          const isActive = active === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onChange(id)}
              aria-current={isActive ? 'page' : undefined}
              className="flex flex-1 flex-col items-center justify-center gap-[3px] px-0.5 py-1.5"
            >
              <span className="relative">
                <Icon size={24} strokeWidth={isActive ? 2.2 : 1.9} fill={isActive ? 'currentColor' : 'none'} className={isActive ? 'text-ink' : 'text-faint'} />
                {id === 'community' && chatUnread > 0 ? (
                  <span className="absolute -right-2.5 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-brand px-1 text-[11px] font-extrabold leading-none text-white ring-2 ring-white">
                    {chatUnread > 9 ? '9+' : chatUnread}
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
