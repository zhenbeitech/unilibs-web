# unilibs-web

> Part of the [unilibs](https://github.com/zhenbeitech) family.

Shared frontend template layer for TypeScript web and mini-app applications: a pnpm
monorepo of 16 packages covering browser utilities, UI kits, Taro transport,
DVML and FSML rendering, form design and React runtime mechanisms.
The [shared TypeScript packages](https://github.com/zhenbeitech/unilibs-ts#shared-packages)
provide design tokens, HTTP and REST clients, schemas and the DVML engine.

Everything here is infrastructure — zero business domain code, zero host coupling.
Host differences (branding, menu vocabularies, theme values, backend endpoints) enter
exclusively through ports and props injection; packages in this repo never import
host application code.

## Package overview

### Foundations

| Package | Description |
|---|---|
| [`@zhenbei/unilibs-web-utils`](packages/web-utils/) | Framework-independent clipboard, storage, layout, navigation, class names and theme utilities |

### Taro transport

| Package | Description |
|---|---|
| `@zhenbei/unilibs-http-taro` | Taro platform transport (`TaroHttpAdapter` + `TaroTokenStorage`); install only in Taro hosts |

### UI kits (dual-track)

[`@zhenbei/unilibs-icons`](packages/icons/) supplies semantic Lucide icons for both desktop React tracks.

| Package | Description |
|---|---|
| `@zhenbei/unilibs-ui-kit-core` | Kit-chain core layer: framework-neutral base components |
| `@zhenbei/unilibs-ui-kit-dom` | DOM-track shape layer |
| `@zhenbei/unilibs-ui-kit-taro` | Taro-track shape layer |
| `@zhenbei/unilibs-ui-kit-antd` | AntD-track desktop console top-level kit plus a prebuilt `ui.css` |
| `@zhenbei/unilibs-shadcn-ui` | shadcn-track base components: Base UI primitives plus a prebuilt `ui.css` |
| `@zhenbei/unilibs-ui-patterns` | Page pattern layer: `TablePage` and other full-page recipe components |
| `@zhenbei/unilibs-portal-kit` | C-end micro-portal kit (Taro H5/weapp): multi-theme factory, zero-dependency store, `useRequest`, lifecycle hooks |

### DVML (document DSL)

| Package | Description |
|---|---|
| `@zhenbei/unilibs-dvml-renderer` | React renderer for DVML documents |

### FSML (form DSL)

| Package | Description |
|---|---|
| `@zhenbei/unilibs-form-renderer` | React form renderer for FSML forms |
| `@zhenbei/unilibs-form-designer` | Optional AntD form designer for FSML |

### Runtime mechanisms

| Package | Description |
|---|---|
| `@zhenbei/unilibs-runtime-kit` | React runtime mechanisms: access, navigation, auth, feedback, query, preferences, and more |

### AI assistant

| Package | Description |
|---|---|
| `@zhenbei/unilibs-ai-assistant-core` | AI assistant interaction kernel: selection observation, overlay engine, streaming session state |
| `@zhenbei/unilibs-ai-assistant-react` | React bindings for `@zhenbei/unilibs-ai-assistant-core` |

## Layering

Dependency direction is strictly one-way — packages in this repo are consumed by
host application layers, never the reverse:

```
api-sdk  ←  api-client  ←  runtime  ←  apps        (host-owned layers)
                ↑            ↑
        @zhenbei/unilibs-http    @zhenbei/unilibs-runtime-kit, @zhenbei/unilibs-ui-*
                     ↑
          @zhenbei/unilibs-utils (unilibs-ts)    @zhenbei/unilibs-web-utils
```

- Host-owned layers (`api-sdk`, `api-client`, `runtime`, `apps`) sit on top and wire
  in ports/props.
- Guard tests across packages enforce this at CI time (layering tests scan imports
  and fail on upward dependencies).
- Each package exposes one code entry. Web Utils ships ESM and declarations in
  `dist`. Other packages retain their TypeScript entry points and CSS assets.

## Migration to 0.9

All 16 packages share the same version as the 12 packages in unilibs-ts.
Use [the migration guide](packages/web-utils/README.md) to update imports.
The workspace installs the matching shared TypeScript packages from npm.
For local integration with unpublished changes, build and pack unilibs-ts
and use temporary `file:` overrides for the affected packages.

## Console content width

The settings drawer from `@zhenbei/unilibs-ui-patterns` lets users choose
`Fluid` (default) or `Fixed` (centered, up to 1440px). The runtime theme
provider persists `layoutPreferences.contentWidth`. All five built-in navigation
layouts apply it to page content, keeping navigation and scrollbars in place.

Custom layouts can wrap their page outlet with `NavScrollModeProvider` from
`@zhenbei/unilibs-ui-kit-antd` inside the full-width scroll container. For a
custom settings panel, import `ContentWidthSelector` from
`@zhenbei/unilibs-ui-patterns` and bind it to the same preferences.

```tsx
<ContentWidthSelector
  value={layoutPreferences.contentWidth}
  onChange={(contentWidth) => updateLayoutPreferences({ contentWidth })}
/>
```

## Getting started

Requirements: Node.js >= 22, pnpm >= 12.

```bash
pnpm install
pnpm build       # compile web-utils and build CSS
pnpm typecheck   # typecheck all packages
pnpm test        # run all package test suites
```

Consume a package from a host app:

```jsonc
// package.json
"dependencies": { "@zhenbei/unilibs-web-utils": "0.9.0" }
```

```ts
import { resolveScreenMode } from '@zhenbei/unilibs-web-utils';

const mode = resolveScreenMode(window.innerWidth);
```

## npm releases

Branch pushes run the build, lint, type checks, tests and archive checks.
Only a pushed stable version tag such as `v1.2.3` can publish. The tagged
commit must be on `main` and the version must match every public package.
Push the matching tag to both repositories. The Web job waits up to ten
minutes for the TypeScript dependencies on npm.

Configure each package's npm trusted publisher for
`zhenbeitech/unilibs-web`, workflow `publish-npm.yml`, environment `npm`,
with direct publishing allowed. Restrict the GitHub environment to release
tags. The publish job uses GitHub OIDC and needs no npm token.
If a release stops partway through, rerun the failed job. It checks the
integrity of existing versions before skipping them.

## License

[Apache-2.0](./LICENSE) © 2026 zhenbeitech
