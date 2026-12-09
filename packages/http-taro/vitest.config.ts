import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: {
    alias: {
      // virtual:taro/api 测试替身（taro-adapter/taro-token-storage 源文件的运行时
      // 来源；同 http/portal-kit 手法——虚拟模块必须经 alias 落到真实文件，
      // vi.mock 拦不住）
      'virtual:taro/api': fileURLToPath(new URL('./src/test/taro-api-mock.ts', import.meta.url)),
    },
  },
  test: {
    environment: 'jsdom',
  },
});
