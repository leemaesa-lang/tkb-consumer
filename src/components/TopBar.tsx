import { Bell, ChevronDown, MapPin, Search } from 'lucide-react';
import type { Region } from '../data/types';

interface Props {
  region: Region;
  regionLabel?: string;
  staging?: boolean;
  internalVariant?: boolean;
  hideRegion?: boolean;
  unreadCount: number;
  onRegionClick: () => void;
  onLocationClick: () => void;
  onSearchClick: () => void;
  onNoticeClick: () => void;
}

export default function TopBar({
  region,
  regionLabel,
  staging = false,
  internalVariant = false,
  hideRegion = false,
  unreadCount,
  onRegionClick,
  onLocationClick,
  onSearchClick,
  onNoticeClick,
}: Props) {
  const label = regionLabel ?? region.label;
  return (
    <header
      className="relative z-30 shrink-0 border-b border-line bg-white"
      style={{ paddingTop: 'env(safe-area-inset-top)' }}
    >
      {staging ? (
        <span
          aria-label="스테이징 빌드"
          className="pointer-events-none absolute left-1/2 z-40 -translate-x-1/2 rounded-b-md bg-brand px-1.5 py-0.5 text-[9px] font-extrabold leading-none text-white"
          style={{ top: 'env(safe-area-inset-top)' }}
        >
          STG
        </span>
      ) : null}
      <div className="flex h-[58px] items-center gap-2 px-3">
        {!hideRegion ? (
          <div className="flex min-w-0 shrink items-center gap-1.5">
            <button
              type="button"
              onClick={onRegionClick}
              className="flex min-h-10 min-w-0 max-w-[158px] shrink items-center gap-1.5 rounded-xl border border-[#D1D6DB] bg-white px-2.5 text-left active:bg-soft"
              aria-label={`지역 선택, ${label}`}
              aria-haspopup="dialog"
            >
              <MapPin size={15} className="shrink-0 text-brand" />
              <span className="truncate text-[14px] font-bold leading-[1.2] text-[#212529]">{label}</span>
              <ChevronDown size={14} className="shrink-0 text-sub" />
            </button>
            <button
              type="button"
              onClick={onLocationClick}
              aria-label={internalVariant ? 'GPS 위치 사용 불가 안내' : '현 위치'}
              className="flex min-h-10 shrink-0 items-center gap-1 rounded-xl border border-[#D1D6DB] bg-white px-2.5 text-[13px] font-semibold leading-[1.2] text-[#212529] active:bg-soft"
            >
              <MapPin size={14} className="shrink-0" />
              {internalVariant ? '위치 안내' : '현 위치'}
            </button>
          </div>
        ) : (
          <span className="px-1 text-[19px] font-extrabold text-ink">내 정보</span>
        )}

        <div className="ml-auto flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={onSearchClick}
            aria-label="검색"
            className="flex h-9 w-9 shrink-0 items-center justify-center text-ink active:opacity-70"
          >
            <Search size={20} />
          </button>
          <button
            type="button"
            onClick={onNoticeClick}
            aria-label={`알림 ${unreadCount}개`}
            className="relative flex h-9 w-9 shrink-0 items-center justify-center text-ink active:opacity-70"
          >
            <Bell size={20} />
            {unreadCount > 0 ? (
              <span className="pointer-events-none absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-brand px-1 text-[11px] font-extrabold leading-none text-white ring-2 ring-white">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            ) : null}
          </button>
        </div>
      </div>
    </header>
  );
}
