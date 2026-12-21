// Every --ds-* token in the installed @norwegianredcross/design-tokens theme files, for colors.md and tokens.md.
import postcss from 'postcss';

const code = (s) => '`' + s + '`';

// The top-level var(...) calls in a value, with nested var() kept whole.
function topLevelVars(v) {
  const out = [];
  for (let i = 0; i < v.length; i++) {
    if (!v.startsWith('var(', i)) continue;
    let depth = 0;
    for (let j = i; j < v.length; j++) {
      if (v[j] === '(') depth++;
      if (v[j] === ')' && --depth === 0) {
        out.push(v.slice(i, j + 1));
        i = j;
        break;
      }
    }
  }
  return out;
}
// Size-dependent values are Digdir's space toggles: var(--ds-size--md, X) var(--ds-size--lg, Y) var(--ds-size--sm, Z).
function sized(v) {
  const parts = topLevelVars(v)
    .map((p) => p.match(/^var\(--ds-size--(sm|md|lg),\s*([\s\S]*)\)$/))
    .filter(Boolean);
  if (parts.length !== 3) return null;
  const by = Object.fromEntries(
    parts.map(([, mode, val]) => [mode, val.replace(/\s+/g, ' ').trim()])
  );
  return `md ${by.md} · lg ${by.lg} · sm ${by.sm}`;
}
const show = (v) => (v === undefined ? '' : (sized(v) ?? v.replace(/\s+/g, ' ').trim()));

