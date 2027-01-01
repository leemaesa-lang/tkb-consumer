import { useEffect, useState } from 'react';
import { Loader2, RefreshCw, Ticket, Undo2 } from 'lucide-react';
import {
  CouponApiError,
  couponService,
  type ConsumerCoupon,
} from '../services/api';
import {
  markCouponCancelled,
  markCouponClaimed,
  mergeCouponRows,
  type CouponPresentation,
} from '../services/couponPresentation';

function errorMessage(error: unknown): string {
  if (error instanceof CouponApiError) return error.message;
  return '쿠폰 API 요청을 완료하지 못했어요. 연결 상태를 확인한 뒤 다시 시도해 주세요.';
}

function statusLabel(status: ConsumerCoupon['status']): string {
  if (status === 'claimed') return '보유 중';
  if (status === 'cancelled') return '반환됨';
  return '받기 가능';
}

export default function ApiCouponPanel() {
  const [rows, setRows] = useState<CouponPresentation[]>([]);
  const [loading, setLoading] = useState(true);
  const [pendingId, setPendingId] = useState<number | null>(null);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  const loadCoupons = async (isMounted?: () => boolean) => {
    setLoading(true);
    setError('');
    setFeedback('');
    try {
      const coupons = await couponService.listCoupons();
      if (isMounted && !isMounted()) return;
      setRows((current) => mergeCouponRows(coupons, current));
    } catch (reason) {
      if (isMounted && !isMounted()) return;
      setError(errorMessage(reason));
    } finally {
      if (!isMounted || isMounted()) setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    void loadCoupons(() => active);
    return () => { active = false; };
  }, []);

  const claim = async (row: CouponPresentation) => {
    setPendingId(row.id);
    setError('');
    setFeedback('');
    try {
      const result = await couponService.claimCoupon(row.id);
      setRows((current) => markCouponClaimed(current, result));
      setFeedback('쿠폰을 받았어요.');
    } catch (reason) {
      setError(errorMessage(reason));
    } finally {
      setPendingId(null);
    }
  };

  const cancel = async (row: CouponPresentation) => {
    if (row.claimId === null) {
      setError('이 세션에서 받은 청구 ID가 없어 반환 요청을 보낼 수 없어요.');
      return;
    }
    setPendingId(row.id);
    setError('');
    setFeedback('');
    try {
      const result = await couponService.cancelClaim(row.claimId);
      setRows((current) => markCouponCancelled(current, result));
      setFeedback('쿠폰을 반환했어요.');
    } catch (reason) {
      setError(errorMessage(reason));
    } finally {
      setPendingId(null);
    }
  };

  return (
    <section className="border-b border-line bg-white px-4 py-4" aria-labelledby="api-coupons-heading">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 id="api-coupons-heading" className="text-[17px] font-extrabold text-ink">서버 쿠폰</h2>
          <p className="mt-0.5 text-[13px] font-semibold text-sub">API가 제공하는 쿠폰명·상태·등록일만 표시해요.</p>
        </div>
        <button
          type="button"
          onClick={() => { void loadCoupons(); }}
          disabled={loading || pendingId !== null}
          aria-label="서버 쿠폰 다시 불러오기"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-soft text-sub disabled:opacity-50"
        >
          {loading ? <Loader2 size={18} className="animate-spin" /> : <RefreshCw size={17} />}
        </button>
      </div>

      {error ? <p role="alert" className="mt-3 rounded-xl bg-soft px-3 py-2 text-[14px] font-bold text-brand">{error}</p> : null}
      {feedback ? <p role="status" className="mt-3 text-[14px] font-bold text-sub">{feedback}</p> : null}

      {loading && rows.length === 0 ? (
        <p className="mt-4 flex items-center gap-2 text-[14px] font-semibold text-sub"><Loader2 size={16} className="animate-spin" /> 쿠폰을 불러오는 중이에요.</p>
      ) : rows.length === 0 && !error ? (
        <p className="mt-4 text-[14px] font-semibold text-sub">표시할 서버 쿠폰이 없어요.</p>
      ) : null}

      {rows.length > 0 ? (
        <ul className="mt-3 divide-y divide-line rounded-2xl border border-line">
          {rows.map((row) => {
            const busy = pendingId === row.id;
            return (
              <li key={row.id} className="flex items-center gap-3 px-3 py-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-soft text-sub"><Ticket size={19} /></span>
                <div className="min-w-0 flex-1">
                  <h3 className="truncate text-[15px] font-extrabold text-ink">{row.title}</h3>
                  <p className="mt-0.5 text-[12px] font-semibold text-sub">{statusLabel(row.status)} · {row.createdAt}</p>
                </div>
                {row.status === 'claimed' ? (
                  <button
                    type="button"
                    onClick={() => { void cancel(row); }}
                    disabled={busy || row.claimId === null}
                    className="flex min-h-10 shrink-0 items-center justify-center gap-1 rounded-xl bg-soft px-3 text-[13px] font-extrabold text-sub disabled:opacity-50"
                  >
                    {busy ? <Loader2 size={14} className="animate-spin" /> : <Undo2 size={14} />}
                    반환
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => { void claim(row); }}
                    disabled={busy || loading}
                    className="flex min-h-10 shrink-0 items-center justify-center rounded-xl bg-brand px-3 text-[13px] font-extrabold text-white disabled:opacity-50"
                  >
                    {busy ? <Loader2 size={14} className="animate-spin" /> : null}
                    {row.status === 'cancelled' ? '다시 받기' : '쿠폰 받기'}
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      ) : null}
    </section>
  );
}
