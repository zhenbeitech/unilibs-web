# unilibs-web

> Part of the [unilibs](https://github.com/zhenbeitech) family.

Shared frontend template layer for TypeScript web and mini-app applications: a pnpm
monorepo of 22 packages covering design tokens, UI kits, an HTTP stack, document/form
DSLs (DVML/FSML), a form renderer, and React runtime mechanisms.

Everything here is infrastructure — zero business domain code, zero host coupling.
Host differences (branding, menu vocabularies, theme values, backend endpoints) enter
exclusively through ports and props injection; packages in this repo never import
host application code.

## Package overview

### Foundations

| Package | Description |
|---|---|
| `@unilibs/design-tokens` | Design tokens L0: tone semantics and the `defineTokens` composition API (structure lives here, color values are owned by the host) |
| `@unilibs/utils` | Isomorphic utility layer in 22 domains: `cn`, `rsql`, `safe-storage`, `transformers`, layout helpers, logging, and more |

### HTTP stack

| Package | Description |
|---|---|
| `@unilibs/http` | `HttpAdapter` core: fetch platform implementation, single-flight 401 refresh, token storage, SSE parsing (zero third-party transport dependencies) |
| `@unilibs/http-ky` | ky v2 transport (`KyHttpAdapter`: automatic 5xx retry, hooks mapping, single-flight 401 refresh) |
| `@unilibs/http-taro` | Taro platform transport (`TaroHttpAdapter` + `TaroTokenStorage`); install only in Taro hosts |
| `@unilibs/rest-client` | REST standard protocol package: `problem+json` error parsing, pagination/cursor/count envelopes, list query assembly |

### UI kits (dual-track)

| Package | Description |
|---|---|
| `@unilibs/ui-kit-core` | Kit-chain core layer: framework-neutral base components |
| `@unilibs/ui-kit-dom` | DOM-track shape layer |
| `@unilibs/ui-kit-taro` | Taro-track shape layer |
| `@unilibs/ui-kit-antd` | AntD-track desktop console top-level kit plus a prebuilt `ui.css` |
| `@unilibs/shadcn-ui` | shadcn-track base components: Base UI primitives plus a prebuilt `ui.css` |
| `@unilibs/ui-patterns` | Page pattern layer: `TablePage` and other full-page recipe components |
| `@unilibs/portal-kit` | C-end micro-portal kit (Taro H5/weapp): multi-theme factory, zero-dependency store, `useRequest`, lifecycle hooks |

### DVML (document DSL)

| Package | Description |
|---|---|
| `@unilibs/dvml-schema` | DVML schema definitions and ajv validation |
| `@unilibs/dvml-core` | DVML engine: document patch / diff / apply data kernel (no React) |
| `@unilibs/dvml-renderer` | React renderer for DVML documents |

### FSML (form DSL)

| Package | Description |
|---|---|
| `@unilibs/form-schema` | FSML form schema and ajv validation |
| `@unilibs/form-renderer` | React form renderer for FSML forms |
| `@unilibs/form-designer` | Optional AntD form designer for FSML |

### Runtime mechanisms

| Package | Description |
|---|---|
| `@unilibs/runtime-kit` | React runtime mechanisms: access, navigation, auth, feedback, query, preferences, and more |

### AI assistant

| Package | Description |
|---|---|
| `@unilibs/ai-assistant-core` | AI assistant interaction kernel: selection observation, overlay engine, streaming session state |
| `@unilibs/ai-assistant-react` | React bindings for `@unilibs/ai-assistant-core` |

## Layering

Dependency direction is strictly one-way — packages in this repo are consumed by
host application layers, never the reverse:

```
api-sdk  ←  api-client  ←  runtime  ←  apps        (host-owned layers)
                ↑            ↑
        @unilibs/http    @unilibs/runtime-kit, @unilibs/ui-*
                     ↑
          @unilibs/utils, @unilibs/design-tokens  (this repo's base)
```

- Host-owned layers (`api-sdk`, `api-client`, `runtime`, `apps`) sit on top and wire
  in ports/props.
- Guard tests across packages enforce this at CI time (layering tests scan imports
  and fail on upward dependencies).
- Each package exposes a single export entry (`src/index.ts`); prebuilt CSS artifacts
  (`ui.css`) are the only additional release surface.

## Getting started

Requirements: Node.js >= 22, pnpm >= 12.

```bash
pnpm install
pnpm typecheck   # typecheck all packages
pnpm test        # run all package test suites
```

Consume a package from a host app:

```jsonc
// package.json
"dependencies": { "@unilibs/http": "workspace:*" }
```

```ts
import { FetchHttpAdapter } from '@unilibs/http';
```

## License

[Apache-2.0](./LICENSE) © 2026 zhenbeitech
