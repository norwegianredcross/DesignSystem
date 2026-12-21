# How the design system behaves

## Colour

- Without `data-color` or `data-color-scheme` anywhere, the page uses the scale `hoved-beige` in light mode: the
  theme sets both on `:root`.
- `data-color` sets the colour scale for the element and everything inside it. On a container (a `Card`, a
  section) it recolours every component inside, buttons included. Give an inner component its own
  `data-color` when it should keep another scale.
- Some colours of a component come from a fixed scale and never follow `data-color`: its file lists them under
  «Takes these colours from a fixed scale» (`Divider`'s line is always neutral, `ValidationMessage` uses the
  severity scales).
- Some components set their own `data-color` when you give them none, so they do not follow the scale around
  them: `Alert` uses `info`, `Footer` and `ErrorSummaryLink` use `neutral`, and `Header` and `Donor` use
  `primary-color-red`. Set `data-color` on the component itself to change it. `Header`, `Footer` and `Donor`
  also use some red tokens directly, so they stay partly red inside another scale.
- `Dialog`'s close button always uses `neutral`, whatever the dialog's scale. To change it, set
  `closeButton={false}` and add your own `Button` with `command="close"` and `commandfor` set to the dialog's `id`.
- `data-color-scheme` (`light`, `dark`, `auto`) sets light or dark mode. An element with `data-color-scheme`
  also goes back to the default scale `hoved-beige`, unless it has its own `data-color`: set both on the same
  element.
- On `<html>`, set `data-color-scheme` together with `data-color`: without it, some scales lose to the theme's
  `:root` defaults there, because both selectors are equally specific and the defaults come later.
- The page background is always the neutral scale: Digdir's base paints `body` and every `[data-color-scheme]`
  element with `--ds-color-neutral-background-default`, whatever `data-color` says.
- Text fields, `Select`, `Textarea`, their labels and `Fieldset` legends are neutral
  by default, so a field needs no `data-color="neutral"`. Errors use the danger colours. Checked and
  indeterminate checkboxes, radios and switches, and choices such as selected dates, still use the scale.
- Colours users see come from `--ds-color-*` tokens. Never hex, `rgb()`, `hsl()`, `oklch()` or named colours.
- In your own CSS use the role tokens (`--ds-color-text-default`, `--ds-color-surface-tinted`, …), which follow
  `data-color` and the scheme. [colors.md](colors.md) lists every role, every scale and their light and dark values.

## Size and spacing

- `data-size` (`sm`, `md`, `lg`) sets the size of the element and everything inside it. Without it the size
  is `md`. These components take more sizes, listed in their props tables: {{extraSizes}}.
