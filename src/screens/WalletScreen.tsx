import { useMemo, useState } from 'react';
import {
  CalendarCheck,
  Check,
  ChevronRight,
  MessageCircle,
  Phone,
  ShieldCheck,
  Star,
  Ticket,
  Trash2,
  Undo2,
} from 'lucide-react';
import BottomSheet from '../components/BottomSheet';
import { ThumbImage } from '../components/CategoryIcon';
import type { Coupon, Experience, WalletCoupon } from '../data/types';
import { useAppStore } from '../hooks/useAppStore';
import { couponActions, experienceActions } from '../services/actions';
import { formatLocalDate } from '../utils/format';

interface Props {
  onReserve: (coupon: Coupon) => void;
  onChat: (coupon: Coupon) => void;
  onOpenCoupon: (coupon: Coupon) => void;
  onOpenReview?: (coupon: Coupon) => void;
  onExperienceChat?: (exp: Experience) => void;
  walletTab?: string;
  onWalletTabChange?: (tab: string) => void;
}

const TABS = ['사용가능', '찜', '지원알바', '체험단', '완료'] as const;
type Tab = (typeof TABS)[number];

export default function WalletScreen({ onReserve, onChat, onOpenCoupon, onOpenReview, onExperienceChat, walletTab, onWalletTabChange }: Props) {
  const state = useAppStore();
  const {
    wallet,
    walletHistory,
    likedIds,
    experiences,
    appliedIds,
    reservations,
    jobAppliedIds,
    cancelledJobIds,
    coupons,
  } = state;
  const [internalTab, setInternalTab] = useState<Tab>('사용가능');
  const tab = (walletTab as Tab | undefined) ?? internalTab;
  const setTab = (next: string) => {
    setInternalTab(next as Tab);
    onWalletTabChange?.(next);
  };
  const [pinTarget, setPinTarget] = useState<WalletCoupon | null>(null);
  const [pin, setPin] = useState('');
  const [pinError, setPinError] = useState('');
  const [reviewTargetId, setReviewTargetId] = useState<string | null>(null);
  const [reviewText, setReviewText] = useState('');
  const [clearConfirmOpen, setClearConfirmOpen] = useState(false);

  const appliedExperiences = useMemo(
    () => experiences.filter((exp) => appliedIds.includes(exp.id)),
    [experiences, appliedIds],
  );

  const appliedJobs = useMemo(
    () => coupons.filter((c) => c.isJob && (jobAppliedIds.includes(c.id) || cancelledJobIds.includes(c.id))),
    [coupons, jobAppliedIds, cancelledJobIds],
  );

  const likedCoupons = useMemo(
    () => coupons.filter((c) => !c.isJob && likedIds.includes(c.id)),
    [coupons, likedIds],
  );
  const likedJobs = useMemo(
    () => coupons.filter((c) => c.isJob && likedIds.includes(c.id)),
    [coupons, likedIds],
  );
  const likedExperiences = useMemo(
    () => experiences.filter((exp) => likedIds.includes(exp.id)),
    [experiences, likedIds],
  );

  const usable = useMemo(() => wallet.filter((c) => !c.isJob), [wallet]);

  const confirmPin = () => {
    if (!pinTarget) return;
    if (pin.length !== 4) {
      setPinError('비밀번호 4자리를 입력해 주세요.');
      return;
    }
    // 실제 서버 검증 API가 아직 연결되지 않았다. 임의로 사용 완료로 처리하지 않는다.
    setPinError('매장 확인 서버가 아직 연결되지 않아 사용 완료로 처리할 수 없어요.');
  };

  const submitReview = () => {
    if (!reviewTargetId || !reviewText.trim()) return;
    couponActions.addReview(reviewTargetId, reviewText.trim(), 5);
    setReviewTargetId(null);
    setReviewText('');
  };

  const renderExperienceRow = (exp: Experience) => (
    <li key={exp.id} className="border-b border-line bg-white px-4 py-3">
      <div className="flex gap-3">
        <span className="h-[84px] w-[84px] shrink-0 overflow-hidden rounded-[10px]">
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
              <ShieldCheck size={14} /> 선정 대기 중
            </span>
          </p>
        </div>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => {
            experienceActions.cancel(exp.id);
          }}
          className="flex h-11 items-center justify-center gap-1 rounded-xl bg-soft text-[15px] font-extrabold text-sub"
        >
          <Undo2 size={16} /> 지원 취소
        </button>
        <button
          type="button"
          onClick={() => onExperienceChat?.(exp)}
          className="flex h-11 items-center justify-center gap-1 rounded-xl bg-soft text-[15px] font-extrabold text-sub"
        >
          <MessageCircle size={16} /> 1:1 채팅 문의
        </button>
      </div>
    </li>
  );

  const renderJobRow = (coupon: Coupon) => (
    <li key={coupon.id} className="border-b border-line bg-white px-4 py-3">
      <div className="flex gap-3">
        <span className="h-[84px] w-[84px] shrink-0 overflow-hidden rounded-[10px]">
          <ThumbImage categoryId={coupon.categoryId} subCategory={coupon.subCategory} bg={coupon.thumbBg} />
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-[17px] font-extrabold text-ink">{coupon.storeName}</h3>
          <p className="truncate text-[15px] font-semibold text-sub">{coupon.benefit}</p>
          <p className="mt-0.5 text-[14px] font-semibold text-sub">
            {coupon.regionLabel} · {coupon.jobPay} · {coupon.jobTime}
          </p>
          <p className="mt-1">
            <span className="inline-flex items-center gap-1 text-[14px] font-extrabold text-sub">
              <ShieldCheck size={14} /> {cancelledJobIds.includes(coupon.id) ? '지원 취소됨' : jobAppliedIds.includes(coupon.id) ? '검토 중' : '지원 대기 중'}
            </span>
          </p>
        </div>
      </div>
      <div className="mt-3">
        {cancelledJobIds.includes(coupon.id) ? (
          <span className="flex h-11 w-full items-center justify-center rounded-xl bg-soft text-[15px] font-extrabold text-sub">
            지원 취소됨
          </span>
        ) : jobAppliedIds.includes(coupon.id) ? (
          <button
            type="button"
            onClick={() => {
              couponActions.cancelJob(coupon.id);
            }}
            className="flex h-11 w-full items-center justify-center gap-1 rounded-xl bg-soft text-[15px] font-extrabold text-sub"
          >
            <Undo2 size={16} /> 지원 취소
          </button>
        ) : (
          <button
            type="button"
            onClick={() => {
              couponActions.applyJob(coupon.id);
            }}
            className="flex h-11 w-full items-center justify-center gap-1 rounded-xl bg-brand text-[15px] font-extrabold text-white"
          >
            지원하기
          </button>
        )}
      </div>
    </li>
  );

  const renderLikedCouponRow = (coupon: Coupon) => {
    const owned = wallet.some((c) => c.id === coupon.id);
    return (
      <li key={coupon.id} className="border-b border-line bg-white px-4 py-3">
        <div className="flex gap-3">
          <button
            type="button"
            onClick={() => onOpenCoupon(coupon)}
            className="h-[84px] w-[84px] shrink-0 overflow-hidden rounded-[10px]"
            aria-label={`${coupon.storeName} 상세 보기`}
          >
            <ThumbImage categoryId={coupon.categoryId} subCategory={coupon.subCategory} bg={coupon.thumbBg} />
          </button>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <h3 className="truncate text-[17px] font-extrabold text-ink">{coupon.storeName}</h3>
              <Star size={15} className="shrink-0 fill-amber-400 text-amber-400" />
            </div>
            <p className="truncate text-[15px] font-semibold text-sub">{coupon.benefit}</p>
            <p className="mt-0.5 text-[14px] font-semibold text-sub">{coupon.regionLabel}</p>
          </div>
        </div>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => onOpenCoupon(coupon)}
            className="flex h-11 items-center justify-center gap-1 rounded-xl bg-soft text-[15px] font-extrabold text-sub"
          >
            매장 보기 <ChevronRight size={16} />
          </button>
          {owned ? (
            <button
              type="button"
              onClick={() => setTab('사용가능')}
              className="flex h-11 items-center justify-center rounded-xl bg-soft text-[15px] font-extrabold text-sub"
            >
              보유중
            </button>
          ) : coupon.status === 'ended' || coupon.stock === 0 ? (
            <span className="flex h-11 items-center justify-center rounded-xl bg-soft text-[15px] font-extrabold text-sub">
              마감
            </span>
          ) : (
            <button
              type="button"
              onClick={() => {
                if (couponActions.claim(coupon)) {
                  setTab('사용가능');
                }
              }}
              className="flex h-11 items-center justify-center rounded-xl bg-brand text-[15px] font-extrabold text-white"
            >
              쿠폰받기
            </button>
          )}
        </div>
        <button
          type="button"
          onClick={() => {
            couponActions.toggleLike(coupon.id);
          }}
          className="mt-2 flex h-10 w-full items-center justify-center text-[14px] font-extrabold text-sub"
        >
          찜 해제
        </button>
      </li>
    );
  };

  return (
    <div className="pb-8">
      <div className="border-b border-line bg-white px-4 py-2">
        <div className="no-scrollbar flex gap-2 overflow-x-auto">
          {TABS.map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setTab(item)}
              aria-pressed={tab === item}
              className={`flex min-h-9 shrink-0 items-center justify-center rounded-full px-3 text-[15px] leading-[1.2] ${
                tab === item ? 'bg-[#111827] font-bold text-white' : 'bg-[#F3F4F6] font-semibold text-[#374151]'
              }`}
            >
              {item}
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
            <>
              <div className="flex items-center justify-between px-4 py-2">
                <p className="text-[14px] font-extrabold text-sub">사용 완료와 반환·만료 이력이에요.</p>
                <button
                  type="button"
                  onClick={() => setClearConfirmOpen(true)}
                  className="flex h-10 items-center text-[14px] font-extrabold text-sub"
                >
                  모두 비우기
                </button>
              </div>
              <ul className="bg-white">
                {walletHistory.map((item) => (
                  <li key={item.id} className="border-b border-line bg-white px-4 py-3">
                    <div className="flex gap-3">
                      <span className="h-[84px] w-[84px] shrink-0 overflow-hidden rounded-[10px]">
                        <ThumbImage categoryId={item.categoryId} subCategory={item.subCategory} bg={item.thumbBg} />
                      </span>
                      <div className="min-w-0 flex-1">
                        <h3 className="truncate text-[17px] font-extrabold text-ink">{item.storeName}</h3>
                        <p className="truncate text-[15px] font-semibold text-sub">{item.benefit}</p>
                        <p className="mt-1 flex items-center gap-1.5 text-[14px] font-extrabold text-sub">
                          <span className="rounded-lg bg-soft px-2 py-1 text-[13px] font-extrabold leading-none">{item.kind}</span>
                          <span>{item.date}</span>
                        </p>
                      </div>
                    </div>
                    <div className="mt-3 flex gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          const found = coupons.find((c) => c.id === item.couponId);
                          if (found) onOpenCoupon(found);
                        }}
                        className="flex h-10 flex-1 items-center justify-center rounded-xl bg-soft text-[14px] font-extrabold text-sub"
                      >
                        상세 보기
                      </button>
                      {item.kind === '사용 완료' ? (
                        <button
                          type="button"
                          onClick={() => {
                            const found = coupons.find((c) => c.id === item.couponId);
                            if (found && onOpenReview) {
                              onOpenReview(found);
                            } else {
                              setReviewTargetId(item.couponId);
                              setReviewText('');
                            }
                          }}
                          className="flex h-10 flex-1 items-center justify-center rounded-xl bg-brand text-[14px] font-extrabold text-white"
                        >
                          리뷰 달기
                        </button>
                      ) : null}
                      <button
                        type="button"
                        onClick={() => {
                          couponActions.removeHistory(item.id);
                        }}
                        className="flex h-10 items-center justify-center rounded-xl bg-soft px-3 text-[14px] font-extrabold text-sub"
                      >
                        삭제
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            </>
          )
        ) : tab === '지원알바' ? (
          appliedJobs.length === 0 ? (
            <div className="flex flex-col items-center px-4 py-16 text-center">
              <Ticket size={44} className="text-sub" />
              <p className="mt-3 text-[17px] font-extrabold text-gray-700">지원한 알바가 없어요.</p>
            </div>
          ) : (
            <ul className="bg-white">{appliedJobs.map(renderJobRow)}</ul>
          )
        ) : tab === '찜' ? (
          likedCoupons.length === 0 && likedJobs.length === 0 && likedExperiences.length === 0 ? (
            <div className="flex flex-col items-center px-4 py-16 text-center">
              <Ticket size={44} className="text-sub" />
              <p className="mt-3 text-[17px] font-extrabold text-gray-700">찜한 항목이 없어요.</p>
            </div>
          ) : (
            <ul className="bg-white">
              {likedCoupons.map(renderLikedCouponRow)}
              {likedJobs.map(renderJobRow)}
              {likedExperiences.map(renderExperienceRow)}
            </ul>
          )
        ) : usable.length === 0 ? (
          <div className="flex flex-col items-center px-4 py-16 text-center">
            <Ticket size={44} className="text-sub" />
            <p className="mt-3 text-[17px] font-extrabold text-gray-700">해당 쿠폰이 없어요.</p>
          </div>
        ) : (
          <ul className="bg-white">
            {usable.map((coupon) => (
              <li key={coupon.id} className="border-b border-line bg-white px-4 py-3">
                <button
                  type="button"
                  onClick={() => onOpenCoupon(coupon)}
                  className="flex w-full gap-3 text-left"
                >
                  <span className="h-[84px] w-[84px] shrink-0 overflow-hidden rounded-[10px]">
                    <ThumbImage categoryId={coupon.categoryId} subCategory={coupon.subCategory} bg={coupon.thumbBg} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-1.5">
                      <span className="truncate text-[17px] font-extrabold text-ink">{coupon.storeName}</span>
                      {likedIds.includes(coupon.id) ? (
                        <Star size={15} className="shrink-0 fill-amber-400 text-amber-400" />
                      ) : null}
                    </span>
                    <span className="block truncate text-[15px] font-semibold text-sub">{coupon.benefit}</span>
                    <span className="mt-0.5 block text-[14px] font-semibold text-sub">
                      {coupon.regionLabel} · 사용 기간 {formatLocalDate(coupon.usageStartDate)} ~ {formatLocalDate(coupon.usageEndDate)}
                    </span>
                    {reservations[coupon.id] ? (
                      <span className="mt-1 block text-[14px] font-extrabold text-brand">
                        예약 · {reservations[coupon.id]}
                      </span>
                    ) : (
                      <span className="mt-1 block text-[14px] font-extrabold text-sub">사용 대기 중</span>
                    )}
                  </span>
                </button>

                <div className="mt-3 grid grid-cols-4 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setPin('');
                      setPinError('');
                      setPinTarget(coupon);
                    }}
                    className="flex h-11 items-center justify-center rounded-xl bg-brand text-[15px] font-extrabold text-white"
                  >
                    매장확인
                  </button>
                  {reservations[coupon.id] ? (
                    <>
                      <button
                        type="button"
                        onClick={() => onChat(coupon)}
                        className="flex h-11 items-center justify-center gap-1 rounded-xl bg-soft text-[15px] font-extrabold text-sub"
                      >
                        <MessageCircle size={16} /> 1:1 채팅
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          couponActions.cancelReservationOnly(coupon.id);
                        }}
                        className="flex h-11 items-center justify-center gap-1 rounded-xl bg-soft text-[15px] font-extrabold text-sub"
                      >
                        <CalendarCheck size={16} /> 예약취소
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onReserve(coupon)}
                      className="flex h-11 items-center justify-center gap-1 rounded-xl bg-soft text-[15px] font-extrabold text-sub"
                    >
                      <CalendarCheck size={16} /> 방문 예약
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={!coupon.phone}
                    onClick={async () => {
                      try {
                        await navigator.clipboard.writeText(coupon.phone);
                      } catch {
                        // 복사할 수 없는 환경에서도 화면은 그대로 둔다.
                      }
                    }}
                    className={`flex h-11 items-center justify-center gap-1 rounded-xl text-[15px] font-extrabold ${
                      coupon.phone ? 'bg-soft text-sub' : 'bg-soft text-sub/50'
                    }`}
                  >
                    <Phone size={16} /> 전화
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      couponActions.cancelOwned(coupon.id, '회수됨');
                    }}
                    className="flex h-11 items-center justify-center rounded-xl bg-soft text-[15px] font-extrabold text-sub"
                  >
                    <Trash2 size={16} /> 보유취소
                  </button>
                </div>
                {coupon.pinVerified ? (
                  <p className="mt-2 flex items-center gap-1 text-[14px] font-extrabold text-sub">
                    <Check size={14} /> 매장 확인 완료
                  </p>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </section>

      <BottomSheet
        open={Boolean(pinTarget)}
        onClose={() => {
          setPinTarget(null);
          setPin('');
          setPinError('');
        }}
        title="쿠폰 사용 확인"
      >
        <div className="px-5 pb-6">
          <div className="rounded-2xl bg-gray-50 px-4 py-3">
            <p className="truncate text-[17px] font-extrabold text-ink">{pinTarget?.storeName}</p>
            <p className="mt-0.5 truncate text-[15px] font-semibold text-sub">{pinTarget?.benefit}</p>
          </div>
          <p className="mt-4 text-[16px] leading-relaxed font-extrabold text-gray-800">매장 직원에게 이 화면을 보여 주세요.</p>
          <p className="mt-1 text-[15px] leading-relaxed font-semibold text-sub">
            직원이 매장 고유 비밀번호 4자리를 입력하면 쿠폰 사용이 완료됩니다.
          </p>
          <input
            value={pin}
            onChange={(e) => {
              setPin(e.target.value.replace(/[^0-9]/g, '').slice(0, 4));
              setPinError('');
            }}
            inputMode="numeric"
            type="password"
            autoComplete="off"
            placeholder="••••"
            aria-label="매장 고유 비밀번호 4자리"
            className="mx-auto mt-4 block h-[52px] w-[180px] rounded-xl border border-gray-200 text-center text-[20px] font-extrabold tracking-[0.4em] outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
            onKeyDown={(e) => {
              if (e.key === 'Enter') confirmPin();
            }}
          />
          {pinError ? <p className="mt-2 text-[14px] font-extrabold text-brand">{pinError}</p> : null}
          <button
            type="button"
            disabled={pin.length !== 4}
            onClick={confirmPin}
            className={`mt-4 flex min-h-[52px] w-full items-center justify-center rounded-xl px-3.5 py-3 text-[17px] font-extrabold text-white ${pin.length === 4 ? 'bg-brand' : 'bg-gray-300'}`}
          >
            매장 확인 완료
          </button>
          <p className="mt-3 text-center text-[14px] leading-relaxed font-semibold text-sub">
            고객이 임의로 사용 완료할 수 없고 매장 비밀번호 인증 후 처리됩니다.
          </p>
          <p className="mt-1 text-center text-[13px] leading-relaxed text-sub">
            입력한 비밀번호는 이 화면을 벗어나면 사라지며, 브라우저 저장소에 저장하지 않습니다.
          </p>
        </div>
      </BottomSheet>

      <BottomSheet open={Boolean(reviewTargetId)} onClose={() => setReviewTargetId(null)} title="리뷰 달기">
        <div className="px-5 pb-6">
          <p className="text-[16px] leading-relaxed font-extrabold text-gray-800">사용하신 쿠폰 후기를 남겨 주세요.</p>
          <textarea
            value={reviewText}
            onChange={(e) => setReviewText(e.target.value)}
            rows={4}
            placeholder="어떻게 이용하셨는지 적어 주세요."
            className="mt-3 w-full resize-none rounded-2xl border border-gray-200 p-4 text-[16px] font-semibold outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
          />
          <button
            type="button"
            disabled={!reviewText.trim()}
            onClick={submitReview}
            className={`mt-3 flex h-[52px] w-full items-center justify-center rounded-xl text-[17px] font-extrabold text-white ${
              reviewText.trim() ? 'bg-brand' : 'bg-gray-300'
            }`}
          >
            리뷰 등록하기
          </button>
        </div>
      </BottomSheet>

      <BottomSheet open={clearConfirmOpen} onClose={() => setClearConfirmOpen(false)} title="완료 내역 모두 비우기">
        <div className="px-5 pb-6">
          <p className="text-[16px] leading-relaxed font-extrabold text-gray-800">
            완료 내역 표시만 정리합니다. 이미 사용하거나 반환한 쿠폰 상태는 되돌아가지 않습니다.
          </p>
          <div className="mt-4 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setClearConfirmOpen(false)}
              className="flex h-[52px] items-center justify-center rounded-xl bg-soft text-[16px] font-extrabold text-sub"
            >
              취소
            </button>
            <button
              type="button"
              onClick={() => {
                couponActions.clearHistory();
                setClearConfirmOpen(false);
              }}
              className="flex h-[52px] items-center justify-center rounded-xl bg-brand text-[16px] font-extrabold text-white"
            >
              모두 비우기
            </button>
          </div>
        </div>
      </BottomSheet>
    </div>
  );
}
