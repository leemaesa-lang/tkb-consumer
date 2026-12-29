import { Star } from 'lucide-react';
import { ThumbImage } from './CategoryIcon';
import type { Coupon } from '../data/types';
import { couponDdayLabel, formatWon } from '../utils/format';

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
  const distanceLabel = coupon.distanceKm < 1 ? `${Math.round(coupon.distanceKm * 1000)}m` : `${coupon.distanceKm.toFixed(1)}km`;

  return (
    <article className="flex min-h-[112px] w-full gap-2.5 border-b border-line bg-white px-4 py-3.5">
      <div
        className="relative h-[84px] w-[84px] shrink-0 overflow-hidden rounded-[10px]"
        style={{ backgroundColor: coupon.thumbBg }}
      >
        <button
          type="button"
          onClick={() => (onOpenMedia ?? onOpen)(coupon)}
          className="block h-full w-full"
          aria-label={`${coupon.storeName} 사진 크게 보기`}
        >
          <ThumbImage categoryId={coupon.categoryId} subCategory={coupon.subCategory} bg={coupon.thumbBg} />
        </button>
        {coupon.discountRate > 0 ? (
          <span className="pointer-events-none absolute left-1.5 top-1.5 rounded-md bg-ink px-1.5 py-1 text-[15px] font-extrabold leading-none text-white">
            {coupon.discountRate}%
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
        <span className="block truncate text-[14px] font-semibold leading-[1.25] text-sub">
          {coupon.storeName} · {distanceLabel}
        </span>
        <span className="mt-0.5 block truncate text-[17px] font-extrabold leading-[1.25] text-ink">{coupon.benefit}</span>
        <span className="mt-auto flex items-baseline gap-x-1.5 pt-1 leading-none">
          {coupon.isJob ? (
            <>
              <span className="truncate text-[17px] font-extrabold text-ink">{coupon.jobPay}</span>
              <span className="truncate text-[13px] font-medium text-sub">{coupon.jobTime}</span>
            </>
          ) : (
            <>
              <span className="text-[17px] font-extrabold text-ink">{formatWon(coupon.salePrice)}</span>
              <span className="text-[14px] font-medium text-sub line-through">{formatWon(coupon.originalPrice)}</span>
              {coupon.discountRate > 0 ? (
                <span className="text-[14px] font-extrabold text-[#EA580C]">{coupon.discountRate}%</span>
              ) : null}
            </>
          )}
        </span>
      </button>

      <div className="flex shrink-0 flex-col items-end justify-between gap-2">
        <span className="inline-flex items-center rounded-full bg-[#F3F4F6] px-2 py-1 text-[12px] font-bold leading-none text-[#4B5563]">
          {ended ? '마감' : couponDdayLabel(coupon.usageEndDate)}
        </span>
        {ended ? (
          <span className="flex h-9 min-w-[78px] shrink-0 items-center justify-center rounded-full bg-soft px-3 text-[15px] font-extrabold text-sub">
            마감
          </span>
        ) : coupon.isJob ? (
          jobCancelled ? (
            <span className="flex h-9 min-w-[78px] shrink-0 items-center justify-center rounded-full bg-soft px-3 text-[15px] font-extrabold text-sub">
              지원 취소됨
            </span>
          ) : jobApplied ? (
            <button
              type="button"
              onClick={() => onCancelJob?.(coupon)}
              className="flex h-9 min-w-[78px] shrink-0 items-center justify-center rounded-full bg-soft px-3 text-[15px] font-extrabold text-sub"
            >
              지원취소
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onApplyJob?.(coupon)}
              className="flex h-9 min-w-[78px] shrink-0 items-center justify-center rounded-full bg-brand px-3 text-[15px] font-extrabold text-white"
            >
              지원하기
            </button>
          )
        ) : owned ? (
          <span className="flex h-9 min-w-[78px] shrink-0 items-center justify-center rounded-full bg-soft px-3 text-[15px] font-extrabold text-sub">
            보유중
          </span>
        ) : (
          <button
            type="button"
            onClick={() => onClaim(coupon)}
            className="flex h-9 min-w-[78px] shrink-0 items-center justify-center rounded-full bg-brand px-3 text-[15px] font-extrabold text-white"
          >
            쿠폰받기
          </button>
        )}
      </div>
    </article>
  );
}
