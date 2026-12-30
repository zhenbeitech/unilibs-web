import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'jsdom',
    include: ['src/**/*.{test,spec}.{js,jsx,ts,tsx}'],
    setupFiles: ['./src/test-setup.ts'],
    // antd 6 的 es 产物用无扩展名相对 import，Node ESM 严格模式解析不了
    // （rolldown-vite 把外置依赖交给 node loader）——inline 交给 vite 自带解析。
    server: { deps: { inline: [/antd/, /@react-querybuilder/] } },
  },
});
