import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CommonContractApiError, createCommonContractApi } from './common-contract-api';

type RequestRecord = { input: RequestInfo | URL; init?: RequestInit };
type FetchHandler = (input: RequestInfo | URL, init?: RequestInit) => Response | Promise<Response>;

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function isolatedFetch(handler: FetchHandler, requests: RequestRecord[]) {
  return (async (input: RequestInfo | URL, init?: RequestInit) => {
    requests.push({ input, init });
    return handler(input, init);
  }) as typeof fetch;
}

const region = {
  regionCode: '0012345678',
  parentRegionCode: '0012345600',
  codeSystem: 'MOIS_ADMIN_DONG',
  level: 3,
  sidoName: '서울특별시',
  sigunguName: '종로구',
  dongName: '청운동',
  isActive: true,
};

const address = {
  roadAddress: '서울특별시 종로구 자하문로 1',
  roadAddressBase: '서울특별시 종로구 자하문로 1',
  roadAddressExtra: '101동 1층',
  jibunAddress: '서울특별시 종로구 청운동 1',
  postalCode: '03000',
  sidoName: '서울특별시',
  sigunguName: '종로구',
  emdName: '청운동',
  providerAdmCd: '1101051500',
  regionCode: '0012345678',
  regionMappingStatus: 'MAPPED',
  roadCode: '111103100001',
  buildingManagementNumber: '1111010100100010000',
};

test('regions/category/address use exact same-origin GET routes, approved wrappers, and no credentials/Juso key', async () => {
  const requests: RequestRecord[] = [];
  const api = createCommonContractApi(isolatedFetch((input) => {
    const url = String(input);
    if (url === '/api/v1/regions') {
      return jsonResponse({ regions: [region] });
    }
    if (url === '/api/v1/categories') {
      return jsonResponse({ categories: [{
        categoryCode: 'FOOD',
        categoryName: '음식',
        subcategories: [{ subcategoryCode: 'KOREAN', subcategoryName: '한식' }],
      }] });
    }
    if (url.startsWith('/api/v1/addresses/search?')) {
      return jsonResponse({
        items: [address, { ...address, providerAdmCd: '9999999999', regionCode: null, regionMappingStatus: 'UNMAPPED' }],
        page: 2,
        pageSize: 20,
        totalCount: 31,
      });
    }
    throw new Error(`Unexpected request: ${url}`);
  }, requests));

  const regions = await api.listRegions();
  assert.deepEqual(regions[0], region);
  assert.equal(regions[0]?.codeSystem, 'MOIS_ADMIN_DONG');
  assert.equal('providerAdmCd' in regions[0]!, false);
  assert.deepEqual(await api.listCategories(), [{
    categoryCode: 'FOOD',
    categoryName: '음식',
    subcategories: [{ subcategoryCode: 'KOREAN', subcategoryName: '한식' }],
  }]);
  const addresses = await api.searchAddresses({ keyword: '서울 강남구 &', page: 2, pageSize: 20 });
  assert.equal(addresses.items[0]?.providerAdmCd, '1101051500');
  assert.equal(addresses.items[0]?.regionCode, '0012345678');
  assert.equal(addresses.items[0]?.regionMappingStatus, 'MAPPED');
  assert.equal(addresses.items[1]?.providerAdmCd, '9999999999');
  assert.equal(addresses.items[1]?.regionCode, null);
  assert.equal(addresses.items[1]?.regionMappingStatus, 'UNMAPPED');
  assert.equal(addresses.items[0]?.roadAddressExtra, '101동 1층');
  assert.equal(addresses.page, 2);
  assert.equal(addresses.pageSize, 20);
  assert.equal(addresses.totalCount, 31);

  assert.equal(String(requests[0]?.input), '/api/v1/regions');
  assert.equal(String(requests[1]?.input), '/api/v1/categories');
  assert.equal(String(requests[2]?.input), '/api/v1/addresses/search?keyword=%EC%84%9C%EC%9A%B8+%EA%B0%95%EB%82%A8%EA%B5%AC+%26&page=2&pageSize=20');
  for (const request of requests) {
    const init = request.init;
    assert.equal(init?.method, 'GET');
    assert.equal(init?.credentials, 'omit');
    assert.equal(init?.cache, 'no-store');
    const headers = new Headers(init?.headers);
    assert.equal(headers.get('Accept'), 'application/json');
    assert.equal(headers.has('Authorization'), false);
    assert.equal(String(request.input).toLowerCase().includes('juso'), false);
    assert.equal(String(request.input).toLowerCase().includes('confmkey'), false);
    assert.equal(String(request.input).toLowerCase().includes('api_key'), false);
  }
});

