import { Heart, MessageCircle, MoreVertical } from 'lucide-react';
import { ThumbImage } from './CategoryIcon';
import type { Coupon } from '../data/types';
import { ddayLabel, formatWon } from '../utils/format';

interface Props {
  coupon: Coupon;
  liked: boolean;
  owned: boolean;
  jobApplied?: boolean;
  onToggleLike: (id: string) => void;
  onOpen: (coupon: Coupon) => void;
  onClaim: (coupon: Coupon) => void;
  onApplyJob?: (coupon: Coupon) => void;
  onCancelJob?: (coupon: Coupon) => void;
}

export default function CouponCard({ coupon, liked, owned, jobApplied = false, onToggleLike, onOpen, onClaim, onApplyJob, onCancelJob }: Props) {
  const ended = coupon.status === 'ended' || coupon.stock === 0;

  return (
    <article className="flex h-[120px] w-full gap-3 border-b border-line bg-white px-4 py-3">
      <div
        className="relative h-[92px] w-[92px] shrink-0 overflow-hidden rounded-xl"
        style={{ backgroundColor: coupon.thumbBg }}
      >
        <button
          type="button"
          onClick={() => onOpen(coupon)}
          className="block h-full w-full"
          aria-label={`${coupon.storeName} 상세 보기`}
        >
          <ThumbImage categoryId={coupon.categoryId} subCategory={coupon.subCategory} bg={coupon.thumbBg} />
        </button>
        {coupon.discountRate > 0 ? (
          <span className="pointer-events-none absolute left-2 top-2 rounded-lg bg-ink px-2 py-1.5 text-[17px] font-extrabold leading-none text-white">
            {coupon.discountRate}%
          </span>
        ) : null}
      </div>

      <div className="relative flex h-full min-w-0 flex-1 flex-col">
        <button type="button" onClick={() => onOpen(coupon)} className="min-w-0 text-left">
          <span className="block truncate pr-6 text-[17px] font-semibold leading-[23px] text-ink">{coupon.isJob ? coupon.benefit : coupon.benefit}</span>
          <span className="mt-0.5 block truncate text-[14px] font-medium leading-[19px] text-sub">
            {coupon.regionLabel} · {coupon.distanceKm < 1 ? `${Math.round(coupon.distanceKm * 1000)}m` : `${coupon.distanceKm.toFixed(1)}km`} · {ddayLabel(coupon.dday)}
          </span>
        </button>
        <span className="absolute right-0 top-0 flex h-8 w-8 items-center justify-center text-sub" aria-hidden="true">
          <MoreVertical size={19} />
        </span>

        <div className="mt-auto flex h-10 items-end justify-between gap-2">
          {coupon.isJob ? (
            <p className="min-w-0 leading-tight">
              <span className="block truncate text-[17px] font-extrabold text-ink">{coupon.jobPay}</span>
              <span className="block truncate text-[13px] font-medium text-sub">{coupon.jobTime}</span>
            </p>
          ) : (
            <p className="flex min-w-0 items-baseline gap-x-1.5 whitespace-nowrap leading-none">
              <span className="text-[17px] font-extrabold text-ink">{formatWon(coupon.salePrice)}</span>
              <span className="text-[13px] font-medium text-sub line-through">{formatWon(coupon.originalPrice)}</span>
            </p>
          )}

          <span className="flex shrink-0 items-center gap-2.5 text-[13px] font-semibold text-sub">
            <span className="inline-flex items-center gap-1"><MessageCircle size={15} /> {coupon.reviewCount}</span>
            <button
              type="button"
              onClick={() => onToggleLike(coupon.id)}
              aria-label="찜하기"
              aria-pressed={liked}
              className="inline-flex items-center gap-1"
            >
              <Heart size={15} className={liked ? 'fill-brand text-brand' : ''} /> {coupon.popularity}
            </button>
          </span>
        </div>

        <div className="mt-1 flex justify-end gap-2">
          {ended ? (
            <span className="flex h-9 w-[92px] shrink-0 items-center justify-center rounded-full bg-canvas text-[15px] font-extrabold text-sub">
              마감
            </span>
          ) : coupon.isJob ? (
            jobApplied ? (
              <button
                type="button"
                onClick={() => onCancelJob?.(coupon)}
                className="flex h-9 w-[92px] shrink-0 items-center justify-center rounded-full bg-canvas text-[15px] font-extrabold text-sub"
              >
                지원취소
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onApplyJob?.(coupon)}
                className="flex h-9 w-[92px] shrink-0 items-center justify-center rounded-full bg-brand text-[15px] font-extrabold text-white"
              >
                지원하기
              </button>
            )
          ) : owned ? (
            <span className="flex h-9 w-[92px] shrink-0 items-center justify-center rounded-full bg-canvas text-[15px] font-extrabold text-sub">
              보유중
            </span>
          ) : (
            <button
              type="button"
              onClick={() => onClaim(coupon)}
              className="flex h-9 w-[92px] shrink-0 items-center justify-center rounded-full bg-brand text-[15px] font-extrabold text-white"
            >
              쿠폰받기
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
