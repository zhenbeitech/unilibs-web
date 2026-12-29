import { bindComponents } from '@zhenbei/unilibs-ui-kit-core';
import { createTaroKit } from './kit';

export { createTaroKit } from './kit';
export { bindComponents } from '@zhenbei/unilibs-ui-kit-core';

/** user 预绑定组件：import { taroComponents } from '@zhenbei/unilibs-ui-kit-taro' 即用 */
export const taroComponents = bindComponents(createTaroKit());
