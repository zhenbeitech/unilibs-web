/**
 * UI 双轨分层守卫（kernel-layering 模式）：@zhenbei/unilibs-ui 是 shadcn/Base UI + oklch 轨的
 * 基础组件层（portal/user 应用使用）。为什么禁止这些依赖——
 * - antd / @ant-design/*：双轨制里 antd 属于 console 轨（@zhenbei/unilibs-ui-kit），shadcn 轨的
 *   基础组件混入 antd 会让 portal/user 为一个 Tag 拉起整个 antd，且两套主题令牌互踩；
 * - @zhenbei/unilibs-ui-kit-antd / @zhenbei/unilibs-runtime-kit：ui 是最底层（L1），只能被上层引用，反向依赖成环。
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

describe('@zhenbei/unilibs-ui 双轨分层守卫', () => {
  const srcDir = join(__dirname);
  const files = collectSourceFiles(srcDir);

  it('shadcn 轨存在源码文件（守卫自身有效性）', () => {
    expect(files.length).toBeGreaterThan(5);
  });

  it('禁止 import antd / @ant-design/*（antd 只属 console 轨）', () => {
    const offenders = files.filter((file) => {
      const source = readFileSync(file, 'utf-8');
      return /from ['"]antd['"]/.test(source) || /@ant-design\//.test(source);
    });
    expect(offenders, `shadcn 轨混入 antd：${offenders.join(', ')}`).toEqual([]);
  });

  it('禁止 import @zhenbei/unilibs-ui-kit-antd / @zhenbei/unilibs-runtime-kit（ui 是底层，依赖只允许向上）', () => {
    const offenders = files.filter((file) => /@zhenbei\/unilibs-(ui-kit-antd|runtime-kit)/.test(readFileSync(file, 'utf-8')));
    expect(offenders, `ui 反向依赖上层包：${offenders.join(', ')}`).toEqual([]);
  });
});
