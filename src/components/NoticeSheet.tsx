import { Bell } from 'lucide-react';
import type { NoticeItem } from '../data/types';
import BottomSheet from './BottomSheet';

interface Props {
  open: boolean;
  notices: NoticeItem[];
  onClose: () => void;
  onMarkAllRead: () => void;
}

const KIND_LABEL: Record<NoticeItem['kind'], string> = {
  coupon: '쿠폰',
  experience: '체험단',
  community: '커뮤니티',
  system: '안내',
};

export default function NoticeSheet({ open, notices, onClose, onMarkAllRead }: Props) {
  return (
    <BottomSheet open={open} onClose={onClose} title="알림함">
      <div className="px-5 pb-6">
        {notices.length > 0 ? (
          <button type="button" onClick={onMarkAllRead} className="mb-2 flex h-10 items-center text-[14px] font-semibold text-brand">
            모두 읽음으로 표시
          </button>
        ) : null}
        {notices.length === 0 ? (
          <div className="flex flex-col items-center py-14 text-center">
            <Bell size={40} className="text-gray-300" />
            <p className="mt-3 text-[15px] font-semibold text-gray-500">새 알림이 없습니다.</p>
          </div>
        ) : (
          <ul className="space-y-2">
            {notices.map((notice) => (
              <li key={notice.id} className="rounded-2xl border border-gray-100 p-4">
                <div className="flex items-center gap-2">
                  <span className="rounded-full bg-brand-light px-2 py-0.5 text-[11px] font-bold text-brand">
                    {KIND_LABEL[notice.kind]}
                  </span>
                  <span className="text-[12px] text-gray-400">{notice.time}</span>
                  {!notice.read ? <span className="ml-auto h-2 w-2 rounded-full bg-brand" aria-label="읽지 않음" /> : null}
                </div>
                <p className="mt-2 text-[15px] font-bold text-ink">{notice.title}</p>
                <p className="mt-1 text-[14px] leading-relaxed text-gray-600">{notice.body}</p>
              </li>
            ))}
          </ul>
        )}
      </div>
    </BottomSheet>
  );
}
