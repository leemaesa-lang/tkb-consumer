import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ApiError, communityService, consumerAuth, couponService, profileService } from './api.ts';
import { regionalFeedApi } from './regional-feed-api.ts';

type FetchHandler = (input: RequestInfo | URL, init?: RequestInit) => Response | Promise<Response>;

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

async function withFetch(handler: FetchHandler, run: () => Promise<void>): Promise<void> {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => handler(input, init)) as typeof fetch;
  try {
    await run();
  } finally {
    globalThis.fetch = originalFetch;
    consumerAuth.clear();
  }
}

test('공개 쿠폰 목록은 무토큰 GET이며 확인된 필드만 응답 형식에 맞춰 매핑한다', async () => {
  const requests: Array<{ url: string; init?: RequestInit }> = [];
  await withFetch((input, init) => {
    requests.push({ url: String(input), init });
    return jsonResponse({ coupons: [{
      id: 'coupon-uuid',
      title: '할인 쿠폰',
      status: 'published',
      store_name: '가게',
      address: '서울특별시 강남구 테헤란로 1, 101호',
      category_id: 'food',
      sub_category: '한식',
      region_codes: ['1168010100', '1168010300'],
      targetRegionCodes: ['0099123456', '0099123457'],
      categoryCode: 'FOOD',
      subcategoryCode: 'KOREAN',
      image_url: 'https://assets.example.test/coupon.webp',
      discount_type: 'fixed',
      discount_value: 2500,
      rules: ['1인 1회'],
    }] });
  }, async () => {
    const coupons = await couponService.listCoupons();
    assert.equal(coupons.length, 1);
    assert.equal(coupons[0].id, 'coupon-uuid');
    assert.equal(coupons[0].title, '할인 쿠폰');
    assert.equal(coupons[0].status, 'available');
    assert.equal(coupons[0].apiStatus, 'published');
    assert.equal(coupons[0].storeName, '가게');
    assert.equal(coupons[0].address, '서울특별시 강남구 테헤란로 1, 101호');
    assert.equal(coupons[0].categoryId, 'food');
    assert.equal(coupons[0].subCategory, '한식');
    assert.deepEqual(coupons[0].legacyRegionCodes, ['1168010100', '1168010300']);
    assert.deepEqual(coupons[0].targetRegionCodes, ['0099123456', '0099123457']);
    assert.equal(coupons[0].categoryCode, 'FOOD');
    assert.equal(coupons[0].subcategoryCode, 'KOREAN');
    assert.equal(coupons[0].imageUrl, 'https://assets.example.test/coupon.webp');
    assert.deepEqual(coupons[0].rules, ['1인 1회']);
    assert.equal(requests[0].url, '/api/public/coupons');
    assert.equal(requests[0].init?.method, 'GET');
    assert.equal(new Headers(requests[0].init?.headers).has('Authorization'), false);
    assert.equal(requests[0].init?.credentials, 'omit');
    assert.equal(requests[0].init?.cache, 'no-store');
  });
});

test('공개 쿠폰 단건은 인코딩된 ID로 조회하고 없는 쿠폰은 undefined로 반환한다', async () => {
  const requests: string[] = [];
  await withFetch((input) => {
    requests.push(String(input));
    return jsonResponse({ error: 'not_found' }, 404);
  }, async () => {
    assert.equal(await couponService.getCoupon('id/with space'), undefined);
    assert.equal(requests[0], '/api/public/coupons/id%2Fwith%20space');
  });
});

test('공개 쿠폰 목록은 선택 지역 코드만 쿼리로 보내고 지역 필터 오류를 거부한다', async () => {
  const requests: string[] = [];
  await withFetch((input) => {
    requests.push(String(input));
    return jsonResponse({ coupons: [] });
  }, async () => {
    await couponService.listCoupons(['1168010100', '1168010300']);
    assert.equal(requests[0], '/api/public/coupons?region_codes=1168010100%2C1168010300');
    await assert.rejects(couponService.listCoupons(['역삼동']), (error: unknown) =>
      error instanceof ApiError && error.status === 400 && error.code === 'invalid_region_filter');
    assert.equal(requests.length, 1);
  });
});

