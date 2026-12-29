#!/usr/bin/env node
/**
 * 全家族「单一导出」守卫（2026-10-12）
 *
 * 标准（CONVENTIONS「发行物单一标准」）：TS 主轨每包 exports 只许一个 "." 口
 * （types/default → ./src/index.ts，main 同步）；CSS 预编译产物口（*.css）是
 * 唯一豁免。没有 exports 字段的裸 main 包视同违例（深度导入不设防）。
 * 家族单一版本：18 包必须同版步进。
 * scope 撞名（历史规则）：web 家族已迁 @zhenbei/unilibs-*（@unilibs 公共 npm scope
 * 被他人占用），unilibs-ts 仍驻 @unilibs——scope 不同天然互斥；检查保留，
 * 以备 unilibs-ts 将来同迁 @zhenbei 时重新承重。
 *
 * 单入口的承重结论：optimizeDeps 收录粒度是 specifier，一个口 = 宿主配置在
 * 包内没有可操作的裂缝，「同文件双模块实例」失去前提（runtime-kit 事故沉淀）。
 */
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const packagesRoot = new URL('../packages/', import.meta.url).pathname;
const violations = [];
const versions = new Map();
let checked = 0;

for (const d of readdirSync(packagesRoot).filter((x) => !x.startsWith('.'))) {
  const pkgPath = join(packagesRoot, d, 'package.json');
  if (!existsSync(pkgPath)) continue;
  checked++;
  const pkg = JSON.parse(readFileSync(pkgPath, 'utf8'));
  const name = pkg.name ?? d;
  versions.set(name, pkg.version);

  const exports = pkg.exports;
  if (!exports || typeof exports !== 'object') {
    violations.push(`${name}: 无 exports 字段（裸 main，深度导入不设防）`);
    continue;
  }

  const tsKeys = Object.keys(exports).filter((k) => !k.endsWith('.css'));
  if (tsKeys.length !== 1 || tsKeys[0] !== '.') {
    violations.push(`${name}: TS 口必须只有 "."，实际 ${JSON.stringify(tsKeys)}`);
    continue;
  }

  const entry = exports['.'];
  const expected = { types: './src/index.ts', default: './src/index.ts' };
  if (JSON.stringify(entry) !== JSON.stringify(expected)) {
    violations.push(`${name}: exports["."] 必须指向 src/index.ts，实际 ${JSON.stringify(entry)}`);
  }
  if (pkg.main !== './src/index.ts') {
    violations.push(`${name}: main 必须为 ./src/index.ts，实际 ${pkg.main}`);
  }
}

if (violations.length) {
  console.error('单一导出守卫违例：');
  for (const v of violations) console.error('  ✗ ' + v);
  process.exit(1);
}
console.log(`✓ 单一导出检查通过（${checked} 包 exports 单口 × src/index.ts；CSS 产物口豁免）`);

// 家族单一版本：全部包必须同版步进
const distinct = [...new Set(versions.values())];
if (distinct.length > 1) {
  console.error('家族版本不齐：' + [...versions.entries()].map(([n, v]) => `${n}@${v}`).join(', '));
  process.exit(1);
}
console.log(`✓ 家族单一版本 ${distinct[0]}（${versions.size} 包）`);

// scope 撞名（2026-11-24 rest 撞名沉淀，当时 @unilibs 为两仓共用 scope）：同
// registry 同名即混入同一条版本线——latest 归后发布方，消费方按范围解析可
// 拿到另一家族的包。web 家族现已迁 @zhenbei/unilibs-*、unilibs-ts 仍驻
// @unilibs，scope 不同天然互斥；若将来 unilibs-ts 同迁 @zhenbei 则本检查
// 重新承重。兄弟仓不在位（CI / 独立 checkout）时无从比对，跳过。
const siblingFamily = new URL('../../unilibs-ts/packages/', import.meta.url).pathname;
if (existsSync(siblingFamily)) {
  const siblingNames = new Set(
    readdirSync(siblingFamily)
      .filter((x) => !x.startsWith('.'))
      .map((d) => {
        const pkgPath = join(siblingFamily, d, 'package.json');
        return existsSync(pkgPath) ? JSON.parse(readFileSync(pkgPath, 'utf8')).name : null;
      })
      .filter(Boolean),
  );
  const clashes = [...versions.keys()].filter((n) => siblingNames.has(n));
  if (clashes.length) {
    console.error('scope 撞名（unilibs-ts 已占用同名包）：' + clashes.join(', '));
    process.exit(1);
  }
  console.log(`✓ scope 无撞名（与 unilibs-ts ${siblingNames.size} 包互斥）`);
}
