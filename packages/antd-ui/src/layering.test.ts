/**
 * UI 双轨分层守卫（kernel-layering 模式）：@zhenbei/unilibs-antd-ui 是 console 轨的 antd 包装层。
 * 为什么禁止 @zhenbei/unilibs-shadcn-ui——双轨制约定 console=antd 轨、portal/user=shadcn 轨，
 * 同一个 app 内不混用两套组件体系；kit 若引用 shadcn 组件，console 页面会被动拉入
 * 第二套组件系统与 oklch 令牌（_workspace 规则：不引入第二个企业组件系统_）。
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

describe('@zhenbei/unilibs-antd-ui 双轨分层守卫', () => {
  const srcDir = join(__dirname);
  const files = collectSourceFiles(srcDir);

  it('antd 轨 kit 存在源码文件（守卫自身有效性，含组件域）', () => {
    expect(files.length).toBeGreaterThan(5);
    expect(files.some((file) => file.includes(join('src', 'components')))).toBe(true);
  });

  it('禁止 import @zhenbei/unilibs-shadcn-ui（两轨不混用）', () => {
    const offenders = files.filter((file) => /@zhenbei\/unilibs-shadcn-ui['"]/.test(readFileSync(file, 'utf-8')));
    expect(offenders, `kit 引用了 shadcn 轨的 @zhenbei/unilibs-shadcn-ui：${offenders.join(', ')}`).toEqual([]);
  });
});