test('공개 쿠폰 상세는 canonical targetRegionCodes와 legacy region_codes를 구분해 보존한다', async () => {
  await withFetch(() => jsonResponse({ coupon: {
    id: 'coupon-yeoksam',
    title: '역삼 쿠폰',
    status: 'published',
    region_codes: ['11010530'],
    targetRegionCodes: ['0099123456'],
  } }), async () => {
    const coupon = await couponService.getCoupon('coupon-yeoksam');
    assert.deepEqual(coupon?.legacyRegionCodes, ['11010530']);
    assert.deepEqual(coupon?.targetRegionCodes, ['0099123456']);
  });
});

test('공개 쿠폰의 비정본 지역 코드는 문자열 원형을 보존하고 canonical 타깃과 혼합하지 않는다', async () => {
  await withFetch(() => jsonResponse({ coupons: [{
    id: 'coupon-provider-region', title: '외부 코드 쿠폰', status: 'published',
    region_codes: ['11010530'], targetRegionCodes: ['0099123456'],
  }] }), async () => {
    const [coupon] = await couponService.listCoupons();
    assert.deepEqual(coupon.legacyRegionCodes, ['11010530']);
    assert.deepEqual(coupon.targetRegionCodes, ['0099123456']);
  });
});

test('공개 쿠폰 목록 요청은 호출자가 취소하면 진행 중인 네트워크 요청도 중단한다', async () => {
  const external = new AbortController();
  let requestSignal: AbortSignal | null = null;
  await withFetch((_input, init) => new Promise<Response>((_resolve, reject) => {
    requestSignal = init?.signal ?? null;
    init?.signal?.addEventListener('abort', () => reject(new DOMException('Aborted', 'AbortError')), { once: true });
  }), async () => {
    const pending = couponService.listCoupons(['1168010100'], external.signal);
    external.abort();
    await assert.rejects(pending, (error: unknown) => error instanceof DOMException && error.name === 'AbortError');
    assert.equal(requestSignal?.aborted, true);
  });
});

test('공개 쿠폰 지역 필터는 10자리 TKB_REGION10 형식이 아니면 네트워크 요청 전에 거부한다', async () => {
  let calls = 0;
  await withFetch(() => {
    calls += 1;
    return jsonResponse({ coupons: [] });
  }, async () => {
    await assert.rejects(couponService.listCoupons(['역삼동']), (error: unknown) =>
      error instanceof ApiError && error.status === 400 && error.code === 'invalid_region_filter');
    assert.equal(calls, 0);
  });
});

test('legacy region_codes의 잘못된 배열 항목은 거부한다', async () => {
  await withFetch(() => jsonResponse({ coupons: [{
    id: 'coupon-invalid-region',
    title: '지역 미확인 쿠폰',
    status: 'published',
    region_codes: [null],
  }] }), async () => {
    await assert.rejects(couponService.listCoupons(), /Invalid legacy coupon region_codes/);
  });
});

test('canonical coupon targeting codes must remain opaque 10-digit strings', async () => {
  await withFetch(() => jsonResponse({ coupons: [{
    id: 'coupon-invalid-target',
    title: '잘못된 canonical 코드',
    status: 'published',
    targetRegionCodes: [1234567890],
  }] }), async () => {
    await assert.rejects(couponService.listCoupons(), /Invalid coupon targetRegionCodes/);
  });
});

test('staging claims use real API paths without a login or guest-session handshake', async () => {
  const priorVariant = process.env.VITE_APP_VARIANT;
  process.env.VITE_APP_VARIANT = 'staging';
  const requests: Array<{ url: string; init?: RequestInit }> = [];
  await withFetch((input, init) => {
    requests.push({ url: String(input), init });
    if (String(input).endsWith('/cancel')) return jsonResponse({ updated: true });
    return jsonResponse({ id: 'claim-staging', coupon_id: 'coupon-staging', status: 'claimed' });
  }, async () => {
    consumerAuth.clear();
    assert.equal(consumerAuth.isAuthenticated(), false);
    await couponService.claimCoupon('coupon-staging');
    await couponService.cancelClaim('123e4567-e89b-12d3-a456-426614174000');
    assert.deepEqual(requests.map((r) => r.url), [
      '/api/v1/coupons/coupon-staging/claims',
      '/api/v1/claims/123e4567-e89b-12d3-a456-426614174000/cancel',
    ]);
    assert.equal(new Headers(requests[0]?.init?.headers).has('Authorization'), false);
    assert.ok(new Headers(requests[0]?.init?.headers).get('Idempotency-Key'));
    assert.equal(new Headers(requests[1]?.init?.headers).has('Authorization'), false);
  });
  consumerAuth.clear();
  if (priorVariant === undefined) delete process.env.VITE_APP_VARIANT;
  else process.env.VITE_APP_VARIANT = priorVariant;
});

