---
version: alpha
name: Unilibs Portal
description: "Shared interaction principles for customer-facing experiences on any supported target."
---

# Unilibs Portal

A Portal serves people using a product, browsing its public site or managing
their own account. It can be a storefront, a publication, a campaign, a
self-service workspace or a service running inside a mini program. A **Console**
serves operators managing the system or other people's records. Choose by
the task. An account holder changing an address and an operator resolving an
address dispute need different permissions and different flows.

## Start with a task

Describe who is here, what they need and what a successful outcome looks
like. Give each step a clear next action. Keep prices, consent, scope and
consequences beside the choice they affect. A reader may simply want to
keep reading. Let the content lead in that case.

## Keep one journey across targets

Keep the same domain model, validation, navigation intent and recovery
rules for wide browsers, narrow H5 views and mini programs. Reflow the
interface according to available space and input capabilities. A selected
variant belongs to the order whether its picker is inline or in a sheet.

Use native platform behavior for Back, sharing, the keyboard and safe
areas. Offer an equivalent visible action when a platform lacks a gesture,
hover, shortcut or system share sheet. Preserve progress on return and
check authorization again before showing private data.

## Let the product own its identity

Use one visual direction as the starting point for a product. Define the
brand palette, type ramp, spacing, imagery, motion and control shapes there.
Map the same semantic roles for text, surfaces, actions, focus, warnings
and success to each supported theme. A brand accent never carries the
meaning of a warning on its own.

When a flow crosses a campaign, a catalog and checkout, keep names, prices,
selection and account context stable. Reuse the host's controls through
the transaction. Apply another guide's interaction pattern only where it
helps the task.

## Make actions dependable

| State | What the user needs |
|---|---|
| Initial load | A stable layout and a short explanation for a long wait |
| First visit | The purpose and a useful way to start |
| No matches | Visible query, retained filters and a way to broaden the result |
| Failure | A local explanation and retry with the original input |
| Permission missing | A reason and an available next step |
| Submitting | Clear progress, protected against repeated activation |
| Completed | A visible outcome, a reference if needed and a way back |

Confirm irreversible changes at the point of commitment. Return focus to
the trigger after dismissal. A cancelled edit leaves the previous value
intact. Distinguish unsaved edits from submitted data.

## Check accessibility and resilience

- Use semantic headings, labeled fields, named icon controls and a logical
  focus order. Support keyboard operation on targets that accept it.
- Aim for 4.5:1 contrast for normal text and 3:1 for essential control
  boundaries. Verify real imagery, overlays and selected states.
- Give primary touch controls at least a 44 × 44 CSS pixel target or its
  platform equivalent. Keep the final field and action reachable with the
  keyboard open. Respect reduced motion and text scaling.
- Try long translated text, missing imagery, a slow response, interrupted
  navigation and an expired session. Preserve only data safe for the next
  visit. Keep sensitive values out of durable client storage.

## Agent prompt

> Build the requested flow with the host's visual direction. State the
> visitor's goal, preserve the same data and decisions across targets, and
> show how the user recovers from a failed request. Demonstrate a narrow
> touch layout and a wide keyboard layout. Identify which behavior needs
> a platform adapter.
