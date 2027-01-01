// 构建 ui.css：tailwind CLI 产物 → 剥除 :root/:host 变量块（运行期取值归消费方 themes.css），保留 keyframes
import { execSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
const root = new URL('..', import.meta.url).pathname;
execSync('npx @tailwindcss/cli -i css-build/input.css -o dist/ui.raw.css --minify', { stdio: 'inherit', cwd: root });
const raw = readFileSync(`${root}dist/ui.raw.css`, 'utf8');
const stripped = raw
  .replace(/@layer theme\s*\{(?:[^{}]|\{[^{}]*\})*\}/g, (m) => (m.includes('@keyframes') ? m : ''))
  .replace(/:root\s*,?\s*:host\s*\{[^}]*\}/g, '')
  .replace(/(^|\})\s*:root\s*\{[^}]*\}/g, '$1');
writeFileSync(`${root}dist/ui.css`, `/* @zhenbei/unilibs-shadcn-patterns 预编译 utilities——token 类引用 var(--color-*)，取值来自消费方 themes.css；由 scripts/build-css.mjs 生成，请勿手改 */\n${stripped}\n`);
