import { Briefcase, CakeSlice, Coffee, Scissors, ShoppingBasket, UtensilsCrossed, LayoutGrid } from 'lucide-react';

const ICONS: Record<string, typeof UtensilsCrossed> = {
  all: LayoutGrid,
  food: UtensilsCrossed,
  cafe: Coffee,
  beauty: Scissors,
  mart: ShoppingBasket,
  etc: Briefcase,
};

export function CategoryLineIcon({ categoryId, size = 24 }: { categoryId: string; size?: number }) {
  const Icon = ICONS[categoryId] ?? Briefcase;
  return <Icon size={size} strokeWidth={1.8} aria-hidden="true" />;
}

export function ThumbImage({ categoryId, subCategory, bg }: { categoryId: string; subCategory: string; bg: string }) {
  const Icon =
    categoryId === 'cafe'
      ? subCategory === '베이커리'
        ? CakeSlice
        : Coffee
      : categoryId === 'beauty'
        ? Scissors
        : categoryId === 'mart'
          ? ShoppingBasket
          : categoryId === 'etc'
            ? Briefcase
            : UtensilsCrossed;
  return (
    <span className="flex h-full w-full items-center justify-center" style={{ backgroundColor: bg }} aria-hidden="true">
      <Icon size={36} strokeWidth={1.5} className="text-ink/45" />
    </span>
  );
}
