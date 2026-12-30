---
version: alpha
name: Unilibs Portal Minimal
description: "Quiet self-service and booking flows"
colors:
  canvas: "#F7F9FA"
  surface: "#FFFFFF"
  ink: "#16232D"
  muted: "#52616C"
  primary: "#00685F"
  on-primary: "#FFFFFF"
  accent: "#D7F0E8"
  focus: "#1455B5"
  success: "#16613F"
  danger: "#A12638"
typography:
  display:
    fontFamily: "system-ui, PingFang SC, Microsoft YaHei, sans-serif"
    fontSize: 36px
    fontWeight: 600
    lineHeight: 1.15
  body:
    fontFamily: "system-ui, PingFang SC, Microsoft YaHei, sans-serif"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 1.55
  label:
    fontFamily: "system-ui, PingFang SC, Microsoft YaHei, sans-serif"
    fontSize: 15px
    fontWeight: 600
    lineHeight: 1.4
rounded:
  control: 10px
spacing:
  inset: 20px
  gutter: 24px
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    typography: "{typography.label}"
    rounded: "{rounded.control}"
    padding: 12px 20px
---

# Unilibs Portal · Minimal

## 1. Visual Theme & Atmosphere

Give the next decision the most space. A reservation summary opens with the
travel date, its confirmation status and “Change dates”. Keep the itinerary
and receipt one step away. Use a small line icon only where it speeds recognition.

## 2. Color Palette & Roles

Set white working surfaces on cool gray. Ink carries names and values. Muted
slate carries time zones and helper text. Reserve deep teal for actions and
underlined links. Selected options use mint, a teal outline and a check.
Show a 2px blue focus ring with a 3px canvas gap.

## 3. Typography Rules

Use one system sans family. Set the page title at 36px, section titles at
20/28px and values at 16px. Keep body copy regular and labels semibold.
Align amounts with tabular numerals and keep currency with its value.

## 4. Component Stylings

- Group related fields in one flat section. Use 52px minimum rows, persistent
  labels, 8px to hints and a 1px muted boundary on editable fields.
- Use one solid action per step and text for “Cancel”. A pending save keeps
  the button width and changes its label to “Saving…”.
- Reserve the value line during loading. On conflict show the changed value
  beside the retained input and offer a fresh availability check.

## 5. Layout Principles

Center a 720px task column. Use 8px within a pair, 20px inside a group and
40px between groups. Above 1080px a read-only summary may occupy a 300px
side column across a 24px gap. Keep the action beside its fields.

## 6. Depth & Elevation

Use dividers between rows. Give a date popover a 1px edge and a soft 12px
shadow. Fade in over 120ms. Reduced motion switches the content instantly.

## 7. Do’s and Don’ts

Show “Confirmed · 12 May” as readable text. Avoid repeated badges, nested
cards, unlabeled pencil icons and confirmation dialogs for reversible edits.

## 8. Responsive Behavior

Below 640px use 16px margins, a 28px title and full-width actions at least
44px tall. Stack the date and time zone above the picker. Return focus to
the edited field when the picker closes. Keep the total visible before save.

## 9. Agent Prompt Guide

> Create a booking change flow at 360px and 1280px. Start with a confirmed
> booking. Show the price difference, an unavailable date, and a successful
> update. Keep dates selected on retry and demonstrate keyboard focus order.
