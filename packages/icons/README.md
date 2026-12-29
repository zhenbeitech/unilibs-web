# @zhenbei/unilibs-icons

Shared semantic icons for React. This package uses Lucide and has no component
library or theme dependency. Import named components from the package root.
Each export maps a UI intent to a glyph, so a glyph can change in one place.

```tsx
import { AddIcon, DeleteIcon, SearchIcon } from '@zhenbei/unilibs-icons';

<button><AddIcon /> Add</button>
<button aria-label="Delete"><DeleteIcon size={16} /></button>
<SearchIcon size={20} aria-label="Search" />
```

- Icons inherit text color and default to `1em` with a 1.75 stroke. Use 16px
  for menus, 18px for navigation rails and 20–24px for larger actions.
- Decorative icons are hidden from assistive technology. Give icon-only
  controls an accessible name. A labelled standalone icon has the image role.
- SVG props, classes and refs pass through to the SVG. Consumers control
  animation, visibility and spacing. The optional `inline-block` utility
  supports text alignment in applications with a CSS reset.
- Keep brand marks, product menu keys and non-DOM renderers in their own
  adapters. Map server keys to explicitly imported components. Avoid loading
  the whole catalog dynamically in production.
- Add new semantic names in [the catalog](src/icons.tsx), grouped by intent.
  Run `pnpm test` in this package to render every export.
