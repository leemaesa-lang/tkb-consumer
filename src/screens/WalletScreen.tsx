import { useMemo, useState } from 'react';
import { CalendarCheck, Check, MessageCircle, ShieldCheck, Star, Ticket, Trash2, Undo2 } from 'lucide-react';
import BottomSheet from '../components/BottomSheet';
import { ThumbImage } from '../components/CategoryIcon';
import type { Coupon, Experience, WalletCoupon } from '../data/types';
import { useAppStore } from '../hooks/useAppStore';
import { couponActions, experienceActions } from '../services/actions';

interface Props {
  onReserve: (coupon: Coupon) => void;
  onChat: (coupon: Coupon) => void;
  onToast: (message: string) => void;
}

const TABS = ['사용가능', '찜', '지원알바', '체험단', '완료'] as const;
type Tab = (typeof TABS)[number];

export default function WalletScreen({ onReserve, onChat, onToast }: Props) {
  const state = useAppStore();
  const { wallet, walletHistory, likedIds, experiences, appliedIds, reservations, jobAppliedIds, coupons } = state;
  const [tab, setTab] = useState<Tab>('사용가능');
  const [pinTarget, setPinTarget] = useState<WalletCoupon | null>(null);
  const [pin, setPin] = useState('');

  const appliedExperiences = useMemo(
    () => experiences.filter((exp) => appliedIds.includes(exp.id)),
    [experiences, appliedIds],
  );

  const appliedJobs = useMemo(
    () => coupons.filter((c) => c.isJob && jobAppliedIds.includes(c.id)),
    [coupons, jobAppliedIds],
  );
  const likedJobs = useMemo(
    () => coupons.filter((c) => c.isJob && likedIds.includes(c.id)),
    [coupons, likedIds],
  );

  const filtered = useMemo<Array<Coupon & Partial<WalletCoupon>>>(() => {
    if (tab === '사용가능') return wallet.filter((c) => !c.isJob);
    if (tab === '찜') {
      const walletLiked: Array<Coupon & Partial<WalletCoupon>> = wallet.filter((c) => likedIds.includes(c.id));
      const extraJobs = likedJobs.filter((c) => !wallet.some((w) => w.id === c.id));
      return [...walletLiked, ...extraJobs];
    }
    if (tab === '지원알바') return appliedJobs;
    return [];
  }, [tab, wallet, likedIds, likedJobs, appliedJobs]);

  const confirmPin = () => {
    if (!pinTarget) return;
    if (pin.length !== 4) {
      onToast('4자리 비밀번호를 입력해 주세요.');
      return;
    }
    couponActions.verifyPin(pinTarget.id);
    onToast(`${pinTarget.storeName} 매장 확인이 완료됐어요.`);
    setPin('');
    setPinTarget(null);
  };

  const renderExperienceRow = (exp: Experience) => (
    <li key={exp.id} className="border-b border-line bg-white px-4 py-3">
      <div className="flex gap-3">
        <span className="h-[72px] w-[72px] shrink-0 overflow-hidden rounded-xl">
          <ThumbImage categoryId={exp.categoryId} subCategory={exp.subCategory} bg={exp.thumbBg} />
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-[17px] font-extrabold text-ink">{exp.storeName}</h3>
          <p className="truncate text-[15px] font-semibold text-sub">{exp.title}</p>
          <p className="mt-0.5 text-[14px] font-semibold text-sub">
            {exp.regionLabel} · {exp.benefit}
          </p>
          <p className="mt-1">
            <span className="inline-flex items-center gap-1 text-[14px] font-extrabold text-brand">
              <ShieldCheck size={14} /> 지원 완료
            </span>
          </p>
        </div>
      </div>
      <div className="mt-3">
        <button
          type="button"
          onClick={() => {
            experienceActions.cancel(exp.id);
            onToast('체험단 지원이 취소됐어요.');
          }}
          className="flex h-11 w-full items-center justify-center gap-1 rounded-xl bg-canvas text-[15px] font-extrabold text-sub"
        >
          <Undo2 size={16} /> 지원 취소
        </button>
      </div>
    </li>
  );

  return (
    <div className="pb-8">
      <div className="border-b border-line bg-white px-4">
        <div className="no-scrollbar flex gap-1 overflow-x-auto">
          {TABS.map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setTab(item)}
              aria-pressed={tab === item}
              className={`relative flex h-11 shrink-0 items-center px-2.5 text-[16px] leading-none ${
                tab === item ? 'font-extrabold text-[#111111]' : 'font-extrabold text-sub'
              }`}
            >
              {item}
              {tab === item ? <span className="absolute inset-x-2.5 bottom-0 h-[2px] bg-[#111111]" /> : null}
            </button>
          ))}
        </div>
      </div>

      <section className="bg-white">
        {tab === '체험단' ? (
          appliedExperiences.length === 0 ? (
            <div className="flex flex-col items-center px-4 py-16 text-center">
              <Ticket size={44} className="text-sub" />
              <p className="mt-3 text-[17px] font-extrabold text-gray-700">지원한 체험단이 아직 없어요.</p>
            </div>
          ) : (
            <ul className="bg-white">{appliedExperiences.map(renderExperienceRow)}</ul>
          )
        ) : tab === '완료' ? (
          walletHistory.length === 0 ? (
            <div className="flex flex-col items-center px-4 py-16 text-center">
              <Ticket size={44} className="text-sub" />
              <p className="mt-3 text-[17px] font-extrabold text-gray-700">완료된 내역이 없어요.</p>
            </div>
          ) : (
            <ul className="bg-white">
              {walletHistory.map((item) => (
                <li key={item.id} className="border-b border-line bg-white px-4 py-3">
                  <div className="flex gap-3">
                    <span className="h-[72px] w-[72px] shrink-0 overflow-hidden rounded-xl">
                      <ThumbImage categoryId={item.categoryId} subCategory={item.subCategory} bg={item.thumbBg} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <h3 className="truncate text-[17px] font-extrabold text-ink">{item.storeName}</h3>
                      <p className="truncate text-[15px] font-semibold text-sub">{item.benefit}</p>
                      <p className="mt-1 flex items-center gap-1.5 text-[14px] font-extrabold text-sub">
                        <span className="rounded-lg bg-canvas px-2 py-1 text-[13px] font-extrabold leading-none">{item.kind}</span>
                        <span>{item.date}</span>
                      </p>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center px-4 py-16 text-center">
            <Ticket size={44} className="text-sub" />
            <p className="mt-3 text-[17px] font-extrabold text-gray-700">
              {tab === '지원알바' ? '지원한 알바가 없어요.' : tab === '찜' ? '찜한 쿠폰이 없어요.' : '해당 쿠폰이 없어요.'}
            </p>
          </div>
        ) : (
          <ul className="bg-white">
            {filtered.map((coupon) => (
              <li key={coupon.id} className="border-b border-line bg-white px-4 py-3">
                <div className="flex gap-3">
                  <span className="h-[72px] w-[72px] shrink-0 overflow-hidden rounded-xl">
                    <ThumbImage categoryId={coupon.categoryId} subCategory={coupon.subCategory} bg={coupon.thumbBg} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <h3 className="truncate text-[17px] font-extrabold text-ink">{coupon.storeName}</h3>
                      {likedIds.includes(coupon.id) ? <Star size={15} className="shrink-0 fill-amber-400 text-amber-400" /> : null}
                    </div>
                    <p className="truncate text-[15px] font-semibold text-sub">{coupon.benefit}</p>
                    <p className="mt-0.5 text-[14px] font-semibold text-sub">
                      {coupon.regionLabel} · 유효기간 {coupon.expiresAt}
                    </p>
                    <p className="mt-1">
                      {coupon.isJob ? (
                        <span className="inline-flex items-center gap-1 text-[14px] font-extrabold text-sub">
                          <ShieldCheck size={14} /> {jobAppliedIds.includes(coupon.id) ? '지원 완료' : '지원 대기 중'} · {coupon.jobPay} · {coupon.jobTime}
                        </span>
                      ) : coupon.pinVerified ? (
                        <span className="inline-flex items-center gap-1 text-[14px] font-extrabold text-sub">
                          <ShieldCheck size={14} /> 매장 확인 완료
                        </span>
                      ) : (
                        <span className="inline-flex text-[14px] font-extrabold text-sub">사용 대기 중</span>
                      )}
                    </p>
                  </div>
                </div>

                {coupon.isJob ? (
                  <div className="mt-3">
                    {jobAppliedIds.includes(coupon.id) ? (
                      <button
                        type="button"
                        onClick={() => {
                          couponActions.cancelJob(coupon.id);
                          onToast('알바 지원이 취소됐어요.');
                        }}
                        className="flex h-11 w-full items-center justify-center gap-1 rounded-xl bg-canvas text-[15px] font-extrabold text-sub"
                      >
                        <Undo2 size={16} /> 지원 취소
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          couponActions.applyJob(coupon.id);
                          onToast('알바 지원이 접수됐어요.');
                        }}
                        className="flex h-11 w-full items-center justify-center gap-1 rounded-xl bg-brand text-[15px] font-extrabold text-white"
                      >
                        지원하기
                      </button>
                    )}
                  </div>
                ) : (
                  <>
                <div className="mt-3 grid grid-cols-4 gap-2">
                  <button
                    type="button"
                    disabled={coupon.pinVerified}
                    onClick={() => {
                      setPin('');
                      setPinTarget(coupon as WalletCoupon);
                    }}
                    className={`flex h-11 items-center justify-center rounded-xl text-[15px] font-extrabold ${
                      coupon.pinVerified ? 'bg-canvas text-sub' : 'bg-brand text-white'
                    }`}
                  >
                    매장확인
                  </button>
                  {reservations[coupon.id] ? (
                    <button
                      type="button"
                      onClick={() => {
                        couponActions.cancelOwned(coupon.id, '예약 취소');
                        onToast('예약이 취소됐어요. 완료 탭에서 확인할 수 있어요.');
                      }}
                      className="flex h-11 items-center justify-center gap-1 rounded-xl bg-canvas text-[15px] font-extrabold text-sub"
                    >
                      <CalendarCheck size={16} /> 예약취소
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onReserve(coupon)}
                      className="flex h-11 items-center justify-center gap-1 rounded-xl bg-canvas text-[15px] font-extrabold text-sub"
                    >
                      <CalendarCheck size={16} /> 예약
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onChat(coupon)}
                    className="flex h-11 items-center justify-center gap-1 rounded-xl bg-canvas text-[15px] font-extrabold text-sub"
                  >
                    <MessageCircle size={16} /> 채팅
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      couponActions.cancelOwned(coupon.id, '반환');
                      onToast('쿠폰이 반환됐어요. 완료 탭에서 확인할 수 있어요.');
                    }}
                    className="flex h-11 items-center justify-center gap-1 rounded-xl bg-canvas text-[15px] font-extrabold text-sub"
                  >
                    <Trash2 size={16} /> 취소
                  </button>
                </div>
                {coupon.pinVerified ? (
                  <button
                    type="button"
                    onClick={() => {
                      couponActions.completeOwned(coupon.id);
                      onToast('쿠폰 사용이 완료됐어요. 완료 탭에서 확인할 수 있어요.');
                    }}
                    className="mt-2 flex h-11 w-full items-center justify-center gap-1 rounded-xl bg-canvas text-[15px] font-extrabold text-sub"
                  >
                    <Check size={16} /> 사용 완료
                  </button>
                ) : null}
                  </>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      <BottomSheet open={Boolean(pinTarget)} onClose={() => setPinTarget(null)} title="매장 확인 비밀번호 입력">
        <div className="px-5 pb-6">
          <p className="text-[16px] leading-relaxed font-extrabold text-gray-800">
            {pinTarget?.storeName}에 방문하셨다면 매장에서 안내받은 <b>4자리 비밀번호</b>을 입력해 주세요.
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
          <p className="mt-2 text-[14px] leading-relaxed text-sub">
            입력한 비밀번호는 이 화면을 벗어나면 사라지며, 브라우저 저장소에 저장하지 않습니다.
          </p>
          <button type="button" onClick={confirmPin} className="mt-4 flex h-[52px] w-full items-center justify-center rounded-xl bg-brand text-[17px] font-extrabold text-white">
            확인하기
          </button>
        </div>
      </BottomSheet>
    </div>
  );
}
