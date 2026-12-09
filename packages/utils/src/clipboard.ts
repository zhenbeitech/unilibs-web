/**
 * 剪贴板复制（家族同构域，2026-10-07）。
 *
 * navigator.clipboard 在非安全上下文（http）、隐私模式、失焦 iframe、旧浏览器下
 * 缺席或拒绝（writeText reject）——调用方不该为这些环境差异写分支，本函数一律
 * 静默降级返回 false，不抛错、不中断业务流；返回值供宿主决定回退提示。
 */

/** 剪贴板复制（隐私模式等失败场景静默降级，返回是否成功） */
export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}
