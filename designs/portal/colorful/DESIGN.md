---
version: alpha
name: Unilibs Portal Colorful
description: "Playful campaigns with legible actions and rewards"
colors:
  canvas: "#FFF9EF"
  surface: "#FFFFFF"
  ink: "#211734"
  muted: "#5E506F"
  primary: "#5427BD"
  on-primary: "#FFFFFF"
  accent: "#FFCB52"
  focus: "#154AB1"
  success: "#156342"
  danger: "#A82048"
typography:
  display:
    fontFamily: "system-ui, PingFang SC, Microsoft YaHei, sans-serif"
    fontSize: 60px
    fontWeight: 800
    lineHeight: 1.15
  body:
    fontFamily: "system-ui, PingFang SC, Microsoft YaHei, sans-serif"
    fontSize: 17px
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "system-ui, PingFang SC, Microsoft YaHei, sans-serif"
    fontSize: 15px
    fontWeight: 600
    lineHeight: 1.4
rounded:
  control: 24px
spacing:
  inset: 24px
  gutter: 20px
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    typography: "{typography.label}"
    rounded: "{rounded.control}"
    padding: 12px 24px
---

# Unilibs Portal · Colorful

## 1. Visual Theme & Atmosphere

Make participation feel inviting. Use one bold illustrated motif per
campaign, a short invitation and a clear way to begin. Keep the reward,
eligibility and remaining steps in the first reading sequence.

## 2. Color Palette & Roles

Use warm cream as the canvas. Put dark plum type on sunflower yellow
highlights and white labels on violet actions. Give each section one
dominant accent. Outline focused controls in blue with a 3px white gap.
Pair success green and error red with an icon and a verb.

## 3. Typography Rules

Use an extra-bold 60px headline with a maximum of two short phrases. Let
localized text grow vertically. Set progress at 28px, supporting text at
17px and labels at 15px. Keep dates, prize conditions and deadlines readable.

## 4. Component Stylings

- Give the main action a 24px radius and at least 52px height. The pressed
  state moves down 2px while its hit area stays fixed.
- A challenge tile uses a 64px illustration, one task, a completion label
  and a 44px action. Show the count as “3 of 5” beside the progress bar.
- On submission hold the button in place and show “Checking…”. Add the
  reward only after confirmation. A failed claim retains previous progress.

## 5. Layout Principles

Use a 1120px stage, 20px gaps and 24px tile padding. Reserve the right
40% of the lead for artwork. Follow it with three equal task columns.
Keep campaign rules in a plain reading section directly below the tasks.

## 6. Depth & Elevation

Use a 2px ink outline and a solid 4px offset shadow on the lead action.
Keep task tiles flat. A single 160ms checkmark animation acknowledges
completion. Reduced motion shows the final check immediately.

## 7. Do’s and Don’ts

Celebrate one meaningful milestone. Keep controls accessible without a
gesture. Avoid flashing backgrounds, repeated confetti, ambiguous countdowns
and rewards presented as already won before confirmation.

## 8. Responsive Behavior

Below 900px switch to two task columns. Below 600px use one column,
16px edges and a 36px title. Move artwork after the invitation and cap its
height at 160px. Preserve a 44px target for rules, dismiss and retry.

## 9. Agent Prompt Guide

> Design a city exploration challenge at 360px and 1200px. Show a new
> visitor, three completed stops and a temporarily failed reward claim.
> Keep rules visible and show the reduced-motion completion state.
