import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * 主题基线回归测试（tokens.css）
 *
 * 背景（2026-10-11 三 console 菜单滚动条暗色刺眼）：antd cssVar 模式不把
 * `--ant-*` 落到 `:root`，ant-app 树外元素与嵌套隔离主题区（暗色侧栏）继承不到，
 * 语义 token 的 fallback 恒走浅色字面量，暗色漏白。本文件因此提供中性基线 +
 * 暗色双锚点；品牌经 `--brand-*` 间接（宿主只声明品牌种子，无结构）。
 */

// jsdom 环境会改写 import.meta.url，cwd 即包根，按工程根解析最稳。
// 先剥注释再定位：文件头注释里也会出现选择器字样，直接 indexOf 会命中注释。
const css = readFileSync(resolve(process.cwd(), 'src/tokens.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');

/** 取选择器所在声明块的正文（声明不含花括号，取首个配对即可） */
function extractBlock(selector: string): string {
  const at = css.indexOf(selector);
  if (at < 0) return '';
  const open = css.indexOf('{', at);
  const close = css.indexOf('}', open);
  return open < 0 || close < 0 ? '' : css.slice(open + 1, close);
}

function valueOf(block: string, token: string): string {
  const line = block
    .split(';')
    .map((s) => s.trim())
    .find((s) => s.startsWith(`${token}:`));
  return line ?? '';
}

/** 取「包含指定声明」的块正文（同选择器可能多块，按内容定位） */
function extractBlockContaining(token: string): string {
  let from = 0;
  for (;;) {
    const at = css.indexOf(`${token}:`, from);
    if (at < 0) return '';
    const open = css.lastIndexOf('{', at);
    const close = css.indexOf('}', at);
    if (open < 0 || close < 0) return '';
    const selStart = css.lastIndexOf('}', open) + 1;
    const block = { sel: css.slice(selStart, open).trim(), body: css.slice(open + 1, close) };
    if (block.sel === ':root' || block.sel.startsWith('html[data-theme')) return block.body;
    from = close;
  }
}

describe('tokens.css 暗色覆盖块', () => {
  const darkBlock = extractBlock("html[data-theme='dark']");

  it('存在暗色覆盖块，且双锚点（树外元素 + 暗色侧栏区域）', () => {
    expect(darkBlock).not.toBe('');
    // html 前缀把侧栏锚点抬到 (0,1,1)，压过宿主 .app 桥接层的 (0,1,0) 重声明
    expect(css).toMatch(/html\[data-theme='dark'\],\s*html \.ant-layout-sider-dark\s*\{/);
  });

  it('覆盖滚动条消费的 token，且 fallback 经 --brand-* 间接（宿主只声明品牌种子）', () => {
    expect(valueOf(darkBlock, '--color-border')).toContain('--ant-color-border');
    expect(valueOf(darkBlock, '--color-muted-foreground')).toContain('--ant-color-text-secondary');
    expect(valueOf(darkBlock, '--color-primary')).toContain('--brand-primary-dark');
    expect(valueOf(extractBlockContaining('--color-primary'), '--color-primary')).toContain('--brand-primary');
  });

  it('暗色 fallback 不落入浅色字面量', () => {
    expect(valueOf(darkBlock, '--color-border')).not.toContain('#d9d9d9');
    expect(valueOf(darkBlock, '--color-muted-foreground')).not.toContain('rgba(0, 0, 0');
  });

  it('覆盖普通元素消费面（ui.css 工具类 + 宿主骨架屏类）', () => {
    for (const token of ['--color-background', '--color-surface', '--color-foreground', '--color-accent', '--color-primary', '--color-bg-elevated', '--color-text-primary']) {
      expect(valueOf(darkBlock, token), `${token} 应有暗色覆盖`).not.toBe('');
    }
  });

  it('暗色字面量与 antd 暗色算法取值锚定（算法变更时人工同步）', () => {
    // theme.getDesignToken({ algorithm: darkAlgorithm }) 实算值（antd 6.6.3）；
    // antd 升级若改暗色算法，这里会失败——确认新值后同步本文件两处字面量。
    expect(valueOf(darkBlock, '--color-border')).toContain('#424242');
    expect(valueOf(darkBlock, '--color-surface')).toContain('#141414');
    expect(valueOf(darkBlock, '--color-primary')).toContain('#1668dc');
  });
});

describe('tokens.css 非颜色静态 token 与基础层', () => {
  it('收编三仓克隆的静态 token（圆角/间距/字体族）', () => {
    for (const token of ['--radius-lg', '--spacing-md', '--font-sans', '--font-weight-medium', '--transition-base', '--z-modal']) {
      expect(css, `${token} 应由基线持有`).toContain(`${token}:`);
    }
  });

  it('收编基础重置与滚动条基线（消费语义 token，随明暗切换）', () => {
    expect(css).toMatch(/\*\s*\{[^}]*scrollbar-color:\s*var\(--color-border\)/);
    expect(css).toContain('*::-webkit-scrollbar-thumb');
    expect(css).toContain('prefers-reduced-motion');
    expect(css).toMatch(/button,\s*\n?input,\s*\n?textarea,\s*\n?select\s*\{[^}]*font:\s*inherit/);
  });
});
