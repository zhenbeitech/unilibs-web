---
version: alpha
name: Modern Unilibs Design
description: "An identity-first operations console. Quiet navigation frames a single working surface. Stable columns, fine separators and a restrained violet accent support repeated work in light and dark modes."
colors:
  frame: "#f5f5f8"
  surface: "#ffffff"
  subtle: "#f4f4f7"
  heading: "#09090b"
  body: "#18181b"
  secondary: "#52525b"
  primary: "#6c47ff"
  success: "#10b981"
  warning: "#f59e0b"
  error: "#ef4444"
typography:
  page-title:
    fontFamily: Inter
    fontSize: 20px
    fontWeight: 600
    lineHeight: 28px
  body:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: 400
  record:
    fontFamily: Inter
    fontSize: 13.5px
    fontWeight: 400
  column-label:
    fontFamily: Inter
    fontSize: 11.5px
    fontWeight: 600
    letterSpacing: 0.03em
rounded:
  control: 9px
  inner: 12px
  panel: 14px
  overview: 18px
spacing:
  toolbar-to-table: 12px
  grid: 14px
  stack: 20px
components:
  panel:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.panel}"
  table-header:
    backgroundColor: "{colors.subtle}"
    textColor: "{colors.secondary}"
    typography: "{typography.column-label}"
  primary-button:
    backgroundColor: "{colors.primary}"
    rounded: "{rounded.control}"
---

# Modern Unilibs Design

Design for someone who opens a workspace, finds a person, checks their access
and changes one setting. They should be able to tell **where they are, whose
record they are editing and what will change** without opening a menu.

This guide defines one visual language for the Modern Unilibs Design theme
(persisted as `clerk` for compatibility). It applies to any resource, including teams, credentials and projects.
The shell, density and appearance are independent preferences.

