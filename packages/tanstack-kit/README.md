# @zhenbei/unilibs-tanstack-kit

React integration for TanStack Query, Router and Store. This package depends on
`@zhenbei/unilibs-react-runtime` for session, policy and feedback contracts.
Supply a feedback adapter there before reporting errors.

```ts
import { createQueryClientBootstrap } from '@zhenbei/unilibs-tanstack-kit';

const { getGlobalQueryClient, Provider } = createQueryClientBootstrap();
```

Create the bootstrap once per application. Supply an access port for route access checks.
Use `useStore` and `persistStore` for TanStack stores. The console-specific layout stores
are exported by `@zhenbei/unilibs-console-kit`.
