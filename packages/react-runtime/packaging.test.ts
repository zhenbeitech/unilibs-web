import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const pkg = JSON.parse(readFileSync(join(__dirname, 'package.json'), 'utf8'));

describe('react-runtime 发行形态（全家族 TS 产出标准 × 单一导出）', () => {
  it('exports 只有一个 "." 口，且指向 TS 源码根入口', () => {
    expect(Object.keys(pkg.exports)).toEqual(['.']);
    expect(pkg.exports['.']).toEqual({
      types: './src/index.ts',
      default: './src/index.ts',
    });
    expect(pkg.main).toBe('./src/index.ts');
    expect(pkg.files).toContain('src');
    expect(pkg.files).not.toContain('dist');
  });

  it('根入口扁平完整且可加载（命名空间形态已退役）', async () => {
    const mod = await import(join(__dirname, 'src', 'index.ts'));
    expect(typeof mod.createCategoryLogger).toBe('function');
    expect(mod.SessionPortProvider).toBeDefined();
    expect(typeof mod.setFeedbackInstances).toBe('function');
    expect(mod.Access).toBeUndefined();
    expect(mod.Preferences).toBeUndefined();
  });

  it('源码根入口经相对导入连接内部模块（多文件源码镜像）', () => {
    const code = readFileSync(join(__dirname, 'src', 'index.ts'), 'utf8');
    expect(code).toMatch(/from\s*['"]\.\//);
    expect(existsSync(join(__dirname, 'src', 'contracts', 'session-port.tsx'))).toBe(true);
  });
});
