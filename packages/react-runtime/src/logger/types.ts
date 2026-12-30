/**
 * 日志系统类型定义
 *
 * @description
 * 定义日志系统的核心类型和接口
 *
 * @features
 * - 日志级别定义
 * - 日志条目结构
 * - 日志配置选项
 * - 日志传输器接口
 */

/**
 * 日志级别
 */
export enum LogLevel {
  /**
   * 调试级别
   */
  DEBUG = 0,

  /**
   * 信息级别
   */
  INFO = 1,

  /**
   * 警告级别
   */
  WARN = 2,

  /**
   * 错误级别
   */
  ERROR = 3,

  /**
   * 致命错误级别
   */
  FATAL = 4,
}

/**
 * 日志级别名称映射
 */
export const LogLevelNames: Record<LogLevel, string> = {
  [LogLevel.DEBUG]: 'DEBUG',
  [LogLevel.INFO]: 'INFO',
  [LogLevel.WARN]: 'WARN',
  [LogLevel.ERROR]: 'ERROR',
  [LogLevel.FATAL]: 'FATAL',
};

/**
 * 日志级别颜色映射（用于控制台输出）
 */
export const LogLevelColors: Record<LogLevel, string> = {
  [LogLevel.DEBUG]: '#999',
  [LogLevel.INFO]: '#1890ff',
  [LogLevel.WARN]: '#faad14',
  [LogLevel.ERROR]: '#ff4d4f',
  [LogLevel.FATAL]: '#ff0000',
};

/**
 * 日志条目
 */
export interface LogEntry {
  /**
   * 日志级别
   */
  level: LogLevel;

  /**
   * 日志消息
   */
  message: string;

  /**
   * 时间戳
   */
  timestamp: number;

  /**
   * 日志来源（模块名）
   */
  source?: string;

  /**
   * 额外数据
   */
  data?: Record<string, any>;

  /**
   * 错误对象
   */
  error?: Error;

  /**
   * 用户 ID
   */
  userId?: string;

  /**
   * 会话 ID
   */
  sessionId?: string;

  /**
   * 请求 ID
   */
  requestId?: string;

  /**
   * 环境
   */
  environment?: 'development' | 'production' | 'test';

  /**
   * 用户代理
   */
  userAgent?: string;

  /**
   * 页面 URL
   */
  url?: string;

  /**
   * 自定义标签
   */
  tags?: Array<string>;
}

/**
 * 日志配置选项
 */
export interface LoggerOptions {
  /**
   * 最小日志级别（低于此级别的日志不会输出）
   */
  minLevel?: LogLevel;

  /**
   * 是否启用控制台输出
   */
  enableConsole?: boolean;

  /**
   * 是否启用远程日志上报
   */
  enableRemote?: boolean;

  /**
   * 远程日志上报地址
   */
  remoteUrl?: string;

  /**
   * 日志传输器
   */
  transports?: Array<LogTransport>;

  /**
   * 默认日志来源
   */
  defaultSource?: string;

  /**
   * 是否包含堆栈信息
   */
  includeStackTrace?: boolean;

  /**
   * 是否启用性能日志
   */
  enablePerformance?: boolean;

  /**
   * 日志缓冲区大小（达到此数量后批量上报）
   */
  bufferSize?: number;

  /**
   * 批量上报间隔（毫秒）
   */
  flushInterval?: number;
}

/**
 * 日志传输器接口
 */
export interface LogTransport {
  /**
   * 传输器名称
   */
  name: string;

  /**
   * 日志传输方法
   *
   * @param entry - 日志条目
   */
  log: (entry: LogEntry) => void | Promise<void>;

  /**
   * 批量日志传输方法
   *
   * @param entries - 日志条目数组
   */
  logBatch?: (entries: Array<LogEntry>) => void | Promise<void>;

  /**
   * 清理资源
   */
  dispose?: () => void | Promise<void>;
}

/**
 * 日志过滤器
 *
 * @param entry - 日志条目
 * @returns 是否输出此日志
 */
export type LogFilter = (entry: LogEntry) => boolean;

/**
 * 日志格式化器
 *
 * @param entry - 日志条目
 * @returns 格式化后的日志字符串
 */
export type LogFormatter = (entry: LogEntry) => string;

/**
 * 日志统计信息
 */
export interface LogStats {
  /**
   * 各级别日志数量
   */
  counts: Record<LogLevel, number>;

  /**
   * 总日志数量
   */
  total: number;

  /**
   * 最后一次日志时间
   */
  lastLogTime?: number;

  /**
   * 缓冲区大小
   */
  bufferSize: number;

  /**
   * 已上报次数
   */
  flushCount: number;

  /**
   * 上报失败次数
   */
  errorCount: number;
}

/**
 * 性能日志条目
 */
export interface PerformanceLogEntry extends LogEntry {
  /**
   * 性能日志类型标记
   */
  type: 'performance';

  /**
   * 操作名称
   */
  operation: string;

  /**
   * 持续时间（毫秒）
   */
  duration: number;

  /**
   * 性能指标
   */
  metrics?: Record<string, number>;

  /**
   * 性能阈值（超过此值会记录警告）
   */
  threshold?: number;
}
