/**
 * 分层守卫（kernel-layering 模式）：
 * 本包是 console 桌面轨 L4（页面模式），依赖方向只允许向下——
 * 1. 两轨不混用：禁止 import @zhenbei/unilibs-shadcn-ui（shadcn 轨，console 页面不得被动拉入第二套组件系统）。
 * 文件系统扫描源码，违反即测试失败（可执行的层级封装）。
 */

import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

function collectSourceFiles(dir: string): string[] {
  const files: string[] = [];
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) {
      files.push(...collectSourceFiles(full));
    } else if (/\.(ts|tsx)$/.test(entry) && !/\.test\.(ts|tsx)$/.test(entry)) {
      files.push(full);
    }
  }
  return files;
}

/** 剥掉块注释与行注释——JSDoc 里的示例/说明不算真实依赖，避免误报 */
function stripComments(source: string): string {
  return source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '');
}

describe('@zhenbei/unilibs-antd-patterns 分层守卫', () => {
  const srcDir = join(__dirname);
  const files = collectSourceFiles(srcDir);

  it('存在源码文件（守卫自身有效性）', () => {
    expect(files.length).toBeGreaterThan(5);
  });

  it('两轨不混用：禁 @zhenbei/unilibs-shadcn-ui（shadcn 轨）', () => {
    const offenders = files.filter((file) => /@zhenbei\/unilibs-shadcn-ui['"]/.test(stripComments(readFileSync(file, 'utf-8'))));
    expect(offenders, `发现 shadcn 轨引用：${offenders.join(', ')}`).toEqual([]);
  });
});
