# Taro integration for H5 and WeChat mini programs

Apply the product's chosen visual guide across both targets. The controls
below use the same interactions, CSS variables and state in each build.
The host supplies its type scale, colors and brand assets.

## Color palette and roles

The host supplies the palette and maps utility classes to its theme variables.
Use the same roles across supported themes. Set the button radius with
`--portal-btn-radius`. When a style calls for dark text on a bright action,
provide a matching host control or choose a darker fill for the kit’s white label.

| Role | Contract | Use |
|---|---|---|
| Primary | `--portal-primary` | Main action, selection, checked state |
| Warning | `--portal-warning` | Consequences that need attention |
| Card | `--portal-card` | Reading surface, dialog and sheet |
| Neutral scale | Host gray utilities | Body, hints, dividers and placeholders |

Test the foreground against each host color, including the white label on a
solid primary button. Pair status colors with text. Keep page backgrounds and
overlays on the same active theme.

## Typography

Use the host's native type scale. Give the task title first priority, followed
by the value or decision and then supporting details. Allow long labels and
translated text to wrap. Keep required instructions visible above the action.
Reserve small text for secondary facts.

## Components and interaction

- **Button.** Use a large block button for the final step and a normal button
  for an in-flow action. Use outline or plain fill for a secondary choice.
  The kit uses `h-12`, `h-11` and `h-8` for large, normal and small. At a
  16 px root these correspond to 48, 44 and 32 px. Keep small controls out
  of the primary touch path. Use loading and disabled states during submission.
- **Checkbox.** Keep the label next to the check mark. State what consent
  covers and make linked terms independently reachable.
- **Popup.** Use a bottom sheet for a short choice. Show the current value,
  a close action and the options. Let long content scroll within the sheet.
  The host supplies bottom safe-area padding.
- **Dialog.** Use a centered dialog for one decision. Name the consequence
  and the confirming action. Preserve the previous selection on cancellation.
- **Skeleton.** Match the final content's shape. Replace it with a useful
  empty state or a retry action when the request finishes.

## Layout and page recipes

| Page | Reading order |
|---|---|
| Browse | Section title, optional search, stacked results, continuation |
| Detail | Identity or image, essential facts, secondary details, next step |
| Form | Short instructions, labeled fields, inline errors, submit |
| Result | Outcome, reference or recovery detail, return or retry |

For example, a selection flow starts with the current choice and a Change
button. Change opens a sheet. Confirm updates the summary. A separate Continue
button advances the task. Keep the user's progress when the sheet closes.

## Shape, depth and motion

Use `--portal-btn-radius` (fallback 0.625rem) and `--portal-sheet-radius`
(fallback 1rem). Round the top corners of an attached bottom sheet. Separate
groups with space and subtle boundaries. Use a dim backdrop to focus attention
on a single overlay. Use the kit's overlay transition and loading classes so
both renderers share the same interaction states.

## Responsive behavior and checks

Check narrow screens, large text, the software keyboard and bottom safe areas.
A fixed action must leave the last field reachable. Provide a visible way to
dismiss an overlay without relying on hover or a desktop shortcut. Exercise
both H5 and mini-app behavior, including native `openType` buttons, delayed
responses, repeated taps and theme changes.

## Agent prompt and implementation

> Build a touch-first detail page with a summary, a bottom-sheet selector and
> one primary action. Use the host palette. Keep the selection on retry and
> show a clear outcome. Check keyboard and safe-area behavior on both targets.

Import controls and `createCssVarThemeSystem` from `@zhenbei/unilibs-taro-kit`.
Follow the [host setup](README.md) for utility generation and theme injection.
See [portal styles](src/portal.css), [button sizes](src/mini/button.tsx) and
[sheet behavior](src/mini/popup.tsx). Keep product colors, copy and routes in
the host. Avoid desktop sidebars, hover-only commands and wide record tables.
