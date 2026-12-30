import Taro from 'virtual:taro/api';
import { ApiError } from '@zhenbei/unilibs-http';
import { toQueryString } from '@zhenbei/unilibs-base';
import type { ApiRequestConfig, HttpAdapter, HttpAdapterOptions, RequestHookContext, ResponseHookContext } from '@zhenbei/unilibs-http';

/**
 * TaroHttpAdapter — 基于 Taro.request 的 HttpAdapter 实现（契约见 @zhenbei/unilibs-http/request）
 *
 * 与 api-client 的 FetchHttpAdapter 保持同一 hook 语义（beforeRequest 注入头、
 * afterResponse 可回 _retryWithToken 触发单次重试、非 2xx 抛 ApiError），
 * 差异点：query 用 utils 的纯 JS toQueryString（weapp 无 URLSearchParams）；
 * responseType 的 blob/response 不支持（weapp 无 Blob）。
 */

function parseResponseBody(raw: unknown): unknown {
  if (typeof raw !== 'string') {
    return raw;
  }
  if (!raw.trim()) {
    return undefined;
  }
  try {
    return JSON.parse(raw);
  } catch {
    return raw;
  }
}

function normalizeHeaders(header: Record<string, unknown> | undefined): Record<string, string> {
  const headers: Record<string, string> = {};
  Object.entries(header ?? {}).forEach(([key, value]) => {
    headers[key.toLowerCase()] = String(value);
  });
  return headers;
}

interface TaroRequestResult {
  statusCode: number;
  data: unknown;
  header?: Record<string, unknown>;
}

export class TaroHttpAdapter implements HttpAdapter {
  // 显式字段而非参数属性：erasableSyntaxOnly 消费方禁用 public x 语法，API 面不变
  private readonly options: HttpAdapterOptions;

  constructor(options: HttpAdapterOptions) {
    this.options = options;
  }

  async get<T = unknown>(endpoint: string, params?: object, config?: Omit<ApiRequestConfig, 'method' | 'params'>): Promise<T> {
    return this.request<T>(endpoint, { ...config, method: 'GET', params });
  }

  async post<T = unknown>(endpoint: string, data?: unknown, config?: Omit<ApiRequestConfig, 'method' | 'data'>): Promise<T> {
    return this.request<T>(endpoint, { ...config, method: 'POST', data });
  }

  async put<T = unknown>(endpoint: string, data?: unknown, config?: Omit<ApiRequestConfig, 'method' | 'data'>): Promise<T> {
    return this.request<T>(endpoint, { ...config, method: 'PUT', data });
  }

  async patch<T = unknown>(endpoint: string, data?: unknown, config?: Omit<ApiRequestConfig, 'method' | 'data'>): Promise<T> {
    return this.request<T>(endpoint, { ...config, method: 'PATCH', data });
  }

  async delete<T = unknown>(endpoint: string, config?: Omit<ApiRequestConfig, 'method'>): Promise<T> {
    return this.request<T>(endpoint, { ...config, method: 'DELETE' });
  }

  async request<T = unknown>(endpoint: string, config: ApiRequestConfig = {}): Promise<T> {
    const { result, finalConfig } = await this.sendWithRetry(endpoint, config);
    return this.readResponse<T>(result, finalConfig);
  } /** 与 FetchHttpAdapter 同语义：401 交 afterResponse hook，回 _retryWithToken 则重试一次 */
  private async sendWithRetry(endpoint: string, config: ApiRequestConfig): Promise<{ result: TaroRequestResult; finalConfig: ApiRequestConfig }> {
    let result = await this.sendOnce(endpoint, config);

    if (result.statusCode !== 401) {
      return { result, finalConfig: config };
    }

    const afterCtx: ResponseHookContext = {
      status: result.statusCode,
      headers: normalizeHeaders(result.header),
      data: parseResponseBody(result.data),
    };
    const hookResult = await this.options.hooks?.afterResponse?.(afterCtx);

    if (hookResult?.['_retryWithToken']) {
      const retryConfig: ApiRequestConfig = {
        ...config,
        headers: { ...config.headers, Authorization: `Bearer ${hookResult['_retryWithToken']}` },
      };
      result = await this.sendOnce(endpoint, retryConfig);
      return { result, finalConfig: retryConfig };
    }

    return { result, finalConfig: config };
  }

  private async sendOnce(endpoint: string, config: ApiRequestConfig): Promise<TaroRequestResult> {
    const method = config.method ?? 'GET';
    let url = `${this.options.baseUrl}${endpoint}`;

    if (config.params && Object.keys(config.params).length > 0) {
      const params = this.options.transformParams?.(config.params) ?? config.params;
      const queryString = toQueryString(params);
      if (queryString) {
        url += `?${queryString}`;
      }
    }

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...config.headers,
    };

    const requestData = config.skipTransform
      ? config.data
      : (config.transformRequest?.(config.data) ?? this.options.transformRequest?.(config.data) ?? config.data);

    const beforeCtx: RequestHookContext = { url, method, headers, data: requestData };
    const hookedCtx = this.options.hooks?.beforeRequest?.(beforeCtx) ?? beforeCtx;

    const res = await Taro.request<TaroRequestResult>({
      url: hookedCtx.url,
      method: hookedCtx.method as 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH',
      data: hookedCtx.data === undefined ? undefined : hookedCtx.data,
      header: hookedCtx.headers,
      timeout: this.options.timeout ?? 15_000,
    });
    return res;
  }

  private readResponse<T>(result: TaroRequestResult, config: ApiRequestConfig): T {
    if (result.statusCode < 200 || result.statusCode >= 300) {
      throw new ApiError(result.statusCode, parseResponseBody(result.data));
    }

    if (result.statusCode === 204) {
      return undefined as T;
    }

    const raw = parseResponseBody(result.data);

    if (config.responseType === 'text') {
      return raw as T;
    }
    if (config.responseType === 'blob' || config.responseType === 'response') {
      throw new Error('TaroHttpAdapter: responseType "blob"/"response" 在小程序端不支持');
    }

    if (config.skipTransformResponse) {
      return raw as T;
    }

    return config.transformResponse?.<T>(raw) ?? this.options.transformResponse?.<T>(raw) ?? (raw as T);
  }
}
