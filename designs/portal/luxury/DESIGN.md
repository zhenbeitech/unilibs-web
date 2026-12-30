---
version: alpha
name: Unilibs Portal Luxury
description: "Photography-led commerce and hospitality"
colors:
  canvas: "#F6F2EB"
  surface: "#FFFDF8"
  ink: "#242822"
  muted: "#605C53"
  primary: "#203D34"
  on-primary: "#FFFDF8"
  accent: "#CFB68B"
  focus: "#855620"
  success: "#36583D"
  danger: "#932D35"
typography:
  display:
    fontFamily: "Georgia, Songti SC, Noto Serif CJK SC, serif"
    fontSize: 56px
    fontWeight: 400
    lineHeight: 1.15
  body:
    fontFamily: "system-ui, PingFang SC, Microsoft YaHei, sans-serif"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 1.65
  label:
    fontFamily: "system-ui, PingFang SC, Microsoft YaHei, sans-serif"
    fontSize: 15px
    fontWeight: 600
    lineHeight: 1.4
rounded:
  control: 0px
spacing:
  inset: 28px
  gutter: 40px
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    typography: "{typography.label}"
    rounded: "{rounded.control}"
    padding: 12px 28px
---

# Unilibs Portal · Luxury

## 1. Visual Theme & Atmosphere

Let materials and craftsmanship establish value. Open with one carefully
cropped photograph and a short product name. Follow with the price,
availability and a tangible detail about the material, place or maker.
Use a consistent light direction across the collection.

## 2. Color Palette & Roles

Warm ivory surrounds the photography. Place charcoal text and forest green
actions on the light surface. Use brass for a selected swatch surround with
a second dark stroke. Keep essential text off changing imagery. A 2px deep
ochre focus outline sits outside the selected stroke with a 3px ivory gap.

## 3. Typography Rules

Use a regular 56px serif title with natural letter spacing. Set collection
labels in 14px sans, Latin tracking 0.08em. Retain natural spacing for CJK.
Keep rates and totals at 20px, terms and descriptive copy at 16px or larger.

## 4. Component Stylings

- Pair a 4:5 main image with material close-ups. Provide previous, next and
  “2 of 5” controls. An unavailable image keeps the aspect ratio and a
  descriptive text alternative.
- Offer labeled 48px swatches with a marked selection and a visible name.
  Mark sold-out variants in words. Update the price when the choice changes.
- Use a square 52px purchase button. Place delivery estimates and returns
  beside it. A price change requires confirmation of the revised total.

## 5. Layout Principles

Use a 1360px canvas with a 40px gutter. Allocate seven of twelve columns
to images and five to details. Keep 24px between purchase decisions and
80px before the maker's story. End with at most three related items.

## 6. Depth & Elevation

Use full images and uninterrupted surfaces. Open the gallery on a solid
dark backdrop with light controls. Crossfade loaded images over 180ms.
Skip the fade under reduced motion and retain controls while loading.

## 7. Do’s and Don’ts

Keep scale and color faithful. Always pair a rate with its unit. Avoid
decorative gold type, artificial scarcity, automatic slides and hidden fees.

## 8. Responsive Behavior

Below 880px put the main photo above the details, use a 38px title and 20px
margins. On short screens cap the preview at 52% of available height and
offer the full uncropped view. A bottom action must leave room for terms,
the last option and the safe area.

## 9. Agent Prompt Guide

> Design a boutique room page for two guests. Show a gallery, date choice,
> nightly rate and the full stay total at 375px and 1440px. Include an
> unavailable date and preserve the chosen room while the user edits dates.
