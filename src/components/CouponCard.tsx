import { MapPin, Star } from 'lucide-react';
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
    <article className="flex min-h-[148px] gap-3 rounded-[20px] border border-gray-100 bg-white p-3 shadow-card">
      <button
        type="button"
        onClick={() => onOpen(coupon)}
        className="relative h-[96px] w-[88px] shrink-0 overflow-hidden rounded-[16px] text-left"
        style={{ backgroundColor: coupon.thumbBg }}
        aria-label={`${coupon.storeName} 상세 보기`}
      >
        <span className="flex h-full items-center justify-center text-[42px]">{coupon.thumbEmoji}</span>
        {coupon.discountRate > 0 ? (
          <span className="absolute left-2 top-2 rounded-full bg-brand px-2 py-1 text-[11px] font-extrabold leading-none text-white">
            {coupon.discountRate}%
          </span>
        ) : null}
        <span
          role="button"
          tabIndex={0}
          aria-label="찜하기"
          onClick={(e) => {
            e.stopPropagation();
            onToggleLike(coupon.id);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              e.stopPropagation();
              onToggleLike(coupon.id);
            }
          }}
          className="absolute bottom-2 right-2 flex h-8 w-8 items-center justify-center rounded-full bg-white shadow-sm"
        >
          <Star size={17} className={liked ? 'fill-amber-400 text-amber-400' : 'text-gray-400'} />
        </span>
      </button>

      <div className="flex min-w-0 flex-1 flex-col">
        <button type="button" onClick={() => onOpen(coupon)} className="min-w-0 text-left">
          <div className="flex items-center gap-1.5">
            <h3 className="truncate text-[15px] font-bold text-ink">{coupon.storeName}</h3>
            <span className="shrink-0 rounded-full bg-red-50 px-1.5 py-0.5 text-[10px] font-bold text-red-500">
              {ddayLabel(coupon.dday)}
            </span>
          </div>
          <p className="mt-0.5 flex items-center gap-1 text-[12px] text-gray-500">
            <MapPin size={12} className="shrink-0" />
            <span className="truncate">
              {coupon.regionLabel} · {coupon.distanceKm.toFixed(1)}km · ★ {coupon.rating.toFixed(1)} ({coupon.reviewCount})
            </span>
          </p>
          <p className="mt-1 truncate text-[14px] font-semibold text-gray-800">{coupon.benefit}</p>
          {coupon.isJob ? (
            <p className="mt-1 text-[13px] font-bold text-brand">
              {coupon.jobPay} · {coupon.jobTime}
            </p>
          ) : (
            <p className="mt-1 flex flex-wrap items-baseline gap-x-1.5">
              <span className="text-[13px] text-gray-400 line-through">{formatWon(coupon.originalPrice)}</span>
              <span className="text-[17px] font-extrabold text-ink">{formatWon(coupon.salePrice)}</span>
            </p>
          )}
        </button>

        <div className="mt-auto pt-2">
          {ended ? (
            <span className="flex h-10 items-center justify-center rounded-full bg-gray-100 text-[14px] font-bold text-gray-400">
              마감
            </span>
          ) : owned ? (
            <span className="flex h-10 items-center justify-center rounded-full bg-emerald-50 text-[14px] font-bold text-emerald-600">
              보유중
            </span>
          ) : (
            <button
              type="button"
              onClick={() => onClaim(coupon)}
              className="flex h-10 w-full items-center justify-center rounded-full bg-brand text-[14px] font-bold text-white"
            >
              쿠폰받기
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
