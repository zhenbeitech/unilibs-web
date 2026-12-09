import { bindComponents } from '@unilibs/ui-kit-core';
import { createDomKit } from './kit';

export { createDomKit } from './kit';
export { bindComponents } from '@unilibs/ui-kit-core';

/** console 预绑定组件：import { domComponents } from '@unilibs/ui-kit-dom' 即用 */
export const domComponents = bindComponents(createDomKit());