- On `Heading`, `Paragraph` and `Spinner`, `data-size` sets only their own size: elements inside them keep the size
  around them (Digdir's `data-size-workaround.css`). `Heading` without `data-size` is 1.3 times the text around
  it, not the `md` heading size, except where the stylesheet gives it one: `sm` inside a `Card`, `xs` as the
  first element of an `Alert`, and one step above body text in an `ErrorSummary`. Set `data-size` when the size matters.
- Spacing between and inside components uses `--ds-size-*` tokens, for example `--ds-size-4`.
- [tokens.md](tokens.md) lists every size, spacing, typography, radius, border, shadow and opacity token with its
  value in each size mode. Use those for spacing, sizes, radii and type; do not write your own pixel or rem values
  for them. There are no tokens for page widths or breakpoints: those are your own layout values.

## Accessibility

The components are accessible when they are used as documented. What you build around them must be too. Where a
component file says something more specific, follow the component file.

- Semantic HTML: `<header>`, `<nav>`, `<main>`, `<footer>`, lists for lists, `<table>` for tabular data. Use
  `Button` (`<button>`) for actions and `Link` (`<a href>`) for navigation; never a click handler on a `<div>` or
  `<span>`.
- One `h1` per page and no skipped heading levels. `Heading`'s `level` sets the element (`h1`–`h6`) and
  `data-size` only its look: choose the level from the page structure, the size from the design.
- Every form field has a label: a visible one by default (`Field` with `Label`, or the component's `label` prop).
  Where the design hides it (a field in a table), give the field an accessible name with `aria-label` or
  `aria-labelledby`. Errors use `ValidationMessage` on the field; for a form with several errors add an
  `ErrorSummary` with a link to each field, placed and focused as its component file says.
- An icon-only button gets an `aria-label`; a decorative icon gets `aria-hidden="true"`. Images that carry
  information get an `alt` text, decorative images `alt=""`.
- Link texts say where they go on their own; not «les mer» or «klikk her» alone.
- Everything works with the keyboard alone, in reading order: do not add a positive `tabindex`, and do not trap
  focus outside a `Dialog`.
- Keep the focus outline. The components draw it with `--ds-color-focus-inner` and `--ds-color-focus-outer`;
  never `outline: none` without an equally visible replacement.
- Contrast: normal text needs 4.5:1, large text and the edges of controls 3:1. Use a text and a background token
  of the same scale, and only pairs that [colors.md](colors.md#text-contrast) lists for that use: it is computed
  for every scale, both schemes and both themes, and some pairs that look safe fall short in one theme.
- Set the page language (`<html lang="nb">`), and `lang` on text in another language.
- Do not convey information by colour alone: an error, status or required field also needs text or an icon
  with a text alternative.

## Your own layout

Style the layout around the components with whatever the app already uses: plain CSS, CSS Modules, Tailwind or
anything else. Take the values from the `--ds-*` tokens. With Tailwind, use the tokens as arbitrary values, such
as `bg-[var(--ds-color-background-default)]` or `p-[var(--ds-size-4)]` (Tailwind 4 also accepts
`bg-(--ds-color-background-default)`). Role tokens such as `--ds-color-background-default` follow `data-color`
and `data-color-scheme`; a scale's own token such as `--ds-color-neutral-background-default` follows only the
scheme.

The stylesheet does not reset `body`'s margin: set `body { margin: 0 }` in your own CSS when the design needs it.

## What not to override

- Do not restyle the package's own classes (`ds-*`, `rk-*`): their padding, borders and radii come from
  Digdir and the tokens. Each component file names the CSS file with its default values. Style only layout and
  composition around them.
- Digdir's CSS is in cascade layers (`@layer ds.theme, ds.base, ds.components, ds.utils`) and the Røde Kors
  classes are not. Any CSS of yours outside a layer beats Digdir's components whatever its specificity, so a rule
  on `.ds-button` changes every button.
- Digdir's `--dsc-*` custom properties are internal to its components: set one only where a component file
  names it (AvatarStack's `--dsc-avatar-stack-gap`).
- Do not import Digdir's CSS, the token theme or Source Sans 3 a second time: the package stylesheet already
  brings all of them (in plain HTML, link only what setup.md lists).

## Plain HTML

The HTML in each component file is what the React component renders on the server. It works with the package
stylesheet only. Behaviour that needs JavaScript is not in this package for plain HTML yet (see setup.md). Each
component file that is affected lists what to do without it. In short:

- form fields: link label, description and input yourself (`for`/`id`, `aria-describedby`), and an error
  message too, with `aria-invalid="true"` on the field;
- tabs cannot switch without JavaScript: without it, show the content as ordinary sections with headings (or
  one page per tab, linked), not as tabs whose panels cannot be reached;
- pagination: use links, one page per URL;
- dialogs open and close with `commandfor` and the built-in commands (`show-modal`, `close`); tooltips do not
  appear, and dropdowns and popovers open unplaced: do not hide information that users need behind them;
- read-only checkboxes, radios, switches and selects can still be changed: show the value as text instead.
- buttons and texts that the React example updates with its own state do nothing: use a form or a link.
