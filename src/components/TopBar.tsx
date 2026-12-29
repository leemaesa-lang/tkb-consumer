import { Bell, ChevronDown, Crosshair, Search } from 'lucide-react';
import type { Region } from '../data/types';

interface Props {
  region: Region;
  hideRegion?: boolean;
  unreadCount: number;
  onRegionClick: () => void;
  onLocationClick: () => void;
  onSearchClick: () => void;
  onNoticeClick: () => void;
}

export default function TopBar({
  region,
  hideRegion = false,
  unreadCount,
  onRegionClick,
  onLocationClick,
  onSearchClick,
  onNoticeClick,
}: Props) {
  return (
    <header
      className="z-30 shrink-0 border-b border-line bg-white"
      style={{ paddingTop: 'env(safe-area-inset-top)' }}
    >
      <div className="flex h-[58px] items-center gap-1 px-4">
        {!hideRegion ? (
          <>
            <button
              type="button"
              onClick={onRegionClick}
              className="flex h-11 min-w-0 items-center gap-1 rounded-full px-2 text-left active:bg-gray-100"
              aria-label="지역 선택"
            >
              <span className="truncate text-[19px] font-extrabold text-ink">{region.label}</span>
              <ChevronDown size={19} className="shrink-0 text-gray-700" />
            </button>
            <button
              type="button"
              onClick={onLocationClick}
              className="flex h-10 shrink-0 items-center gap-1 rounded-full bg-canvas px-3 text-[15px] font-extrabold text-sub ring-1 ring-line active:bg-gray-100"
            >
              <Crosshair size={16} className="text-brand" />
              현 위치
            </button>
          </>
        ) : (
          <span className="px-2 text-[19px] font-extrabold text-ink">내 정보</span>
        )}

        <div className="ml-auto flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={onSearchClick}
            aria-label="검색"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-ink active:bg-gray-100"
          >
            <Search size={21} />
          </button>
          <button
            type="button"
            onClick={onNoticeClick}
            aria-label={`알림 ${unreadCount}개`}
            className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-ink active:bg-gray-100"
          >
            <Bell size={21} />
            {unreadCount > 0 ? (
              <span className="pointer-events-none absolute right-0 top-0 flex h-6 min-w-6 items-center justify-center rounded-full bg-brand px-1 text-[13px] font-extrabold leading-none text-white ring-2 ring-white">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            ) : null}
          </button>
        </div>
      </div>
    </header>
  );
}
