# unilibs-web

> Part of the [unilibs](https://github.com/zhenbeitech) family.

Shared frontend template layer for TypeScript web and mini-app applications: a pnpm
monorepo of 17 packages covering browser utilities, UI kits, Taro transport,
DVML and FSML rendering, form design and React runtime mechanisms.
The [shared TypeScript packages](https://github.com/zhenbeitech/unilibs-ts#packages)
provide design tokens, HTTP and REST clients, schemas and the DVML engine.

Everything here is infrastructure — zero business domain code, zero host coupling.
Host differences (branding, menu vocabularies, theme values, backend endpoints) enter
exclusively through ports and props injection; packages in this repo never import
host application code.

## Architecture and design

**Web** is the family of frontend tools. Choose the experience by the task,
the implementation by the runtime, and the layout by the space available.
See the [中文架构与接入说明](docs/architecture.zh-CN.md) and the
[design guide index](designs/README.md).

| User goal | Design | Optional implementation |
|---|---|---|
| Operate a service, manage other accounts or review records | [Console · Modern Unilibs Design](designs/console/DESIGN.md) | `console-kit` with Ant Design controls |
| Browse a public site, buy an item, read or manage a personal account | [Portal principles](designs/portal/DESIGN.md) and a product style | `portal-kit` for shared React behavior, `taro-kit` for Taro integration |

A Taro storefront can share routes, validation, requests and state across
an H5 build and a WeChat mini program. The same H5 build can serve desktop
and phone browsers. Mobile layout, touch input and safe areas apply wherever
needed. A static site can use the design files without installing a package.

The editable guides live in `designs/`. Build and pack copy the Console
and Portal base guides into the corresponding packages. Edit the source guides.

### Breaking changes in 0.11 — migrating from the combined Portal package

Use matching builds of the split packages. Older combined releases have a
different export map. Keep the same application code for both Taro targets.

| Existing use | New import under `@zhenbei/unilibs-` |
|---|---|
| `useRequest`, `createStore`, `useStore`, overlay transitions | `portal-kit` |
| `createPersistStore` | `portal-kit` for browser or injected storage. Use `createTaroPersistStore` from `taro-kit` to retain Taro storage. |
| `usePageShow`, `usePageHide`, `usePageLifecycle`, `useRouteParams` | `taro-kit` |
| `createCssVarThemeSystem`, Button, Checkbox, Dialog, Popup, Skeleton | `taro-kit` |
| `portal-kit/portal.css` | `taro-kit/portal.css` with existing `--portal-*` values |

## Packages

Each name below has the npm prefix `@zhenbei/unilibs-`. Install the packages you import directly.
All 17 Web packages share their release version with the 12 TypeScript packages. Pin cross-repository dependencies exactly.

| Layer | Package | Responsibilities |
|---|---|---|
| Foundation | [web-utils](packages/web-utils/) | Browser storage, clipboard, navigation metadata, screen modes and theme contracts |
| Foundation | [react-runtime](packages/react-runtime/) | Sessions, access policies, external store subscriptions, logging, plugins and feedback ports |
| Foundation | [tanstack-kit](packages/tanstack-kit/) | Query bootstrapping, routing guards, auth error handling and Store adapters |
| Transport | [http-taro](packages/http-taro/) | Taro request and token storage adapters |
| UI | [icons](packages/icons/) | Semantic Lucide icons for React |
| UI | [antd-ui](packages/antd-ui/) | Ant Design controls, display components, charts, filters and content scrolling |
| UI | [shadcn-ui](packages/shadcn-ui/) | Base UI components, themes and Markdown |
| UI | [taro-ui](packages/taro-ui/) | Native Taro and NutUI state, label and section components |
| Pages | [antd-patterns](packages/antd-patterns/) | Table and form pages, search, breadcrumbs, actions and mutations |
| Applications | [console-kit](packages/console-kit/) | Five classic and two modern navigation shells, command palette, themes, settings and workbench |
| Applications | [portal-kit](packages/portal-kit/) | React requests, state, theme selection and overlay transitions |
| Adapters | [taro-kit](packages/taro-kit/) | Taro lifecycle, route parameters, storage, native theme bindings and controls |
| Documents | [dvml-renderer](packages/dvml-renderer/) | React renderer, materials and data binding for DVML |
| Forms | [form-renderer](packages/form-renderer/) | React FSML renderer with injectable platform controls |
| Forms | [form-designer-antd](packages/form-designer-antd/) | Ant Design visual designer for FSML |
| AI | [ai-assistant-core](packages/ai-assistant-core/) | Selection observation, overlays, streaming and editor adapters |
| AI | [ai-assistant-antd](packages/ai-assistant-antd/) | Ant Design interaction controls for the assistant core |

## Dependency boundaries

- Applications supply branding, routes, access rules, storage keys and business data.
- `react-runtime` requires React and stays independent of Ant Design and TanStack.
  `tanstack-kit` integrates Router, Query and Store without a UI library.
- `antd-patterns` and `console-kit` can be used independently. They share controls and
  the scroll context through `antd-ui`. Page patterns never import the application shell.
- Each package exposes one code entry. Web Utils ships ESM and declarations.
  The other packages use TypeScript source entries. Import CSS assets explicitly.

## Breaking changes in 0.10

Upgrade Web packages together. The following old names have no compatibility packages in this release.
The former `utils` package was split across `base`, `http` and `rest-client`.
Import ProTable conversions and tableData from `antd-patterns`, and LocalTokenStorage from `web-utils`.
Offset payloads use pagination.page. Table state keeps current.

| Former package | New import locations |
|---|---|
| `runtime-kit` | `react-runtime` for session, policies, feedback and route metadata. `tanstack-kit` for query, route guards, auth errors, `useStore` and `persistStore`. `console-kit` for menus, `PermissionGuard`, layout stores and themes. `antd-ui` for `FeedbackBridge`. |
| `ui-kit-core`, `ui-kit-dom`, `ui-kit-taro` | Import `StatusTag`, `SectionHeader` and `EmptyState` directly from `antd-ui` or `taro-ui`. Replace `bindComponents`, `createStatusTag` and kit factories with platform components and host tone mappings. |
| `ui-kit-antd` | `antd-ui` for controls, `NavContentDrawer` and `NavScrollModeProvider`. `antd-patterns` for `FormModal`. `console-kit` for shells, menu registry, command palette, startup, forbidden page, token and theme CSS. |
| `ui-patterns` | `antd-patterns` for page composition. `console-kit` for the settings drawer and selectors. |
| `form-designer` | `form-designer-antd` |
| `ai-assistant-react` | `ai-assistant-antd` |

Register the named Airy chart theme explicitly with `registerAiryEchartsTheme()` from
`antd-ui` when using it. Importing the UI entry no longer mutates the ECharts registry.

See the [console setup](packages/console-kit/README.md) for stylesheet order, the shared preference document
and route integration. For browser utilities from 0.8 see the [Web Utils guide](packages/web-utils/README.md).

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
"dependencies": { "@zhenbei/unilibs-web-utils": "0.11.0" }
```

```ts
import { resolveScreenMode } from '@zhenbei/unilibs-web-utils';

const mode = resolveScreenMode(window.innerWidth);
```

## npm releases

Branch pushes run the build, lint, type checks, tests and archive checks.
Only a pushed stable version tag such as `v1.2.3` can publish. The tagged
commit must be on `main` and the version must match every public package.
The Web job waits up to ten minutes for pinned TypeScript dependencies on npm.
Configure trusted publishing for new package names before tagging.

Configure each package's npm trusted publisher for
`zhenbeitech/unilibs-web`, workflow `publish-npm.yml`, environment `npm`,
with direct publishing allowed. Restrict the GitHub environment to release
tags. The publish job uses GitHub OIDC and needs no npm token.
If a release stops partway through, rerun the failed job. It checks the
integrity of existing versions before skipping them.

## License

[Apache-2.0](./LICENSE) © 2026 zhenbeitech
