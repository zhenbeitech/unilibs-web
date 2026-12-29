/**
 * 分层守卫（kernel-layering 模式）：
 * @zhenbei/unilibs-utils 是家族最底层的纯函数/工具层，被 api-sdk / api-client / stores /
 * runtime / 所有 app 复用。文件系统扫描源码断言禁止 import 的包，违反即测试失败。
 * 1. 最底层纯净性：禁 antd/@ant-design（引入 UI 库会传染渲染与样式依赖，
 *    node 环境——SDK 测试、SSR、脚本——无法加载；react 本身允许，hooks 不渲染 UI）；
 * 2. 组件层在 utils 之上：禁 @zhenbei/unilibs-shadcn-ui（shadcn 轨）与 @zhenbei/unilibs-ui-kit-antd，
 *    反向依赖成环且破坏双轨分层。
 */

import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

function collectSourceFiles(dir: string): Array<string> {
  const files: Array<string> = [];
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

/** 剥掉块注释与行注释——JSDoc 里的示例 import 不算真实依赖，避免误报 */
function stripComments(source: string): string {
  return source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '');
}

/** 提取静态/动态 import 与 re-export 的包名（子路径截断到包名） */
function extractImportedPackages(source: string): Array<string> {
  const stripped = stripComments(source);
  const specifiers = [...stripped.matchAll(/(?:from\s*|import\s*\(\s*|require\s*\(\s*)['"]([^'"]+)['"]/g)].map((match) => match[1]);
  return specifiers.map((specifier) => (specifier.startsWith('@') ? specifier.split('/').slice(0, 2).join('/') : specifier.split('/')[0]));
}

function findViolations(files: Array<string>, forbidden: Array<string>): Array<{ file: string; pkg: string }> {
  const violations: Array<{ file: string; pkg: string }> = [];
  for (const file of files) {
    for (const pkg of extractImportedPackages(readFileSync(file, 'utf-8'))) {
      if (forbidden.includes(pkg)) {
        violations.push({ file, pkg });
      }
    }
  }
  return violations;
}

describe('@zhenbei/unilibs-utils 分层守卫', () => {
  const files = collectSourceFiles(import.meta.dirname);

  it('存在源码文件（守卫自身有效性）', () => {
    expect(files.length).toBeGreaterThan(5);
  });

  it('禁止 import antd / @ant-design/*（utils 是最底层纯函数层；react 允许——hooks 不渲染 UI）', () => {
    const violations = findViolations(files, ['antd', '@ant-design']);
    expect(violations.map((v) => `${v.file} -> ${v.pkg}`)).toEqual([]);
  });

  it('禁止 import @zhenbei/unilibs-shadcn-ui 与 @zhenbei/unilibs-ui-kit-antd（组件层位于 utils 之上，反向依赖成环）', () => {
    const violations = findViolations(files, ['@zhenbei/unilibs-shadcn-ui', '@zhenbei/unilibs-ui-kit-antd']);
    expect(violations.map((v) => `${v.file} -> ${v.pkg}`)).toEqual([]);
  });
});
