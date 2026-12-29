import { Star } from 'lucide-react';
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
        <button
          type="button"
          onClick={() => onToggleLike(coupon.id)}
          aria-label="찜하기"
          aria-pressed={liked}
          className="absolute right-1.5 top-1.5 flex h-8 w-8 items-center justify-center rounded-full bg-white/95 shadow-sm"
        >
          <Star size={16} className={liked ? 'fill-amber-400 text-amber-400' : 'text-sub'} />
        </button>
      </div>

      <div className="flex h-full min-w-0 flex-1 flex-col">
        <button type="button" onClick={() => onOpen(coupon)} className="min-w-0 text-left">
          <span className="flex items-center gap-2">
            <span className="min-w-0 flex-1 truncate text-[16px] font-extrabold leading-[22px] text-ink">{coupon.storeName}</span>
            <span className="shrink-0 rounded-lg bg-canvas px-2 py-1.5 text-[13px] font-extrabold leading-none text-sub">
              {ddayLabel(coupon.dday)}
            </span>
          </span>
          <span className="mt-1 block truncate text-[18px] font-extrabold leading-[24px] text-ink">{coupon.benefit}</span>
        </button>

        <div className="mt-auto flex h-10 items-center justify-between gap-2">
          {coupon.isJob ? (
            <p className="min-w-0 leading-normal">
              <span className="block truncate text-[15px] font-extrabold text-brand">{coupon.jobPay}</span>
              <span className="block truncate text-[14px] font-extrabold text-sub">{coupon.jobTime}</span>
            </p>
          ) : (
            <p className="flex min-w-0 items-baseline gap-x-1.5 whitespace-nowrap leading-none">
              <span className="text-[15px] font-extrabold text-sub line-through">{formatWon(coupon.originalPrice)}</span>
              <span className="text-[20px] font-extrabold leading-none text-ink">{formatWon(coupon.salePrice)}</span>
            </p>
          )}

          {ended ? (
            <span className="flex h-10 w-[92px] shrink-0 items-center justify-center rounded-xl bg-canvas text-[16px] font-extrabold text-sub">
              마감
            </span>
          ) : coupon.isJob ? (
            jobApplied ? (
              <button
                type="button"
                onClick={() => onCancelJob?.(coupon)}
                className="flex h-10 w-[92px] shrink-0 items-center justify-center rounded-xl bg-canvas text-[16px] font-extrabold text-sub"
              >
                지원취소
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onApplyJob?.(coupon)}
                className="flex h-10 w-[92px] shrink-0 items-center justify-center rounded-xl bg-brand text-[16px] font-extrabold text-white"
              >
                지원하기
              </button>
            )
          ) : owned ? (
            <span className="flex h-10 w-[92px] shrink-0 items-center justify-center rounded-xl bg-canvas text-[16px] font-extrabold text-sub">
              보유중
            </span>
          ) : (
            <button
              type="button"
              onClick={() => onClaim(coupon)}
              className="flex h-10 w-[92px] shrink-0 items-center justify-center rounded-xl bg-brand text-[16px] font-extrabold text-white"
            >
              쿠폰받기
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
