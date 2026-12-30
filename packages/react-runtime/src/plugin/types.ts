/**
 * 插件系统类型定义
 *
 * @description
 * 定义插件系统的核心类型和接口
 *
 * @features
 * - 插件生命周期钩子
 * - 插件元数据
 * - 插件上下文
 * - 插件通信接口
 */

/**
 * 插件元数据
 */
export interface PluginMetadata {
  /**
   * 插件唯一标识
   */
  id: string;

  /**
   * 插件名称
   */
  name: string;

  /**
   * 插件版本
   */
  version: string;

  /**
   * 插件描述
   */
  description?: string;

  /**
   * 插件作者
   */
  author?: string;

  /**
   * 插件图标
   */
  icon?: string;

  /**
   * 插件首页
   */
  homepage?: string;

  /**
   * 最低应用版本要求
   */
  minAppVersion?: string;

  /**
   * 最高应用版本要求
   */
  maxAppVersion?: string;

  /**
   * 依赖的其他插件
   */
  dependencies?: Array<string>;

  /**
   * 插件关键字（用于搜索）
   */
  keywords?: Array<string>;

  /**
   * 插件分类
   */
  category?: string;

  /**
   * 是否启用
   */
  enabled?: boolean;
}

/**
 * 插件状态
 */
export enum PluginStatus {
  /**
   * 未加载
   */
  UNLOADED = 'unloaded',

  /**
   * 加载中
   */
  LOADING = 'loading',

  /**
   * 已加载
   */
  LOADED = 'loaded',

  /**
   * 激活中
   */
  ACTIVATING = 'activating',

  /**
   * 已激活
   */
  ACTIVE = 'active',

  /**
   * 停用中
   */
  DEACTIVATING = 'deactivating',

  /**
   * 已停用
   */
  INACTIVE = 'inactive',

  /**
   * 错误
   */
  ERROR = 'error',
}

/**
 * 插件上下文
 */
export interface PluginContext {
  /**
   * 插件元数据
   */
  metadata: PluginMetadata;

  /**
   * 插件状态
   */
  status: PluginStatus;

  /**
   * 插件配置
   */
  config: Record<string, any>;

  /**
   * 全局状态
   */
  state: Map<string, any>;

  /**
   * 事件总线
   */
  eventBus: EventBus;

  /**
   * 注册命令
   */
  registerCommand: (id: string, handler: CommandHandler) => void;

  /**
   * 执行命令
   */
  executeCommand: (id: string, ...args: Array<any>) => Promise<any>;

  /**
   * 注销命令
   */
  unregisterCommand: (id: string) => void;

  /**
   * 存储数据
   */
  storage: PluginStorage;

  /**
   * 日志记录器
   */
  logger: {
    info: (message: string, data?: any) => void;
    warn: (message: string, data?: any) => void;
    error: (message: string, error?: Error) => void;
  };
}

/**
 * 插件生命周期钩子
 */
export interface PluginLifecycle {
  /**
   * 插件加载时调用
   */
  onLoad?: (context: PluginContext) => void | Promise<void>;

  /**
   * 插件激活时调用
   */
  onActivate?: (context: PluginContext) => void | Promise<void>;

  /**
   * 插件停用时调用
   */
  onDeactivate?: (context: PluginContext) => void | Promise<void>;

  /**
   * 插件卸载时调用
   */
  onUnload?: (context: PluginContext) => void | Promise<void>;

  /**
   * 配置更新时调用
   */
  onConfigChange?: (context: PluginContext, newConfig: Record<string, any>) => void | Promise<void>;
}

/**
 * 插件定义
 */
export interface Plugin extends PluginLifecycle, PluginMetadata {
  /**
   * 插件初始化
   *
   * @param context - 插件上下文
   */
  setup?: (context: PluginContext) => void | Promise<void>;
}

/**
 * 命令处理器
 */
export type CommandHandler = (...args: Array<any>) => any | Promise<any>;

/**
 * 命令定义
 */
export interface Command {
  /**
   * 命令 ID
   */
  id: string;

  /**
   * 命令标题
   */
  title: string;

  /**
   * 命令描述
   */
  description?: string;

  /**
   * 命令处理器
   */
  handler: CommandHandler;

  /**
   * 所属插件
   */
  pluginId: string;
}

/**
 * 事件总线
 */
export interface EventBus {
  /**
   * 监听事件
   */
  on: (event: string, handler: (...args: Array<any>) => void) => void;

  /**
   * 监听事件（只执行一次）
   */
  once: (event: string, handler: (...args: Array<any>) => void) => void;

  /**
   * 移除事件监听
   */
  off: (event: string, handler?: (...args: Array<any>) => void) => void;

  /**
   * 触发事件
   */
  emit: (event: string, ...args: Array<any>) => void;

  /**
   * 清空所有事件监听
   */
  clear: () => void;
}

/**
 * 插件存储接口
 */
export interface PluginStorage {
  /**
   * 获取数据
   */
  get: <T = any>(key: string) => T | undefined;

  /**
   * 设置数据
   */
  set: (key: string, value: any) => void;

  /**
   * 删除数据
   */
  delete: (key: string) => void;

  /**
   * 清空所有数据
   */
  clear: () => void;

  /**
   * 获取所有键
   */
  keys: () => Array<string>;

  /**
   * 检查键是否存在
   */
  has: (key: string) => boolean;
}

/**
 * 插件管理器配置
 */
export interface PluginManagerOptions {
  /**
   * 插件存储键前缀
   */
  storagePrefix?: string;

  /**
   * 是否启用插件缓存
   */
  enableCache?: boolean;

  /**
   * 插件加载超时时间（毫秒）
   */
  loadTimeout?: number;
}

/**
 * 插件信息
 */
export interface PluginInfo {
  /**
   * 插件元数据
   */
  metadata: PluginMetadata;

  /**
   * 插件状态
   */
  status: PluginStatus;

  /**
   * 插件实例
   */
  instance?: Plugin;

  /**
   * 错误信息
   */
  error?: Error;

  /**
   * 加载时间
   */
  loadTime?: number;

  /**
   * 激活时间
   */
  activeTime?: number;
}
