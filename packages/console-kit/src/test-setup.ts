/** jsdom 缺失的浏览器 API 桩（antd Grid/Table 的响应式监听依赖 matchMedia）。 */
Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: (query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: () => undefined,
    removeListener: () => undefined,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
    dispatchEvent: () => false,
  }),
});

/** jsdom 缺失的浏览器 API 桩（antd Drawer/Sider/横向 Menu overflow 走 rc resize-observer）。 */
class ResizeObserverStub {
  observe() {}
  unobserve() {}
  disconnect() {}
}
Object.defineProperty(globalThis, 'ResizeObserver', {
  writable: true,
  value: ResizeObserverStub,
});

/** jsdom 未实现 Element.scrollIntoView（命令面板活动行滚动跟随）。 */
Element.prototype.scrollIntoView = () => {};

// Mock CanvasRenderingContext2D：jsdom 无 canvas 后端，getContext('2d') 返回 null，
// zrender Layer.initContext 对返回值赋 dpr 即抛（display-charts 图表卡渲染冒烟测试，
// 2026-10-12 随积木上移自家族 console test/setup.ts 移植）。stub 只求「画布调用
// 不抛」——方法全部空转，仅补齐 zrender 会读返回值的少数几个；任意属性赋值
// （font/dpr/fillStyle…）放行。无测试消费 canvas 之外零影响。
const canvasNoop = () => undefined;
const canvas2dStub = new Proxy({} as CanvasRenderingContext2D, {
  get(_target, prop) {
    if (prop === 'measureText') return () => ({ width: 0 });
    if (prop === 'createLinearGradient' || prop === 'createRadialGradient' || prop === 'createConicGradient' || prop === 'createPattern') {
      return () => ({ addColorStop: canvasNoop });
    }
    if (prop === 'getLineDash') return () => [];
    return canvasNoop;
  },
  set() {
    return true;
  },
});

HTMLCanvasElement.prototype.getContext = (() => canvas2dStub) as unknown as typeof HTMLCanvasElement.prototype.getContext;
