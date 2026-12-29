import { useMemo, useState } from 'react';
import { CalendarCheck, MessageCircle, ShieldCheck, Star, Trash2 } from 'lucide-react';
import BottomSheet from '../components/BottomSheet';
import type { Coupon, WalletCoupon } from '../data/types';

interface Props {
  wallet: WalletCoupon[];
  likedIds: Set<string>;
  onVerifyPin: (id: string) => void;
  onCancel: (id: string) => void;
  onReserve: (coupon: Coupon) => void;
  onChat: (coupon: Coupon) => void;
  onToast: (message: string) => void;
}

const TABS = ['사용가능', '찜', '지원알바', '체험단', '완료'] as const;
type Tab = (typeof TABS)[number];

export default function WalletScreen({ wallet, likedIds, onVerifyPin, onCancel, onReserve, onChat, onToast }: Props) {
  const [tab, setTab] = useState<Tab>('사용가능');
  const [pinTarget, setPinTarget] = useState<WalletCoupon | null>(null);
  const [pin, setPin] = useState('');

  const filtered = useMemo(() => {
    if (tab === '사용가능') return wallet.filter((c) => !c.isJob);
    if (tab === '찜') return wallet.filter((c) => likedIds.has(c.id));
    if (tab === '지원알바') return wallet.filter((c) => c.isJob);
    if (tab === '체험단') return [];
    return [];
  }, [tab, wallet, likedIds]);

  const confirmPin = () => {
    if (!pinTarget) return;
    if (pin.length !== 4) {
      onToast('4자리 PIN을 입력해 주세요.');
      return;
    }
    onVerifyPin(pinTarget.id);
    onToast(`${pinTarget.storeName} 매장 확인이 완료됐어요.`);
    setPin('');
    setPinTarget(null);
  };

  return (
    <div className="pb-8">
      <div className="bg-white px-4 pb-3 pt-3">
        <div className="no-scrollbar flex gap-2 overflow-x-auto">
          {TABS.map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setTab(item)}
              className={`flex h-10 shrink-0 items-center rounded-full px-4 text-[14px] font-bold ${
                tab === item ? 'bg-brand text-white' : 'bg-gray-100 text-gray-600'
              }`}
            >
              {item}
            </button>
          ))}
        </div>
      </div>

      <section className="px-4 pt-4">
        {filtered.length === 0 ? (
          <div className="flex flex-col items-center py-16 text-center">
            <span className="text-[44px]">🎟️</span>
            <p className="mt-3 text-[15px] font-bold text-gray-600">
              {tab === '체험단' ? '지원한 체험단이 아직 없어요.' : tab === '완료' ? '완료된 내역이 없어요.' : '해당 쿠폰이 없어요.'}
            </p>
            <p className="mt-1 text-[13px] text-gray-400">홈에서 산본동 쿠폰을 받아보세요.</p>
          </div>
        ) : (
          <ul className="space-y-3">
            {filtered.map((coupon) => (
              <li key={coupon.id} className="rounded-[20px] border border-gray-100 bg-white p-4 shadow-card">
                <div className="flex gap-3">
                  <span className="flex h-[72px] w-[72px] shrink-0 items-center justify-center rounded-2xl text-[34px]" style={{ backgroundColor: coupon.thumbBg }}>
                    {coupon.thumbEmoji}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <h3 className="truncate text-[15px] font-bold text-ink">{coupon.storeName}</h3>
                      {likedIds.has(coupon.id) ? <Star size={15} className="shrink-0 fill-amber-400 text-amber-400" /> : null}
                    </div>
                    <p className="truncate text-[13px] text-gray-500">{coupon.benefit}</p>
                    <p className="mt-0.5 text-[12px] text-gray-400">
                      {coupon.regionLabel} · 유효기간 {coupon.expiresAt}
                    </p>
                    <p className="mt-1">
                      {coupon.pinVerified ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-1 text-[12px] font-bold text-emerald-600">
                          <ShieldCheck size={14} /> 매장 확인 완료
                        </span>
                      ) : (
                        <span className="inline-flex rounded-full bg-brand-light px-2 py-1 text-[12px] font-bold text-brand">사용 대기 중</span>
                      )}
                    </p>
                  </div>
                </div>

                <div className="mt-3 grid grid-cols-4 gap-2">
                  <button
                    type="button"
                    disabled={coupon.pinVerified}
                    onClick={() => {
                      setPin('');
                      setPinTarget(coupon);
                    }}
                    className={`flex h-11 items-center justify-center rounded-full text-[13px] font-bold ${
                      coupon.pinVerified ? 'bg-emerald-50 text-emerald-600' : 'bg-brand text-white'
                    }`}
                  >
                    매장확인
                  </button>
                  <button
                    type="button"
                    onClick={() => onReserve(coupon)}
                    className="flex h-11 items-center justify-center gap-1 rounded-full bg-gray-100 text-[13px] font-bold text-gray-700"
                  >
                    <CalendarCheck size={16} /> 예약
                  </button>
                  <button
                    type="button"
                    onClick={() => onChat(coupon)}
                    className="flex h-11 items-center justify-center gap-1 rounded-full bg-gray-100 text-[13px] font-bold text-gray-700"
                  >
                    <MessageCircle size={16} /> 채팅
                  </button>
                  <button
                    type="button"
                    onClick={() => onCancel(coupon.id)}
                    className="flex h-11 items-center justify-center gap-1 rounded-full bg-red-50 text-[13px] font-bold text-red-500"
                  >
                    <Trash2 size={16} /> 취소
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <BottomSheet open={Boolean(pinTarget)} onClose={() => setPinTarget(null)} title="매장 확인 PIN 입력">
        <div className="px-5 pb-6">
          <p className="text-[14px] leading-relaxed text-gray-600">
            {pinTarget?.storeName}에 방문하셨다면 매장에서 안내받은 <b>4자리 PIN</b>을 입력해 주세요.
          </p>
          <input
            value={pin}
            onChange={(e) => setPin(e.target.value.replace(/[^0-9]/g, '').slice(0, 4))}
            inputMode="numeric"
            type="password"
            autoComplete="off"
            placeholder="••••"
            className="mt-4 h-[56px] w-full rounded-2xl border border-gray-200 text-center text-[24px] font-extrabold tracking-[0.5em] outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
            onKeyDown={(e) => {
              if (e.key === 'Enter') confirmPin();
            }}
          />
          <p className="mt-2 text-[12px] leading-relaxed text-gray-400">
            입력한 PIN은 이 화면을 벗어나면 사라지며, 브라우저 저장소에 저장하지 않습니다.
          </p>
          <button type="button" onClick={confirmPin} className="mt-4 flex h-[52px] w-full items-center justify-center rounded-full bg-brand text-[15px] font-bold text-white">
            확인하기
          </button>
        </div>
      </BottomSheet>
    </div>
  );
}
