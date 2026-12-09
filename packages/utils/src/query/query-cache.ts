/**
 * TanStack Query 缓存策略配置（通用层）
 *
 * @description 只提供与业务无关的缓存基建：cacheTime 档位、QueryClient 默认
 * 配置、查询工具函数。业务 preset（userQueryConfig/roleQueryConfig 等）曾是
 * 约 90 行零引用死代码且把业务路由写死在 utils 层（routePreloadConfig 引用
 * 根本不存在的服务层函数），2026-09 治理时移除——业务侧直接展开 cacheTime
 * 档位即可：`...cacheTime.long`。
 */

import type { QueryClient } from '@tanstack/react-query';

// ============================================================================
// 缓存时间配置
// ============================================================================

/**
 * 缓存时间配置
 *
 * @description 定义不同数据类型的缓存时间
 */
export const cacheTime = {
  /** 短期缓存：1 分钟内数据会保持新鲜 */
  short: {
    staleTime: 60 * 1000, // 1 分钟
    gcTime: 5 * 60 * 1000, // 5 分钟垃圾回收
  },

  /** 中期缓存：5 分钟内数据会保持新鲜 */
  medium: {
    staleTime: 5 * 60 * 1000, // 5 分钟
    gcTime: 30 * 60 * 1000, // 30 分钟垃圾回收
  },

  /** 长期缓存：30 分钟内数据会保持新鲜 */
  long: {
    staleTime: 30 * 60 * 1000, // 30 分钟
    gcTime: 60 * 60 * 1000, // 1 小时垃圾回收
  },

  /** 超长缓存：1 小时内数据会保持新鲜 */
  extraLong: {
    staleTime: 60 * 60 * 1000, // 1 小时
    gcTime: 2 * 60 * 60 * 1000, // 2 小时垃圾回收
  },
} as const;

// ============================================================================
// QueryClient 默认配置
// ============================================================================

/**
 * QueryClient 默认配置
 *
 * @description 创建 QueryClient 时的默认配置（apps/console root-provider 在用，签名不能变）
 */
export const defaultQueryClientConfig = {
  defaultOptions: {
    queries: {
      // 数据在 5 分钟内保持新鲜（不会重新请求）
      staleTime: cacheTime.medium.staleTime,
      // 未使用的数据在 30 分钟后从内存中移除
      gcTime: cacheTime.medium.gcTime,
      // 窗口重新获得焦点时不重新请求数据
      refetchOnWindowFocus: false,
      // 组件重新挂载时不重新请求数据
      refetchOnMount: false,
      // 重试失败的请求 1 次
      retry: 1,
      // 请求失败后重试延迟
      retryDelay: (attemptIndex: number) => Math.min(1000 * 2 ** attemptIndex, 30000),
    },
    mutations: {
      // 变更失败后不自动重试
      retry: false,
      // 变更成功后立即重新获取相关查询
      onSettled: async () => {
        // 在 mutation 完成后，重新获取相关数据
        // 这个函数会在每个 mutation 的 onSettled 中被调用
      },
    },
  },
} as const;

// ============================================================================
// 工具函数
// ============================================================================

/**
 * 创建带缓存的查询钩子
 *
 * @example
 * ```typescript
 * // 在服务层使用
 * export const useUsers = (params?: UserQueryParams) => {
 *   return useQuery(createCachedQuery(['users', params], () => getUsers(params)));
 * };
 * ```
 */
export function createCachedQuery<TQueryFnData, TQueryKey extends Array<unknown>>(
  queryKey: TQueryKey,
  queryFn: () => Promise<TQueryFnData>,
  config: Partial<typeof cacheTime.medium> = {},
) {
  return {
    queryKey,
    queryFn,
    staleTime: config.staleTime ?? cacheTime.medium.staleTime,
    gcTime: config.gcTime ?? cacheTime.medium.gcTime,
  };
}

/**
 * 预加载多个查询
 *
 * @example
 * ```typescript
 * // 在路由 loader 中使用
 * loader: async ({ context: { queryClient } }) => {
 *   await preloadQueries(queryClient, [
 *     { queryKey: ['users'], queryFn: fetchUsers },
 *     { queryKey: ['roles'], queryFn: fetchRoles },
 *   ]);
 * }
 * ```
 */
export async function preloadQueries(
  queryClient: QueryClient,
  queries: Array<{
    queryKey: Array<unknown>;
    queryFn: () => Promise<unknown>;
    staleTime?: number;
  }>,
): Promise<void> {
  await Promise.all(
    queries.map(({ queryKey, queryFn, staleTime }) =>
      queryClient.ensureQueryData({
        queryKey,
        queryFn,
        staleTime: staleTime ?? cacheTime.medium.staleTime,
      }),
    ),
  );
}

/**
 * 清除所有查询缓存
 *
 * @example
 * ```typescript
 * // 用户登出时清除所有缓存
 * clearAllQueries(queryClient);
 * ```
 */
export function clearAllQueries(queryClient: QueryClient): void {
  queryClient.resetQueries();
}

/**
 * 清除特定查询缓存
 *
 * @example
 * ```typescript
 * // 用户数据更新后清除相关缓存
 * invalidateQueries(queryClient, ['users']);
 * ```
 */
export function invalidateQueries(queryClient: QueryClient, queryKey: Array<unknown>): void {
  queryClient.invalidateQueries({ queryKey });
}

// ============================================================================
// 类型定义
// ============================================================================

/**
 * 缓存时间类型
 */
export type CacheTimeConfig = typeof cacheTime;
