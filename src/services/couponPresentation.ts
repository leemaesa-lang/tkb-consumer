import type {
  ConsumerCancellation,
  ConsumerClaim,
  ConsumerCoupon,
} from './api';

/** API가 제공한 필드만 보유하는 홈 화면 쿠폰 행. claim ID는 이 세션의 성공한 응답에서만 온다. */
export interface CouponPresentation extends ConsumerCoupon {
  claimId: number | null;
}

/** 목록 재조회 시 이 세션에서 성공한 받기/반환 상태만 보존한다. 브라우저 저장소는 사용하지 않는다. */
export function mergeCouponRows(
  coupons: ConsumerCoupon[],
  current: CouponPresentation[],
): CouponPresentation[] {
  const previousById = new Map(current.map((row) => [row.id, row]));
  return coupons.map((coupon) => {
    const previous = previousById.get(coupon.id);
    if (previous && previous.status !== 'published') {
      return { ...coupon, status: previous.status, claimId: previous.claimId };
    }
    return { ...coupon, claimId: null };
  });
}

export function markCouponClaimed(
  rows: CouponPresentation[],
  claim: ConsumerClaim,
): CouponPresentation[] {
  return rows.map((row) => row.id === claim.couponId
    ? { ...row, status: 'claimed', claimId: claim.id }
    : row);
}

export function markCouponCancelled(
  rows: CouponPresentation[],
  cancellation: ConsumerCancellation,
): CouponPresentation[] {
  return rows.map((row) => row.claimId === cancellation.id
    ? { ...row, status: 'cancelled', claimId: null }
    : row);
}