// name -> { light, dark, plain, extra: [[where, value]] }. light/dark/plain are the default values; every other
// selector or media query that sets the token (a size mode, forced colours) is kept in extra.
export function readTokens(css) {
  const tokens = new Map();
  postcss.parse(css).walkDecls(/^--ds-/, (d) => {
    const sel = (d.parent?.selector ?? '').replace(/\s+/g, ' ');
    const at = [];
    for (let p = d.parent?.parent; p && p.type === 'atrule'; p = p.parent) {
      if (p.name !== 'layer') at.push(`@${p.name} ${p.params}`);
    }
    // The generic --ds-color-<role> set per scale under [data-color="x"] is that scale's token, listed with the scale.
    if (/^\[data-color="/.test(sel) && !/data-color-scheme/.test(sel.split(',')[0])) return;
    const t = tokens.get(d.prop) ?? { extra: [] };
    const forced = at.some((a) => /forced-colors/.test(a));
    let kind = null;
    if (!forced) {
      if (/data-color-scheme="dark"/.test(sel) || at.some((a) => /dark/.test(a))) kind = 'dark';
      else if (/data-color-scheme/.test(sel)) kind = 'light';
      else if (/^:root\b/.test(sel)) kind = 'plain';
    }
    if (kind && !(kind in t)) {
      t[kind] = d.value;
      t[kind + 'Sel'] = sel;
    } else if (!(kind && t[kind + 'Sel'] === sel)) {
      // The same rule again under @supports (round() for sizes) is skipped: the first one is the fallback.
      const where = [...at.filter((a) => !/^@supports/.test(a)), sel].join(' ');
      if (!t.extra.some(([w]) => w === where)) t.extra.push([where, d.value]);
    }
    tokens.set(d.prop, t);
  });
  return tokens;
}

const valueOf = (t) => {
  if (!t) return '';
  if (t.light && t.dark) return `${show(t.light)} / dark ${show(t.dark)}`;
  return show(t.plain ?? t.light ?? t.dark ?? (t.extra[0] ?? [])[1]);
};
const extras = (t) => (t?.extra ?? []).map(([w, v]) => `${code(w)}: ${show(v)}`).join('; ');
const konfCell = (k, t) => (k && valueOf(k) !== valueOf(t) ? valueOf(k) : '');

// WCAG relative luminance and contrast, for hex colours.
const lum = (hex) => {
  const h = hex.replace('#', '');
  const [r, g, b] = [0, 2, 4]
    .map((i) => parseInt(h.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
export const contrast = (a, b) => {
  const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
};
const SURFACES = [
  'background-default',
  'background-tinted',
  'surface-default',
  'surface-tinted',
  'surface-hover',
  'surface-active',
];
const PAIRS = [
  ['text-default', SURFACES],
  ['text-subtle', SURFACES],
  ['base-contrast-default', ['base-default', 'base-hover', 'base-active']],
  ['base-contrast-subtle', ['base-default', 'base-hover', 'base-active']],
];
const HEX = /^#[0-9a-f]{6}$/i;

function contrastSection(themes, scales) {
  const ok = [];
  const below = [];
  for (const [fg, bgs] of PAIRS) {
    for (const bg of bgs) {
      const fails = [];
      for (const [file, tokens] of themes) {
        for (const s of scales) {
          for (const scheme of ['light', 'dark']) {
            const f = tokens.get(`--ds-color-${s}-${fg}`)?.[scheme];
            const b = tokens.get(`--ds-color-${s}-${bg}`)?.[scheme];
            if (!HEX.test(f ?? '') || !HEX.test(b ?? '')) continue;
            const c = contrast(f, b);
            if (c < 4.5)
              fails.push(
                `${s} ${scheme}${file === 'theme.css' ? '' : ` in ${file}`} ${c.toFixed(2)}:1`
              );
          }
        }
      }
      (fails.length ? below : ok).push([`${code(fg)} on ${code(bg)}`, fails]);
    }
  }
  return `
## Text contrast

Computed from the values below, for the same scale and scheme. Normal text needs 4.5:1 (WCAG 1.4.3); large text
(24px, or 18.66px bold) and the edges of controls need 3:1.

These reach 4.5:1 in every scale, both schemes and both themes:

${ok.map(([p]) => `- ${p}`).join('\n') || '- none'}

These fall below 4.5:1 somewhere; use them there only for large text or decoration:

${below.map(([p, f]) => `- ${p}: ${f.join(', ')}`).join('\n') || '- none'}
`;
}

export function colorsMd({ css, konfCss, scales, version, colorTypes }) {
  const tokens = readTokens(css);
  const konf = readTokens(konfCss);
  const prefixes = scales.map((s) => `--ds-color-${s}-`);
  const scaleOf = (n) => scales.find((s) => n.startsWith(`--ds-color-${s}-`));
  const roles = [
    ...new Set(
      [...tokens.keys()]
        .filter((n) => scaleOf(n))
        .map((n) => n.slice(`--ds-color-${scaleOf(n)}-`.length))
    ),
  ];
  const roleTokens = new Set(roles.map((r) => `--ds-color-${r}`));
  const severity = colorTypes.severity.filter((s) => scales.includes(s));
  const roleLine = (r) => {
    const has = scales.filter((s) => tokens.has(`--ds-color-${s}-${r}`));
    if (has.length === scales.length) return `- ${code(`--ds-color-${r}`)}`;
    return `- ${code(`--ds-color-${r}`)}: only set by ${has.map(code).join(', ')}. Under any other scale it keeps the value of an outer element that set it, or has none: do not use it there`;
  };
  let md = `# Colours in @norwegianredcross/design-tokens@${version}

Set a scale with \`data-color="<scale>"\` on any element; children inherit it. An element with \`data-color-scheme\`
goes back to \`hoved-beige\` unless it has its own \`data-color\`: see [rules.md](rules.md). Values are from
\`theme.css\`; the last column gives \`konferansesenter.css\` where it differs.

## Scales

${scales.map((s) => `- ${code(s)}${severity.includes(s) ? ' (severity)' : ''}`).join('\n')}

In plain HTML every scale works on any element. In React, a component's \`data-color\` prop takes what its props
type allows: most take the ordinary scales, and the severity scales (${severity.map(code).join(', ')}) only where
that component's props table lists them.

## Roles

In your own CSS use the role tokens: they take the value of the nearest \`data-color\` and the colour scheme, so the
same rule works for every scale and in dark mode. Use a scale's own token (\`--ds-color-<scale>-<role>\`) only when a
colour must not follow \`data-color\`. Some components keep their own colours whatever \`data-color\` says: their
files say so.

${roles.map(roleLine).join('\n')}

In forced-colours mode (Windows high contrast) the role tokens become system colours (\`Canvas\`, \`CanvasText\`,
\`Highlight\`, …), so colours given with role tokens keep working there.
`;
  md += contrastSection(
    [
      ['theme.css', tokens],
      ['konferansesenter.css', konf],
    ],
    scales
  );
  md += '\n## Each scale (light / dark)\n';
  const row = (n) => {
    const t = tokens.get(n);
    return `| ${code(n)} | ${show(t.light ?? t.plain)} | ${show(t.dark)} | ${konfCell(konf.get(n), t)} |\n`;
  };
  const head =
    '| Token | Light | Dark | konferansesenter.css, where it differs |\n|---|---|---|---|\n';
  for (const s of scales) {
    md += `\n### ${s}\n\n${head}`;
    for (const r of roles)
      if (tokens.has(`--ds-color-${s}-${r}`)) md += row(`--ds-color-${s}-${r}`);
  }
  const other = [...tokens.keys()].filter(
    (n) =>
      n.startsWith('--ds-color-') && !prefixes.some((p) => n.startsWith(p)) && !roleTokens.has(n)
  );
  md += `\n## Other colour tokens\n\n${head}`;
  for (const n of other.sort()) md += row(n);
  return md;
}

const GROUPS = [
  ['Font family and weight', /^--ds-(font-family|font-weight)/],
  ['Font size', /^--ds-font-size/],
  ['Line height', /^--ds-line-height/],
  ['Letter spacing', /^--ds-letter-spacing/],
  ['Headings', /^--ds-heading-/],
  ['Body text', /^--ds-body-/],
  ['Italic', /italic/],
  ['Size and spacing', /^--ds-size/],
  ['Border radius', /^--ds-border-radius/],
  ['Border width', /^--ds-border-width/],
  ['Shadow', /^--ds-shadow/],
  ['Opacity', /^--ds-opacity/],
];

export function tokensMd({ css, konfCss, version }) {
  const tokens = readTokens(css);
  const konf = readTokens(konfCss);
  const names = [...tokens.keys()].filter((n) => !n.startsWith('--ds-color-'));
  const used = new Set();
  let md = `# Tokens in @norwegianredcross/design-tokens@${version}

Every token in the installed theme except colours (see [colors.md](colors.md)). Values are from \`theme.css\`; one
column gives \`konferansesenter.css\` where it differs, another the selectors that set the token to something else.
A value written \`md … · lg … · sm …\` depends on the size mode (\`data-size\`, see [rules.md](rules.md)).

Use tokens in your own CSS instead of fixed values: \`gap: var(--ds-size-4)\`,
\`border-radius: var(--ds-border-radius-md)\`, \`font-size: var(--ds-body-md-font-size)\`. Components already use
them; do not override a component's own sizes.
`;
  const table = (title, list) => {
    if (!list.length) return;
    md += `\n## ${title}\n\n| Token | Value | konferansesenter.css, where it differs | Set differently under |\n|---|---|---|---|\n`;
    for (const n of list) {
      used.add(n);
      const t = tokens.get(n);
      md += `| ${code(n)} | ${valueOf(t)} | ${konfCell(konf.get(n), t)} | ${extras(t)} |\n`;
    }
  };
  for (const [title, re] of GROUPS)
    table(
      title,
      names.filter((n) => re.test(n) && !used.has(n))
    );
  table(
    'Other',
    names.filter((n) => !used.has(n))
  );
  return md;
}

// The scale names the React types accept, from the token package's types.d.ts.
export function colorTypes(dts) {
  const block = (name) =>
    [
      ...(dts.match(new RegExp(`interface ${name} \\{([^}]*)\\}`))?.[1] ?? '').matchAll(
        /'?([\w-]+)'?\s*:/g
      ),
    ].map((m) => m[1]);
  return { ordinary: block('ColorDefinitions'), severity: block('SeverityColorDefinitions') };
}
