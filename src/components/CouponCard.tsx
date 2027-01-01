import { Star } from 'lucide-react';
import { ThumbImage } from './CategoryIcon';
import type { Coupon } from '../data/types';
import { formatWon } from '../utils/format';
import { couponDday } from '../utils/format';

interface Props {
  coupon: Coupon;
  liked: boolean;
  owned: boolean;
  jobApplied?: boolean;
  jobCancelled?: boolean;
  onToggleLike: (id: string) => void;
  onOpen: (coupon: Coupon) => void;
  onOpenMedia?: (coupon: Coupon) => void;
  onClaim: (coupon: Coupon) => void;
  onApplyJob?: (coupon: Coupon) => void;
  onCancelJob?: (coupon: Coupon) => void;
}

export default function CouponCard({ coupon, liked, owned, jobApplied = false, jobCancelled = false, onToggleLike, onOpen, onOpenMedia, onClaim, onApplyJob, onCancelJob }: Props) {
  const ended = coupon.status === 'ended' || coupon.stock === 0;
  const discountRate = coupon.isJob
    ? 0
    : (coupon.discountRate ?? 0) > 0
      ? coupon.discountRate ?? 0
      : coupon.originalPrice != null && coupon.salePrice != null && coupon.originalPrice > 0 && coupon.originalPrice > coupon.salePrice
        ? Math.round(((coupon.originalPrice - coupon.salePrice) / coupon.originalPrice) * 100)
        : 0;
  const hasOriginalPrice = coupon.originalPrice != null && coupon.salePrice != null && coupon.originalPrice > coupon.salePrice;

  return (
    <article className="flex min-h-[112px] w-full gap-2.5 rounded-[12px] border-b border-line bg-white p-3">
      <div
        className="relative h-[84px] w-[84px] shrink-0 self-center overflow-hidden rounded-[10px]"
        style={coupon.thumbBg ? { backgroundColor: coupon.thumbBg } : undefined}
      >
        <button
          type="button"
          onClick={() => (onOpenMedia ?? onOpen)(coupon)}
          className="block h-full w-full"
          aria-label={`${coupon.title ?? '쿠폰'} 사진 크게 보기`}
        >
          <ThumbImage categoryId={coupon.categoryId ?? 'all'} subCategory={coupon.subCategory ?? ''} bg={coupon.thumbBg ?? '#F3F4F6'} imageUrl={coupon.imageUrl} thumbnailUrl={coupon.thumbnailUrl} />
        </button>
        {discountRate > 0 ? (
          <span className="pointer-events-none absolute left-1.5 top-1.5 rounded-md bg-ink px-1.5 py-1 text-[15px] font-extrabold leading-none text-white">
            {discountRate}%
          </span>
        ) : null}
        <button
          type="button"
          onClick={() => onToggleLike(coupon.id)}
          aria-label="찜하기"
          aria-pressed={liked}
          className="absolute right-0 top-0 flex h-9 w-9 items-center justify-center"
        >
          <Star size={20} className={liked ? 'fill-brand text-brand drop-shadow' : 'fill-[#9CA3AF] text-[#9CA3AF] drop-shadow'} />
        </button>
      </div>

      <button type="button" onClick={() => onOpen(coupon)} className="flex min-w-0 flex-1 flex-col text-left">
        {coupon.storeName ? <span className="block truncate text-[14px] font-medium leading-[1.25] text-sub">{coupon.storeName}</span> : null}
        {coupon.title || coupon.benefit ? <span className="mt-0.5 block truncate text-[16px] font-bold leading-[1.25] text-ink">{coupon.title || coupon.benefit}</span> : null}
        {coupon.description ? (
          <span className="mt-0.5 block truncate text-[13px] font-medium leading-[1.25] text-sub">{coupon.description}</span>
        ) : null}
        <span className="mt-auto flex flex-wrap items-baseline gap-x-1.5 pt-1 leading-none">
          {coupon.isJob ? (
            <>
              <span className="truncate text-[17px] font-bold text-ink">{coupon.jobPay}</span>
              <span className="truncate text-[13px] font-medium text-sub">{coupon.jobTime}</span>
            </>
          ) : (
            <>
              {hasOriginalPrice ? (
                <span className="text-[13px] font-medium text-sub line-through">{formatWon(coupon.originalPrice!)}</span>
              ) : null}
              {coupon.salePrice != null ? <span className="text-[17px] font-bold text-ink">{coupon.salePrice === 0 ? '무료' : formatWon(coupon.salePrice)}</span> : null}
            </>
          )}
        </span>
        {!coupon.isJob && discountRate > 0 ? (
          <span className="mt-0.5 block text-[13px] font-semibold leading-none text-[#EA580C]">{discountRate}% 할인</span>
        ) : null}
      </button>

      <div className="flex shrink-0 flex-col items-end justify-between">
        {couponDday(coupon) !== null ? (
          <span className="inline-flex items-center rounded-[6px] bg-[#F3F4F6] px-2 py-1 text-[12px] font-bold leading-none text-[#4B5563]">
            {couponDday(coupon) === 0 ? 'D-day' : `D-${couponDday(coupon)}`}
          </span>
        ) : <span />}
        {ended ? (
          <span className="flex h-8 min-w-[72px] shrink-0 items-center justify-center rounded-[6px] bg-soft px-2 text-[14px] font-bold text-sub">
            마감
          </span>
        ) : coupon.isJob ? (
          jobCancelled ? (
            <span className="flex h-8 min-w-[72px] shrink-0 items-center justify-center rounded-[6px] bg-soft px-2 text-[13px] font-bold text-sub">
              지원 취소됨
            </span>
          ) : jobApplied ? (
            <button
              type="button"
              onClick={() => onCancelJob?.(coupon)}
              className="flex h-8 min-w-[72px] shrink-0 items-center justify-center rounded-[6px] bg-soft px-2 text-[13px] font-bold text-sub"
            >
              지원취소
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onApplyJob?.(coupon)}
              className="flex h-8 min-w-[72px] shrink-0 items-center justify-center rounded-[6px] bg-soft px-2 text-[14px] font-bold text-sub"
            >
              지원하기
            </button>
          )
        ) : owned ? (
          <span className="flex h-8 min-w-[72px] shrink-0 items-center justify-center rounded-[6px] bg-soft px-2 text-[14px] font-bold text-sub">
            보유중
          </span>
        ) : coupon.status === 'unavailable' ? (
          <span className="flex h-8 min-w-[72px] shrink-0 items-center justify-center rounded-[6px] bg-soft px-2 text-[14px] font-bold text-sub">확인 중</span>
        ) : (
          <button
            type="button"
            onClick={() => onClaim(coupon)}
            className="flex h-8 min-w-[72px] shrink-0 items-center justify-center rounded-[6px] bg-soft px-2 text-[14px] font-bold text-sub"
          >
            받기
          </button>
        )}
      </div>
    </article>
  );
}
