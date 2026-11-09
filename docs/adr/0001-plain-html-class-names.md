# ADR 0001: Stable class names so the design system works without React

**Status:** Proposed · 2026-11-09

## Context

Teams using Angular, Svelte, PHP, Enonic XP or plain HTML want to use the
design system without React. Digdir already supports this with `ds-*` classes
and `data-*` attributes. Our RK-only components don't: they use CSS Modules,
whose class names are generated hashes with no stable, documented contract.

## Decision

All styling must be reachable from plain HTML and the shipped stylesheet,
following [docs/contributing/css.md](../contributing/css.md): `ds-*` +
`data-*` for Digdir components, `rk-<block>__<part>` for RK-only ones.

## Consequences

- One stylesheet gives plain-HTML users the same look as React users.
- Class names become public API. Renaming one is a breaking change.
- Each RK-only component has to be migrated off CSS Modules.

## Alternatives considered

- **Keep CSS Modules.** The hashed names change whenever the CSS changes.
- **BEM modifier classes.** Digdir uses `data-*` for options. Mixing both
  styles gives two ways to say the same thing.
- **Shadow DOM web components.** Markup and styling move inside the
  component, and consumers can only style what it exposes through `::part()`.
