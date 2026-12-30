import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: { environment: 'jsdom' },
  plugins: [
    {
      name: 'taro-host',
      resolveId(id) {
        if (id === '@tarojs/components') return id;
      },
    },
  ],
});
