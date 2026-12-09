// @vitest-environment jsdom
// jsdom 不实现 Async Clipboard API（navigator.clipboard 缺席），须自装桩验证三态
import { afterEach, describe, expect, it, vi } from 'vitest';

import { copyText } from './clipboard';

function stubClipboard(writeText: (text: string) => Promise<void>): void {
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });
}

describe('clipboard', () => {
  afterEach(() => {
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: undefined });
  });

  it('copyText：成功路径透传文本并返回 true', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    stubClipboard(writeText);

    await expect(copyText('tenant-42')).resolves.toBe(true);
    expect(writeText).toHaveBeenCalledWith('tenant-42');
  });

  it('writeText 拒绝（权限/隐私模式）→ 静默降级返回 false，不抛出', async () => {
    stubClipboard(vi.fn().mockRejectedValue(new Error('NotAllowedError')));

    await expect(copyText('secret')).resolves.toBe(false);
  });

  it('navigator.clipboard 缺席（旧浏览器/非安全上下文）→ false', async () => {
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: undefined });

    await expect(copyText('anything')).resolves.toBe(false);
  });
});
