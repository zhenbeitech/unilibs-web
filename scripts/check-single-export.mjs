#!/usr/bin/env node
/**
 * 全家族「单一导出」守卫（2026-10-12）
 *
 * Web 工具供无框架、SSR 等环境直接加载，发布编译后的 ESM 和声明。
 * 其余包保持原有源码入口与 CSS 产物。两仓库统一版本，禁止重复发布同名包。
 *
 * 单入口的承重结论：optimizeDeps 收录粒度是 specifier，一个口 = 宿主配置在
 * 包内没有可操作的裂缝，「同文件双模块实例」失去前提（react-runtime 事故沉淀）。
 */
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const packagesRoot = new URL('../packages/', import.meta.url).pathname;
const violations = [];
const versions = new Map();
const dependencies = new Map();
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
  const compiled = name === '@zhenbei/unilibs-web-utils';
  const expected = compiled
    ? { types: './dist/index.d.ts', default: './dist/index.js' }
    : { types: './src/index.ts', default: './src/index.ts' };
  if (entry?.types !== expected.types || entry?.default !== expected.default || Object.keys(entry).length !== 2) {
    violations.push(`${name}: incorrect root export, expected ${JSON.stringify(expected)}`);
  }
  if (pkg.main !== expected.default || (compiled && pkg.types !== expected.types)) {
    violations.push(`${name}: main/types do not match the package entry`);
  }
  dependencies.set(name, pkg.dependencies ?? {});
}

const externalVersions = new Map();
for (const [name, deps] of dependencies) {
  for (const [dependency, version] of Object.entries(deps)) {
    if (!dependency.startsWith('@zhenbei/unilibs-')) continue;
    if (versions.has(dependency)) {
      if (version !== 'workspace:*') violations.push(`${name}: expected ${dependency}@workspace:*, got ${version}`);
    } else {
      if (!/^\d+\.\d+\.\d+$/.test(version)) violations.push(`${name}: ${dependency} must use an exact version, got ${version}`);
      if (version !== versions.get(name)) violations.push(name + ': ' + dependency + ' must match the Web release');
      const previous = externalVersions.get(dependency);
      if (previous && previous !== version) violations.push(`${name}: inconsistent ${dependency} versions ${previous} and ${version}`);
      externalVersions.set(dependency, version);
    }
  }
}

if (violations.length) {
  console.error('单一导出守卫违例：');
  for (const v of violations) console.error('  ✗ ' + v);
  process.exit(1);
}
console.log(`✓ 单一导出检查通过（${checked} 包 exports 单口；CSS 产物口豁免）`);

// 家族单一版本：全部包必须同版步进
const distinct = [...new Set(versions.values())];
if (distinct.length > 1) {
  console.error('家族版本不齐：' + [...versions.entries()].map(([n, v]) => `${n}@${v}`).join(', '));
  process.exit(1);
}
console.log(`✓ 家族单一版本 ${distinct[0]}（${versions.size} 包）`);

// 独立检出时仍检查每个跨仓依赖的声明版本。并列检出时同时检查发布归属。
const siblingFamily = new URL('../../unilibs-ts/packages/', import.meta.url).pathname;
if (existsSync(siblingFamily)) {
  const missing = new Set(externalVersions.keys());
  for (const dir of readdirSync(siblingFamily)) {
    const path = join(siblingFamily, dir, 'package.json');
    if (!existsSync(path)) continue;
    const { name, version } = JSON.parse(readFileSync(path, 'utf8'));
    if (versions.has(name)) throw new Error(`Duplicate package in unilibs-ts: ${name}`);
    missing.delete(name);
    if (version !== distinct[0]) throw new Error(name + '@' + version + ' does not match Web ' + distinct[0]);
  }
  if (missing.size) throw new Error('Missing TypeScript dependencies: ' + [...missing].join(', '));
  console.log('✓ unilibs-ts and Web versions match and package names are unique');
}
