import { useMemo, useState } from 'react';
import {
  CalendarCheck,
  Copy,
  ChevronRight,
  MessageCircle,
  Phone,
  ShieldCheck,
  Star,
  Ticket,
  Undo2,
} from 'lucide-react';
import BottomSheet from '../components/BottomSheet';
import { ThumbImage } from '../components/CategoryIcon';
import type { Coupon, Experience, WalletCoupon } from '../data/types';
import { useAppStore } from '../hooks/useAppStore';
import { couponActions, experienceActions } from '../services/actions';
import { ApiError, supportsClaimCancellationId } from '../services/api';

interface Props {
  onReserve: (coupon: Coupon) => void;
  onChat: (coupon: Coupon) => void;
  onOpenCoupon: (coupon: Coupon) => void;
  onClaim: (coupon: Coupon) => Promise<boolean>;
  onExperienceChat?: (exp: Experience) => void;
  walletTab?: string;
  onWalletTabChange?: (tab: string) => void;
}

const TABS = ['사용가능', '찜', '지원알바', '체험단', '완료'] as const;
type Tab = (typeof TABS)[number];

export default function WalletScreen({ onReserve, onChat, onOpenCoupon, onClaim, onExperienceChat, walletTab, onWalletTabChange }: Props) {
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
  const [claimTarget, setClaimTarget] = useState<WalletCoupon | null>(null);
  const [claimCopied, setClaimCopied] = useState(false);
  const [reviewTargetId, setReviewTargetId] = useState<string | null>(null);
  const [reviewText, setReviewText] = useState('');
  const [clearConfirmOpen, setClearConfirmOpen] = useState(false);
  const [cancelingCouponId, setCancelingCouponId] = useState<string | null>(null);
  const [couponActionError, setCouponActionError] = useState('');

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
              onClick={async () => {
                if (await onClaim(coupon)) {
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
          <div role="status" className="flex flex-col items-center px-4 py-16 text-center">
            <Ticket size={44} className="text-sub" />
            <p className="mt-3 text-[17px] font-extrabold text-gray-700">체험단 API가 연결되지 않아 지원 내역을 표시할 수 없어요.</p>
          </div>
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
                            setReviewTargetId(item.couponId);
                            setReviewText('');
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
                      <span className="truncate text-[17px] font-extrabold text-ink">{coupon.storeName ?? coupon.title}</span>
                      {likedIds.includes(coupon.id) ? (
                        <Star size={15} className="shrink-0 fill-amber-400 text-amber-400" />
                      ) : null}
                    </span>
                    <span className="block truncate text-[15px] font-semibold text-sub">{coupon.benefit}</span>
                    {coupon.expiresAt ? <span className="mt-0.5 block text-[14px] font-semibold text-sub">유효기간 {coupon.expiresAt}</span> : null}
                    {reservations[coupon.id] ? (
                      <span className="mt-1 block text-[14px] font-extrabold text-brand">
                        예약 · {reservations[coupon.id]}
                      </span>
                    ) : (
                      <span className="mt-1 block text-[14px] font-extrabold text-sub">사용 대기 중</span>
                    )}
                  </span>
                </button>

                <div className="mt-3 grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setClaimCopied(false);
                      setClaimTarget(coupon);
                    }}
                    className="flex h-11 items-center justify-center rounded-xl bg-brand text-[15px] font-extrabold text-white"
                  >
                    쿠폰 코드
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
                      if (!coupon.phone) return;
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
                </div>
                <div className="mt-2">
                  <button
                    type="button"
                    disabled={cancelingCouponId === coupon.id || !supportsClaimCancellationId(coupon.claimId)}
                    onClick={async () => {
                      if (!supportsClaimCancellationId(coupon.claimId)) return;
                      if (!window.confirm('이 쿠폰 받기를 취소할까요?')) return;
                      setCouponActionError('');
                      setCancelingCouponId(coupon.id);
                      try {
                        const cancelled = await couponActions.cancelOwned(coupon.id, '반환');
                        if (!cancelled) setCouponActionError('쿠폰 취소에 실패했어요. 다시 확인해 주세요.');
                      } catch (error) {
                        if (error instanceof ApiError) {
                          const detail = error.code ? `: ${error.code}` : '';
                          setCouponActionError(error.status === 409
                            ? `쿠폰 취소가 처리되지 않았어요 (HTTP 409${detail}). 쿠폰 상태를 확인해 주세요.`
                            : `쿠폰 취소에 실패했어요 (HTTP ${error.status}${detail}). 다시 확인해 주세요.`);
                        } else {
                          setCouponActionError('쿠폰 취소에 실패했어요. 다시 확인해 주세요.');
                        }
                      } finally {
                        setCancelingCouponId(null);
                      }
                    }}
                    className="flex h-10 w-full items-center justify-center rounded-xl bg-soft text-[14px] font-extrabold text-sub disabled:opacity-50"
                  >
                    {cancelingCouponId === coupon.id ? '취소 중' : '쿠폰 받기 취소'}
                  </button>
                  {!supportsClaimCancellationId(coupon.claimId) ? (
                    <p className="mt-1 text-[12px] text-sub">이 청구 ID 형식은 취소 API 계약과 맞지 않아 취소할 수 없습니다.</p>
                  ) : null}
                  {couponActionError ? <p role="alert" className="mt-1 text-[12px] text-red-600">{couponActionError}</p> : null}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <BottomSheet
        open={Boolean(claimTarget)}
        onClose={() => {
          setClaimTarget(null);
          setClaimCopied(false);
        }}
        title="쿠폰 코드"
      >
        <div className="px-5 pb-6">
          <div className="rounded-2xl bg-gray-50 px-4 py-3">
            <p className="truncate text-[17px] font-extrabold text-ink">{claimTarget?.storeName ?? claimTarget?.title}</p>
            <p className="mt-2 break-all text-[15px] font-semibold text-sub">{claimTarget?.claimId}</p>
          </div>
          <button
            type="button"
            onClick={async () => {
              if (!claimTarget?.claimId) return;
              try {
                await navigator.clipboard.writeText(claimTarget.claimId);
                setClaimCopied(true);
              } catch {
                setClaimCopied(false);
              }
            }}
            className="mt-4 flex min-h-[52px] w-full items-center justify-center gap-2 rounded-xl bg-brand px-3.5 py-3 text-[17px] font-extrabold text-white"
          >
            <Copy size={18} /> {claimCopied ? '복사 완료' : '코드 복사'}
          </button>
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
