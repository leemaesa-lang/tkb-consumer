import {
  ContractParseError,
  parseAddressSearchResultsDto,
  parseCategoriesDto,
  parseRegionsDto,
  type AddressSearchResponseDto,
  type CategoryDto,
  type RegionDto,
} from './dto';

export class CommonContractApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly code?: string,
  ) {
    super(message);
    this.name = 'CommonContractApiError';
  }
}

export interface CommonContractApi {
  listRegions(): Promise<RegionDto[]>;
  listCategories(): Promise<CategoryDto[]>;
  searchAddresses(query: AddressSearchQuery): Promise<AddressSearchResponseDto>;
}

export interface AddressSearchQuery {
  keyword: string;
  page?: number;
  pageSize?: number;
}

function readErrorCode(body: unknown): string | undefined {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return undefined;
  const error = (body as Record<string, unknown>).error;
  if (typeof error === 'string') return error;
  if (error && typeof error === 'object' && !Array.isArray(error)) {
    const code = (error as Record<string, unknown>).code;
    return typeof code === 'string' ? code : undefined;
  }
  return undefined;
}

async function requestList<T>(
  path: string,
  fetcher: typeof fetch,
  parser: (value: unknown) => T,
): Promise<T> {
  const response = await fetcher(path, {
    method: 'GET',
    headers: { Accept: 'application/json' },
    cache: 'no-store',
    credentials: 'omit',
  });
  let body: unknown;
  try {
    body = await response.json();
  } catch {
    throw new CommonContractApiError('Invalid JSON response', response.status || 502);
  }
  if (!response.ok) {
    throw new CommonContractApiError('Common API request failed', response.status, readErrorCode(body));
  }
  try {
    return parser(body);
  } catch (error) {
    if (error instanceof ContractParseError) {
      throw new CommonContractApiError(error.message, 502, 'invalid_response');
    }
    throw error;
  }
}

/**
 * Read-only client for confirmed same-origin consumer catalog routes.
 * Responses are parsed only from their approved named wrappers; malformed shapes fail closed.
 */
export function createCommonContractApi(fetcher: typeof fetch = globalThis.fetch): CommonContractApi {
  return {
    listRegions: () => requestList('/api/v1/regions', fetcher, parseRegionsDto),
    listCategories: () => requestList('/api/v1/categories', fetcher, parseCategoriesDto),
    searchAddresses(query: AddressSearchQuery) {
      const allowedKeys = new Set(['keyword', 'page', 'pageSize']);
      const keys = Object.keys(query);
      const keyword = typeof query.keyword === 'string' ? query.keyword.trim() : '';
      const page = query.page ?? 1;
      const pageSize = query.pageSize ?? 20;
      if (!keyword || keys.some((key) => !allowedKeys.has(key)) ||
          !Number.isSafeInteger(page) || page < 1 ||
          !Number.isSafeInteger(pageSize) || pageSize < 1 || pageSize > 100) {
        return Promise.reject(new CommonContractApiError('Invalid address search parameters', 400, 'invalid_query'));
      }
      const params = new URLSearchParams({ keyword, page: String(page), pageSize: String(pageSize) });
      return requestList(`/api/v1/addresses/search?${params.toString()}`, fetcher, parseAddressSearchResultsDto);
    },
  };
}

export const commonContractApi = createCommonContractApi();
