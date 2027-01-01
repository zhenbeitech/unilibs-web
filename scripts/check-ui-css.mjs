// ui.css 完整性检查（挂根 pnpm lint）——堵「库类静默不编译」家族级坑：
//   1) dist/ui.css 必须存在且含哨兵类（忘了重跑 build:css 直接报错）；
//   2) 产物不得残留 :root/:host 变量块（token 取值必须归宿主，剥除失效即报错）；
//   3) 源码新引用语义 token 而未在 theme-stub.css 登记 → 类不会生成，报错并给出登记指引。
// 语义 token 候选宇宙 = shadcn 主题词汇；AntD 阵营契约 v1 子集见各包 theme-stub.css。
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const root = new URL('..', import.meta.url).pathname;

const PKGS = [
  {
    name: '@zhenbei/unilibs-console-kit',
    dir: 'console-kit',
    sentinels: ['.min-h-12', '.splash-screen', '.bg-background'],
  },
  {
    name: '@zhenbei/unilibs-antd-ui',
    dir: 'antd-ui',
    sentinels: ['.w-9', '.h-9', 'hover\\:bg-accent', '.animate-logo-draw', 'logo-pulse-dot', '.bg-primary', '.bg-background'],
  },
  {
    name: '@zhenbei/unilibs-antd-patterns',
    dir: 'antd-patterns',
    sentinels: ['.lg\\:p-8', '.bg-background', '.border-border'],
  },
  {
    name: '@zhenbei/unilibs-shadcn-patterns',
    dir: 'shadcn-patterns',
    sentinels: ['.bg-background', '.border-border', '.text-foreground'],
  },
];

// shadcn 主题词汇表族（语义 token 全集）；类引用形态如 bg-accent / text-muted-foreground / border-border
const SEMANTIC_TOKENS = new Set([
  'background', 'foreground', 'card', 'card-foreground', 'popover', 'popover-foreground',
  'primary', 'primary-foreground', 'secondary', 'secondary-foreground',
  'muted', 'muted-foreground', 'accent', 'accent-foreground',
  'destructive', 'destructive-foreground', 'border', 'input', 'ring',
  'sidebar', 'sidebar-foreground', 'sidebar-primary', 'sidebar-primary-foreground',
  'sidebar-accent', 'sidebar-accent-foreground', 'sidebar-border', 'sidebar-ring',
]);
const VARIANT_PREFIX = '(?:(?:hover|focus|active|disabled|group-hover|first|last|lg|md|sm|xl|data-[^:]+):)*';
// 前缀集不含 fill/stroke：fill-card / fill-card-surface 是运行时 CSS 标记类，非 token 工具类
const CLASS_TOKEN_RE = new RegExp(
  `^${VARIANT_PREFIX}(?:bg|text|border|ring|divide|outline|shadow|from|via|to)-([a-z][a-z0-9-]*?)(?:\\/\\d+)?$`,
);
const WORD_RE = /[A-Za-z0-9:./#[\]&#_-]+/g;

function walkTs(dir, out = []) {
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    const st = statSync(full);
    if (st.isDirectory()) walkTs(full, out);
    // Tests contain CSS variable names as assertion data, including "text-secondary".
    else if (/\.tsx?$/.test(entry) && !/\.(test|spec)\.tsx?$/.test(entry)) out.push(full);
  }
  return out;
}

const failures = [];

for (const pkg of PKGS) {
  const srcDir = join(root, 'packages', pkg.dir, 'src');
  const stubPath = join(root, 'packages', pkg.dir, 'css-build', 'theme-stub.css');
  const cssPath = join(root, 'packages', pkg.dir, 'dist', 'ui.css');

  // (1) 产物存在 + 哨兵类
  let css = '';
  try {
    css = readFileSync(cssPath, 'utf8');
  } catch {
    failures.push(`${pkg.name}: dist/ui.css 不存在——库源码改动后需重跑 pnpm --filter ${pkg.name} build:css`);
    continue;
  }
  for (const sentinel of pkg.sentinels) {
    if (!css.includes(sentinel)) {
      failures.push(`${pkg.name}: dist/ui.css 缺哨兵类 ${sentinel}——重跑 pnpm --filter ${pkg.name} build:css`);
    }
  }

  // (2) :root 剥除（跳过 @supports 条件块里的选择器文本）
  if (/:root\s*\{|:host\s*\{/.test(css.replace(/@supports[^{]*\{/, ''))) {
    failures.push(`${pkg.name}: dist/ui.css 残留 :root/:host 变量块（token 取值会覆盖消费方主题）——检查 scripts/build-css.mjs 剥除逻辑`);
  }

  // (3) 源码引用的语义 token ⊆ theme-stub 登记集
  const stub = readFileSync(stubPath, 'utf8');
  const registered = new Set([...stub.matchAll(/--color-([a-z0-9-]+):/g)].map((m) => m[1]));
  const used = new Set();
  for (const file of walkTs(srcDir)) {
    for (const word of readFileSync(file, 'utf8').match(WORD_RE) ?? []) {
      const m = word.match(CLASS_TOKEN_RE);
      if (m && SEMANTIC_TOKENS.has(m[1])) used.add(m[1]);
    }
  }
  for (const token of used) {
    if (!registered.has(token)) {
      failures.push(
        `${pkg.name}: 源码引用语义 token "${token}" 未在 css-build/theme-stub.css 登记（该类不会编译）——登记 --color-${token} 后重跑 build:css`,
      );
    }
  }
}

if (failures.length > 0) {
  console.error(`✗ ui.css 完整性检查未通过（${failures.length} 项）：`);
  for (const f of failures) console.error(`  - ${f}`);
  process.exit(1);
}
console.log('✓ ui.css 完整性检查通过（antd-ui / antd-patterns / console-kit / shadcn-patterns）');
