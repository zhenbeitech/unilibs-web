// @zhenbei/unilibs-utils/request - HTTP 工具（瘦身后）

export { ApiError, type ApiErrorPayload } from './errors';
export { unwrap, defaultTransformResponse } from './normalizers';
export { buildRequestHeaders, type TenantContextSnapshot } from './context-headers';

// HttpAdapter 契约（任何 HTTP 库均可实现此接口）
export type {
  HttpAdapter,
  HttpAdapterHooks,
  HttpAdapterOptions,
  ApiRequestConfig,
  RequestHookContext,
  ResponseHookContext,
} from './http-adapter';

// 重导出 transformers（snake/camel 转换，在根目录）
export { transformRequest, transformResponse, toCamelCase, toSnakeCase, toQueryString, parseQueryString } from '../transformers';