import { useMemo, useState } from 'react';
import { Minus, Plus } from 'lucide-react';
import type { Coupon } from '../data/types';
import BottomSheet from './BottomSheet';
import { couponActions } from '../services/actions';

interface Props {
  coupon: Coupon | null;
  onClose: () => void;
  onConfirm: (message: string) => void;
}

function nextDays(count: number) {
  const days: Array<{ key: string; label: string; sub: string }> = [];
  const weekday = ['일', '월', '화', '수', '목', '금', '토'];
  const now = new Date();
  for (let i = 0; i < count; i += 1) {
    const d = new Date(now);
    d.setDate(now.getDate() + i);
    days.push({
      key: `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`,
      label: `${d.getMonth() + 1}/${d.getDate()}`,
      sub: i === 0 ? '오늘' : weekday[d.getDay()],
    });
  }
  return days;
}

function timeSlots(): string[] {
  const slots: string[] = [];
  for (let h = 9; h <= 21; h += 1) {
    slots.push(`${String(h).padStart(2, '0')}:00`);
    if (h < 21) slots.push(`${String(h).padStart(2, '0')}:30`);
  }
  return slots;
}

export default function ReservationSheet({ coupon, onClose, onConfirm }: Props) {
  const days = useMemo(() => nextDays(7), []);
  const times = useMemo(() => timeSlots(), []);
  const [date, setDate] = useState('');
  const [time, setTime] = useState('');
  const [people, setPeople] = useState(2);
  const [phone, setPhone] = useState('');
  const [agreed, setAgreed] = useState(false);

  if (!coupon) return null;

  const valid = Boolean(date && time && phone.trim().length >= 9 && agreed);

  const confirm = () => {
    if (!valid) return;
    couponActions.reserve(coupon.id, `${date} ${time}, ${people}명`);
    onConfirm(`${coupon.storeName} 예약이 접수됐어요. (${date} ${time}, ${people}명)`);
    setDate('');
    setTime('');
    setPhone('');
    setAgreed(false);
    onClose();
  };

  return (
    <BottomSheet open onClose={onClose} title={`${coupon.storeName} 예약`}>
      <div className="px-5 pb-6">
        <h3 className="text-[17px] font-extrabold text-ink">날짜</h3>
        <div className="no-scrollbar mt-2 flex gap-2 overflow-x-auto pb-1">
          {days.map((day) => (
            <button
              key={day.key}
              type="button"
              onClick={() => setDate(day.key)}
              className={`flex h-[58px] w-[62px] shrink-0 flex-col items-center justify-center rounded-2xl border text-[15px] ${
                date === day.key ? 'border-brand bg-brand text-white' : 'border-gray-200 bg-white text-gray-600'
              }`}
            >
              <span className="text-[13px] font-extrabold">{day.sub}</span>
              <span className="font-extrabold">{day.label}</span>
            </button>
          ))}
        </div>

        <h3 className="mt-5 text-[17px] font-extrabold text-ink">시간 (30분 간격)</h3>
        <div className="mt-2 flex flex-wrap gap-2">
          {times.map((slot) => (
            <button
              key={slot}
              type="button"
              onClick={() => setTime(slot)}
              className={`h-10 rounded-xl px-3.5 text-[16px] font-extrabold ${
                time === slot ? 'bg-brand text-white' : 'bg-gray-100 text-gray-700'
              }`}
            >
              {slot}
            </button>
          ))}
        </div>

        <h3 className="mt-5 text-[17px] font-extrabold text-ink">인원</h3>
        <div className="mt-2 flex items-center gap-4">
          <button
            type="button"
            aria-label="인원 빼기"
            onClick={() => setPeople((p) => Math.max(1, p - 1))}
            className="flex h-11 w-11 items-center justify-center rounded-full bg-gray-100"
          >
            <Minus size={18} />
          </button>
          <span className="min-w-10 text-center text-[19px] font-extrabold">{people}명</span>
          <button
            type="button"
            aria-label="인원 더하기"
            onClick={() => setPeople((p) => Math.min(10, p + 1))}
            className="flex h-11 w-11 items-center justify-center rounded-full bg-gray-100"
          >
            <Plus size={18} />
          </button>
        </div>

        <h3 className="mt-5 text-[17px] font-extrabold text-ink">전화번호</h3>
        <input
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          inputMode="tel"
          placeholder="010-0000-0000"
          className="mt-2 h-12 w-full rounded-2xl border border-gray-200 px-4 outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
        />
        <label className="mt-3 flex min-h-[44px] cursor-pointer items-start gap-2.5 text-[15px] leading-relaxed font-extrabold text-gray-800">
          <input
            type="checkbox"
            checked={agreed}
            onChange={(e) => setAgreed(e.target.checked)}
            className="mt-0.5 h-5 w-5 shrink-0 accent-[#FF6F0F]"
          />
          예약 확인을 위해 매장에 전화번호를 제공하는 데 동의합니다.
        </label>

        <button
          type="button"
          disabled={!valid}
          onClick={confirm}
          className={`mt-4 flex h-[52px] w-full items-center justify-center rounded-xl text-[17px] font-extrabold text-white ${valid ? 'bg-brand' : 'bg-gray-300'}`}
        >
          예약하기
        </button>
      </div>
    </BottomSheet>
  );
}
