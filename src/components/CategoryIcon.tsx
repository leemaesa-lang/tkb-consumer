import {
  Briefcase,
  CakeSlice,
  Coffee,
  Dumbbell,
  Flag,
  HeartPulse,
  LayoutGrid,
  Scissors,
  ShoppingBasket,
  UtensilsCrossed,
} from 'lucide-react';

const ICONS: Record<string, typeof UtensilsCrossed> = {
  all: LayoutGrid,
  food: UtensilsCrossed,
  cafe: Coffee,
  golf: Flag,
  exercise: Dumbbell,
  beauty: Scissors,
  life: ShoppingBasket,
  hospital: HeartPulse,
  mart: ShoppingBasket,
  etc: Briefcase,
};

export function CategoryLineIcon({ categoryId, size = 24 }: { categoryId: string; size?: number }) {
  const Icon = ICONS[categoryId] ?? Briefcase;
  return <Icon size={size} strokeWidth={1.8} aria-hidden="true" />;
}

export function ThumbImage({ categoryId, subCategory, bg, imageUrl, thumbnailUrl }: { categoryId?: string; subCategory?: string; bg?: string; imageUrl?: string; thumbnailUrl?: string }) {
  const Icon = categoryId ? (
    categoryId === 'cafe'
      ? subCategory === '베이커리'
        ? CakeSlice
        : Coffee
      : categoryId === 'beauty'
        ? Scissors
        : categoryId === 'life' || categoryId === 'mart'
          ? ShoppingBasket
          : categoryId === 'golf'
            ? Flag
            : categoryId === 'exercise'
              ? Dumbbell
              : categoryId === 'hospital'
                ? HeartPulse
                : categoryId === 'etc'
                  ? Briefcase
                  : UtensilsCrossed
  ) : null;
  return (
    <span className="relative flex h-full w-full items-center justify-center overflow-hidden" style={bg ? { backgroundColor: bg } : undefined} aria-hidden="true">
      {Icon ? <Icon size={36} strokeWidth={1.5} className="text-ink/70" /> : null}
      {thumbnailUrl || imageUrl ? (
        <img
          src={thumbnailUrl || imageUrl}
          alt=""
          loading="lazy"
          className="absolute inset-0 h-full w-full object-cover"
          onError={(event) => event.currentTarget.remove()}
        />
      ) : null}
    </span>
  );
}
