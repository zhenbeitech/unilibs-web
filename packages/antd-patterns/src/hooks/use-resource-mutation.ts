/**
 * 资源变更 mutation 样板收敛：成功提示 + 失败提示 + 失效查询。
 * 列表页的标准写法：const del = useResourceMutation(deleteX, { success: '已删除', invalidate: [['enterprise','content','pages']] })
 *
 * 失败提示可配置（2026-10-07「所有 console 一致」批吸收宿主同款形态）：默认本地
 * toast；全局 MutationCache 统一兜底提示的宿主传 `errorFeedback: false`
 * 避免双 toast，需要局部定制的宿主传函数接管。
 */

import { App } from 'antd';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { QueryKey } from '@tanstack/react-query';

export interface ResourceMutationOptions<TData, TVars> {
  mutationFn: (variables: TVars) => Promise<TData>;
  /** 成功提示（静态文案或按结果生成，返回 undefined/空则不提示）；缺省不提示 */
  success?: string | ((data: TData, variables: TVars) => string | undefined | void);
  /** 成功后失效的查询 key 前缀（可多个） */
  invalidate?: Array<QueryKey>;
  /** 成功后回调（跳编辑器/关弹窗/清选择等；先于 onSettled） */
  onSuccess?: (data: TData, variables: TVars) => void;
  /**
   * 失败提示：缺省本地 toast（Error.message，兜底「操作失败」）；false 关闭本地提示
   * ——全局 MutationCache 统一兜底的宿主用（避免双 toast）；传函数则接管提示。
   */
  errorFeedback?: false | ((error: Error) => string | undefined | void);
  /** 失败观察回调（局部定制错误处理；与本地提示并存，不互相替代） */
  onError?: (error: Error, variables: TVars) => void;
}

export function useResourceMutation<TData = unknown, TVars = void>(
  options: ResourceMutationOptions<TData, TVars>,
) {
  const { message } = App.useApp();
  const queryClient = useQueryClient();

  return useMutation<TData, Error, TVars>({
    mutationFn: options.mutationFn,
    onSuccess: (data, variables) => {
      const text = typeof options.success === 'function' ? options.success(data, variables) : options.success;
      if (text) message.success(text);
      for (const key of options.invalidate ?? []) {
        void queryClient.invalidateQueries({ queryKey: key });
      }
      options.onSuccess?.(data, variables);
    },
    onError: (error, variables) => {
      options.onError?.(error, variables);
      if (options.errorFeedback === false) return;
      const text =
        typeof options.errorFeedback === 'function'
          ? options.errorFeedback(error)
          : error instanceof Error
            ? error.message
            : '操作失败';
      if (text) message.error(text);
    },
  });
}
