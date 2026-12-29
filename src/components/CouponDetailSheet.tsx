import { useEffect, useState } from 'react';
import { Briefcase, CalendarCheck, Copy, Gift, MapPin, MessageCircle, Navigation, Phone, Star, ThumbsUp, X } from 'lucide-react';
import type { Coupon } from '../data/types';
import { couponDdayLabel, formatLocalDate, formatWon } from '../utils/format';
import BottomSheet from './BottomSheet';
import { ThumbImage } from './CategoryIcon';

interface Props {
  coupon: Coupon | null;
  reviews?: Array<{ couponId: string; text: string; rating: number }>;
  liked: boolean;
  owned: boolean;
  jobApplied?: boolean;
  jobCancelled?: boolean;
  onClose: () => void;
  onToggleLike: (id: string) => void;
  onClaim: (coupon: Coupon) => boolean;
  onApplyJob?: (coupon: Coupon) => void;
  onCancelJob?: (coupon: Coupon) => void;
  onGoJobHistory?: () => void;
  onReserve: (coupon: Coupon) => void;
  onGoWallet?: () => void;
  recommended?: boolean;
  onToggleRecommend?: (id: string) => void;
}

const REVIEWS = [
  { name: '산본주민', rating: 5, text: '가성비 좋아요. 산본1동에서 자주 이용합니다.' },
  { name: '수리산러버', rating: 4, text: '직원분들 친절하고 음식이 빨리 나와요.' },
];

