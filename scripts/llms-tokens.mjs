// Every --ds-* token in the installed @norwegianredcross/design-tokens theme files, for colors.md and tokens.md.
import postcss from 'postcss';

const code = (s) => '`' + s + '`';
// Size-dependent values are written as Digdir's space toggles: var(--ds-size--md, X) var(--ds-size--lg, Y) …
const sized = (v) => {
  const m = [...v.matchAll(/var\(--ds-size--(sm|md|lg),\s*([^)]+)\)/g)];
  if (m.length !== 3) return null;
  const by = Object.fromEntries(m.map(([, mode, val]) => [mode, val.trim()]));
  return `md ${by.md} · lg ${by.lg} · sm ${by.sm}`;
};
const show = (v) => sized(v) ?? v.replace(/\s+/g, ' ').trim();

// name -> { light, dark, plain }: the first value in a light-scheme, dark-scheme or other context.
export function readTokens(css) {
  const tokens = new Map();
  postcss.parse(css).walkDecls(/^--ds-/, (d) => {
    const sel = d.parent?.selector ?? '';
    const media = d.parent?.parent?.type === 'atrule' ? d.parent.parent.params : '';
    const kind =
      /data-color-scheme="dark"/.test(sel) || /dark/.test(media)
        ? 'dark'
        : /data-color-scheme|color-scheme/.test(sel + media)
          ? 'light'
          : 'plain';
    // The value under [data-color="x"] is that scale's; the generic --ds-color-<role> is filled per scale.
    if (/^\[data-color="/.test(sel) && !/data-color-scheme/.test(sel.split(',')[0])) return;
    const t = tokens.get(d.prop) ?? {};
    // A plain size token is declared twice (with and without @supports round()); the first is the fallback.
    if (!(kind in t)) t[kind] = d.value;
    tokens.set(d.prop, t);
  });
  return tokens;
}

const valueOf = (t) =>
  t.light && t.dark
    ? `${show(t.light)} / dark ${show(t.dark)}`
    : show(t.plain ?? t.light ?? t.dark ?? '');

export function colorsMd({ css, konfCss, scales, version }) {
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
  let md = `# Colours in @norwegianredcross/design-tokens@${version}

Set a scale with \`data-color="<scale>"\` on any element; children inherit it. An element with \`data-color-scheme\` goes back to \`hoved-beige\` unless it has its own \`data-color\`: see [rules.md](rules.md).

## Scales

${scales.map((s) => `- ${code(s)}`).join('\n')}

## Roles

In your own CSS use the role tokens: they follow the nearest \`data-color\` and the colour scheme, so the same rule works for every scale and in dark mode. Use a scale's own token (\`--ds-color-<scale>-<role>\`) only when a colour must not follow \`data-color\`.

${roles
  .map((r) => {
    const has = scales.filter((s) => tokens.has(`--ds-color-${s}-${r}`));
    return `- ${code(`--ds-color-${r}`)}${has.length < scales.length ? `: only under ${has.map(code).join(', ')}` : ''}`;
  })
  .join('\n')}

## Each scale (light / dark, theme.css)
`;
  for (const s of scales) {
    md += `\n### ${s}\n\n| Token | Light | Dark |\n|---|---|---|\n`;
    for (const r of roles) {
      const t = tokens.get(`--ds-color-${s}-${r}`);
      if (t)
        md += `| ${code(`--ds-color-${s}-${r}`)} | ${show(t.light ?? t.plain ?? '')} | ${show(t.dark ?? '')} |\n`;
    }
  }
  const other = [...tokens.keys()].filter(
    (n) =>
      n.startsWith('--ds-color-') && !prefixes.some((p) => n.startsWith(p)) && !roleTokens.has(n)
  );
  md += `\n## Other colour tokens\n\n| Token | Light | Dark | konferansesenter.css, where it differs |\n|---|---|---|---|\n`;
  for (const n of other.sort()) {
    const t = tokens.get(n);
    const k = konf.get(n);
    const differs = k && valueOf(k) !== valueOf(t) ? valueOf(k) : '';
    md += `| ${code(n)} | ${show(t.light ?? t.plain ?? '')} | ${show(t.dark ?? '')} | ${differs} |\n`;
  }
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

Every token in the installed theme except colours (see [colors.md](colors.md)). Values are from \`theme.css\`; a fourth column gives \`konferansesenter.css\` where it differs. A value written \`md … · lg … · sm …\` depends on the size mode (\`data-size\`, see [rules.md](rules.md)).

Use tokens in your own CSS instead of fixed values: \`gap: var(--ds-size-4)\`, \`border-radius: var(--ds-border-radius-md)\`, \`font: var(--ds-body-md-font-size)\`. Components already use them; do not override a component's own sizes.
`;
  const table = (title, list) => {
    if (!list.length) return;
    md += `\n## ${title}\n\n| Token | Value | konferansesenter.css, where it differs |\n|---|---|---|\n`;
    for (const n of list) {
      used.add(n);
      const k = konf.get(n);
      const v = valueOf(tokens.get(n));
      md += `| ${code(n)} | ${v} | ${k && valueOf(k) !== v ? valueOf(k) : ''} |\n`;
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