test('커뮤니티 채팅 API는 연결되지 않은 상태에서 모의 성공을 반환하지 않는다', async () => {
  await assert.rejects(communityService.listChats(), (error: unknown) =>
    error instanceof ApiError && error.status === 501 && error.code === 'not_implemented');
});

test('로그인은 전달 표식과 실제 응답 계약을 사용하고 청구는 Bearer·멱등 키를 보낸다', async () => {
  const requests: Array<{ url: string; init?: RequestInit }> = [];
  await withFetch((input, init) => {
    const url = String(input);
    requests.push({ url, init });
    if (url === '/api/v1/auth/login') {
      return jsonResponse({ access_token: 'memory-only-token', token_type: 'Bearer', expires_in: 300 });
    }
    return jsonResponse({ id: 'claim-uuid', coupon_id: 'coupon-uuid', status: 'claimed' });
  }, async () => {
    await consumerAuth.login('merchant-consumer-id', 'password-not-persisted');
    assert.equal(consumerAuth.isAuthenticated(), true);
    const loginRequest = requests[0];
    assert.equal(loginRequest.url, '/api/v1/auth/login');
    assert.equal(loginRequest.init?.method, 'POST');
    assert.equal(new Headers(loginRequest.init?.headers).get('X-Forwarded-Proto'), 'https');
    assert.deepEqual(JSON.parse(String(loginRequest.init?.body)), {
      login_id: 'merchant-consumer-id',
      password: 'password-not-persisted',
    });

    const claim = await couponService.claimCoupon('coupon-uuid');
    assert.deepEqual(claim, { id: 'claim-uuid', coupon_id: 'coupon-uuid', status: 'claimed' });
    const claimRequest = requests[1];
    assert.equal(claimRequest.url, '/api/v1/coupons/coupon-uuid/claims');
    assert.equal(claimRequest.init?.method, 'POST');
    assert.equal(new Headers(claimRequest.init?.headers).get('Authorization'), 'Bearer memory-only-token');
    assert.ok(new Headers(claimRequest.init?.headers).get('Idempotency-Key'));
    assert.equal(claimRequest.init?.credentials, 'omit');
  });
});

test('청구 실패 후 재시도는 같은 멱등 키를 재사용하고 인증 오류를 보존한다', async () => {
  const claimKeys: string[] = [];
  let call = 0;
  await withFetch((input, init) => {
    if (String(input) === '/api/v1/auth/login') {
      return jsonResponse({ access_token: 'memory-only-token', token_type: 'Bearer', expires_in: 300 });
    }
    claimKeys.push(new Headers(init?.headers).get('Idempotency-Key') ?? '');
    call += 1;
    if (call === 1) return jsonResponse({ error: 'temporarily_unavailable' }, 503);
    return jsonResponse({ id: 'claim-uuid-2', coupon_id: 'coupon-retry', status: 'claimed' });
  }, async () => {
    await consumerAuth.login('id', 'password');
    await assert.rejects(couponService.claimCoupon('coupon-retry'), (error: unknown) =>
      error instanceof ApiError && error.status === 503 && error.code === 'temporarily_unavailable');
    const result = await couponService.claimCoupon('coupon-retry');
    assert.equal(result.status, 'claimed');
    assert.equal(claimKeys.length, 2);
    assert.ok(claimKeys[0]);
    assert.equal(claimKeys[0], claimKeys[1]);
  });
});

test('토큰 없는 청구는 네트워크 요청 없이 거부한다', async () => {
  let calls = 0;
  await withFetch(() => {
    calls += 1;
    return jsonResponse({});
  }, async () => {
    consumerAuth.clear();
    await assert.rejects(couponService.claimCoupon('coupon-uuid'), (error: unknown) =>
      error instanceof ApiError && error.status === 401 && error.code === 'unauthorized');
    assert.equal(calls, 0);
  });
});

