# Unilibs design guides

Choose by the task first. Use the same files for every supported build of that experience.
See [架构与接入说明](../docs/architecture.zh-CN.md) for a cross-platform example.

**Console** · Use [Modern Unilibs Design](console/DESIGN.md) for staff operating a service.
It covers navigation, tables, forms and settings. Ant Design provides controls under the shared theme.
Upgrading an existing console from the retired `@unilibs` 0.7.x line starts with the
[audit standard](console/AUDIT.md), then follows the [migration guide](console/MIGRATION.md)
and closes with the [acceptance checklist](console/CHECKLIST.md) (pilot: uniclaw-web, 2026-12-31).

**Portal** · Start with [shared principles](portal/DESIGN.md). Add one visual guide to set
typography, color, imagery, spacing and component behavior. A product with an established
identity can supply its own guide. Each file includes an example prompt for a coding agent.

| Direction | Useful starting point | Example treatment for a travel service |
|---|---|---|
| [Minimal · 简约](portal/minimal/DESIGN.md) | Account, membership, booking and self-service | Upcoming trip, status and one action to change dates |
| [Editorial · 内容](portal/editorial/DESIGN.md) | Magazine, knowledge base, community and destination guide | A local author's itinerary with a map and byline |
| [Luxury · 精品](portal/luxury/DESIGN.md) | Boutique storefront, hospitality, portfolio and brand site | Large room photographs with dates, rate and cancellation terms |
| [Colorful · 活力](portal/colorful/DESIGN.md) | Events, discovery, family and loyalty campaigns | A city challenge with visible progress and rewards |
| [Technology · 科技](portal/technology/DESIGN.md) | Developer documentation, SaaS, AI and technical products | Route planning demo with editable stops and a shareable result |

## Reuse in another project

- Scope the guide to the application. Put its path in the project's agent instructions.
  For a standalone copy, keep the Portal principles alongside the chosen style and load both.
- Record the host's fonts, localizations, brand color substitutions and business constraints.
  Validate contrast after changing tokens. The YAML is a design reference. Map it to the
  host theme explicitly.
- Keep transactional behavior consistent across the journey. For example, a travel company
  can use Editorial for its public guides and Minimal for booking. Both should preserve
  the selected destination, party size, dates and quoted price.
- To add a direction, create `portal/<style>/DESIGN.md`. Include a token header, concrete
  components, responsive examples and a testable prompt. Register it in the table above.
  Keep platform integration in the relevant package, such as the [Taro guide](../packages/taro-kit/INTEGRATION.md).

## Design references

The file structure follows [Awesome DESIGN.md](https://github.com/VoltAgent/awesome-design-md).
These examples informed the visual studies. Unilibs defines its own tokens and interaction rules.

| Direction | Studies |
|---|---|
| Minimal | [Apple](https://github.com/VoltAgent/awesome-design-md/blob/main/design-md/apple/DESIGN.md) product hierarchy and [Notion](https://github.com/VoltAgent/awesome-design-md/blob/main/design-md/notion/DESIGN.md) quiet controls |
| Editorial | [The Verge](https://github.com/VoltAgent/awesome-design-md/blob/main/design-md/theverge/DESIGN.md) story hierarchy and [Claude](https://github.com/VoltAgent/awesome-design-md/blob/main/design-md/claude/DESIGN.md) reading surfaces |
| Luxury | [Airbnb](https://github.com/VoltAgent/awesome-design-md/blob/main/design-md/airbnb/DESIGN.md) booking decisions and [Apple](https://github.com/VoltAgent/awesome-design-md/blob/main/design-md/apple/DESIGN.md) photography |
| Colorful | [Figma](https://github.com/VoltAgent/awesome-design-md/blob/main/design-md/figma/DESIGN.md) geometric illustration and [Spotify](https://github.com/VoltAgent/awesome-design-md/blob/main/design-md/spotify/DESIGN.md) collection artwork |
| Technology | [Vercel](https://github.com/VoltAgent/awesome-design-md/blob/main/design-md/vercel/DESIGN.md) structure, [Mintlify](https://github.com/VoltAgent/awesome-design-md/blob/main/design-md/mintlify/DESIGN.md) technical reading and [Stripe](https://github.com/VoltAgent/awesome-design-md/blob/main/design-md/stripe/DESIGN.md) product demonstrations |
