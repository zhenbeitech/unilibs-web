import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';

const prefix = '@zhenbei/unilibs-';
const packages = new Map();
for (const dir of readdirSync('packages').filter((name) => !name.startsWith('.'))) {
  const pkg = JSON.parse(readFileSync(join('packages', dir, 'package.json'), 'utf8'));
  const deps = Object.keys({ ...pkg.dependencies, ...pkg.peerDependencies });
  packages.set(pkg.name, { dir, deps });
}

function dependencies(name, seen = new Set()) {
  const pkg = packages.get(name);
  assert.ok(pkg, 'Missing workspace package ' + name);
  for (const dep of pkg.deps) {
    if (seen.has(dep)) continue;
    seen.add(dep);
    if (packages.has(dep)) dependencies(dep, seen);
  }
  return seen;
}

for (const [name, forbidden] of Object.entries({
  'react-runtime': /^(antd$|@ant-design\/|@tanstack\/|web-vitals$)/,
  'tanstack-kit': /^(antd$|@ant-design\/)/,
  'antd-ui': /^(@tanstack\/|@zhenbei\/unilibs-(console-kit|antd-patterns)$)/,
  'antd-patterns': /unilibs-console-kit$/,
  'taro-ui': /^(antd$|@tanstack\/|react-dom$)/,
  'shadcn-ui': /^(antd$|@ant-design\/)/,
  'shadcn-patterns': /^(antd$|@ant-design\/|@zhenbei\/unilibs-(antd-ui|antd-patterns|console-kit|portal-kit|taro-kit|taro-ui)$)/,
  'console-kit': /unilibs-(portal-kit|shadcn-ui|shadcn-patterns|taro-kit|taro-ui)$/,
  'portal-kit': /^(virtual:taro|@tarojs\/|antd$|react-dom$|@zhenbei\/unilibs-(console-kit|taro-kit|taro-ui|http-taro)$)/,
  'taro-kit': /^(antd$|react-dom$|@nutui\/|@zhenbei\/unilibs-(console-kit|taro-ui)$)/,
})) {
  test(name + ' keeps unrelated frameworks out of its install graph', () => {
    const deps = dependencies(prefix + name);
    assert.deepEqual(
      [...deps].filter((dep) => forbidden.test(dep)),
      [],
    );
    assert.ok(!deps.has(prefix + name), 'Circular dependency');
  });
}

test('portal-kit loads without Taro virtual modules', () => {
  const root = join('packages', 'portal-kit', 'src');
  for (const file of readdirSync(root, { recursive: true })) {
    if (!/\.tsx?$/.test(file)) continue;
    assert.doesNotMatch(readFileSync(join(root, file), 'utf8'), /['"](?:virtual:taro|@tarojs)\//, file);
  }
});

test('Taro exposes its support stylesheet alongside the code entry', () => {
  const dir = join('packages', 'taro-kit');
  const pkg = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8'));
  const css = pkg.exports['./portal.css'];
  assert.equal(css, './src/portal.css');
  assert.match(readFileSync(join(dir, css), 'utf8'), /\.pk-btn/);
});

test('source imports use declared packages and never reach into a host or sibling source tree', () => {
  const issues = [];
  for (const { dir, deps } of packages.values()) {
    const root = join('packages', dir, 'src');
    for (const file of readdirSync(root, { recursive: true })) {
      if (file.startsWith('test/') || !/\.tsx?$/.test(file) || /\.test\.tsx?$|test-setup\.ts/.test(file)) continue;
      const code = readFileSync(join(root, file), 'utf8').replace(/\/\*[\s\S]*?\*\/|^\s*\/\/.*$/gm, '');
      for (const [, spec] of code.matchAll(/(?:\bfrom\s*|\bimport\s*\(?\s*)['"]([^'"]+)['"]/g)) {
        if (spec.startsWith('.')) {
          if (!join(root, file, '..', spec).startsWith(root + '/')) issues.push({ dir, file, spec });
          continue;
        }
        if (['virtual:taro/api', 'virtual:taro/components', '@tarojs/components'].includes(spec)) continue;
        if (!deps.some((dep) => spec === dep || (!dep.startsWith(prefix) && spec.startsWith(dep + '/')))) issues.push({ dir, file, spec });
      }
    }
  }
  assert.deepEqual(issues, []);
});

test('every pinned TypeScript dependency matches this Web release', () => {
  for (const { dir } of packages.values()) {
    const { version, dependencies = {} } = JSON.parse(
      readFileSync(join('packages', dir, 'package.json'), 'utf8'),
    );
    for (const [name, range] of Object.entries(dependencies)) {
      if (name.startsWith(prefix) && !packages.has(name))
        assert.equal(range, version, dir + ' -> ' + name);
    }
  }
});

test('the release checks transitive TS packages and rejects mixed versions', async () => {
  const { lockedTypeScriptPackages } = await import('./ts-dependencies.mjs');
  const lock = [
    "  '@zhenbei/unilibs-rest-client@1.2.3':",
    "  '@zhenbei/unilibs-rest@1.2.3':",
    "  '@zhenbei/unilibs-rest@1.2.3': {}",
  ].join('\n');
  assert.deepEqual(lockedTypeScriptPackages(lock, '1.2.3'), [
    prefix + 'rest',
    prefix + 'rest-client',
  ]);
  assert.throws(
    () => lockedTypeScriptPackages(lock.replace('rest@1.2.3', 'rest@1.2.2'), '1.2.3'),
    /must match Web/,
  );
  assert.throws(
    () => lockedTypeScriptPackages(lock.replace('rest@1.2.3', 'rest@file:../rest.tgz'), '1.2.3'),
    /must match Web/,
  );
});

test('the design index exposes the shared guides and every Portal direction', () => {
  const index = readFileSync('designs/README.md', 'utf8');
  const styles = readdirSync('designs/portal', { withFileTypes: true }).filter((entry) => entry.isDirectory());
  assert.ok(styles.length > 0);
  for (const path of ['console', 'portal', ...styles.map(({ name }) => 'portal/' + name)]) {
    const guide = path + '/DESIGN.md';
    assert.ok(index.includes('](' + guide + ')'), guide);
    const source = readFileSync(join('designs', guide), 'utf8');
    assert.match(source, /^---\nversion: alpha\nname: /, guide);
    if (path.startsWith('portal/')) {
      assert.match(source, /\ncolors:\n/, guide);
      assert.match(source, /\ntypography:\n/, guide);
      assert.match(source, /^## .*Responsive Behavior/m, guide);
      assert.match(source, /^## .*Agent Prompt/m, guide);
    }
  }
});
