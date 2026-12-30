# @zhenbei/unilibs-taro-ui

Taro and NutUI components for React mini-apps and H5.
The host provides `@tarojs/components` through its Taro integration.

```tsx
import { EmptyState, SectionHeader, StatusTag } from '@zhenbei/unilibs-taro-ui';

export function Example({ refresh }: { refresh(): void }) {
  return <>
    <SectionHeader title="Overview" extra={<StatusTag text="Ready" tone="success" />} />
    <EmptyState description="No results" action={{ text: 'Refresh', onClick: refresh }} />
  </>;
}
```