test('bare arrays, wrong wrappers, and missing or invalid required fields fail closed', async () => {
  const incompleteRegion = { ...region } as Record<string, unknown>;
  delete incompleteRegion.dongName;
  const incompleteCategory = { categoryCode: 'FOOD', categoryName: '음식' };
  const incompleteAddress = { ...address } as Record<string, unknown>;
  delete incompleteAddress.roadCode;
  const cases: Array<{ path: 'regions' | 'categories' | 'addresses'; body: unknown }> = [
    { path: 'regions', body: [region] },
    { path: 'regions', body: { items: [region] } },
    { path: 'regions', body: { regions: [{ ...region, regionCode: 1234567890 }] } },
    { path: 'regions', body: { regions: [{ ...region, codeSystem: 'TKB_REGION10' }] } },
    { path: 'regions', body: { regions: [{ ...region, isActive: 'true' }] } },
    { path: 'regions', body: { regions: [incompleteRegion] } },
    { path: 'categories', body: [{ categoryCode: 'FOOD', categoryName: '음식', subcategories: [] }] },
    { path: 'categories', body: { categories: [incompleteCategory] } },
    { path: 'categories', body: { categories: [{ categoryCode: 'FOOD', categoryName: '음식', subcategories: [{ subcategoryCode: 'KOREAN' }] }] } },
    { path: 'addresses', body: [address] },
    { path: 'addresses', body: { items: [incompleteAddress], page: 1, pageSize: 10, totalCount: 1 } },
    { path: 'addresses', body: { items: [{ ...address, regionMappingStatus: 'UNKNOWN' }], page: 1, pageSize: 10, totalCount: 1 } },
    { path: 'addresses', body: { items: [address], page: 1, page_size: 10, totalCount: 1 } },
  ];
  for (const item of cases) {
    const requests: RequestRecord[] = [];
    const api = createCommonContractApi(isolatedFetch(() => jsonResponse(item.body), requests));
    const operation = item.path === 'regions'
      ? api.listRegions()
      : item.path === 'categories'
        ? api.listCategories()
        : api.searchAddresses({ keyword: '역삼동' });
    await assert.rejects(operation, (error: unknown) =>
      error instanceof CommonContractApiError && error.status === 502 && error.code === 'invalid_response');
    assert.equal(requests.length, 1);
  }
});

test('address search rejects blank queries, non-camelCase page size, and Juso credentials before network', async () => {
  const requests: RequestRecord[] = [];
  const api = createCommonContractApi(isolatedFetch(() => jsonResponse({ items: [], page: 1, pageSize: 10, totalCount: 0 }), requests));
  await assert.rejects(api.searchAddresses({ keyword: '   ' }), (error: unknown) =>
    error instanceof CommonContractApiError && error.status === 400 && error.code === 'invalid_query');
  await assert.rejects(api.searchAddresses({ keyword: '역삼동', pageSize: 101 }), (error: unknown) =>
    error instanceof CommonContractApiError && error.status === 400 && error.code === 'invalid_query');
  await assert.rejects(api.searchAddresses({ keyword: '역삼동', confmKey: 'not-a-real-key' } as never), (error: unknown) =>
    error instanceof CommonContractApiError && error.status === 400 && error.code === 'invalid_query');
  await assert.rejects(api.searchAddresses({ keyword: '역삼동', juso: 'no' } as never), (error: unknown) =>
    error instanceof CommonContractApiError && error.status === 400 && error.code === 'invalid_query');
  assert.equal(requests.length, 0);
});

