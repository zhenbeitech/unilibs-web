/**
 * 发行形态守卫（2026-10-12）：全家族 TS 产出标准 × 单一导出
 *
 * 沿革：source-form 多子路径入口时代，宿主 vite 预打包只处理它收录的口，
 * 未收录的口走另一条加载路径——同一文件被加载成两个模块实例，
 * React Context 分裂（contracts/session-port 双实例事故）。
 *
 * 当日两次裁决：
 * 1. dist 单入口试行（0.3.1/0.3.2）——断根修复是「exports 只留一个 "." 口」，
 *    产物多文件镜像；单文件加固经当日评审退役（承重是单入口不是单文件）。
 * 2. 用户拍板「都用 ts 产出，是一种标准」：runtime-kit 回归源码直链，
 *    与其余 17 包同轨——实例唯一性由单入口保证（optimizeDeps 收录粒度是
 *    specifier，整包要么全进预打包要么全走源码管线，均可一处实例）；
 *    编译归属消费方 vite（家族源码直链同款，17 包实证）。
 *
 * 本守卫钉住不可回退的两件事：exports 永远只有一个 "." 口；口指向源码。
 */
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const pkg = JSON.parse(readFileSync(join(__dirname, 'package.json'), 'utf8'));

describe('runtime-kit 发行形态（全家族 TS 产出标准 × 单一导出）', () => {
  it('exports 只有一个 "." 口，且指向 TS 源码根入口', () => {
    expect(Object.keys(pkg.exports)).toEqual(['.']);
    expect(pkg.exports['.']).toEqual({
      types: './src/index.ts',
      default: './src/index.ts',
    });
    expect(pkg.main).toBe('./src/index.ts');
    expect(pkg.files).toEqual(['src']);
    expect(pkg.files).not.toContain('dist');
  });

  it('根入口扁平完整且可加载（命名空间形态已退役）', async () => {
    const mod = await import(join(__dirname, 'src', 'index.ts'));
    expect(typeof mod.createCategoryLogger).toBe('function');
    expect(mod.SessionPortProvider).toBeDefined();
    expect(Array.isArray(mod.THEME_COLOR_PRESETS)).toBe(true);
    expect(mod.Access).toBeUndefined();
    expect(mod.Preferences).toBeUndefined();
  });

  it('源码根入口经相对导入连接内部模块（多文件源码镜像）', () => {
    const code = readFileSync(join(__dirname, 'src', 'index.ts'), 'utf8');
    expect(code).toMatch(/from\s*['"]\.\//);
    expect(existsSync(join(__dirname, 'src', 'contracts', 'session-port.tsx'))).toBe(true);
  });
});
