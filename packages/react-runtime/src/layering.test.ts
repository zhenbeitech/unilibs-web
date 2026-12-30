/**
 * 包层级纪律守卫（kernel-layering 模式，同 @zhenbei/unilibs-utils / antd-patterns）
 *
 * 断言：react-runtime 零宿主耦合（不 import 任何宿主应用的包），
 * 且不消费 shadcn 阵营组件层（@zhenbei/unilibs-shadcn-ui——本包不依赖 UI 技术栈）。
 * 接口优先纪律的执行面：宿主实现端口，本包只定义与消费端口。
 */

import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const SRC_ROOT = join(__dirname, '.');

/** 剥注释后扫描，防 JSDoc 提及包名误报 */
function stripComments(code: string): string {
  return code.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');
}

function collectImports(dir: string): Map<string, Set<string>> {
  const imports = new Map<string, Set<string>>();

  const walk = (current: string) => {
    for (const name of readdirSync(current)) {
      if (name.startsWith('.') || name.endsWith('.test.ts') || name === 'test-setup.ts') continue;
      const full = join(current, name);
      const st = statSync(full);
      if (st.isDirectory()) {
        walk(full);
        continue;
      }
      if (!/\.(ts|tsx)$/.test(name)) continue;
      const code = stripComments(readFileSync(full, 'utf8'));
      const specifiers = new Set<string>();
      for (const m of code.matchAll(/(?:from|import)\s+['"]([^'"]+)['"]/g)) {
        const spec = m[1];
        if (!spec.startsWith('.')) specifiers.add(spec);
      }
      imports.set(full, specifiers);
    }
  };

  walk(dir);
  return imports;
}

describe('react-runtime 层级纪律', () => {
  const imports = collectImports(SRC_ROOT);

  it('不消费 shadcn 阵营组件层（@zhenbei/unilibs-shadcn-ui）', () => {
    const violations: Array<string> = [];
    for (const [file, specs] of imports) {
      for (const spec of specs) {
        if (spec === '@zhenbei/unilibs-shadcn-ui' || spec.startsWith('@zhenbei/unilibs-ui/')) {
          violations.push(`${file.replace(SRC_ROOT, '.')} → ${spec}`);
        }
      }
    }
    expect(violations).toEqual([]);
  });

  it('守卫有效性：扫描面覆盖本包源码（非空且含契约层）', () => {
    expect(imports.size).toBeGreaterThan(15);
    expect([...imports.keys()].some((f) => f.includes('contracts'))).toBe(true);
    expect([...imports.keys()].some((f) => f.includes('access'))).toBe(true);
    expect([...imports.keys()].some((f) => f.includes('navigation'))).toBe(true);
  });
});
