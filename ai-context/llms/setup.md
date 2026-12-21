# Setup: {{name}}@{{version}}

## Install

```sh
npm install {{name}}@{{version}} {{peerInstall}}
```

Peer dependencies, in the ranges this version needs: {{peerList}}.

## Styles

React / Next.js, once in the root layout:

```tsx
import '{{name}}/styles';
```

The package is marked `"use client"`, so a Next.js Server Component can import and render the components. It
cannot reach compound members across that boundary: `<Field.Description>` fails in a Server Component. Use the
flat export instead (`FieldDescription`, `DialogBlock`, `ListItem`); every component file lists them in its
import line. These have members with no flat export, so render them from your own file marked `"use client"`:
{{compoundOnly}}.

Outside Next.js, Vite and Rollup warn that they ignore the `"use client"` directives in this package, Digdir's and
`@navikt/aksel-icons`. The build works; the warnings are expected and can be filtered with Rollup's `onwarn`.

Plain HTML without a bundler: `dist/styles.css` imports the other files by package name, which a browser
cannot resolve, so link the three files directly, in this order, and add the font yourself. The package does not
ship one browser-ready file yet.

```html
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@digdir/designsystemet-css@{{digdirCss}}/dist/src/index.css">
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@norwegianredcross/design-tokens@{{tokens}}/design-tokens-build/theme.css">
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/{{name}}@{{version}}/dist/rk-designsystem.css">
<style>
  @font-face {
    font-family: 'Source Sans 3';
    font-style: normal;
    font-weight: 200 900;
    font-display: swap;
    src: url('https://cdn.jsdelivr.net/npm/{{name}}@{{version}}/dist/fonts/source-sans-3-latin.woff2') format('woff2');
    ascent-override: 104.2%;
    descent-override: 38.2%;
    line-gap-override: 0%;
  }
  @font-face {
    font-family: 'Source Sans 3';
    font-style: italic;
    font-weight: 200 900;
    font-display: swap;
    src: url('https://cdn.jsdelivr.net/npm/{{name}}@{{version}}/dist/fonts/source-sans-3-latin-italic.woff2') format('woff2');
    ascent-override: 104.2%;
    descent-override: 38.2%;
    line-gap-override: 0%;
  }
  :root { --ds-font-family: 'Source Sans 3', sans-serif; }
  body { font-family: var(--ds-font-family); }
</style>
```

Keep the three `*-override` lines: they centre text vertically in buttons, fields and chips. Safari and every
browser on iOS ignore them and use the font's own metrics.

Serving the files yourself works the same: they are in `node_modules/@digdir/designsystemet-css/dist/src/`,
`node_modules/@norwegianredcross/design-tokens/design-tokens-build/` and `node_modules/{{name}}/dist/`. Point the font's `url()`
at the copy you serve (`dist/fonts/` in this package) instead of the CDN.

## The examples

The HTML in the component files is what React renders on the server. Links, image paths (`/images/…`) and texts
are placeholders: use your own. Inline `style` on wrapper elements is the story's own layout, not part of the
component: leave it out. Keep the `--rk-*` custom properties a component sets on its own elements (such as
`--rk-header-anchor`), with a unique value per instance. Examples that react to clicks or input (a remove button, a "you chose …" text, a
controlled value) show only their first state; in plain HTML, handle the action with a form or a link. Ids are unique per example; when you put several components on one page, keep
every `id` unique and update the attributes that point to it (`for`, `aria-*`, `popovertarget`, `commandfor`).

## JavaScript in plain HTML

Some components need JavaScript for their behaviour: form fields (`<ds-field>`), tooltips, toggle groups, tabs,
pagination, dialogs, the error summary. Each component file says when. React brings it with the components. For
plain HTML this package does not ship that JavaScript yet; it comes with `@norwegianredcross/designsystem-web`.
Until then, use the static HTML from the component files and follow the list under "Plain HTML needs JavaScript
here" in each of them. Do not write your own script for the behaviour, and do not install other packages for it.

## Icons

Use `@navikt/aksel-icons` for every icon in the app, not only inside the components: it is the icon set the
design system uses, and it is installed with this package. In the HTML in the component files an Aksel icon is
shown by name, as `<svg …><!-- @navikt/aksel-icons XMarkIcon --></svg>`. In React, import the icon component
(`import { XMarkIcon } from '@navikt/aksel-icons'`). In plain HTML, copy the SVG from
`@navikt/aksel-icons/dist/svg/` (`XMarkIcon` is `XMark.svg`). A decorative icon gets `aria-hidden="true"`; a
button with only an icon gets an `aria-label`. Other SVG in the HTML (logos, graphics, the spinner) is part of
the component and is shown in full the first time it appears in a file.

## Language

Header, Footer, Carousel, DateInput and DatePicker have built-in texts in Norwegian (`NO`) and English (`EN`).
Without a provider they use Norwegian. To let users switch, wrap the app in `LanguageProvider` and read or change
the language with `useLanguage()` (`{ language, setLanguage, t }`). `useLanguageOptional()` works without the
provider but then always gives Norwegian, and `setLanguage` does nothing: switching language needs
`LanguageProvider`. This is React only.

## Colour and mode

Put the scale and the mode on the same element, usually `<html>`. The page scale is `hoved-beige`; red is for the
main action on a page, set on that button:

```html
<html lang="nb" data-color="hoved-beige" data-color-scheme="light">
  …
  <button class="ds-button" data-variant="primary" data-color="red-cta" type="submit">Bli frivillig</button>
```

See [colors.md](colors.md) for every scale in this version, and [rules.md](rules.md) for how they inherit.
