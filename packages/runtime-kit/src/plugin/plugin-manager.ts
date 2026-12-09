/**
 * 插件管理器
 *
 * @description
 * 管理插件的生命周期、注册、激活、停用和通信
 *
 * @features
 * - 插件注册和加载
 * - 插件生命周期管理
 * - 插件间通信（事件总线）
 * - 命令系统
 * - 插件存储
 *
 * @example
 * ```tsx
 * import { pluginManager } from '@/platform/plugin';
 *
 * // 注册插件
 * pluginManager.register({
 *   id: 'my-plugin',
 *   name: 'My Plugin',
 *   version: '1.0.0',
 *   setup: (context) => {
 *     context.logger.info('Plugin loaded');
 *   },
 *   onActivate: (context) => {
 *     context.logger.info('Plugin activated');
 *   },
 * });
 *
 * // 激活插件
 * await pluginManager.activate('my-plugin');
 *
 * // 发送事件
 * pluginManager.emit('plugin:event', { data: 'value' });
 * ```
 */

import { logger } from '../logger/index';
import { PluginStatus as Status } from './types';
import type { Command, CommandHandler, EventBus, Plugin, PluginContext, PluginInfo, PluginManagerOptions, PluginStorage } from './types';

/**
 * 默认插件管理器配置
 */
const DEFAULT_OPTIONS: PluginManagerOptions = {
  storagePrefix: 'plugin:',
  enableCache: true,
  loadTimeout: 30000,
};

/**
 * 插件管理器类
 */
export class PluginManager {
  private plugins: Map<string, PluginInfo> = new Map();
  private commands: Map<string, Command> = new Map();
  private eventListeners: Map<string, Set<(...args: Array<unknown>) => void>> = new Map();
  private options: PluginManagerOptions;
  private globalEventBus: EventBus;

  constructor(options: PluginManagerOptions = {}) {
    this.options = { ...DEFAULT_OPTIONS, ...options };
    this.globalEventBus = this.createEventBus();
  }

  /**
   * 注册插件
   */
  register(plugin: Plugin): void {
    const { id } = plugin;

    if (this.plugins.has(id)) {
      throw new Error(`Plugin "${id}" is already registered`);
    }

    const info: PluginInfo = {
      metadata: plugin,
      status: Status.UNLOADED,
    };

    this.plugins.set(id, info);
    logger.info(`Plugin registered: ${id} v${plugin.version}`);
  }

  /**
   * 注销插件
   */
  async unregister(id: string): Promise<void> {
    const info = this.plugins.get(id);

    if (!info) {
      throw new Error(`Plugin "${id}" is not registered`);
    }

    // 如果插件已激活，先停用
    if (info.status === Status.ACTIVE) {
      await this.deactivate(id);
    }

    // 如果插件已加载，调用 onUnload
    if (info.instance && info.status !== Status.UNLOADED) {
      const context = this.createContext(info);
      await this.safeCall(id, 'onUnload', () => info.instance!.onUnload?.(context));
    }

    // 清理命令
    this.commands.forEach((command, commandId) => {
      if (command.pluginId === id) {
        this.commands.delete(commandId);
      }
    });

    // 移除插件
    this.plugins.delete(id);
    logger.info(`Plugin unregistered: ${id}`);
  }

  /**
   * 加载插件
   */
  async load(id: string): Promise<void> {
    const info = this.plugins.get(id);

    if (!info) {
      throw new Error(`Plugin "${id}" is not registered`);
    }

    if (info.status !== Status.UNLOADED) {
      logger.warn(`Plugin "${id}" is already loaded`);
      return;
    }

    info.status = Status.LOADING;
    const startTime = Date.now();

    try {
      // 加载超时控制
      await Promise.race([this.doLoad(info), new Promise((_, reject) => setTimeout(() => reject(new Error(`Plugin "${id}" load timeout`)), this.options.loadTimeout))]);

      info.loadTime = Date.now() - startTime;
      info.status = Status.LOADED;
      logger.info(`Plugin loaded: ${id} (${info.loadTime}ms)`);
    } catch (error) {
      info.status = Status.ERROR;
      info.error = error instanceof Error ? error : new Error(String(error));
      logger.error(`Plugin load failed: ${id}`, info.error);
      throw info.error;
    }
  }

