# @zhenbei/unilibs-web-utils

Framework-independent browser helpers with one ESM entry point and TypeScript declarations.
Importing the package requires no DOM. Browser-specific functions check the environment when called.

```ts
import { copyText, getSafeStorage, resolveScreenMode } from '@zhenbei/unilibs-web-utils'

const screen = resolveScreenMode(768)
const storage = getSafeStorage()
const copied = await copyText('example')
```

## Migrating from @zhenbei/unilibs-utils 0.8

| Import from | Names or capabilities |
| --- | --- |
| @zhenbei/unilibs-base | Data helpers, logging, plugin core |
| @zhenbei/unilibs-http | HTTP contracts and ApiError |
| @zhenbei/unilibs-rest-client | RSQL construction and response parsing |
| @zhenbei/unilibs-antd-patterns | ProTable mappings and tableData |
| @zhenbei/unilibs-web-utils | LocalTokenStorage, copyText, cn, createBrowserStorageAdapter, safe storage, screen modes, sidebar sizes, menus, route metadata and theme preferences |
| @zhenbei/unilibs-console-kit | createLayoutStore, createPerModeLayoutStore and associated layout types |
| @zhenbei/unilibs-tanstack-kit | useStore, persistStore, Query cache helpers and ErrorHandlerConfig |

Register application routes using batchRegisterRouteMetadata instead of initializeRouteMetadata.
Use createMetadataRegistry per request when rendering user-specific routes on a server.
Keep the storage keys from saveTenantContext in the host. Replace getScopeRoleName,
getScopeRoleDescription, getSpecialRoleName and getSpecialRoleDescription with local translations.
Pass browser storage to SDKs at application startup. Use the same http version across
HTTP adapters and consumers to preserve ApiError identity.
