# CSS conventions

How components are styled so the same look works from plain HTML, not only
from React.

## Why

Teams using Angular, Svelte, Enonic XP or plain HTML should get the same look
from one stylesheet. CSS Modules give hashed class names that change whenever
the CSS does, so RK components use stable classes instead. Class names are
public API: renaming one is a breaking change.

## Class names

**Digdir components keep their `ds-*` class.** RK differences are `data-*`
attributes on the same element. No extra `rk-` class.

```html
<p class="ds-paragraph" data-weight="bold">…</p>
```

**RK-only components** (Header, Footer, Carousel, …) use `rk-<block>` for the
component and `rk-<block>__<part>` for its parts. Kebab-case, one level deep.

```html
<header class="rk-header">
  <nav class="rk-header__nav-items">…</nav>
</header>
```

A Digdir component used as a part keeps `ds-*` and also gets the part class:
`<a class="ds-link rk-header__nav-link">`.

## Options

Variants and options are `data-*` attributes, not modifier classes.

```css
.rk-header__extension[data-variant='tinted'] { … }
```

- Reuse Digdir's attribute names (`data-variant`, `data-size`, `data-color`)
  when the meaning is the same. Never give them a different meaning.
- Scope selectors to the component class: `.rk-graphic-element[data-variant]`,
  not `[data-variant]`.
- On/off options are present or absent. Never write `"false"`, because
  `[data-italic]` matches `data-italic="false"` too.
- For state, use native attributes where they exist: `[open]`,
  `aria-expanded`, `:popover-open`. `data-enhanced` marks that JavaScript has
  started; the markup must work without it.
- Where no native attribute fits, use a `data-*` attribute that is present or
  absent, scoped to the part: `.rk-date-picker__day[data-selected]`.

## Custom properties

- On Digdir components, set Digdir's public `--dsc-*` properties.
- RK-only components name theirs `--rk-<block>-<name>`, internal ones too.
- Values come from `--ds-*` tokens. No hex codes, also not as a fallback in
  `var(--ds-…, #…)`. Existing fallbacks are known debt.
- A third party's brand colour is the exception: set it once in a named
  property, such as `--rk-donor-vipps-color: #ff5b24`.

## Files

- Plain `.css`, no CSS Modules. Their hashed names change whenever the CSS does.
- Name the file after the block: `rk-date-input` → `date-input.css`.
- Everything ships in `@norwegianredcross/designsystem/styles`.
- Don't put RK rules in `@layer` and don't use `!important`. Digdir's rules
  are layered, so our unlayered rules win without either. The exception is
  `!important` to override inline styles set by JavaScript, such as Floating
  UI's popover position; say so in a comment.
- Keep specificity low: one class plus attributes. Use `:where()` for
  context, and explain in a comment when it has to be higher.
