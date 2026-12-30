/**
 * 统一日志系统
 *
 * @description
 * 提供统一的日志接口，支持分级输出、远程上报、性能监控
 *
 * @features
 * - 分级日志（DEBUG, INFO, WARN, ERROR, FATAL）
 * - 多传输器支持（控制台、远程、本地存储）
 * - 日志缓冲和批量上报
 * - 性能日志
 * - 日志过滤和格式化
 *
 * @example
 * ```tsx
 * import { logger } from '@/platform/logger';
 *
 * // 基础日志
 * logger.info('用户登录', { userId: '123' });
 * logger.error('API 请求失败', new Error('Network error'));
 *
 * // 性能日志
 * logger.performance('数据加载', 1500, { threshold: 1000 });
 *
 * // 自定义日志来源
 * const dbLogger = logger.withSource('Database');
 * dbLogger.info('连接成功');
 * ```
 */

import { LogLevel, LogLevelColors, LogLevelNames } from './types';
import type {
  LogEntry,
  LogFilter,
  LogFormatter,
  LogStats,
  LogTransport,
  LoggerOptions,
  PerformanceLogEntry,
} from './types';

/**
 * 默认日志配置
 */
const DEFAULT_OPTIONS: LoggerOptions = {
  minLevel: LogLevel.INFO,
  enableConsole: true,
  enableRemote: false,
  includeStackTrace: true,
  enablePerformance: true,
  bufferSize: 50,
  flushInterval: 5000,
};

/**
 * 日志系统类
 */
export class Logger {
  private options: LoggerOptions;
  private transports: Array<LogTransport> = [];
  private filters: Array<LogFilter> = [];
  private formatters: Array<LogFormatter> = [];
  private buffer: Array<LogEntry> = [];
  private flushTimer?: ReturnType<typeof setInterval>;
  private stats: LogStats = {
    counts: {
      [LogLevel.DEBUG]: 0,
      [LogLevel.INFO]: 0,
      [LogLevel.WARN]: 0,
      [LogLevel.ERROR]: 0,
      [LogLevel.FATAL]: 0,
    },
    total: 0,
    bufferSize: 0,
    flushCount: 0,
    errorCount: 0,
  };

  constructor(options: LoggerOptions = {}) {
    this.options = { ...DEFAULT_OPTIONS, ...options };
    this.transports = options.transports || [];

    // 初始化默认传输器
    if (this.options.enableConsole) {
      this.addTransport(new ConsoleTransport());
    }

    // 启动批量上报定时器
    if (this.options.enableRemote && this.options.bufferSize) {
      this.startFlushTimer();
    }
  }

  /**
   * 记录日志
   */
  log(
    level: LogLevel,
    message: string,
    data?: Record<string, any>,
    error?: Error
  ): void {
    const entry: LogEntry = {
      level,
      message,
      timestamp: Date.now(),
      source: this.options.defaultSource,
      data,
      error,
      environment: ((import.meta as ImportMeta & { env?: { MODE?: string } }).env?.MODE ?? 'production') as any,
      url: typeof window !== 'undefined' ? window.location.href : '',
      userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : '',
    };

    // 应用过滤器
    if (!this.shouldLog(entry)) {
      return;
    }

    // 更新统计
    this.updateStats(entry);

    // 输出到传输器
    this.transports.forEach((transport) => {
      try {
        transport.log(entry);
      } catch (err) {
        console.error('[Logger] Transport error:', err);
      }
    });

    // 缓冲日志
    if (this.options.enableRemote) {
      this.buffer.push(entry);
      if (this.buffer.length >= (this.options.bufferSize || 50)) {
        this.flush();
      }
    }
  }

  /**
   * DEBUG 级别日志
   */
  debug(message: string, data?: Record<string, any>): void {
    this.log(LogLevel.DEBUG, message, data);
  }

  /**
   * INFO 级别日志
   */
  info(message: string, data?: Record<string, any>): void {
    this.log(LogLevel.INFO, message, data);
  }

