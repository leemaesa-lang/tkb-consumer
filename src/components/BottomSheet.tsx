import { useEffect, useRef, type ReactNode } from 'react';
import { X } from 'lucide-react';

interface Props {
  open: boolean;
  onClose: () => void;
  title?: string;
  children: ReactNode;
  maxHeight?: string;
  widthClass?: string;
  topInset?: boolean;
}

export default function BottomSheet({ open, onClose, title, children, maxHeight = '86dvh', widthClass = 'max-w-[430px]', topInset = false }: Props) {
  const scrollRef = useRef<HTMLDivElement | null>(null);

  // 상세·시트가 열리면 이전 스크롤 위치를 이어받지 않고 무조건 최상단에서 시작한다.
  // children은 입력할 때마다 바뀌므로 초기화 기준에서 빼고, 열릴 때만 한 번 초기화한다.
  useEffect(() => {
    if (!open) return;
    const el = scrollRef.current;
    if (el) el.scrollTop = 0;
    window.scrollTo(0, 0);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="absolute inset-0 z-50 flex items-end justify-center"
      role="dialog"
      aria-modal="true"
      style={topInset ? { paddingTop: 'calc(env(safe-area-inset-top) + 8px)' } : undefined}
    >
      <button
        type="button"
        aria-label="닫기"
        onClick={onClose}
        className="animate-fade absolute inset-0 bg-black/45"
      />
      <section
        className={`animate-sheet relative flex w-full ${widthClass} flex-col overflow-hidden rounded-t-[28px] bg-white shadow-sheet`}
        style={{ maxHeight, paddingBottom: 'env(safe-area-inset-bottom)' }}
      >
        <div className="mx-auto mt-2 h-1.5 w-11 shrink-0 rounded-full bg-gray-300" />
        {title ? (
          <header className="flex h-[58px] shrink-0 items-center justify-between px-5">
            <h2 className="text-[19px] font-extrabold text-ink">{title}</h2>
            <button
              type="button"
              onClick={onClose}
              aria-label="닫기"
              className="flex h-11 w-11 items-center justify-center rounded-xl text-sub active:bg-gray-100"
            >
              <X size={22} />
            </button>
          </header>
        ) : (
          <button
            type="button"
            onClick={onClose}
            aria-label="닫기"
            className="absolute right-3 top-3 z-10 flex h-11 w-11 items-center justify-center rounded-full bg-white/90 text-gray-600 shadow-sm"
          >
            <X size={22} />
          </button>
        )}
        <div ref={scrollRef} className="smooth-scroll min-h-0 flex-1 overflow-y-auto">{children}</div>
      </section>
    </div>
  );
}