test('숫자 서버 청구 ID를 문자열로 정규화해 쿠폰함에 보관한다', async () => {
  await withFetch((input) => {
    if (String(input) === '/api/v1/auth/login') {
      return jsonResponse({ access_token: 'memory-only-token', token_type: 'Bearer', expires_in: 300 });
    }
    return jsonResponse({ id: 19, coupon_id: 'coupon-uuid', status: 'claimed' });
  }, async () => {
    await consumerAuth.login('id', 'password');
    assert.deepEqual(await couponService.claimCoupon('coupon-uuid'), {
      id: '19', coupon_id: 'coupon-uuid', status: 'claimed',
    });
  });
});

test('숫자 청구 ID 취소는 body 없이 확정된 경로를 호출하고 updated 응답을 수용한다', async () => {
  const requests: Array<{ url: string; init?: RequestInit }> = [];
  await withFetch((input, init) => {
    const url = String(input);
    requests.push({ url, init });
    if (url === '/api/v1/auth/login') {
      return jsonResponse({ access_token: 'memory-only-token', token_type: 'Bearer', expires_in: 300 });
    }
    return jsonResponse({ updated: true });
  }, async () => {
    await consumerAuth.login('id', 'password');
    assert.deepEqual(await couponService.cancelClaim('19'), { updated: true });
    assert.equal(requests[1].url, '/api/v1/claims/19/cancel');
    assert.equal(requests[1].init?.method, 'POST');
    assert.equal(requests[1].init?.body, undefined);
    assert.equal(new Headers(requests[1].init?.headers).has('Content-Type'), false);
    assert.equal(new Headers(requests[1].init?.headers).get('Authorization'), 'Bearer memory-only-token');
  });
});

test('잘못된 청구 ID는 취소 경로에 보내지 않는다', async () => {
  let calls = 0;
  await withFetch(() => {
    calls += 1;
    return jsonResponse({});
  }, async () => {
    await assert.rejects(couponService.cancelClaim('not-a-claim-id'), (error: unknown) =>
      error instanceof ApiError && error.status === 400 && error.code === 'invalid_claim_id');
    assert.equal(calls, 0);
  });
});

test('취소 API 오류는 HTTP 상태와 서버 오류 코드를 보존하고 401이면 메모리 토큰을 비운다', async () => {
  await withFetch((input) => {
    if (String(input) === '/api/v1/auth/login') {
      return jsonResponse({ access_token: 'memory-only-token', token_type: 'Bearer', expires_in: 300 });
    }
    return jsonResponse({ error: 'unauthorized' }, 401);
  }, async () => {
    await consumerAuth.login('id', 'password');
    await assert.rejects(couponService.cancelClaim('19'), (error: unknown) =>
      error instanceof ApiError && error.status === 401 && error.code === 'unauthorized');
    assert.equal(consumerAuth.isAuthenticated(), false);
  });
});

test('체험단·알바 피드는 선택 지역 코드와 유형을 공개 캠페인 API에 전달한다', async () => {
  const requests: string[] = [];
  await withFetch((input) => {
    const url = String(input);
    requests.push(url);
    if (url.includes('kind=EXPERIENCE')) return jsonResponse({ campaigns: [{
      id: 'exp-1', kind: 'EXPERIENCE', store_name: '체험 매장', title: '체험 모집', status: 'published',
      region_codes: ['1168010100'], region_labels: ['서울특별시 강남구 역삼동'], periodEnd: '2027-12-31', goal: 5, quantity: 2,
    }] });
    return jsonResponse({ campaigns: [{
      id: 'job-1', kind: 'JOB', store_name: '근무 매장', title: '주말 알바', status: 'published',
      region_codes: ['1168010100'], region_labels: ['서울특별시 강남구 역삼동'], hourlyWage: 12000,
    }] });
  }, async () => {
    const experiences = await regionalFeedApi.listExperiences(['1168010100']);
    const jobs = await regionalFeedApi.listJobs(['1168010100']);
    assert.equal(experiences[0].title, '체험 모집');
    assert.deepEqual(experiences[0].regionCodes, ['1168010100']);
    assert.equal(experiences[0].recruitCount, 5);
    assert.equal(jobs[0].isJob, true);
    assert.equal(jobs[0].jobPay, '12000');
    assert.deepEqual(requests, [
      '/api/public/campaigns?kind=EXPERIENCE&region_codes=1168010100',
      '/api/public/campaigns?kind=JOB&region_codes=1168010100',
    ]);
  });
});

