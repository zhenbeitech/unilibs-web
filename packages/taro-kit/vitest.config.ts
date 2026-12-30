import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

/**
 * 组件测试配置：jsdom 环境 + 虚拟模块替身（消费仓侧由宿主 vitest alias 提供同款
 * 桥接；本仓独立测试时指向包内最小替身）。
 */
export default defineConfig({
  resolve: {
    alias: {
      'virtual:taro/api': fileURLToPath(new URL('./src/test/taro-api-mock.ts', import.meta.url)),
      'virtual:taro/components': fileURLToPath(new URL('./src/test/components-mock.tsx', import.meta.url)),
    },
  },
  test: {
    environment: 'jsdom',
    // RTL 自动 cleanup 依赖全局 afterEach
    globals: true,
  },
});