  /**
   * 激活插件
   */
  async activate(id: string): Promise<void> {
    const info = this.plugins.get(id);

    if (!info) {
      throw new Error(`Plugin "${id}" is not registered`);
    }

    if (info.status === Status.ACTIVE) {
      logger.warn(`Plugin "${id}" is already active`);
      return;
    }

    // 如果插件未加载，先加载
    if (info.status === Status.UNLOADED) {
      await this.load(id);
    }

    info.status = Status.ACTIVATING;
    const startTime = Date.now();

    try {
      const context = this.createContext(info);
      await this.safeCall(id, 'onActivate', () => info.instance!.onActivate?.(context));

      info.activeTime = Date.now() - startTime;
      info.status = Status.ACTIVE;
      this.globalEventBus.emit('plugin:activated', { id });
      logger.info(`Plugin activated: ${id} (${info.activeTime}ms)`);
    } catch (error) {
      info.status = Status.ERROR;
      info.error = error instanceof Error ? error : new Error(String(error));
      logger.error(`Plugin activation failed: ${id}`, info.error);
      throw info.error;
    }
  }

  /**
   * 停用插件
   */
  async deactivate(id: string): Promise<void> {
    const info = this.plugins.get(id);

    if (!info) {
      throw new Error(`Plugin "${id}" is not registered`);
    }

    if (info.status !== Status.ACTIVE) {
      logger.warn(`Plugin "${id}" is not active`);
      return;
    }

    info.status = Status.DEACTIVATING;

    try {
      const context = this.createContext(info);
      await this.safeCall(id, 'onDeactivate', () => info.instance!.onDeactivate?.(context));

      info.status = Status.INACTIVE;
      this.globalEventBus.emit('plugin:deactivated', { id });
      logger.info(`Plugin deactivated: ${id}`);
    } catch (error) {
      info.status = Status.ERROR;
      info.error = error instanceof Error ? error : new Error(String(error));
      logger.error(`Plugin deactivation failed: ${id}`, info.error);
      throw info.error;
    }
  }

  /**
   * 获取插件信息
   */
  getPlugin(id: string): PluginInfo | undefined {
    return this.plugins.get(id);
  }

  /**
   * 获取所有插件
   */
  getAllPlugins(): Array<PluginInfo> {
    return Array.from(this.plugins.values());
  }

  /**
   * 获取已激活的插件
   */
  getActivePlugins(): Array<PluginInfo> {
    return this.getAllPlugins().filter((p) => p.status === Status.ACTIVE);
  }

  /**
   * 注册命令
   */
  registerCommand(id: string, pluginId: string, handler: CommandHandler): void {
    if (this.commands.has(id)) {
      throw new Error(`Command "${id}" is already registered`);
    }

    this.commands.set(id, {
      id,
      title: id,
      handler,
      pluginId,
    });

    logger.debug(`Command registered: ${id} (by ${pluginId})`);
  }

  /**
   * 执行命令
   */
  async executeCommand(id: string, ...args: Array<any>): Promise<any> {
    const command = this.commands.get(id);

    if (!command) {
      throw new Error(`Command "${id}" not found`);
    }

    const pluginInfo = this.plugins.get(command.pluginId);
    if (!pluginInfo || pluginInfo.status !== Status.ACTIVE) {
      throw new Error(`Plugin "${command.pluginId}" is not active`);
    }

    try {
      return await command.handler(...args);
    } catch (error) {
      const errorObj = error instanceof Error ? error : typeof error === 'object' && error !== null ? (error as Record<string, any>) : undefined;
      logger.error(`Command execution failed: ${id}`, errorObj);
      throw error;
    }
  }

  /**
   * 注销命令
   */
  unregisterCommand(id: string): void {
    if (!this.commands.delete(id)) {
      logger.warn(`Command "${id}" not found`);
    }
  }

  /**
   * 监听事件
   */
  on(event: string, handler: (...args: Array<any>) => void): void {
    this.globalEventBus.on(event, handler);
  }

  /**
   * 监听事件（只执行一次）
   */
  once(event: string, handler: (...args: Array<any>) => void): void {
    this.globalEventBus.once(event, handler);
  }

  /**
   * 移除事件监听
   */
  off(event: string, handler?: (...args: Array<any>) => void): void {
    this.globalEventBus.off(event, handler);
  }

  /**
   * 触发事件
   */
  emit(event: string, ...args: Array<any>): void {
    this.globalEventBus.emit(event, ...args);
  }

  /**
   * 销毁插件管理器
   */
  async dispose(): Promise<void> {
    // 停用所有已激活的插件
    const activePlugins = this.getActivePlugins();
    await Promise.all(activePlugins.map((p) => this.deactivate(p.metadata.id)));

    // 清空事件监听
    this.globalEventBus.clear();

    // 清空命令
    this.commands.clear();

    // 清空插件
    this.plugins.clear();

    logger.info('Plugin manager disposed');
  }

