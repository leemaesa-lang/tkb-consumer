import { Star } from 'lucide-react';
import { ThumbImage } from './CategoryIcon';
import type { Coupon } from '../data/types';
import { ddayLabel, formatWon } from '../utils/format';

interface Props {
  coupon: Coupon;
  liked: boolean;
  owned: boolean;
  onToggleLike: (id: string) => void;
  onOpen: (coupon: Coupon) => void;
  onClaim: (coupon: Coupon) => void;
}

export default function CouponCard({ coupon, liked, owned, onToggleLike, onOpen, onClaim }: Props) {
  const ended = coupon.status === 'ended';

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
          <span className="pointer-events-none absolute left-2 top-2 rounded-md bg-ink px-1.5 py-1 text-[11px] font-extrabold leading-none text-white">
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
          <Star size={16} className={liked ? 'fill-amber-400 text-amber-400' : 'text-faint'} />
        </button>
      </div>

      <div className="flex h-full min-w-0 flex-1 flex-col">
        <button type="button" onClick={() => onOpen(coupon)} className="min-w-0 text-left">
          <span className="flex items-center gap-2">
            <span className="min-w-0 flex-1 truncate text-[15px] font-bold leading-[20px] text-ink">{coupon.storeName}</span>
            <span className="shrink-0 rounded-md bg-canvas px-1.5 py-1 text-[10px] font-bold leading-none text-sub ring-1 ring-line">
              {ddayLabel(coupon.dday)}
            </span>
          </span>
          <span className="mt-1 block truncate text-[14px] font-semibold leading-[20px] text-ink/90">{coupon.benefit}</span>
        </button>

        <div className="mt-auto flex h-10 items-center justify-between gap-2">
          {coupon.isJob ? (
            <p className="min-w-0 leading-tight">
              <span className="block truncate text-[13px] font-bold text-brand">{coupon.jobPay}</span>
              <span className="block truncate text-[12px] font-medium text-faint">{coupon.jobTime}</span>
            </p>
          ) : (
            <p className="flex min-w-0 items-baseline gap-x-1.5 whitespace-nowrap leading-none">
              <span className="text-[13px] text-faint line-through">{formatWon(coupon.originalPrice)}</span>
              <span className="text-[17px] font-extrabold leading-none text-ink">{formatWon(coupon.salePrice)}</span>
            </p>
          )}

          {ended ? (
            <span className="flex h-10 w-[92px] shrink-0 items-center justify-center rounded-xl bg-canvas text-[14px] font-bold text-faint ring-1 ring-line">
              마감
            </span>
          ) : owned ? (
            <span className="flex h-10 w-[92px] shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-[14px] font-bold text-emerald-600 ring-1 ring-emerald-100">
              보유중
            </span>
          ) : (
            <button
              type="button"
              onClick={() => onClaim(coupon)}
              className="flex h-10 w-[92px] shrink-0 items-center justify-center rounded-xl bg-brand text-[14px] font-bold text-white"
            >
              쿠폰받기
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
