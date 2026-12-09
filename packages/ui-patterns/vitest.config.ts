import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test-setup.ts'],
    // pro-components 的 lib 入口是 CJS，vitest 需内联转换（console app 同款处理见其 vitest 配置）；
    // antd 6 无扩展名相对 import 在外置依赖（Node ESM loader）下解析失败，与 ui-kit-antd 同款 inline
    server: { deps: { inline: ['@ant-design/pro-components', /antd/, /@react-querybuilder/] } },
  },
});
