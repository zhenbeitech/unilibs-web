# @zhenbei/unilibs-console-kit

[Modern Unilibs Design](https://github.com/zhenbeitech/unilibs-web/blob/main/designs/console/DESIGN.md)
covers workspace layout, tokens and page patterns. Edit `designs/console/DESIGN.md`
in the repository. The package includes a copy beside this README.

React and Ant Design console layouts and appearance controls. Pass filtered menu nodes, brand,
header slots, responsive state, navigation callbacks and the page outlet via `NavShellProps`.
A host owns the routing and any account-specific storage key.

## Styles

Include a global reset (for example Ant Design reset or Tailwind Preflight) to remove browser body margins.
Import these styles once in the application entry, in order. Include the page patterns stylesheet only
when using that package. The modern shell variables and Ant Design overrides in `shell.css` apply
to the shell wrapper. The optional `themes/airy.css` supports the legacy Airy preset.

```css
@import 'antd/dist/reset.css';
@import '@zhenbei/unilibs-antd-ui/ui.css';
@import '@zhenbei/unilibs-antd-patterns/ui.css';
@import '@zhenbei/unilibs-console-kit/ui.css';
@import '@zhenbei/unilibs-console-kit/tokens.css';
@import '@zhenbei/unilibs-console-kit/themes/theme-packs.css';
@import '@zhenbei/unilibs-console-kit/shell.css';
```

## One preference store per application

The example creates one browser application. For SSR instantiate the store and provider per request.
When switching accounts, recreate the store with the new account key.

```tsx
import { ConfigProvider } from 'antd';
import { usePreferences } from '@zhenbei/unilibs-react-runtime';
import {
  BUILTIN_THEME_PACKS, ConsoleShell, ThemeWorkbench, createConsolePreferences,
  createConsoleSettingsDrawer, createDefaultSettings, createThemeProvider,
  createUnilibsThemeConfig, type NavShellProps,
} from '@zhenbei/unilibs-console-kit';

const defaults = createDefaultSettings('#1677ff');
const preferences = createConsolePreferences({
  storageKey: 'example:console:preferences',
  defaults,
  shellModes: ['kit', 'dual-rail', 'studio-top'] as const,
  defaultShellMode: 'dual-rail',
  allowedPackIds: BUILTIN_THEME_PACKS.map(pack => pack.id),
});
const { ThemeProvider, useThemeContext } = createThemeProvider({
  preferences, defaults, themePacks: BUILTIN_THEME_PACKS,
  createThemeConfig: createUnilibsThemeConfig,
});

export const SettingsDrawer = createConsoleSettingsDrawer({ preferences });
export const AppearancePage = () => <ThemeWorkbench preferences={preferences} />;

function Layout(props: NavShellProps) {
  const { layout } = usePreferences(preferences);
  const { themeConfig } = useThemeContext();
  return (
    <ConfigProvider theme={themeConfig}>
      <ConsoleShell {...props} mode={layout.shellMode} navLayout={layout.navLayout}
        theme={layout.navTheme} scrollMode={layout.scrollMode}
        fixedHeader={layout.fixedHeader} fixSidebar={layout.fixSidebar} />
    </ConfigProvider>
  );
}

export function Application(props: NavShellProps) {
  return <ThemeProvider><Layout {...props} /></ThemeProvider>;
}
```

Mount the drawer under the provider with controlled `open` and `onClose` props.
Pass `onOpenWorkbench` to its factory to close the drawer and open the host's appearance route.
The workbench accepts a custom `preview` node. Both surfaces honor the store's allowed layouts,
shells and pack IDs. Supply the same custom `themePacks` and `registry` wherever used.

The `kit` mode delegates to the classic, mixed, top, rail or workspace registry entry.
The two modern modes use top-level menu groups as navigation sections and their children
as contextual links. Use `preferences.setNavigation('kit', 'mixed')` to switch atomically.
For classic layout collapse state, use `createPerModeLayoutStore({ preferences })` and
call `dispose()` when the app exits.

The workbench imports and exports the entire versioned console document. Invalid imports
leave the current settings intact. For appearance-only transfers use the separate
`exportThemeProfile` and `parseThemeProfile` APIs. Use `getStatus()` to distinguish
persistent, memory-only, invalid and unsupported storage states.