test('HTTP errors retain status and server error code rather than returning an empty fallback', async () => {
  const requests: RequestRecord[] = [];
  const api = createCommonContractApi(isolatedFetch(() => jsonResponse({ error: { code: 'service_unavailable' } }, 503), requests));
  await assert.rejects(api.listRegions(), (error: unknown) =>
    error instanceof CommonContractApiError && error.status === 503 && error.code === 'service_unavailable');
  assert.equal(requests.length, 1);
});

test('provider mappings use the exact JUSO route and strictly parse the mappings wrapper', async () => {
  const requests: RequestRecord[] = [];
  const mapping = {
    sourceSystem: 'JUSO_ADM_CD',
    sourceCode: '1101051500',
    regionCode: region.regionCode,
    validFrom: '2020-01-01',
    validTo: null,
    sourceRevision: 'revision-1',
    isVerified: true,
    ignoredResponseField: 'not exposed to callers',
  };
  const api = createCommonContractApi(isolatedFetch((input) => {
    assert.equal(String(input), '/api/v1/region-code-mappings?sourceSystem=JUSO_ADM_CD');
    return jsonResponse({ mappings: [mapping] });
  }, requests));

  const mappings = await api.listRegionCodeMappings('JUSO_ADM_CD');
  assert.deepEqual(mappings, [{
    sourceSystem: 'JUSO_ADM_CD',
    sourceCode: '1101051500',
    regionCode: region.regionCode,
    validFrom: '2020-01-01T00:00:00.000Z',
    validTo: null,
    sourceRevision: 'revision-1',
    isVerified: true,
  }]);
  assert.equal(requests.length, 1);
  assert.equal(requests[0]?.init?.method, 'GET');
  assert.equal(requests[0]?.init?.credentials, 'omit');
  assert.equal(requests[0]?.init?.cache, 'no-store');
  assert.equal(new Headers(requests[0]?.init?.headers).has('Authorization'), false);
});

test('provider mapping lookup rejects unsupported sources and malformed rows before exposing any mappings', async () => {
  let unsupportedCalls = 0;
  const noNetworkApi = createCommonContractApi(isolatedFetch(() => {
    unsupportedCalls += 1;
    return jsonResponse({ mappings: [] });
  }, []));
  await assert.rejects(noNetworkApi.listRegionCodeMappings('SGIS' as never), (error: unknown) =>
    error instanceof CommonContractApiError && error.status === 400 && error.code === 'invalid_query');
  assert.equal(unsupportedCalls, 0);

  const validMapping = {
    sourceSystem: 'JUSO_ADM_CD', sourceCode: '1101051500', regionCode: region.regionCode,
    validFrom: '2020-01-01', validTo: null, sourceRevision: 1, isVerified: true,
  };
  const malformedRows: unknown[] = [
    { ...validMapping, sourceSystem: 'SGIS' },
    { ...validMapping, sourceCode: '' },
    { ...validMapping, regionCode: 1234567890 },
    { ...validMapping, validFrom: '2024-02-30' },
    { ...validMapping, validTo: 'not-a-date' },
    { ...validMapping, sourceRevision: Number.MAX_SAFE_INTEGER + 1 },
    { ...validMapping, isVerified: 'true' },
    { ...validMapping, sourceRevision: undefined },
  ];
  for (const malformed of malformedRows) {
    const api = createCommonContractApi(isolatedFetch(() => jsonResponse({ mappings: [validMapping, malformed] }), []));
    await assert.rejects(api.listRegionCodeMappings('JUSO_ADM_CD'), (error: unknown) =>
      error instanceof CommonContractApiError && error.status === 502 && error.code === 'invalid_response');
  }
  for (const body of [[validMapping], { items: [validMapping] }, {}]) {
    const api = createCommonContractApi(isolatedFetch(() => jsonResponse(body), []));
    await assert.rejects(api.listRegionCodeMappings('JUSO_ADM_CD'), (error: unknown) =>
      error instanceof CommonContractApiError && error.status === 502 && error.code === 'invalid_response');
  }
});
