import { MapPin, Star } from 'lucide-react';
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
    <article className="flex gap-3 rounded-2xl border border-line bg-white p-3.5 shadow-card">
      <button
        type="button"
        onClick={() => onOpen(coupon)}
        className="relative aspect-square w-[92px] shrink-0 self-start overflow-hidden rounded-xl text-left"
        style={{ backgroundColor: coupon.thumbBg }}
        aria-label={`${coupon.storeName} 상세 보기`}
      >
        <ThumbImage categoryId={coupon.categoryId} subCategory={coupon.subCategory} bg={coupon.thumbBg} />
        {coupon.discountRate > 0 ? (
          <span className="absolute left-2 top-2 rounded-md bg-brand px-1.5 py-1 text-[11px] font-extrabold leading-none text-white">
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
          className="absolute bottom-1.5 right-1.5 flex h-8 w-8 items-center justify-center rounded-full bg-white/95 shadow-sm"
        >
          <Star size={16} className={liked ? 'fill-amber-400 text-amber-400' : 'text-faint'} />
        </span>
      </button>

      <div className="flex min-w-0 flex-1 flex-col">
        <button type="button" onClick={() => onOpen(coupon)} className="min-w-0 text-left">
          <div className="flex items-center gap-1.5">
            <h3 className="truncate text-[15px] font-bold leading-snug text-ink">{coupon.storeName}</h3>
            <span className="shrink-0 rounded-md bg-red-50 px-1.5 py-0.5 text-[10px] font-bold leading-none text-red-500">
              {ddayLabel(coupon.dday)}
            </span>
          </div>
          <p className="mt-1 flex items-center gap-1 text-[12px] leading-relaxed text-faint">
            <MapPin size={12} className="shrink-0" />
            <span className="truncate">
              {coupon.regionLabel} · {coupon.distanceKm.toFixed(1)}km · ★ {coupon.rating.toFixed(1)} ({coupon.reviewCount})
            </span>
          </p>
          <p className="mt-1.5 truncate text-[14px] font-semibold leading-relaxed text-ink/90">{coupon.benefit}</p>
          {coupon.isJob ? (
            <p className="mt-1 text-[13px] font-bold leading-relaxed text-brand">
              {coupon.jobPay} · {coupon.jobTime}
            </p>
          ) : (
            <p className="mt-1 flex flex-wrap items-baseline gap-x-1.5 leading-relaxed">
              <span className="text-[13px] text-faint line-through">{formatWon(coupon.originalPrice)}</span>
              <span className="text-[17px] font-extrabold text-ink">{formatWon(coupon.salePrice)}</span>
            </p>
          )}
        </button>

        <div className="mt-auto pt-2.5">
          {ended ? (
            <span className="flex h-10 items-center justify-center rounded-xl bg-canvas text-[14px] font-bold text-faint ring-1 ring-line">
              마감
            </span>
          ) : owned ? (
            <span className="flex h-10 items-center justify-center rounded-xl bg-emerald-50 text-[14px] font-bold text-emerald-600 ring-1 ring-emerald-100">
              보유중
            </span>
          ) : (
            <button
              type="button"
              onClick={() => onClaim(coupon)}
              className="flex h-10 w-full items-center justify-center rounded-xl bg-brand text-[14px] font-bold text-white"
            >
              쿠폰받기
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
