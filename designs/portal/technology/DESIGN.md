---
version: alpha
name: Unilibs Portal Technology
description: "Interactive tools and developer experiences"
colors:
  canvas: "#0E1521"
  surface: "#182333"
  ink: "#F0F5FC"
  muted: "#B2C2D5"
  primary: "#7BE2CE"
  on-primary: "#102321"
  accent: "#304363"
  focus: "#94BCFF"
  success: "#92E5A6"
  danger: "#FFAEAC"
typography:
  display:
    fontFamily: "system-ui, PingFang SC, Microsoft YaHei, sans-serif"
    fontSize: 44px
    fontWeight: 600
    lineHeight: 1.15
  body:
    fontFamily: "system-ui, PingFang SC, Microsoft YaHei, sans-serif"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 1.6
  label:
    fontFamily: "system-ui, PingFang SC, Microsoft YaHei, sans-serif"
    fontSize: 15px
    fontWeight: 600
    lineHeight: 1.4
rounded:
  control: 6px
spacing:
  inset: 16px
  gutter: 16px
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    typography: "{typography.label}"
    rounded: "{rounded.control}"
    padding: 12px 16px
---

# Unilibs Portal · Technology

## 1. Visual Theme & Atmosphere

Lead with a working example. Give the visitor a small input, a useful
result and an explanation they can verify. A product demo, code sample or
AI response should carry the visual weight. Keep instructions visible
while the example runs.

## 2. Color Palette & Roles

Place blue-gray panels on deep navy. Use near-white for text and lighter
slate for secondary details. Mint actions require dark labels. Use steel
blue behind selected rows with a mint leading rule. Show focus with a 2px
sky-blue outline and a 3px canvas gap. Mark failures with coral and text.

## 3. Typography Rules

Use a 44px semibold sans headline and 16px body. Use a system monospace
face at 15/24px for code, identifiers and aligned output. Keep explanations
in sans. Distinguish prompts from copyable text. Never copy line numbers.

## 4. Component Stylings

- Start with editable sample data. Label inputs and give “Run example”
  a persistent position. Retain input across retries and mode changes.
- Give the result a heading, a visible status and an accessible copy
  control. Announce completion once. Copy changes to “Copied” only after
  success and offers manual selection on failure.
- For streamed results offer Stop, mark partial output and support retry.
  Preserve scroll position when readers move back to an earlier section.
  Use synthetic examples and redact credentials in displayed logs.

## 5. Layout Principles

Use a 1240px frame, 16px gaps and a 12-column grid. Allocate five columns
to input and seven to output. Set a 68ch prose measure for documentation.
Keep a short explanation beneath the matching example.

## 6. Depth & Elevation

Use a raised surface color and a 1px muted edge for editable regions.
Limit shadows to floating suggestions. A 120ms background change can signal
a refreshed result. Use static status text with reduced motion.

## 7. Do’s and Don’ts

Expose assumptions, sample limits and the source of results. Keep commands
selectable. Avoid decorative code, low-contrast syntax, silent retries and
an animated cursor after the operation has ended.

## 8. Responsive Behavior

Below 860px stack input above output and keep both in reading order. Use
a 30px title and 16px margins below 560px. Scroll long code inside its
panel with a visible wrap toggle. Keep Run, Stop and Copy at least 44px
high for touch and provide visible keyboard focus.

## 9. Agent Prompt Guide

> Design an interactive route planner at 390px and 1280px. Include editable
> sample stops, a running request, a partial result, retry and copy feedback.
> Show how a long route identifier stays readable without page overflow.
