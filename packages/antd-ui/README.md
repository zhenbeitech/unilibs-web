# @zhenbei/unilibs-antd-ui

Ant Design controls, display components, charts, filters and navigation content primitives.
Import `@zhenbei/unilibs-antd-ui/ui.css` once. See the manifest for required peers,
including ECharts and React Query Builder. If you use the named Airy ECharts theme,
call `registerAiryEchartsTheme()` before creating the first chart.

```tsx
import { EmptyState, SectionHeader, StatusTag } from '@zhenbei/unilibs-antd-ui';

export function Example() {
  return <>
    <SectionHeader title="Overview" extra={<StatusTag text="Ready" tone="success" />} />
    <EmptyState title="No results" action={<button>Refresh</button>} />
  </>;
}
```

Use [AntD Patterns](../antd-patterns/) for form workflows and page composition.
[Console Kit](../console-kit/) supplies navigation shells, boot splash, command palette and themes.
