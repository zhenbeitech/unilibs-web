import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * 明快主题层回归测试（airy.css）
 *
 * 背景（2026-10-12 自宿主应用 styles/themes 上移正名）：
 * airy.css 是「明快」uiStyle 的形制/密度/纹理层，双作用域发行——整站切换走
 * html[data-ui-style] 通道，样张页走 .theme-scope 包裹层通道。本文件锚定
 * 作用域选择器与关键设计值，防后续调参时无意识破坏两通道一致性。
 */

// jsdom 环境会改写 import.meta.url，cwd 即包根，按工程根解析最稳（同 tokens.test.ts）。
// 先剥注释再定位：文件头注释里也会出现选择器字样，直接 indexOf 会命中注释。
const css = readFileSync(resolve(process.cwd(), 'src/themes/airy.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');

describe('airy.css 主题层', () => {
  it('文件存在且非空', () => {
    expect(css.length).toBeGreaterThan(0);
  });

  it('双作用域选择器：整站 data-ui-style 通道 + 样张页 .theme-scope 包裹层通道', () => {
    expect(css).toContain("html[data-ui-style='airy']");
    expect(css).toContain('.theme-scope-airy');
    // 旧标识符不得残留在选择器面（注释中的设计出处引用随注释剥除，不在断言面）
    expect(css).not.toContain('shengliang');
  });

  it('关键设计值：控件圆角 10px；暗色画布 #0b0d12', () => {
    expect(css).toContain('--ant-border-radius: 10px');
    expect(css).toContain('#0b0d12');
  });
});
