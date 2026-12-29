/**
 * 数据获取标准的运行时实现（消费 @zhenbei/unilibs-dvml-schema/data 契约）：
 * - `toDvmlDataError`：把任意异常/平台原始失败映射为标准错误码（兜底路径）；
 * - `useDvmlData`：标准生命周期状态机（loading→success|empty|error + retry +
 *   卸载取消），数据绑定组件只消费 DvmlDataSnapshot，不自管请求状态。
 */
import { useCallback, useEffect, useState } from 'react';

import type { DvmlDataError, DvmlDataSnapshot, DvmlDataSourceResolver, DvmlDataStatus, DvmlFeedItem, PageDataSource } from '@zhenbei/unilibs-dvml-schema';

/** 异常 → 标准错误（平台已返回失败值时不经过这里；这是最后一道兜底） */
export function toDvmlDataError(cause: unknown): DvmlDataError {
  if (cause && typeof cause === 'object' && 'code' in cause) {
    const code = (cause as { code?: unknown }).code;
    if (typeof code === 'string') {
      return {
        code: code as DvmlDataError['code'],
        message: (cause as { message?: string }).message,
      };
    }
  }
  const message = cause instanceof Error ? cause.message : String(cause);
  const lower = message.toLowerCase();
  if (lower.includes('timeout') || lower.includes('超时')) {
    return { code: 'TIMEOUT', message };
  }
  if (lower.includes('abort')) {
    return { code: 'ABORTED', message };
  }
  return { code: 'NETWORK_ERROR', message };
}

/** 标准生命周期状态机：组件传数据源定义 + 标准解析通道，拿快照渲染 */
export function useDvmlData(definition: PageDataSource | undefined, resolve: DvmlDataSourceResolver | undefined): DvmlDataSnapshot<Array<DvmlFeedItem>> {
  const [status, setStatus] = useState<DvmlDataStatus>('loading');
  const [data, setData] = useState<Array<DvmlFeedItem> | null>(null);
  const [error, setError] = useState<DvmlDataError | null>(null);
  const [attempt, setAttempt] = useState(0);
  const retry = useCallback(() => setAttempt((count) => count + 1), []);

  useEffect(() => {
    if (!definition || !resolve) {
      // 无绑定或运行时未提供解析通道：按空态降级，不阻塞页面其余部分
      setStatus('empty');
      setData([]);
      setError(null);
      return;
    }
    let cancelled = false;
    setStatus('loading');
    setData(null);
    setError(null);
    resolve(definition)
      .then((result) => {
        if (cancelled) {
          return;
        }
        if (result.ok) {
          setStatus(result.data.length > 0 ? 'success' : 'empty');
          setData(result.data);
          setError(null);
        } else {
          setStatus('error');
          setData([]);
          setError(result.error);
        }
      })
      .catch((cause: unknown) => {
        if (cancelled) {
          return;
        }
        // 兜底：平台实现按标准应返回失败值，异常路径仍统一映射
        setStatus('error');
        setData([]);
        setError(toDvmlDataError(cause));
      });
    return () => {
      cancelled = true;
    };
  }, [definition, resolve, attempt]);

  return { status, data, error, retry };
}