export default function CouponDetailSheet({ coupon, reviews = [], liked, owned, jobApplied = false, jobCancelled = false, onClose, onToggleLike, onClaim, onApplyJob, onCancelJob, onGoJobHistory, onReserve, onGoWallet, recommended = false, onToggleRecommend }: Props) {
  const [claimError, setClaimError] = useState('');
  const [locationOpen, setLocationOpen] = useState(false);
  const [copyMessage, setCopyMessage] = useState('');
  useEffect(() => {
    setClaimError('');
    setLocationOpen(false);
    setCopyMessage('');
  }, [coupon?.id]);

  if (!coupon) return null;

  const giftCoupon = async () => {
    const text = `${coupon.storeName} 쿠폰을 선물할게요. ${coupon.benefit} (${coupon.address})`;
    try {
      if (navigator.share) {
        await navigator.share({ title: `${coupon.storeName} 쿠폰 선물`, text });
      } else {
        await navigator.clipboard.writeText(text);
      }
    } catch {
      // 공유가 취소되면 화면은 그대로 둔다.
    }
  };

  const copyAddress = async () => {
    try {
      await navigator.clipboard.writeText(coupon.address);
      setCopyMessage('주소가 복사됐어요.');
    } catch {
      setCopyMessage('주소 복사에 실패했어요.');
    }
  };

  return (
    <BottomSheet open onClose={onClose} topInset maxHeight="calc(100dvh - env(safe-area-inset-top) - 8px)">
      <div className="relative flex h-[176px] items-center justify-center" style={{ backgroundColor: coupon.thumbBg }}>
        <span className="h-[120px] w-[120px] overflow-hidden rounded-2xl"><ThumbImage categoryId={coupon.categoryId} subCategory={coupon.subCategory} bg={coupon.thumbBg} /></span>
        {coupon.discountRate > 0 ? (
          <span className="absolute left-4 top-4 rounded-xl bg-brand px-3 py-1.5 text-[15px] font-extrabold text-white">
            {coupon.discountRate}% 할인
          </span>
        ) : null}
        <button
          type="button"
          onClick={() => onToggleLike(coupon.id)}
          aria-label="찜하기"
          className="absolute bottom-3 right-4 flex h-11 w-11 items-center justify-center rounded-full bg-white shadow"
        >
          <Star size={22} className={liked ? 'fill-amber-400 text-amber-400' : 'text-sub'} />
        </button>
      </div>

      <div className="px-5 pb-5 pt-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-[22px] font-extrabold text-ink">{coupon.storeName}</h2>
            <p className="mt-1 text-[15px] font-semibold text-sub">
              {coupon.regionLabel} · {coupon.distanceKm.toFixed(1)}km · 평점 {coupon.rating.toFixed(1)} · 리뷰 {coupon.reviewCount}개
            </p>
          </div>
          {coupon.isJob ? (
            <p className="shrink-0 text-right text-[17px] font-extrabold text-brand">
              {coupon.jobPay}
              <span className="block text-[14px] font-extrabold text-sub">{coupon.jobTime}</span>
            </p>
          ) : (
            <p className="shrink-0 text-right">
              <span className="block text-[15px] font-semibold text-sub line-through">{formatWon(coupon.originalPrice)}</span>
              <span className="text-[22px] font-extrabold text-ink">{formatWon(coupon.salePrice)}</span>
            </p>
          )}
        </div>

        <p className="mt-3 rounded-2xl bg-brand-light px-4 py-3 text-[17px] font-extrabold text-ink">{coupon.benefit}</p>
        <p className="mt-3 text-[16px] leading-relaxed font-extrabold text-gray-800">{coupon.description}</p>
        <p className="mt-3 whitespace-normal break-words rounded-xl bg-gray-50 px-4 py-3 text-[15px] leading-[1.6] text-sub">{coupon.notice}</p>
        <p className="mt-3 text-[14px] font-extrabold text-sub">
          사용 기간 {formatLocalDate(coupon.usageStartDate)} ~ {formatLocalDate(coupon.usageEndDate)} · 마감 {couponDdayLabel(coupon.usageEndDate)}
        </p>
        {!coupon.isJob && typeof coupon.stock === 'number' ? (
          <p className="mt-2 text-[14px] font-extrabold text-sub">
            {coupon.stock > 0 ? `발급 가능 ${coupon.stock}개 남았어요.` : '마감되어 발급할 수 없어요.'}
          </p>
        ) : null}

        <div className="mt-4 grid grid-cols-4 gap-2">
          <button
            type="button"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(coupon.phone);
              } catch {
                // 복사할 수 없는 환경에서도 번호는 화면에 표시한다.
              }
              setCopyMessage(`전화번호 ${coupon.phone}`);
            }}
            className="flex h-[52px] flex-col items-center justify-center gap-0.5 rounded-2xl bg-gray-50 text-[14px] font-extrabold text-gray-800"
          >
            <Phone size={19} className="text-brand" /> 전화
          </button>
          <button
            type="button"
            onClick={() => setLocationOpen(true)}
            className="flex h-[52px] flex-col items-center justify-center gap-0.5 rounded-2xl bg-gray-50 text-[14px] font-extrabold text-gray-800"
          >
            <MapPin size={19} className="text-brand" /> 매장 위치
          </button>
          <button
            type="button"
            onClick={copyAddress}
            className="flex h-[52px] flex-col items-center justify-center gap-0.5 rounded-2xl bg-gray-50 text-[14px] font-extrabold text-gray-800"
          >
            <Copy size={19} className="text-brand" /> 주소복사
          </button>
          <button
            type="button"
            onClick={giftCoupon}
            className="flex h-[52px] flex-col items-center justify-center gap-0.5 rounded-2xl bg-gray-50 text-[14px] font-extrabold text-gray-800"
          >
            <MessageCircle size={19} className="text-brand" /> 카톡선물하기
          </button>
        </div>
        {copyMessage ? <p className="mt-2 text-[14px] font-extrabold text-sub">{copyMessage}</p> : null}

        <div className="mt-4 flex items-center gap-2 text-[15px] font-semibold text-sub">
          <MapPin size={15} className="shrink-0 text-sub" />
          <span className="truncate">{coupon.address}</span>
        </div>

        <section className="mt-6">
          <h3 className="text-[18px] font-extrabold text-ink">리뷰 요약</h3>
          <div className="mt-2 flex items-center gap-3 rounded-2xl bg-gray-50 p-4">
            <span className="text-[28px] font-extrabold text-ink">{coupon.rating.toFixed(1)}</span>
            <div>
              <p className="flex items-center gap-1 text-[16px] font-extrabold text-gray-800"><Star size={16} className="fill-amber-400 text-amber-400" /> {coupon.rating.toFixed(1)} / 5.0</p>
              <p className="text-[15px] font-semibold text-sub">리뷰 {coupon.reviewCount}개 · 산본동 주민 만족도 높음</p>
            </div>
          </div>
          {reviews.length > 0 ? (
            <ul className="mt-3 space-y-3">
              {reviews.map((review, idx) => (
                <li key={idx} className="border-b border-line pb-3 last:border-0">
                  <p className="text-[15px] font-extrabold text-ink">
                    산본주민 <span className="ml-1 inline-flex items-center gap-0.5 text-amber-600"><Star size={14} className="fill-amber-400 text-amber-400" /> {review.rating}</span>
                  </p>
                  <p className="mt-1 text-[16px] leading-relaxed font-extrabold text-gray-800">{review.text}</p>
                </li>
              ))}
            </ul>
          ) : null}
          <ul className="mt-3 space-y-3">
            {REVIEWS.map((review) => (
              <li key={review.name} className="border-b border-line pb-3 last:border-0">
                <p className="text-[15px] font-extrabold text-ink">
                  {review.name} <span className="ml-1 inline-flex items-center gap-0.5 text-amber-600"><Star size={14} className="fill-amber-400 text-amber-400" /> {review.rating}</span>
                </p>
                <p className="mt-1 text-[16px] leading-relaxed font-extrabold text-gray-800">{review.text}</p>
              </li>
            ))}
          </ul>
        </section>

        {claimError ? (
          <p className="mt-3 text-[15px] leading-relaxed font-extrabold text-brand">{claimError}</p>
        ) : null}

        {coupon.isJob && jobApplied ? (
          <p className="mt-3 text-[15px] leading-relaxed font-extrabold text-brand">지원이 접수됐어요. 내 지원 내역에서 상태를 확인할 수 있어요.</p>
        ) : null}

        <div
          className="sticky bottom-0 -mx-5 mt-5 flex gap-2 bg-white px-5 pt-3"
          style={{ paddingBottom: 'calc(env(safe-area-inset-bottom) + 12px)' }}
        >
          <button
            type="button"
            onClick={() => onToggleRecommend?.(coupon.id)}
            aria-pressed={recommended}
            className={`flex h-12 w-[104px] shrink-0 items-center justify-center gap-1.5 rounded-xl border text-[16px] font-extrabold ${recommended ? 'border-brand bg-brand-light text-brand' : 'border-gray-200 text-gray-800'}`}
          >
            <ThumbsUp size={17} className={recommended ? 'fill-brand' : ''} /> {recommended ? '추천완료' : '추천'}
          </button>
          {!coupon.isJob ? (
            <button
              type="button"
              onClick={() => onReserve(coupon)}
              className="flex h-12 w-[104px] shrink-0 items-center justify-center gap-1.5 rounded-xl border border-brand/40 bg-brand-light text-[16px] font-extrabold text-brand"
            >
              <CalendarCheck size={17} /> 예약
            </button>
          ) : null}
          {coupon.status === 'ended' ? (
            <span className="flex h-12 flex-1 items-center justify-center rounded-xl bg-gray-100 text-[17px] font-extrabold text-sub">마감</span>
          ) : coupon.isJob ? (
            jobCancelled ? (
              <span className="flex h-12 flex-1 items-center justify-center rounded-xl bg-soft text-[17px] font-extrabold text-sub">
                지원 취소됨
              </span>
            ) : jobApplied ? (
              <>
                <button
                  type="button"
                  onClick={() => onGoJobHistory?.()}
                  className="flex h-12 flex-1 items-center justify-center rounded-xl bg-brand px-2 text-center text-[15px] leading-[1.25] font-extrabold text-white"
                >
                  내 지원 내역 확인
                </button>
                <button
                  type="button"
                  onClick={() => onCancelJob?.(coupon)}
                  className="flex h-12 w-[96px] shrink-0 items-center justify-center rounded-xl bg-soft text-[16px] font-extrabold text-sub"
                >
                  지원취소
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => onApplyJob?.(coupon)}
                className="flex h-12 flex-1 items-center justify-center gap-1.5 rounded-xl bg-brand text-[17px] font-extrabold text-white"
              >
                <Briefcase size={18} /> 지원하기
              </button>
            )
          ) : owned ? (
            <button
              type="button"
              onClick={() => onGoWallet?.()}
              className="flex h-12 flex-1 items-center justify-center rounded-xl bg-brand px-2 text-center text-[15px] leading-[1.25] font-extrabold text-white"
            >
              쿠폰 받기 완료 · 쿠폰함 가기
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                const ok = onClaim(coupon);
                if (!ok) {
                  setClaimError(
                    coupon.originalPrice - coupon.salePrice >= 10000
                      ? '혜택액 1만 원 이상 쿠폰은 정회원 멤버십이 필요해요. 설정에서 정회원으로 가입해 주세요.'
                      : '지금은 쿠폰을 받을 수 없어요. 마감되었거나 이미 받은 쿠폰인지 확인해 주세요.',
                  );
                }
              }}
              className="flex h-12 flex-1 items-center justify-center gap-1.5 rounded-xl bg-brand text-[17px] font-extrabold text-white"
            >
              <Gift size={18} /> 쿠폰받기
            </button>
          )}
        </div>
      </div>

      {locationOpen ? (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/40 px-4" role="dialog" aria-modal="true" aria-label="매장 위치">
          <div className="w-full max-w-[390px] rounded-[24px] bg-white p-5">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h3 className="truncate text-[20px] font-extrabold text-ink">{coupon.storeName}</h3>
                <p className="mt-1 text-[15px] font-semibold leading-relaxed text-sub">{coupon.address}</p>
              </div>
              <button type="button" onClick={() => setLocationOpen(false)} aria-label="매장 위치 닫기" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-soft text-sub">
                <X size={20} />
              </button>
            </div>
            <div className="mt-4 flex h-[180px] items-center justify-center rounded-2xl bg-brand-light">
              <span className="flex flex-col items-center gap-2 text-brand">
                <MapPin size={44} className="fill-brand text-white" />
                <span className="text-[16px] font-extrabold text-ink">{coupon.storeName}</span>
              </span>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={copyAddress}
                className="flex h-12 items-center justify-center gap-1.5 rounded-xl bg-soft text-[15px] font-extrabold text-sub"
              >
                <MapPin size={17} /> 주소 복사
              </button>
              <button
                type="button"
                onClick={() => setLocationOpen(false)}
                className="flex h-12 items-center justify-center gap-1.5 rounded-xl bg-brand text-[15px] font-extrabold text-white"
              >
                <Navigation size={17} /> 위치 확인했어요
              </button>
            </div>
            {copyMessage ? <p className="mt-2 text-center text-[14px] font-extrabold text-brand">{copyMessage}</p> : null}
            <button type="button" onClick={() => setLocationOpen(false)} className="mt-2 flex h-12 w-full items-center justify-center rounded-xl text-[15px] font-extrabold text-sub">
              닫기
            </button>
          </div>
        </div>
      ) : null}
    </BottomSheet>
  );
}