test('모임·장터 피드는 같은 선택 지역 코드로 공개 API를 조회하고 응답을 매핑한다', async () => {
  const requests: string[] = [];
  await withFetch((input) => {
    requests.push(String(input));
    if (String(input).startsWith('/api/public/meetings')) return jsonResponse({ meetings: [{
      id: 'meeting-1', title: '러닝 모임', topic: '운동·러닝', region_codes: ['1168010100'], region_labels: ['역삼동'],
      memberCount: 2, maxMembers: 8, status: 'open',
    }] });
    return jsonResponse({ items: [{
      id: 'market-1', title: '의자', category: '가구', price: 10000, status: 'available',
      region_codes: ['1168010100'], region_labels: ['역삼동'], photos: [],
    }] });
  }, async () => {
    const meetings = await regionalFeedApi.listMeetings(['1168010100']);
    const items = await regionalFeedApi.listMarketItems(['1168010100']);
    assert.equal(meetings[0].title, '러닝 모임');
    assert.deepEqual(meetings[0].regionCodes, ['1168010100']);
    assert.equal(items[0].title, '의자');
    assert.equal(items[0].status, '판매중');
    assert.deepEqual(requests, [
      '/api/public/meetings?region_codes=1168010100',
      '/api/public/market-items?region_codes=1168010100',
    ]);
  });
});

test('지역 피드는 형식이 잘못된 region_codes 입력을 네트워크 전에 거부한다', async () => {
  let calls = 0;
  await withFetch(() => { calls += 1; return jsonResponse({ meetings: [{
    id: 'meeting-1', title: '모임', topic: '취미', memberCount: 1, maxMembers: 4, region_codes: ['bad-code'],
  }] }); }, async () => {
    assert.throws(() => regionalFeedApi.listMeetings(['역삼동']), (error: unknown) =>
      error instanceof ApiError && error.status === 400 && error.code === 'invalid_region_filter');
    await assert.rejects(regionalFeedApi.listMeetings(['1168010100']), (error: unknown) =>
      error instanceof ApiError && error.status === 502 && error.code === 'invalid_region_codes');
    assert.equal(calls, 1);
  });
});

test('취소 409은 HTTP 상태와 구조화된 서버 오류 코드를 보존한다', async () => {
  await withFetch((input) => String(input) === '/api/v1/auth/login'
    ? jsonResponse({ access_token: 'memory-only-token', token_type: 'Bearer', expires_in: 300 })
    : jsonResponse({ error: { code: 'claim_not_cancellable', message: 'Claim is already redeemed' } }, 409), async () => {
    await consumerAuth.login('id', 'password');
    await assert.rejects(couponService.cancelClaim('19'), (error: unknown) =>
      error instanceof ApiError && error.status === 409 && error.code === 'claim_not_cancellable');
  });
});

test('internal 모드는 로그인 없이 claim/cancel을 호출하고 실제 bearer가 없으면 Authorization을 생략한다', async () => {
  const priorVariant = process.env.VITE_APP_VARIANT;
  process.env.VITE_APP_VARIANT = 'internal';
  const requests: Array<{ url: string; init?: RequestInit }> = [];
  try {
    await withFetch((input, init) => {
      requests.push({ url: String(input), init });
      if (String(input).endsWith('/cancel')) return jsonResponse({ updated: true });
      return jsonResponse({ id: 'claim-internal', coupon_id: 'coupon-internal', status: 'claimed' });
    }, async () => {
      consumerAuth.clear();
      assert.equal(consumerAuth.isAuthenticated(), true);
      await assert.rejects(consumerAuth.login('id', 'password'), (error: unknown) =>
        error instanceof ApiError && error.code === 'login_disabled');
      assert.deepEqual(await couponService.claimCoupon('coupon-internal'), {
        id: 'claim-internal', coupon_id: 'coupon-internal', status: 'claimed',
      });
      assert.deepEqual(await couponService.cancelClaim('123e4567-e89b-12d3-a456-426614174000'), { updated: true });
      assert.equal(requests.length, 2);
      assert.equal(requests[0].url, '/api/v1/coupons/coupon-internal/claims');
      const claimHeaders = new Headers(requests[0].init?.headers);
      assert.equal(claimHeaders.has('Authorization'), false);
      assert.ok(claimHeaders.get('Idempotency-Key'));
      assert.equal(requests[0].init?.body, '{}');
      assert.equal(requests[1].url, '/api/v1/claims/123e4567-e89b-12d3-a456-426614174000/cancel');
      assert.equal(new Headers(requests[1].init?.headers).has('Authorization'), false);
      assert.equal(requests[1].init?.body, undefined);
    });
  } finally {
    consumerAuth.clear();
    if (priorVariant === undefined) delete process.env.VITE_APP_VARIANT;
    else process.env.VITE_APP_VARIANT = priorVariant;
  }
});

