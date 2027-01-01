import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  CouponApiError,
  HttpCouponService,
} from './api.ts';
import {
  markCouponCancelled,
  markCouponClaimed,
  mergeCouponRows,
} from './couponPresentation.ts';

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

test('GET 쿠폰 목록은 Bearer 인증을 사용하고 실제 DTO만 소문자 상태로 매핑한다', async () => {
  const requests: Array<{ url: string; init?: RequestInit }> = [];
  const service = new HttpCouponService({
    baseUrl: 'https://api.example.test/',
    getAccessToken: () => 'consumer-token',
    fetchFn: (async (input: RequestInfo | URL, init?: RequestInit) => {
      requests.push({ url: String(input), init });
      return jsonResponse({ coupons: [{ id: 7, title: '쿠폰', status: 'PUBLISHED', created_at: '2027-01-01T00:00:00Z' }] });
    }) as typeof fetch,
  });

  assert.deepEqual(await service.listCoupons(), [{
    id: 7,
    title: '쿠폰',
    status: 'published',
    createdAt: '2027-01-01T00:00:00Z',
  }]);
  assert.equal(requests[0].url, 'https://api.example.test/api/v1/coupons');
  assert.equal(requests[0].init?.method, 'GET');
  assert.equal((requests[0].init?.headers as Record<string, string>).Authorization, 'Bearer consumer-token');
});

test('토큰 공급자가 없으면 인증 API 호출을 보내지 않고 fail-closed 처리한다', async () => {
  let calls = 0;
  const service = new HttpCouponService({
    baseUrl: 'https://api.example.test',
    fetchFn: (async () => { calls += 1; return jsonResponse({ coupons: [] }); }) as typeof fetch,
  });

  await assert.rejects(service.listCoupons(), (error: unknown) =>
    error instanceof CouponApiError && error.status === 401 && error.code === 'UNAUTHORIZED');
  assert.equal(calls, 0);
});

test('claim은 실제 POST 경로와 claimed DTO를 사용하고 redeemed 메서드를 제공하지 않는다', async () => {
  let request: { url: string; init?: RequestInit } | undefined;
  const service = new HttpCouponService({
    baseUrl: 'https://api.example.test',
    getAccessToken: () => 'token',
    fetchFn: (async (input: RequestInfo | URL, init?: RequestInit) => {
      request = { url: String(input), init };
      return jsonResponse({ id: 19, coupon_id: 7, status: 'CLAIMED' }, 201);
    }) as typeof fetch,
  });

  assert.deepEqual(await service.claimCoupon(7), { id: 19, couponId: 7, status: 'claimed' });
  assert.equal(request?.url, 'https://api.example.test/api/v1/coupons/7/claims');
  assert.equal(request?.init?.method, 'POST');
  assert.equal('redeemCoupon' in service, false);
});

test('cancel은 숫자 청구 ID 경로만 호출하고 updated=true를 cancelled로 변환한다', async () => {
  let request: { url: string; init?: RequestInit } | undefined;
  const service = new HttpCouponService({
    baseUrl: 'https://api.example.test',
    getAccessToken: () => 'token',
    fetchFn: (async (input: RequestInfo | URL, init?: RequestInit) => {
      request = { url: String(input), init };
      return jsonResponse({ updated: true });
    }) as typeof fetch,
  });

  assert.deepEqual(await service.cancelClaim('19'), { id: 19, status: 'cancelled' });
  assert.equal(request?.url, 'https://api.example.test/api/v1/claims/19/cancel');
  assert.equal(request?.init?.method, 'POST');
  await assert.rejects(service.cancelClaim('19x'), CouponApiError);
});

test('401·403·404·409·503 응답 상태와 서버 오류 코드를 보존한다', async () => {
  for (const status of [401, 403, 404, 409, 503]) {
    const service = new HttpCouponService({
      baseUrl: 'https://api.example.test',
      getAccessToken: () => 'token',
      fetchFn: (async () => jsonResponse({ error: 'request_failed', code: 'PIN_VERIFIER_UNAVAILABLE' }, status)) as typeof fetch,
    });
    await assert.rejects(service.listCoupons(), (error: unknown) =>
      error instanceof CouponApiError && error.status === status
      && error.serverCode === 'PIN_VERIFIER_UNAVAILABLE');
  }
});

test('서버 쿠폰 행은 실제 제공 필드만 표시하고 claim/cancel 성공 상태를 메모리에서 관리한다', () => {
  const coupon = {
    id: 7,
    title: '쿠폰',
    status: 'published' as const,
    createdAt: '2027-01-01T00:00:00Z',
  };
  const listed = mergeCouponRows([coupon], []);
  assert.deepEqual(listed, [{ ...coupon, claimId: null }]);
  assert.equal('storeName' in listed[0], false);
  assert.equal('price' in listed[0], false);
  assert.equal('expiresAt' in listed[0], false);

  const claimed = markCouponClaimed(listed, { id: 19, couponId: 7, status: 'claimed' });
  assert.equal(claimed[0].status, 'claimed');
  assert.equal(claimed[0].claimId, 19);
  assert.deepEqual(mergeCouponRows([coupon], claimed), [{ ...coupon, status: 'claimed', claimId: 19 }]);

  const cancelled = markCouponCancelled(claimed, { id: 19, status: 'cancelled' });
  assert.equal(cancelled[0].status, 'cancelled');
  assert.equal(cancelled[0].claimId, null);
});
