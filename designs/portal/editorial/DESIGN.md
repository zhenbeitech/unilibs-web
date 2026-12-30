---
version: alpha
name: Unilibs Portal Editorial
description: "Long-form reading and discovery"
colors:
  canvas: "#FCF9F1"
  surface: "#FFFDF9"
  ink: "#29251F"
  muted: "#645A50"
  primary: "#96351E"
  on-primary: "#FFFFFF"
  accent: "#F4DCB2"
  focus: "#174C85"
  success: "#2E6441"
  danger: "#972340"
typography:
  display:
    fontFamily: "Georgia, Songti SC, Noto Serif CJK SC, serif"
    fontSize: 64px
    fontWeight: 700
    lineHeight: 1.15
  body:
    fontFamily: "Georgia, Songti SC, Noto Serif CJK SC, serif"
    fontSize: 19px
    fontWeight: 400
    lineHeight: 1.75
  label:
    fontFamily: "system-ui, PingFang SC, Microsoft YaHei, sans-serif"
    fontSize: 15px
    fontWeight: 600
    lineHeight: 1.4
rounded:
  control: 2px
spacing:
  inset: 16px
  gutter: 32px
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    typography: "{typography.label}"
    rounded: "{rounded.control}"
    padding: 12px 16px
---

# Unilibs Portal · Editorial

## 1. Visual Theme & Atmosphere

Build a publication around the writer's voice. Lead with a section name,
headline, short introduction and author. Use one image with a precise caption
to establish the setting. Keep the first paragraph close to the introduction.

## 2. Color Palette & Roles

Use warm paper and brown-black ink throughout the story. Brick red marks
section links and underlined citations. Pale ochre highlights a short passage
with ink text. A blue 2px outline separates keyboard focus from link color.
Use the lighter surface for footnote previews.

## 3. Typography Rules

Use serif for the 64px headline and 19px reading text, sans for navigation
and 15px metadata. Allow 1.75 line height in prose and 1.3 for CJK headings.
Limit paragraphs to 66 Latin characters or about 34 full-width glyphs per
line. Keep author, publication date and last revision individually legible.

## 4. Component Stylings

- Story index entries combine a 3:2 thumbnail, section, headline and two
  lines of summary. A missing image gives its width back to the headline.
- Figures keep their natural ratio with caption and credit 8px below.
  A quote uses a 3px brick rule and 26px type with its source below.
- Give save and share controls text labels and 44px targets. A failed save
  offers retry next to the control and preserves reading position.

## 5. Layout Principles

Use a 1200px grid with 32px gutters. Let the lead story span eight of twelve
columns with a four-column reading list alongside. Inside an article center
the prose, allow figures to reach 960px and align captions to the image.
Leave 48px before a new section and 20px between paragraphs.

## 6. Depth & Elevation

Use thin rules, whitespace and changes of type scale. Inline notes expand
in place. Reserve an opaque backdrop for full-image inspection and restore
the figure's focus on close. Keep page transitions immediate.

## 7. Do’s and Don’ts

Keep the byline and corrections visible. Avoid truncating the main headline,
inserting a promotional card into a paragraph or advancing stories on a timer.

## 8. Responsive Behavior

Below 800px move the reading list after the story. Below 520px use 20px
margins, a 36px headline and 18px body. Place notes after their paragraph
with a return link. Long URLs wrap and large tables scroll locally.

## 9. Agent Prompt Guide

> Design a destination guide with a long Chinese headline, a photo essay,
> sources and a saved state. Show the article at 390px and 1366px, including
> a missing photograph and the return path from a footnote.