  /**
   * WARN 级别日志
   */
  warn(message: string, data?: Record<string, any>): void {
    this.log(LogLevel.WARN, message, data);
  }

  /**
   * ERROR 级别日志
   */
  error(message: string, error?: Error | Record<string, any>): void {
    if (error instanceof Error) {
      this.log(LogLevel.ERROR, message, undefined, error);
    } else {
      this.log(LogLevel.ERROR, message, error);
    }
  }

  /**
   * FATAL 级别日志
   */
  fatal(message: string, error?: Error | Record<string, any>): void {
    if (error instanceof Error) {
      this.log(LogLevel.FATAL, message, undefined, error);
    } else {
      this.log(LogLevel.FATAL, message, error);
    }
  }

  /**
   * 性能日志
   */
  performance(
    operation: string,
    duration: number,
    metrics?: Record<string, number>
  ): void {
    if (!this.options.enablePerformance) {
      return;
    }

    const entry: PerformanceLogEntry = {
      type: 'performance',
      level: duration > (metrics?.threshold || 1000) ? LogLevel.WARN : LogLevel.INFO,
      message: `性能: ${operation}`,
      timestamp: Date.now(),
      operation,
      duration,
      metrics,
    };

    this.transports.forEach((transport) => {
      try {
        transport.log(entry);
      } catch (err) {
        console.error('[Logger] Transport error:', err);
      }
    });
  }

  /**
   * 创建带来源的子 Logger
   */
  withSource(source: string): Logger {
    const child = new Logger({
      ...this.options,
      defaultSource: source,
    });
    child.transports = this.transports;
    child.filters = this.filters;
    child.formatters = this.formatters;
    return child;
  }

  /**
   * 添加传输器
   */
  addTransport(transport: LogTransport): void {
    this.transports.push(transport);
  }

  /**
   * 移除传输器
   */
  removeTransport(name: string): void {
    this.transports = this.transports.filter((t) => t.name !== name);
  }

  /**
   * 添加过滤器
   */
  addFilter(filter: LogFilter): void {
    this.filters.push(filter);
  }

  /**
   * 添加格式化器
   */
  addFormatter(formatter: LogFormatter): void {
    this.formatters.push(formatter);
  }

  /**
   * 批量上报日志
   */
  async flush(): Promise<void> {
    if (this.buffer.length === 0) {
      return;
    }

    const entries = [...this.buffer];
    this.buffer = [];

    try {
      // 调用支持批量上报的传输器
      await Promise.all(
        this.transports
          .filter((t) => t.logBatch)
          .map(async (transport) => {
            try {
              await transport.logBatch!(entries);
            } catch (err) {
              this.stats.errorCount++;
              console.error('[Logger] Batch transport error:', err);
            }
          })
      );

      this.stats.flushCount++;
    } catch (err) {
      this.stats.errorCount++;
      console.error('[Logger] Flush error:', err);
      // 上报失败，重新放入缓冲区
      this.buffer.unshift(...entries);
    }
  }

  /**
   * 获取统计信息
   */
  getStats(): LogStats {
    return { ...this.stats };
  }

  /**
   * 重置统计信息
   */
  resetStats(): void {
    this.stats = {
      counts: {
        [LogLevel.DEBUG]: 0,
        [LogLevel.INFO]: 0,
        [LogLevel.WARN]: 0,
        [LogLevel.ERROR]: 0,
        [LogLevel.FATAL]: 0,
      },
      total: 0,
      bufferSize: this.buffer.length,
      flushCount: 0,
      errorCount: 0,
    };
  }

  /**
   * 销毁日志系统
   */
  async dispose(): Promise<void> {
    // 清空缓冲区
    await this.flush();

    // 清除定时器
    if (this.flushTimer) {
      clearInterval(this.flushTimer);
    }

    // 调用传输器的清理方法
    await Promise.all(
      this.transports
        .filter((t) => t.dispose)
        .map((transport) => transport.dispose!())
    );

    this.transports = [];
    this.filters = [];
    this.formatters = [];
  }