  /**
   * 执行插件加载
   */
  private async doLoad(info: PluginInfo): Promise<void> {
    const context = this.createContext(info);

    // 调用 setup（如果提供）
    await this.safeCall(info.metadata.id, 'setup', () => (info.metadata as any).setup?.(context));

    // 调用 onLoad
    await this.safeCall(info.metadata.id, 'onLoad', () => (info.metadata as any).onLoad?.(context));

    // 保存插件实例
    info.instance = info.metadata;
  }

  /**
   * 创建插件上下文
   */
  private createContext(info: PluginInfo): PluginContext {
    return {
      metadata: info.metadata,
      status: info.status,
      config: {},
      state: new Map(),
      eventBus: this.createEventBus(),
      storage: this.createStorage(info.metadata.id),
      registerCommand: (id, handler) => this.registerCommand(id, info.metadata.id, handler),
      executeCommand: (id, ...args) => this.executeCommand(id, ...args),
      unregisterCommand: (id) => this.unregisterCommand(id),
      logger: {
        info: (message, data) => logger.info(`[${info.metadata.id}] ${message}`, data),
        warn: (message, data) => logger.warn(`[${info.metadata.id}] ${message}`, data),
        error: (message, error) => {
          const errorObj = error instanceof Error ? error : typeof error === 'object' ? error : undefined;
          logger.error(`[${info.metadata.id}] ${message}`, errorObj);
        },
      },
    };
  }

  /**
   * 创建事件总线
   */
  private createEventBus(): EventBus {
    return {
      on: (event, handler) => {
        if (!this.eventListeners.has(event)) {
          this.eventListeners.set(event, new Set());
        }
        this.eventListeners.get(event)!.add(handler);
      },
      once: (event, handler) => {
        const wrapper = (...args: Array<any>) => {
          handler(...args);
          this.off(event, wrapper);
        };
        this.on(event, wrapper);
      },
      off: (event, handler) => {
        const listeners = this.eventListeners.get(event);
        if (listeners) {
          if (handler) {
            listeners.delete(handler);
          } else {
            listeners.clear();
          }
        }
      },
      emit: (event, ...args) => {
        const listeners = this.eventListeners.get(event);
        if (listeners) {
          listeners.forEach((handler) => {
            try {
              handler(...args);
            } catch (error) {
              const errorObj = error instanceof Error ? error : typeof error === 'object' && error !== null ? (error as Record<string, any>) : undefined;
              logger.error(`Event handler error: ${event}`, errorObj);
            }
          });
        }
      },
      clear: () => {
        this.eventListeners.clear();
      },
    };
  }

  /**
   * 创建插件存储
   */
  private createStorage(pluginId: string): PluginStorage {
    const prefix = `${this.options.storagePrefix}${pluginId}:`;

    const storage: PluginStorage = {
      get: (key) => {
        const value = localStorage.getItem(prefix + key);
        return value ? JSON.parse(value) : undefined;
      },
      set: (key, value) => {
        localStorage.setItem(prefix + key, JSON.stringify(value));
      },
      delete: (key) => {
        localStorage.removeItem(prefix + key);
      },
      clear: () => {
        const keys = storage.keys();
        keys.forEach((key) => localStorage.removeItem(prefix + key));
      },
      keys: () => {
        return Object.keys(localStorage)
          .filter((key) => key.startsWith(prefix))
          .map((key) => key.slice(prefix.length));
      },
      has: (key) => {
        return localStorage.getItem(prefix + key) !== null;
      },
    };

    return storage;
  }

  /**
   * 安全调用插件方法
   */
  private async safeCall(pluginId: string, method: string, fn: () => void | Promise<void>): Promise<void> {
    try {
      await fn();
    } catch (error) {
      const errorObj = error instanceof Error ? error : typeof error === 'object' && error !== null ? (error as Record<string, any>) : undefined;
      logger.error(`Plugin ${pluginId}.${method} error:`, errorObj);
      throw error;
    }
  }
}

/**
 * 全局插件管理器实例
 */
export const pluginManager = new PluginManager();

/**
 * 创建插件管理器实例
 *
 * @param options - 插件管理器配置
 * @returns 插件管理器实例
 */
export function createPluginManager(options?: PluginManagerOptions): PluginManager {
  return new PluginManager(options);
}

export default pluginManager;
