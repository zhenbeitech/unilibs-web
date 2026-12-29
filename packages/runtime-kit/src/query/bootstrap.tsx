/**
 * QueryClient 引导骨架工厂（各宿主 root-provider 逐字同构上移）
 *
 * 三仓共同面全在此：全局单例 + @zhenbei/unilibs-utils defaultQueryClientConfig +
 * QueryCache/MutationCache 错误处理 + registerQueryClient/registerRouteAccessPort
 * 接线 + getContext/Provider（骨消费面原样保留）。
 * 产品差异收敛为单一 accessPort（RouteAccessPort：token 判定、会话缓存 key、
 * 缓存未命中时的用户解析——部分宿主请求 /me 聚合端点，部分本地恢复）。
 *
 * 宿主 apps/console 的 integrations/tanstack-query/root-provider.tsx 收缩为
 * 本工厂的一次绑定：
 *
 * ```tsx
 * export const { getGlobalQueryClient, getContext, Provider } = createQueryClientBootstrap({
 *   accessPort: {
 *     hasAccessToken,                              // 宿主 token 存储
 *     userQueryKey: ['user-session'],              // 某些宿主为 ['user-resources']
 *     resolveCurrentUser: () => { …宿主语义… },
 *   },
 * });
 * ```
 */

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { defaultQueryClientConfig } from '@zhenbei/unilibs-utils';
import type { ReactNode } from 'react';
import { registerQueryClient, registerRouteAccessPort } from '../access/route-access';
import type { RouteAccessPort } from '../access/route-access';
import { createMutationCacheErrorHandler, createQueryCacheErrorHandler } from './error-handler';
import type { ErrorHandlerConfig } from './error-handler';

// ============================================================================
// 工厂注入面
// ============================================================================

export interface QueryClientBootstrapOptions {
  /**
   * 路由访问端口（宿主差异正本）：token 判定、会话缓存 key、缓存未命中时的
   * 用户解析。首次创建 QueryClient 时经 registerRouteAccessPort 注册到
   * route-access（beforeLoad 读缓存 → 缓存未命中经端口解析用户）。
   * 不提供则跳过注册，route-access 按未登录降级。
   */
  accessPort?: RouteAccessPort;

  /**
   * MutationCache 错误提示配置；缺省取三仓共同行为
   * （showError:true / useModal:false / duration:5 / autoRedirect:true）。
   */
  mutationErrorConfig?: ErrorHandlerConfig;
}

/** 工厂返回面：与三仓骨消费面（root-provider.tsx 的导出）同构，宿主原样重导出即可 */
export interface QueryClientBootstrap {
  /** 全局 queryClient 单例（非组件环境如 beforeLoad 访问缓存用；懒创建，首次调用时完成 access 端口接线） */
  getGlobalQueryClient(): QueryClient;
  /** 路由 context（宿主 router.tsx 的 createRoot context 装配用） */
  getContext(): { queryClient: QueryClient };
  /** 根 Provider（宿主 router.tsx 的 createRoot provider 装配用，children + 显式 queryClient） */
  Provider(props: { children: ReactNode; queryClient: QueryClient }): ReactNode;
}

/** 家族共同的 mutation 错误提示缺省（各宿主 root-provider 逐字一致） */
const COMMON_MUTATION_ERROR_CONFIG: ErrorHandlerConfig = {
  showError: true,
  useModal: false,
  duration: 5,
  autoRedirect: true,
};

// ============================================================================
// 工厂
// ============================================================================

export function createQueryClientBootstrap(options: QueryClientBootstrapOptions = {}): QueryClientBootstrap {
  // 全局 queryClient 单例，用于在非组件环境（如 beforeLoad）中访问缓存
  let globalQueryClient: QueryClient | null = null;

  function getGlobalQueryClient(): QueryClient {
    if (!globalQueryClient) {
      globalQueryClient = new QueryClient({
        ...defaultQueryClientConfig,
        queryCache: createQueryCacheErrorHandler(),
        mutationCache: createMutationCacheErrorHandler(options.mutationErrorConfig ?? COMMON_MUTATION_ERROR_CONFIG),
      });
      // 注入到 runtime-kit 的 route-access：beforeLoad 读缓存 + 缓存未命中时的
      // 用户解析（宿主语义经 accessPort 注入）
      registerQueryClient(globalQueryClient);
      if (options.accessPort) {
        registerRouteAccessPort(options.accessPort);
      }
    }
    return globalQueryClient;
  }

  function getContext() {
    const queryClient = getGlobalQueryClient();
    return {
      queryClient,
    };
  }

  function Provider({ children, queryClient }: { children: ReactNode; queryClient: QueryClient }) {
    return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
  }

  return { getGlobalQueryClient, getContext, Provider };
}