  /**
   * 判断是否应该输出日志
   */
  private shouldLog(entry: LogEntry): boolean {
    // 检查最小级别
    if (entry.level < (this.options.minLevel || LogLevel.INFO)) {
      return false;
    }

    // 应用过滤器
    return this.filters.every((filter) => filter(entry));
  }

  /**
   * 更新统计信息
   */
  private updateStats(entry: LogEntry): void {
    this.stats.counts[entry.level]++;
    this.stats.total++;
    this.stats.lastLogTime = entry.timestamp;
    this.stats.bufferSize = this.buffer.length;
  }

  /**
   * 启动批量上报定时器
   */
  private startFlushTimer(): void {
    this.flushTimer = setInterval(() => {
      this.flush();
    }, this.options.flushInterval);
  }
}

/**
 * 控制台传输器
 */
class ConsoleTransport implements LogTransport {
  name = 'console';

  log(entry: LogEntry): void {
    const levelName = LogLevelNames[entry.level];
    const color = LogLevelColors[entry.level];
    const timestamp = new Date(entry.timestamp).toISOString();
    const prefix = `[${timestamp}] [${levelName}]`;

    const style = `color: ${color}; font-weight: bold`;

    if (entry.error) {
      console.error(
        `%c${prefix}`,
        style,
        entry.message,
        entry.error,
        entry.data || ''
      );
    } else if (entry.data) {
      console.log(
        `%c${prefix}`,
        style,
        entry.message,
        entry.data
      );
    } else {
      console.log(
        `%c${prefix}`,
        style,
        entry.message
      );
    }

    // 输出堆栈信息
    if (entry.error?.stack) {
      console.error(entry.error.stack);
    }
  }
}

/**
 * 远程日志传输器
 */
export class RemoteTransport implements LogTransport {
  name = 'remote';

  constructor(
    private url: string,
    private options: {
      headers?: Record<string, string>;
      batchSize?: number;
    } = {}
  ) {}

  async log(entry: LogEntry): Promise<void> {
    if (!this.url) {
      return;
    }

    try {
      await fetch(this.url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...this.options.headers,
        },
        body: JSON.stringify(entry),
      });
    } catch (err) {
      console.error('[RemoteTransport] Send error:', err);
    }
  }

  async logBatch(entries: Array<LogEntry>): Promise<void> {
    if (!this.url || entries.length === 0) {
      return;
    }

    try {
      await fetch(this.url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...this.options.headers,
        },
        body: JSON.stringify({ logs: entries }),
      });
    } catch (err) {
      console.error('[RemoteTransport] Batch send error:', err);
    }
  }
}

/**
 * 本地存储传输器
 */
export class LocalStorageTransport implements LogTransport {
  name = 'localStorage';
  private key = 'logs';
  private maxSize = 1000;

  log(entry: LogEntry): void {
    try {
      const logs = this.getLogs();
      logs.push(entry);

      // 限制最大数量
      if (logs.length > this.maxSize) {
        logs.splice(0, logs.length - this.maxSize);
      }

      localStorage.setItem(this.key, JSON.stringify(logs));
    } catch (err) {
      console.error('[LocalStorageTransport] Save error:', err);
    }
  }

  getLogs(): Array<LogEntry> {
    try {
      const data = localStorage.getItem(this.key);
      return data ? JSON.parse(data) : [];
    } catch {
      return [];
    }
  }

  clear(): void {
    localStorage.removeItem(this.key);
  }

  dispose(): void {
    this.clear();
  }
}

/**
 * 全局 Logger 实例
 */
export const logger = new Logger();

/**
 * 创建 Logger 实例
 *
 * @param options - 日志配置
 * @returns Logger 实例
 */
export function createLogger(options?: LoggerOptions): Logger {
  return new Logger(options);
}

export function createCategoryLogger(source: string): Logger {
  return logger.withSource(source);
}

export default logger;
