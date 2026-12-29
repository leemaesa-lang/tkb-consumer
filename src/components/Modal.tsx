import type { ReactNode } from 'react';
import { X } from 'lucide-react';

interface Props {
  open: boolean;
  onClose: () => void;
  title?: string;
  children: ReactNode;
}

export default function Modal({ open, onClose, title, children }: Props) {
  if (!open) return null;

  return (
    <div className="absolute inset-0 z-50 flex items-center justify-center px-5" role="dialog" aria-modal="true">
      <button type="button" aria-label="닫기" onClick={onClose} className="animate-fade absolute inset-0 bg-black/45" />
      <section className="animate-pop relative w-full max-w-[390px] overflow-hidden rounded-[24px] bg-white shadow-sheet">
        {title ? (
          <header className="flex h-[56px] items-center justify-between px-5">
            <h2 className="text-[17px] font-bold text-ink">{title}</h2>
            <button
              type="button"
              onClick={onClose}
              aria-label="닫기"
              className="flex h-11 w-11 items-center justify-center rounded-full text-gray-500 active:bg-gray-100"
            >
              <X size={22} />
            </button>
          </header>
        ) : null}
        <div className="smooth-scroll max-h-[82dvh] overflow-y-auto px-5 pb-5">{children}</div>
      </section>
    </div>
  );
}
