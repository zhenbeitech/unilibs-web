import { logger } from '../logger/index';

export type WebVitalsPort = Record<'onCLS' | 'onFCP' | 'onINP' | 'onLCP' | 'onTTFB', (listen: (metric: Metric) => void) => void>;

export interface Metric {
  name: string;
  value: number;
  rating: 'good' | 'needs-improvement' | 'poor';
}

/**
 * 报告 Web Vitals 性能指标
 * @param onPerfEntry 性能指标回调函数
 */
export function reportWebVitals({ onCLS, onFCP, onINP, onLCP, onTTFB }: WebVitalsPort, onPerfEntry?: (metric: Metric) => void) {
  if (onPerfEntry && onPerfEntry instanceof Function) {
    onCLS(onPerfEntry);
    onINP(onPerfEntry);
    onFCP(onPerfEntry);
    onLCP(onPerfEntry);
    onTTFB(onPerfEntry);
  }
}

/**
 * 初始化本地 Web Vitals 监控
 * 在开发环境下输出性能指标到控制台
 */
export function initWebVitals(port: WebVitalsPort) {
  // 仅在开发环境下启用
  if ((import.meta as ImportMeta & { env?: { DEV?: boolean } }).env?.DEV) {
    reportWebVitals(port, (metric) => {
      const { name, value, rating } = metric;

      const ratingEmoji = rating === 'good' ? '✅' : rating === 'needs-improvement' ? '⚠️' : '❌';

      logger.debug(`[WebVitals] ${name}`, {
        value: `${value.toFixed(2)}ms`,
        rating: ratingEmoji,
      });
    });
  }
}

/**
 * Web Vitals 指标说明
 *
 * - CLS (Cumulative Layout Shift): 布局偏移分数，0-1，越小越好
 * - INP (Interaction to Next Paint): 交互到下次绘制的延迟，越小越好（替代 FID）
 * - FCP (First Contentful Paint): 首次内容绘制，越小越好
 * - LCP (Largest Contentful Paint): 最大内容绘制，越小越好
 * - TTFB (Time to First Byte): 首字节时间，越小越好
 *
 * 评分标准：
 * - good: 性能良好
 * - needs-improvement: 需要改进
 * - poor: 性能较差
 */