**Source and modifications.** Adapted from Supabase Studio's
[Studio UI Patterns](https://github.com/supabase/supabase/blob/7b325765ec4c46986819a29066fcedf502949ffb/.agents/skills/studio-ui-patterns/SKILL.md)
at [`7b325765ec4c`](https://github.com/supabase/supabase/commit/7b325765ec4c46986819a29066fcedf502949ffb)
([Apache License 2.0](https://github.com/supabase/supabase/blob/7b325765ec4c46986819a29066fcedf502949ffb/LICENSE)).
This adaptation retains the eleven Studio topics and their order. It replaces
the original component choices and examples with a Modern Unilibs Design visual system,
page recipes and a [local implementation map](#implementation-map).
The visual references below inform design decisions. Measurements and colors
come from Unilibs. No external theme, font download or branded asset is required.

## Compose the House Stack

### Visual direction

| Reference | Decision for Modern Unilibs Design | What to look for on screen |
|---|---|---|
| [Clerk · user profile](https://clerk.com/docs/guides/dashboard/user-profile) and [account control](https://clerk.com/components/user-button) | Give identities a recognizable shape and keep account context close | A small avatar, a clear name and one subdued identifier travel together from list to detail |
| [Linear · interface redesign](https://linear.app/now/how-we-redesigned-the-linear-ui) | Put repeated work on a stable grid and quiet the surrounding controls | Names line up, secondary metadata recedes and hover never moves a column |
| [Vercel Geist · colors](https://vercel.com/geist/colors) and [typography](https://vercel.com/geist/typography) | Use neutral surfaces, deliberate type contrast and one line per boundary | Adjacent regions share a divider. Numbers align. Only technical values use monospace |

Start with Clerk's identity hierarchy. Apply Linear's economy to the rows and
Vercel's restraint to the surrounding surfaces. Keep the existing violet seed
and type stack throughout. A page must still make sense in grayscale.

**Order of attention.** First the current object or collection, then its state
and primary task, then supporting metadata. In the shell, keep the signed-in
operator and workspace switcher in fixed positions. In the page, put the
record being edited beside the heading. Never use the operator's avatar as
a fallback for the subject of a record.

### Color and surfaces

The front matter gives light-mode design targets. Read live theme values at runtime.
Use the frame for navigation and gutters, the canvas for work, and an elevated
surface for temporary decisions. In dark mode, separate planes with lightness
and a soft edge. Shadow alone disappears against the frame.

| Role | Light | Dark | Application |
|---|---|---|---|
| Frame | `#f5f5f8` | `#09090b` | Workspace surround |
| Icon rail | `#f1f1f6` | `#0d0d10` | Domain switcher |
| Canvas | `#ffffff` | `#111114` | Main work surface and context panel |
| Subtle fill | `#f4f4f7` | `#18181c` | Column headings and row hover |
| Hairline | `rgba(9,9,11,.08)` | `rgba(255,255,255,.085)` | Shared edge between neighbors |
| Heading | `#09090b` | `#fafafa` | Object name and page heading |
| Body | `#18181b` | `#e4e4e7` | Values and descriptions |
| Secondary | `#52525b` | `#a1a1aa` | Identifiers, hints and timestamps |
| Raised surface | `#ffffff` | `#18181c` | Menus and dialogs |

Use the primary seed `#6c47ff` through the active accent. Give one command in
the current task a solid fill. Use a tint for selection and a ring for focus.
A drawer takes priority over the page behind it. Ordinary row actions can be
quiet text or icons. Keep red for risk, amber for attention and green for a
confirmed positive state. Pair each with text or a recognizable symbol.
Roles, categories and counts normally stay neutral.

### Type, rhythm and shape

Use the kit's Inter-first stack with local script fallbacks. Align labels,
controls and data to a common start edge. Use weight and proximity before
adding a new container.

| Element | Modern Unilibs Design baseline | Rule |
|---|---|---|
| Page title | 20/28 px, 600 | One per page. Add a 13 px subtitle only for scope or consequences |
| Section / body | 14 px, 600 / 400 | Subheadings sit closer to their content than the previous group |
| Record / metadata | 13.5 px / 12–13 px | Name first. Keep an optional second line short and stable across rows |
| Column heading | 11.5 px, 600, 0.03em | Short labels. Preserve native scripts and technical strings |
| Status | 12/20 px, 500 | A small dot and label or one low-contrast badge |
| Numeric values | Tabular figures | Right-align comparable quantities. Keep units and precision consistent |

- Keep 12 px from toolbar to table, 14 px between peer panels and 20 px
  between sections. A standalone panel uses 18 px vertical and 20 px horizontal
  padding. A table uses its own cell padding all the way to the edge.
- The shell uses 9 px controls, 12 px inner corners, 14 px panels and 18 px
  overview corners. Match the outer radius only on exposed edges. Joined search
  controls share one outline and square inner edges.
- Standard control heights are 30, 34 and 38 px for compact, comfortable and
  spacious settings. Keep adjacent controls on the same baseline. Use the
  selected density and surface preferences. Avoid per-page overrides.
- Reuse small outline icons from one family. Keep the same glyph for a command
  in the rail, menus and search. Reserve filled marks for meaningful state.

### Interaction states

| State | Visible change | Keep stable |
|---|---|---|
| Rest | Neutral text, quiet outline, transparent secondary actions | Label and target area |
| Hover | Subtle surface change, stronger text | Row height, icon position and reserved action width |
| Keyboard focus | Visible high-contrast focus indicator with a soft accent halo where supported | The current selection remains identifiable |
| Selected | Persistent checkmark, active marker or accented label with tint | Distinct from temporary hover |
| Busy | Local progress indicator and duplicate submission prevention | Button width, field values and row position |
| Disabled or read-only | Explain the restriction. Render readable values as text when editing is unavailable | Legibility and access to the explanation |

Use brief color changes for scanning (120 ms rows, 140 ms rail controls).
Reserve movement for a change of region such as expanding navigation.
Respect reduced-motion preferences. No page entrance animation on routine navigation.

### Implementation map

**Ant Design supplies underlying controls and interaction mechanics only.**
Modern Unilibs Design owns typography, color, density, shape, hierarchy and elevation.
Resolve appearance centrally in the theme provider and shell. Avoid importing
another preset, adding a page-wide reset, or copying library demo styling.
Translate these decisions through existing primitives before adding markup.

| Concern | Adapter |
|---|---|
| Application | `@zhenbei/unilibs-console-kit` supplies `ConsoleShell`, `CommandPalette`, `ThemeWorkbench` and `CLERK_THEME_PACK`. The host owns the authorized menu tree, routes, storage keys and shortcuts |
| Shared controls | `@zhenbei/unilibs-antd-ui` supplies `PageHeader`, `QueryFilterDrawer`, `NavContentDrawer`, `UuidText`, `EmptyState` and chart cards |
| Page patterns | `@zhenbei/unilibs-antd-patterns` supplies `TablePage`, `TableActions`, `FormPage` and `FormActions`. Use `createFillCardFamily` with the host dark-mode hook for custom arrangements |
| Shell appearance | Use `--console-bg`, `--console-surface`, `--console-surface-subtle`, `--console-border`, `--console-text` and `--console-accent` within the shell |
| Controls and portals | Map theme values through `createUnilibsThemeConfig` and `ConfigProvider`. Use provider tokens such as `colorText`, `colorPrimary` and `colorBgElevated` outside shell CSS scope. The 8 px medium base radius can resolve to a 9 px shell control |
| Forms and overlays | Use `Form.Item` for field associations and errors, `Drawer` for contextual editing, `Modal` or the contextual `App.useApp()` modal for decisions, and `Alert` for local warnings |

Follow the [setup guide](../../packages/console-kit/README.md) for CSS order. Check the [theme pack](../../packages/console-kit/src/preferences/theme-packs.ts),
[component scales](../../packages/console-kit/src/preferences/theme-config.ts), [surface styles](../../packages/console-kit/src/themes/theme-packs.css)
and [shell styles](../../packages/console-kit/src/shell.css) when the implementation changes. The numbers
above describe the baseline. The page recipes below are design requirements
for the host, including behaviors that need application state.

## Layout

Keep the shell mounted across routes. Give the page one vertical scroll
owner. Carry the gray surround into the gaps between working regions. Where
the shell provides an inset canvas, let its outer edge be the page boundary.

| Desktop shell | Geometry | Use |
|---|---|---|
| `dual-rail` | 56 px icon rail, collapsible 216 px context panel, 52 px top bar | Default choice for a new multi-domain workspace |
| `studio-top` | 54 px header, 44 px domain row, optional 208 px local navigation | A small set of domains or a wide overview |

Keep the user's saved shell when changing the theme. Use a constrained reading
column for settings, normal canvas width for lists and details, and full available
width for logs, grids and editors. The fixed-width option caps content at 1440 px.

### Record detail

```text
Workspace / Members
[AC] Alex Chen     Active                            [Edit]  ⋯
     alex@example.org                        Copy identifier
Overview     Access     Activity
─────────────────────────────────────────────────────────────
Membership                          Security
Role           Editor               Sign-in       SSO
Team           Operations           Last active   14 min ago
```

Keep one identity header across views. Use initials or a neutral glyph when an
image is missing. Put the disambiguating value below the name and the full
identifier behind a copy affordance when appropriate. Use related label/value
pairs on a common grid. Separate groups with space. Reserve independent cards
for sections with their own actions, loading or error state.

### Other page shapes

- **Overview.** Put scope and period before a short metric row. Follow it with
  one trend and a work queue. A restrained accent glow can sit behind the
  summary. Keep the queue and chart backgrounds plain.
- **Settings.** Group fields by decision. Align labels and descriptions on a
  shared edge and isolate irreversible actions at the end.
- **Sign-in.** Center a bounded form with a small brand mark, one primary
  path, quiet alternative methods and inline errors. Omit workspace navigation.
- **Narrow screens.** Move navigation into an overlay. Let the toolbar wrap,
  stack detail groups and metrics, and allow a drawer to fill the viewport.
  Keep identity and context visible. Confine horizontal scrolling to wide data.

[Upstream list composition](https://github.com/supabase/supabase/blob/7b325765ec4c46986819a29066fcedf502949ffb/apps/design-system/registry/default/example/page-layout-list.tsx)

## Forms

Keep each label, hint, input and error together. Show a persistent label even
when the input is filled. Use a short hint only for a constraint the user needs
before typing. Keep one form instance for the current editing session. Load
defaults before tracking edits and compare against the last saved values.

| Context | Label arrangement | Actions |
|---|---|---|
| Settings page | Group related fields and keep explanatory copy close | Save by section or page, with scope stated |
| Wide drawer | Horizontal when labels and errors have room | Right-aligned Cancel and Save in the footer |
| Narrow drawer | Labels above controls, fields fill the content width | Same order, reachable above the keyboard |

Validate before sending. Keep entered values after a server error and focus
the first invalid control. On success refresh affected records. Close a temporary
editor and return focus. Keep a settings page in place. Clearly mark
preferences that apply immediately.

[Upstream side-panel form](https://github.com/supabase/supabase/blob/7b325765ec4c46986819a29066fcedf502949ffb/apps/design-system/registry/default/example/form-patterns-sidepanel.tsx)

## Tables

### A collection at rest

```text
Members                                               42 total
[Search members…] [Status ▾] [Advanced]          [+ Add member]
Role: Editor ×   Clear filters

  Name                        Role       Status       Actions
──────────────────────────────────────────────────────────────
  [AC] Alex Chen              Editor     ● Active      Edit  ⋯
       alex@example.org
──────────────────────────────────────────────────────────────
  [JL] Jordan Lee             Editor     ○ Invited     View  ⋯
       jordan@example.org
──────────────────────────────────────────────────────────────
Showing 1–20 of 42                             1   2   3  Next
```

1. **Heading.** Present the collection name once. Keep the count quieter.
   If the count is filtered, label it as a result count.
2. **Toolbar.** Place frequent inputs on the left and the primary action on
   the right, directly on the canvas. Keep advanced conditions in an editor.
   Show active conditions and a clear action below the inputs. An action-only
   toolbar needs no placeholder search field.
3. **Surface.** Use one flush table surface. The header has a faint fill and
   10 × 14 px padding. Body cells use 12 × 14 px by default. Draw horizontal
   hairlines once. Omit vertical rules, alternating full-row fills and the
   extra border around a table inside a panel.
4. **Rows.** Align identity, role and state columns across records. Use two
   lines for a disambiguating identifier when needed. For a log, prefer one
   line per event with aligned timestamps. Keep ordinary values as plain text.
5. **Commands.** Filter actions by access and row state before exposing up to
   two frequent commands. Use one named overflow menu for the rest. Place
   destructive actions last. Keep selection, navigation and menu targets separate.
6. **Footer.** Join pagination to the table under one divider. Keep fixed cells
   opaque, including on hover. A horizontally scrolling body must leave the
   toolbar and query summary accessible.

### Query and selection

- Quick filters change common conditions. Advanced queries preserve grouping,
  operators and saved rules. Reset pagination on query change and preserve
  the active view when returning from a record.
- Escape dismisses the innermost suggestion first, then clears an active
  search before the enclosing panel handles dismissal. Respect input method
  composition and never discard a saved query silently.
- While rows are selected, show a count, applicable batch actions and Clear
  selection in the toolbar region. Distinguish the current page from all
  matching records. When filters change, clear selection or explicitly show
  any selected records outside the current results. Confirm the exact scope
  before irreversible changes.

### Composition

Use a simple table for a static comparison or embedded child records. Use
`TablePage` for a resource collection, with `filter`, `filterToolbar`, `actions`
and controlled pagination. It owns the header and table. A tree plus list can
compose `FilterCard` and `FillCard` under one heading. Keep specialist grids
for spreadsheet-style editing. Preserve the hidden measurement row's zero
height when styling sticky columns.

## Charts

Start with `TrendCard` for change over time, `DonutCard` for a small
part-to-whole comparison and `BarRankCard` for ranking. Use the active chart
palette. Give the series answering the main question the strongest contrast.
Keep comparison series quieter and distinguish them with labels or line styles.
Keep series colors stable across date ranges. Use minimal grid lines and
align the chart title with related metrics. Put units, period, time zone and
sample scope next to the measure.
Give a chart a short textual takeaway or a data table accessible without
hover. Distinguish an observed zero from an unavailable series. During
refresh keep the chart footprint stable and mark stale values explicitly.

## Empty States

| Situation | Preserve | Explain or offer |
|---|---|---|
| First visit | Page identity | Purpose and one authorized creation action |
| Empty collection | Toolbar and columns | What will appear here |
| No filtered matches | Query, filters and table header | Clear filters in the table body |
| Missing route | Shell when available | Centered result and a safe return link |
| Request failure | Inputs, scope and last valid data where safe | Error with retry |
| Missing access | Safe page context only | Required permission or request path |

Use a small, quiet message in the existing results area. A filtered list
should retain its column headings. With `TablePage`, omit the top-level
`empty` prop and set `tableProps.locale.emptyText` to preserve the table.
Use `empty` only for a deliberate whole-table replacement such as onboarding.
Use the kit's `PanelEmpty` with a first-use `description`. Pass `onClear` only
for an active query and `onRetry` only after failure. Retry takes precedence
so the active query survives the error. Use `filteredDescription` for
resource-specific guidance. A failed request must never become a zero count.

[Upstream zero-results table](https://github.com/supabase/supabase/blob/7b325765ec4c46986819a29066fcedf502949ffb/apps/design-system/registry/default/example/empty-state-zero-items-table.tsx)

## Navigation

Keep workspace and account controls in the header. Use consistent rail icons
with accessible domain names. The context panel names
destinations in text. Give the current domain a soft tint and 3 px edge
marker in the rail, or a 2 px underline in the top row. Keep inactive icons
neutral. Use a quiet group label followed by closely spaced sibling links.

Represent destinations with links and URL state so refresh, sharing and
Back restore the selected view. Keep local state for temporary controls such
as a chart display toggle. Derive the active parent for nested records. Feed
the same authorized destinations to menus, shortcuts and search. Test both
states of a feature flag, including a direct visit to a disabled route. The
host must enforce access independently of menu visibility.

On smaller screens close the navigation overlay after choosing a destination.

## Cards, Alerts & Banners

Use a card for one related group. Omit a repeated card heading when the
page already names the group. A field error belongs beside its input.
Use a compact alert at the start of the affected section for a brief warning with a
remedy. Reserve a single shell-level banner for a condition affecting the
entire workspace. Keep permanent instructions in normal page content.

Separate neighboring regions with a shared edge. In the bordered surface
preference, let the hairline carry the boundary. In elevated mode use the
theme shadow. In minimal mode use space and tonal separation. Avoid adding
a second decorative shadow or border to the contents of a panel.

## Dialogs & Sheets (Side Panels)

Use a right-hand drawer for edits that depend on the list behind them,
a modal for a short decision and a dedicated route for a multi-step editor.
Keep the record name in the header, scroll only the long body and keep
the footer reachable. Use a single raised surface with one edge shadow.
Give every overlay an accessible title and describe irreversible consequences.

1. On open, initialize from the selected record and move focus inside.
2. Send Cancel, Escape, backdrop clicks and the close button through one
   dismissal path. If the form is dirty, offer Keep editing and Discard.
3. During submission prevent a second send. Keep the editor open on error.
4. After save or confirmed discard, clear transient values, picker state and
   validation. Return focus to the opener or a stable neighbor if it was removed.

For unusually high-impact operations the host can require typing the resource name.

## Accessibility (Three-Modality Parity)

| Interaction | Pointer | Keyboard | Screen reader |
|---|---|---|---|
| Row action | Keep a visible entry point on touch and desktop | Reveal secondary commands on focus within and keep visible while open | Name the action and its record |
| Icon command | Tooltip on hover | Visible focus and tooltip on focus | Provide one accessible name without duplicate narration |
| Switch | Label and state are legible | Space toggles | Stable label and announced checked state |
| Disabled action | Reason available beside it | Reason reachable without focusing a disabled button | Associate the reason with the control |
| Overlay | Explicit close control | Focus enters, stays inside modal content and returns on close | Announce title and useful description |
| Route | Native link target | Enter follows the link | Meaningful destination and current state |

Check the complete path from filter to edit to cancel using each modality.
Include a touch viewport and a translated label longer than the default.

### Visual acceptance checks

- In both themes, distinguish hover, focus, selection and disabled state on
  the same row. Measure contrast on the actual background, including tinted
  fills. Check [normal text at 4.5:1](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html)
  and [essential control boundaries and state indicators at 3:1](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html).
- Try long names, missing avatars, a translated action, a 200% zoom level
  and a narrow viewport. Confirm the identity, active view and primary action
  remain discoverable and that scrolling never obscures keyboard focus.
- Change density, switch shells and repeat a filter → edit → cancel flow.
  Check that the list returns to the same query, position and focused record.
- Review loading, no matches, failure and restricted access independently.
  Verify the overlay uses the same theme as the underlying page.

**Column label contrast.** Use the secondary foreground on the subtle header
fill. With the colors above this yields about 7.04:1 in light mode and 6.91:1
in dark mode. Recheck both pairs after changing host colors.

## Copy

Use the resource name in headings and a verb plus object for consequential
actions. Replace “Are you sure?” with “Remove Alex Chen from this workspace?”
and specify whether access can be restored. Explain what a retry preserves.
Check localization, accessible names and workflow tests when text changes.

### Agent prompt

> Build a Modern Unilibs Design members page with the host's existing shell. Use the same
> identity treatment in the list, profile and edit drawer. Keep one flat
> toolbar, one primary action and a single table surface. Preserve access
> rules, query state and keyboard focus. Demonstrate populated, filtered-empty,
> loading and failed results in light and dark modes. Check narrow screens
> and document anything you could not verify.