test('internal 401 stays explicit and does not create an authentication/login requirement', async () => {
  const priorVariant = process.env.VITE_APP_VARIANT;
  process.env.VITE_APP_VARIANT = 'internal';
  const requests: string[] = [];
  try {
    await withFetch((input) => {
      requests.push(String(input));
      return jsonResponse({ error: 'unauthorized' }, 401);
    }, async () => {
      consumerAuth.clear();
      await assert.rejects(couponService.claimCoupon('coupon-internal'), (error: unknown) =>
        error instanceof ApiError && error.status === 401 && error.code === 'unauthorized');
      assert.equal(consumerAuth.isAuthenticated(), true);
      assert.deepEqual(requests, ['/api/v1/coupons/coupon-internal/claims']);
    });
  } finally {
    consumerAuth.clear();
    if (priorVariant === undefined) delete process.env.VITE_APP_VARIANT;
    else process.env.VITE_APP_VARIANT = priorVariant;
  }
});

test('프로필 조회와 저장은 Bearer 인증을 사용하고 서버 DTO를 앱 필드로 매핑한다', async () => {
  const requests: Array<{ url: string; init?: RequestInit }> = [];
  await withFetch((input, init) => {
    const url = String(input);
    requests.push({ url, init });
    if (url === '/api/v1/auth/login') {
      return jsonResponse({ access_token: 'memory-only-token', token_type: 'Bearer', expires_in: 300 });
    }
    if (init?.method === 'GET') {
      return jsonResponse({ profile: { nickname: '동네친구', favoriteRegions: ['산본동', '금정동'], profilePhotoId: 'photo-123' } });
    }
    return new Response(null, { status: 204 });
  }, async () => {
    await consumerAuth.login('id', 'password');
    assert.deepEqual(await profileService.getProfile(), {
      nickname: '동네친구', favoriteRegions: ['산본동', '금정동'], profilePhotoId: 'photo-123',
    });
    await profileService.updateProfile({ nickname: ' 새 닉네임 ', favoriteRegions: ['산본동'] });
    assert.equal(requests[1].url, '/api/v1/me/profile');
    assert.equal(requests[1].init?.method, 'GET');
    assert.equal(new Headers(requests[1].init?.headers).get('Authorization'), 'Bearer memory-only-token');
    assert.deepEqual(JSON.parse(String(requests[2].init?.body)), { nickname: '새 닉네임', favoriteRegions: ['산본동'] });
    assert.equal(requests[2].init?.method, 'PUT');
    assert.equal(new Headers(requests[2].init?.headers).get('Content-Type'), 'application/json');
    assert.equal(requests[2].init?.credentials, 'omit');
    assert.equal(requests[2].init?.cache, 'no-store');
  });
});

test('프로필 입력 검증과 미인증 요청은 fetch 전에 거부한다', async () => {
  let calls = 0;
  await withFetch(() => {
    calls += 1;
    return jsonResponse({});
  }, async () => {
    consumerAuth.clear();
    await assert.rejects(profileService.getProfile(), (error: unknown) =>
      error instanceof ApiError && error.status === 401 && error.code === 'unauthorized');
    await assert.rejects(profileService.updateProfile({ nickname: 'x', favoriteRegions: [] }), /Invalid profile input/);
    await assert.rejects(profileService.updateProfile({ nickname: '사용자', favoriteRegions: ['산본동', '산본동'] }), /Invalid profile input/);
    await assert.rejects(profileService.updateProfile({ nickname: '사용자', favoriteRegions: ['1', '2', '3', '4', '5', '6'] }), /Invalid profile input/);
    await assert.rejects(profileService.uploadProfilePhoto(new Blob(['not an image'], { type: 'image/gif' })), /Invalid profile photo/);
    assert.equal(calls, 0);
  });
});

