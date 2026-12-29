import { useLayoutEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Copy, MapPin, Navigation, X } from 'lucide-react';
import type { Coupon } from '../data/types';
import { formatWon } from '../utils/format';
import { ThumbImage } from './CategoryIcon';

interface Props {
  coupon: Coupon | null;
  owned: boolean;
  onClose: () => void;
  onClaim: (coupon: Coupon) => boolean;
}

export default function CouponMediaViewer({ coupon, owned, onClose, onClaim }: Props) {
  const [index, setIndex] = useState(0);
  const [copyMessage, setCopyMessage] = useState('');
  const [locationOpen, setLocationOpen] = useState(false);
  const [claimError, setClaimError] = useState('');
  const scrollRef = useRef<HTMLDivElement | null>(null);

  // 사진을 눌러 뷰어가 열리면 아래로 내려가지 않고 무조건 최상단에서 시작한다.
  // 렌더링 직후가 아닌 화면에 그려지기 전에 초기화해 스크롤이 아래로 끌려 내려가는 현상을 막는다.
  useLayoutEffect(() => {
    setIndex(0);
    setCopyMessage('');
    setLocationOpen(false);
    setClaimError('');
    if (scrollRef.current) {
      scrollRef.current.scrollTop = 0;
      scrollRef.current.scrollLeft = 0;
    }
    if (coupon) window.scrollTo(0, 0);
  }, [coupon?.id]);

  if (!coupon) return null;

  const mediaCount = 3;
  const ended = coupon.status === 'ended' || coupon.stock === 0;
  const move = (delta: number) => setIndex((current) => (current + delta + mediaCount) % mediaCount);

  const copyAddress = async () => {
    try {
      await navigator.clipboard.writeText(coupon.address);
      setCopyMessage('주소가 복사되었습니다.');
    } catch {
      setCopyMessage('주소 복사에 실패했습니다.');
    }
  };

  return (
    <div className="absolute inset-0 z-[80] flex items-center justify-center bg-black/90 px-3" role="dialog" aria-modal="true" aria-label="쿠폰 사진 뷰어">
      <button type="button" onClick={onClose} aria-label="사진 뷰어 바깥 영역 닫기" className="absolute inset-0 cursor-default" />
      <div className="relative flex max-h-[calc(100dvh-24px)] w-full max-w-[390px] flex-col overflow-hidden rounded-[18px] bg-[#111111] text-white shadow-2xl">
        <div className="flex items-start justify-between gap-3 bg-[#2B2B2B] px-4 py-3">
          <div className="min-w-0">
            <p className="truncate text-[18px] font-extrabold leading-[1.25]">{coupon.storeName}</p>
            <p className="mt-0.5 truncate text-[15px] font-semibold leading-[1.3] text-white/80">{coupon.benefit}</p>
          </div>
          <button type="button" onClick={onClose} aria-label="사진 뷰어 닫기" className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#4B4B4B] text-white active:opacity-70">
            <X size={18} />
          </button>
        </div>

        <div className="relative h-[34dvh] min-h-[120px] max-h-[220px] shrink-0 overflow-hidden bg-black">
          <div key={`${coupon.id}-${index}`} className="h-full w-full" style={{ backgroundColor: coupon.thumbBg }}>
            <ThumbImage categoryId={coupon.categoryId} subCategory={coupon.subCategory} bg={coupon.thumbBg} />
          </div>
          {mediaCount > 1 ? (
            <>
              <button type="button" onClick={() => move(-1)} aria-label="이전 사진" className="absolute left-[10px] top-1/2 flex h-[34px] w-[34px] -translate-y-1/2 items-center justify-center rounded-full border border-white/80 bg-black/50 text-white active:opacity-70">
                <ChevronLeft size={18} />
              </button>
              <button type="button" onClick={() => move(1)} aria-label="다음 사진" className="absolute right-[10px] top-1/2 flex h-[34px] w-[34px] -translate-y-1/2 items-center justify-center rounded-full border border-white/80 bg-black/50 text-white active:opacity-70">
                <ChevronRight size={18} />
              </button>
              <span className="absolute bottom-2 right-3 text-[13px] font-bold text-white/70">{index + 1} / {mediaCount}</span>
            </>
          ) : null}
        </div>

        <div ref={scrollRef} className="smooth-scroll min-h-0 overflow-y-auto overscroll-contain px-4 py-4">
          <p className="flex items-start gap-1.5 text-[15px] font-semibold leading-relaxed text-white/90">
            <MapPin size={16} className="mt-0.5 shrink-0 text-white/80" />
            <span>{coupon.address}</span>
          </p>

          <div className="mt-3 grid grid-cols-2 gap-2">
            <button type="button" onClick={copyAddress} className="flex min-h-10 items-center justify-center gap-1.5 rounded-lg border border-white/35 bg-white/10 px-2 text-[14px] font-extrabold text-white active:opacity-70">
              <Copy size={15} /> 주소 복사
            </button>
            <button type="button" onClick={() => setLocationOpen(true)} className="flex min-h-10 items-center justify-center gap-1.5 rounded-lg border border-white/35 bg-white/10 px-2 text-[14px] font-extrabold text-white active:opacity-70">
              <MapPin size={15} /> 매장 위치
            </button>
            <button type="button" onClick={copyAddress} className="flex min-h-10 items-center justify-center gap-1.5 rounded-lg border border-white/35 bg-white/10 px-2 text-[14px] font-extrabold text-white active:opacity-70">
              <MapPin size={15} /> 주소 복사하기
            </button>
            <button type="button" onClick={() => setLocationOpen(true)} className="flex min-h-10 items-center justify-center gap-1.5 rounded-lg border border-white/35 bg-white/10 px-2 text-[14px] font-extrabold text-white active:opacity-70">
              <Navigation size={15} /> 위치 안내 보기
            </button>
          </div>
          {copyMessage ? <p className="mt-2 text-[14px] font-extrabold text-white/80">{copyMessage}</p> : null}

          <div className="mt-4 flex items-end justify-between gap-3">
            <div className="min-w-0">
              {coupon.isJob ? (
                <p className="text-[19px] font-extrabold text-white">{coupon.jobPay}</p>
              ) : coupon.salePrice === 0 ? (
                <p className="text-[20px] font-extrabold text-white">0원 (무료)</p>
              ) : (
                <>
                  <p className="text-[14px] font-semibold text-white/60 line-through">{formatWon(coupon.originalPrice)}</p>
                  <p className="text-[21px] font-extrabold leading-[1.15] text-white">{formatWon(coupon.salePrice)}</p>
                </>
              )}
            </div>
            {coupon.discountRate > 0 ? (
              <span className="shrink-0 rounded-md bg-brand px-2 py-1 text-[14px] font-extrabold text-white">{coupon.discountRate}% 할인</span>
            ) : null}
          </div>

          {claimError ? <p className="mt-3 text-[15px] font-extrabold leading-relaxed text-brand">{claimError}</p> : null}
        </div>

        {!owned && !coupon.isJob ? (
          <div className="grid shrink-0 grid-cols-2 gap-2 px-4 pb-4 pt-2">
            <button type="button" onClick={onClose} className="flex h-12 items-center justify-center rounded-xl border border-gray-300 bg-white px-2 text-[16px] font-extrabold text-ink active:opacity-70">
              닫기
            </button>
            <button
              type="button"
              disabled={ended}
              onClick={() => {
                if (ended) return;
                const ok = onClaim(coupon);
                if (!ok) setClaimError('지금은 쿠폰을 받을 수 없어요. 마감되었거나 이미 받은 쿠폰인지 확인해 주세요.');
              }}
              className={`flex h-12 items-center justify-center rounded-xl px-2 text-[16px] font-extrabold active:opacity-70 ${ended ? 'bg-white/20 text-white/60' : 'bg-brand text-white'}`}
            >
              {ended ? '마감' : '쿠폰 받기'}
            </button>
          </div>
        ) : null}
      </div>

      {locationOpen ? (
        <div className="absolute inset-0 z-[90] flex items-center justify-center bg-black/60 px-4" role="dialog" aria-modal="true" aria-label="매장 위치">
          <div className="w-full max-w-[390px] rounded-[24px] bg-white p-5 text-ink">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h3 className="truncate text-[20px] font-extrabold">{coupon.storeName}</h3>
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
              <button type="button" onClick={copyAddress} className="flex h-12 items-center justify-center gap-1.5 rounded-xl bg-soft text-[15px] font-extrabold text-sub">
                <MapPin size={17} /> 주소 복사
              </button>
              <button type="button" onClick={() => setLocationOpen(false)} className="flex h-12 items-center justify-center gap-1.5 rounded-xl bg-brand text-[15px] font-extrabold text-white">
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
    </div>
  );
}
