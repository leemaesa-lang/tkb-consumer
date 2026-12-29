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
          <button type="button" onClick={onMarkAllRead} className="mb-2 flex h-10 items-center text-[16px] font-semibold text-brand">
            모두 읽음으로 표시
          </button>
        ) : null}
        {notices.length === 0 ? (
          <div className="flex flex-col items-center py-14 text-center">
            <Bell size={40} className="text-sub" />
            <p className="mt-3 text-[17px] font-extrabold text-sub">새 알림이 없습니다.</p>
          </div>
        ) : (
          <ul className="space-y-2">
            {notices.map((notice) => (
              <li key={notice.id} className="rounded-2xl border border-line p-4">
                <div className="flex items-center gap-2">
                  <span className="rounded-xl bg-brand-light px-2 py-0.5 text-[13px] font-extrabold text-brand">
                    {KIND_LABEL[notice.kind]}
                  </span>
                  <span className="text-[14px] font-semibold text-sub">{notice.time}</span>
                  {!notice.read ? <span className="ml-auto h-2 w-2 rounded-xl bg-brand" aria-label="읽지 않음" /> : null}
                </div>
                <p className="mt-2 text-[17px] font-extrabold text-ink">{notice.title}</p>
                <p className="mt-1 text-[16px] leading-relaxed font-extrabold text-gray-800">{notice.body}</p>
              </li>
            ))}
          </ul>
        )}
      </div>
    </BottomSheet>
  );
}