test('프로필 사진 업로드는 허용 MIME의 원시 바이트를 보내고 삭제·읽기 계약을 처리한다', async () => {
  const requests: Array<{ url: string; init?: RequestInit }> = [];
  await withFetch((input, init) => {
    const url = String(input);
    requests.push({ url, init });
    if (url === '/api/v1/auth/login') {
      return jsonResponse({ access_token: 'memory-only-token', token_type: 'Bearer', expires_in: 300 });
    }
    if (init?.method === 'PUT') return jsonResponse({ profilePhotoId: 'photo-new' });
    if (init?.method === 'DELETE') return jsonResponse({ deleted: true });
    return new Response(new Uint8Array([1, 2, 3]), { status: 200, headers: { 'Content-Type': 'image/png' } });
  }, async () => {
    await consumerAuth.login('id', 'password');
    const image = new Blob([new Uint8Array([9, 8, 7, 6])], { type: 'image/png' });
    assert.equal(await profileService.uploadProfilePhoto(image), 'photo-new');
    await profileService.deleteProfilePhoto();
    const downloaded = await profileService.getProfilePhoto();
    assert.equal(downloaded.type, 'image/png');
    assert.deepEqual([...new Uint8Array(await downloaded.arrayBuffer())], [1, 2, 3]);
    assert.equal(requests[1].url, '/api/v1/me/profile/photo');
    assert.equal(requests[1].init?.method, 'PUT');
    assert.equal(new Headers(requests[1].init?.headers).get('Authorization'), 'Bearer memory-only-token');
    assert.equal(new Headers(requests[1].init?.headers).get('Content-Type'), 'image/png');
    assert.deepEqual([...new Uint8Array(await (requests[1].init?.body as Blob).arrayBuffer())], [9, 8, 7, 6]);
    assert.equal(requests[2].init?.method, 'DELETE');
    assert.equal(requests[3].init?.method, 'GET');
    assert.equal(new Headers(requests[3].init?.headers).get('Accept'), 'image/jpeg, image/png, image/webp');
  });
});

test('프로필 API 오류·잘못된 DTO 및 사진 크기를 검증하고 401이면 토큰을 비운다', async () => {
  let calls = 0;
  await withFetch((input, init) => {
    calls += 1;
    if (String(input) === '/api/v1/auth/login') {
      return jsonResponse({ access_token: 'memory-only-token', token_type: 'Bearer', expires_in: 300 });
    }
    if (init?.method === 'GET') return jsonResponse({ profile: { nickname: '잘못됨', favoriteRegions: '산본', profilePhotoId: null } });
    return jsonResponse({ error: 'unauthorized' }, 401);
  }, async () => {
    await consumerAuth.login('id', 'password');
    await assert.rejects(profileService.getProfile(), /Invalid profile response/);
    await assert.rejects(profileService.updateProfile({ nickname: '정상 닉네임', favoriteRegions: [] }), (error: unknown) =>
      error instanceof ApiError && error.status === 401 && error.code === 'unauthorized');
    assert.equal(consumerAuth.isAuthenticated(), false);
    await assert.rejects(profileService.uploadProfilePhoto(new Blob([new Uint8Array(5 * 1024 * 1024 + 1)], { type: 'image/jpeg' })), /Invalid profile photo/);
    assert.equal(calls, 3);
  });
});

test('프로필 서버 오류 코드를 보존하고 사진 응답 Content-Type 오류를 거부한다', async () => {
  let mode: 'error' | 'bad-photo-type' = 'error';
  await withFetch((input) => {
    if (String(input) === '/api/v1/auth/login') {
      return jsonResponse({ access_token: 'memory-only-token', token_type: 'Bearer', expires_in: 300 });
    }
    if (mode === 'error') return jsonResponse({ error: 'temporarily_unavailable' }, 503);
    return new Response('x', { status: 200, headers: { 'Content-Type': 'text/plain' } });
  }, async () => {
    await consumerAuth.login('id', 'password');
    await assert.rejects(profileService.getProfile(), (error: unknown) =>
      error instanceof ApiError && error.status === 503 && error.code === 'temporarily_unavailable');
    mode = 'bad-photo-type';
    await assert.rejects(profileService.getProfilePhoto(), /Invalid profile photo content type/);
  });
});
