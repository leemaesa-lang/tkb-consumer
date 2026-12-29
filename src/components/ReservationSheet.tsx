import { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Minus, Plus } from 'lucide-react';
import type { Coupon, WalletCoupon } from '../data/types';
import BottomSheet from './BottomSheet';
import { couponActions } from '../services/actions';
import { localDateKey } from '../utils/format';

interface Props {
  coupon: (Coupon & Partial<WalletCoupon>) | null;
  onClose: () => void;
  onConfirm: () => void;
}

const WEEKDAY = ['일', '월', '화', '수', '목', '금', '토'];

function toMinutes(t: string) {
  const [h, m] = t.split(':').map(Number);
  return h * 60 + (m || 0);
}

function toLabel(total: number) {
  const h = Math.floor(total / 60);
  const m = total % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export default function ReservationSheet({ coupon, onClose, onConfirm }: Props) {
  const todayKey = localDateKey();
  const today = useMemo(() => {
    const [year, month, day] = todayKey.split('-').map(Number);
    return new Date(year, month - 1, day);
  }, [todayKey]);
  const [monthOffset, setMonthOffset] = useState(0);
  const [date, setDate] = useState('');
  const [time, setTime] = useState('');
  const [peopleText, setPeopleText] = useState('2');
  const [phone, setPhone] = useState('');
  const [agreed, setAgreed] = useState(false);

  const people = Number(peopleText.replace(/[^0-9]/g, '')) || 0;
  const peopleValid = people >= 1 && people <= 99;

  const calendar = useMemo(() => {
    const base = new Date(today.getFullYear(), today.getMonth() + monthOffset, 1);
    const year = base.getFullYear();
    const month = base.getMonth();
    const firstWeekday = base.getDay();
    const lastDate = new Date(year, month + 1, 0).getDate();
    const cells: Array<{ key: string; label: number; disabled: boolean; isToday: boolean } | null> = [];
    for (let i = 0; i < firstWeekday; i += 1) cells.push(null);
    for (let day = 1; day <= lastDate; day += 1) {
      const d = new Date(year, month, day);
      const key = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      const closed = coupon?.closedWeekdays?.includes(d.getDay()) ?? false;
      const beforeToday = key < todayKey;
      const beforeUsageStart = Boolean(coupon?.usageStartDate && key < coupon.usageStartDate);
      const afterUsageEnd = Boolean(coupon?.usageEndDate && key > coupon.usageEndDate);
      cells.push({ key, label: day, disabled: closed || beforeToday || beforeUsageStart || afterUsageEnd, isToday: d.getTime() === today.getTime() });
    }
    return { year, month, cells };
  }, [today, monthOffset, coupon]);

  const times = useMemo(() => {
    if (!coupon) return [];
    const open = toMinutes(coupon.openTime ?? '10:00');
    const close = toMinutes(coupon.closeTime ?? '21:00');
    const list: string[] = [];
    for (let t = open; t < close; t += 30) list.push(toLabel(t));
    return list;
  }, [coupon]);

  // 다른 쿠폰으로 열 때마다 지난 입력이 남지 않게 비운다.
  useEffect(() => {
    setDate('');
    setTime('');
    setPeopleText('2');
    setPhone('');
    setAgreed(false);
    setMonthOffset(0);
  }, [coupon?.id]);

  if (!coupon) return null;

  const valid = Boolean(date && time && peopleValid && phone.trim().length >= 9 && agreed);

  const confirm = () => {
    if (!valid) return;
    couponActions.reserve(coupon.id, `${date} ${time}, ${people}명`);
    onConfirm();
    setDate('');
    setTime('');
    setPhone('');
    setAgreed(false);
    setPeopleText('2');
    setMonthOffset(0);
    onClose();
  };

  return (
    <BottomSheet open onClose={onClose} title={`${coupon.storeName} 방문 예약`}>
      <div className="px-5 pb-6">
        <div className="flex items-center justify-between">
          <h3 className="text-[17px] font-extrabold text-ink">날짜</h3>
          <div className="flex items-center gap-1">
            <button
              type="button"
              aria-label="이전 달"
              disabled={monthOffset === 0}
              onClick={() => setMonthOffset((v) => Math.max(0, v - 1))}
              className="flex h-10 w-10 items-center justify-center rounded-xl bg-soft text-sub disabled:opacity-40"
            >
              <ChevronLeft size={18} />
            </button>
            <span className="min-w-[92px] text-center text-[15px] font-extrabold text-ink">
              {calendar.year}년 {calendar.month + 1}월
            </span>
            <button
              type="button"
              aria-label="다음 달"
              disabled={monthOffset >= 2}
              onClick={() => setMonthOffset((v) => Math.min(2, v + 1))}
              className="flex h-10 w-10 items-center justify-center rounded-xl bg-soft text-sub disabled:opacity-40"
            >
              <ChevronRight size={18} />
            </button>
          </div>
        </div>
        <div className="mt-2 grid grid-cols-7 gap-1 text-center">
          {WEEKDAY.map((w) => (
            <span key={w} className="py-1 text-[13px] font-extrabold text-sub">
              {w}
            </span>
          ))}
          {calendar.cells.map((cell, idx) =>
            cell === null ? (
              <span key={`empty-${idx}`} />
            ) : (
              <button
                key={cell.key}
                type="button"
                disabled={cell.disabled}
                onClick={() => setDate(cell.key)}
                className={`flex h-11 items-center justify-center rounded-xl text-[15px] font-extrabold ${
                  date === cell.key
                    ? 'bg-brand text-white'
                    : cell.disabled
                      ? 'bg-soft text-sub/40'
                      : 'bg-white text-ink ring-1 ring-line'
                }`}
              >
                {cell.label}
              </button>
            ),
          )}
        </div>
        <p className="mt-1 text-[13px] font-semibold text-sub">휴무일과 지난 날짜, 유효기간이 지난 날짜는 선택할 수 없어요.</p>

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
            onClick={() => setPeopleText(String(Math.max(1, people - 1 || 1)))}
            className="flex h-11 w-11 items-center justify-center rounded-full bg-gray-100"
          >
            <Minus size={18} />
          </button>
          <input
            value={peopleText}
            onChange={(e) => setPeopleText(e.target.value.replace(/[^0-9]/g, '').slice(0, 2))}
            inputMode="numeric"
            aria-label="방문 인원"
            className="h-12 w-20 rounded-xl border border-gray-200 text-center text-[19px] font-extrabold outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
          />
          <span className="text-[16px] font-extrabold text-ink">명</span>
          <button
            type="button"
            aria-label="인원 더하기"
            onClick={() => setPeopleText(String(Math.min(99, (people || 1) + 1)))}
            className="flex h-11 w-11 items-center justify-center rounded-full bg-gray-100"
          >
            <Plus size={18} />
          </button>
        </div>
        {!peopleValid && peopleText ? (
          <p className="mt-1 text-[13px] font-extrabold text-brand">인원은 1명부터 99명까지 입력해 주세요.</p>
        ) : null}

        <h3 className="mt-5 text-[17px] font-extrabold text-ink">전화번호</h3>
        <input
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          inputMode="tel"
          placeholder="010-0000-0000"
          className="mt-2 h-12 w-full rounded-2xl border border-gray-200 px-4 text-[16px] font-semibold outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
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
          예약 완료하기
        </button>
      </div>
    </BottomSheet>
  );
}
