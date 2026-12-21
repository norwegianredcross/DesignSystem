// Writes dist/llms.txt and dist/llms/** for agents, generated from the package source so it cannot drift:
//   exports      src/index.ts
//   deprecated   scripts/deprecated-exports.mjs, with the replacement from @deprecated in the published types
//                (read with the TypeScript compiler, scripts/published-deprecations.mjs)
//   props        the component source, read with react-docgen-typescript (scripts/llms-props.mjs)
//   prose        the component .mdx
//   HTML         every example story rendered on the server, i.e. what a page without JavaScript gets;
//                Aksel icons are named instead of repeated, other SVG (logos, spinner, graphics) is kept
//   tokens       theme.css and konferansesenter.css from @norwegianredcross/design-tokens (scripts/llms-tokens.mjs)
// Only ai-context/llms/setup.md and rules.md are hand-written. Runs after `vite build`.
import fs from 'node:fs';
import ts from 'typescript';
import { readComponentProps } from './llms-props.mjs';
import postcss from 'postcss';
import path from 'node:path';
import { createServer } from 'vite';
import react from '@vitejs/plugin-react';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { composeStories } from '@storybook/react';
import * as akselIcons from '@navikt/aksel-icons';
import { DEPRECATED } from './deprecated-exports.mjs';
import { colorTypes, colorsMd, tokensMd } from './llms-tokens.mjs';
import { hookExample, reactExample } from './llms-react.mjs';
import { asComponent, flattenCompounds, needsClient } from './llms-tsx.mjs';
import { compoundMembers, publishedDeprecations, publishedDocs, publishedProps } from './published-deprecations.mjs';
import {
  CANVAS,
  canvasKey,
  addStories,
  dropEmptyHeadings,
  htmlAttributeNames,
  missingCanvasStories,
  nestsField,
  reportWarnings,
  resolveDocsLink,
  sentence,
  storybookIds,
  storyHtml,
} from './llms-drift.mjs';

const readJson = (file) => JSON.parse(fs.readFileSync(file, 'utf8'));
const pkg = readJson('package.json');
const tokensPkg = readJson('node_modules/@norwegianredcross/design-tokens/package.json');
const digdirCssVersion = readJson('node_modules/@digdir/designsystemet-css/package.json').version;
const webDir = 'node_modules/@digdir/designsystemet-web';

const DIST = 'dist';
const OUT = path.join(DIST, 'llms');
// Links between the llms files are relative, so they work from node_modules, a packed tarball and jsDelivr alike.
const CDN = `https://cdn.jsdelivr.net/npm/${pkg.name}@${pkg.version}/dist/llms.txt`;

// The published types, wherever package.json says they are.
const typesFile = pkg.types;
if (!fs.existsSync(typesFile)) {
  console.error(`${typesFile} is missing: run vite build first.`);
  process.exit(1);
}

const folders = new Map();
for (const m of fs.readFileSync('src/index.ts', 'utf8').matchAll(/export\s+(type\s+)?\{([^}]+)\}\s+from\s+'\.\/components\/([^']+)'/g)) {
  const [, isType, names, folder] = m;
  const entry = folders.get(folder) ?? { values: [], types: [] };
  // The public name: `Base as Preview` is exported as Preview.
  const publicNames = names.split(',').map((s) => s.trim().split(/\s+as\s+/).at(-1)).filter(Boolean);
  (isType ? entry.types : entry.values).push(...publicNames);
  folders.set(folder, entry);
}
// Public exports outside src/components (the language context), listed in components.md.
const otherExports = [...fs.readFileSync('src/index.ts', 'utf8').matchAll(/export\s+(type\s+)?\{([^}]+)\}\s+from\s+'\.\/(?!components\/)([^']+)'/g)]
  .map(([, isType, names, from]) => `- ${isType ? 'Types ' : ''}${names.split(',').map((s) => `\`${s.trim()}\``).filter((s) => s !== '``').join(', ')} (from \`src/${from}\`)`)
  .join('\n');
const metadata = readComponentProps();
const theme = fs.readFileSync('node_modules/@norwegianredcross/design-tokens/design-tokens-build/theme.css', 'utf8');
const scales = [...new Set([...theme.matchAll(/\[data-color="([^"]+)"\]/g)].map((m) => m[1]))];

// @deprecated texts by export and by member (Dialog.Trigger), so every deprecation names its replacement.
const deprecation = publishedDeprecations(typesFile);
const docs = publishedDocs(typesFile);
// Props from the published types, for every component export: they fill in what the source's props lack (exports
// react-docgen has no record for, such as CardBlock, and props such as a required `children` it leaves out).
// Compound members without a flat export of their own (Suggestion.List) get their own props table.
const flatValues = new Set([...folders.values()].flatMap((f) => f.values));
const memberOnly = new Map(
  [...compoundMembers(typesFile)]
    .filter(([root]) => flatValues.has(root) && !DEPRECATED.includes(root))
    .map(([root, members]) => [root, members.map((m) => `${root}.${m}`).filter((n) => !flatValues.has(n.replace('.', '')) && !deprecation.has(n))]),
);
const typeProps = publishedProps(typesFile, [
  ...[...flatValues].filter((v) => /^[A-Z]/.test(v) && !DEPRECATED.includes(v)),
  ...[...memberOnly.values()].flat(),
]);
// Types the props tables name that the package does not export (Footer's SocialLink): their declaration is shown.
// Digdir's own types that we do not export (Suggestion's Filter, Size) too, which our types pass on.
function checkerExports(file) {
  const program = ts.createProgram([file], { skipLibCheck: true });
  return program.getTypeChecker().getExportsOfModule(program.getTypeChecker().getSymbolAtLocation(program.getSourceFile(file))).map((e) => e.name);
}
const privateTypes = new Map();
const digdirTypes = 'node_modules/@digdir/designsystemet-react/dist/esm/components';
const ownExports = new Set(checkerExports(typesFile));
// Where the published types are, as consumers see it (package.json types).
const typesPath = pkg.types.replace(/^\.\//, '');
const digdirReactExports = new Set(
  [...fs.readFileSync('node_modules/@digdir/designsystemet-react/dist/esm/index.d.ts', 'utf8').matchAll(/(?:type )?(\w+)(?: as (\w+))?[,}]/g)].map((m) => m[2] ?? m[1]),
);
for (const file of [
  typesFile,
  'node_modules/@digdir/designsystemet-types/dist/types.d.ts',
  ...fs.readdirSync(digdirTypes, { recursive: true }).filter((f) => f.endsWith('.d.ts')).map((f) => path.join(digdirTypes, f)),
]) {
  const sf = ts.createSourceFile(file, fs.readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, true);
  for (const st of sf.statements) {
    if (!(ts.isInterfaceDeclaration(st) || ts.isTypeAliasDeclaration(st))) continue;
    if (ownExports.has(st.name.text) || privateTypes.has(st.name.text)) continue;
    // The colour names are augmented by the tokens package: colors.md lists them.
    if (/ColorDefinitions$/.test(st.name.text)) continue;
    privateTypes.set(st.name.text, st.getText(sf).replace(/^declare /, '').replace(/\bdefault_\d+\./g, 'React.'));
  }
}
const isExperimental = (name) => name.startsWith('EXPERIMENTAL_') || docs.get(name)?.experimental;

// Custom elements and attributes whose behaviour comes from Digdir's web package, which React loads.
const webTags = readJson(`${webDir}/dist/custom-elements.json`).modules
  .flatMap((m) => m.declarations ?? [])
  .map((d) => d.tagName)
  .filter(Boolean);
const webAttrs = ['data-tooltip', 'focusgroup', 'commandfor', 'data-clickdelegatefor'];

// Upstream descriptions that name a prop that does not exist; agents copy them.
const cssVarStyle = [["': VALUE }}`", "': VALUE } as React.CSSProperties}`"]];
const descriptionFixes = {
  FieldCounter: [['`maxCount`', '`limit`']],
  // A custom property in style needs the cast to compile.
  AvatarStack: cssVarStyle,
  EXPERIMENTAL_AvatarStack: cssVarStyle,
};
// Upstream defaults that are not what renders: without overlap, avatar-stack.css overlaps by --ds-size-3.
const defaultFixes = { AvatarStack: { overlap: '`var(--ds-size-3)` (CSS)' }, EXPERIMENTAL_AvatarStack: { overlap: '`var(--ds-size-3)` (CSS)' } };

// What plain HTML does without the JavaScript, and what to write instead.
const fallbacks = [
  [({ needsTags }) => needsTags.includes('ds-field'), 'Form fields: the script that links label, description and input does not run. The HTML below has the links written in (`for`/`id`, `aria-describedby` on the input pointing to the description and error, `aria-invalid="true"` on a field with an error): keep them, and do the same for your own fields. A character counter is not updated: write the limit as text, such as "Maks 50 tegn".'],
  [({ needsTags }) => needsTags.includes('ds-tabs'), 'Tabs: the tabs cannot switch panels, so every `ds-tabpanel` stays visible. Without JavaScript, do not use tabs: show the content as ordinary sections with headings, or one page per tab with links between them.'],
  [({ needsTags }) => needsTags.includes('ds-pagination'), 'Pagination: use the link variant (`<a href>` for each page, `aria-current="true"` on the current one) so every page works without JavaScript. Add `role="navigation"` to `<ds-pagination>` yourself, and keep its `aria-label`.'],
  [({ needsTags }) => needsTags.includes('ds-breadcrumbs'), 'Breadcrumbs: the JavaScript names the landmark only while the list of links is visible. `role` and `aria-label` below are on `<ds-breadcrumbs>`; the back link keeps its own `aria-label`. With a list of links only: add `role="navigation"` to `<ds-breadcrumbs>`, keep its `aria-label`, and put `aria-current="page"` on the last link in the list (the current page). With only a back link: leave out `role` and `aria-label` on `<ds-breadcrumbs>`, and `aria-current`; the back link is never the current page. With both (the responsive variant), the CSS hides the list below 650px and the JavaScript then drops `role` and `aria-label` from `<ds-breadcrumbs>`; without JavaScript nothing does, so leave them out there too (remove the `aria-label` React passes for the JavaScript from that example), and keep `aria-current="page"` on the last link in the list.'],
  [({ allHtml }) => allHtml.includes('<dialog'), 'Dialog: it gets no accessible name from its heading. Give the heading an `id` and the `<dialog>` `aria-labelledby` pointing to it, or give the `<dialog>` an `aria-label`.'],
  [({ allHtml }) => /<input[^>]*type="checkbox"[^>]*value=""/.test(allHtml), '"Select all" checkboxes do nothing: they cannot check the others or show the mixed state. Leave the "select all" checkbox out and keep the individual choices.'],
  [({ needsTags }) => needsTags.includes('ds-error-summary'), 'Error summary: it does not take focus, and the script that gives it a role and name does not run. The HTML below has them written in (`role="group"` on `<ds-error-summary>`, an `id` on its heading and `aria-labelledby` pointing to it): keep them. Render it after server-side validation, just above the submit button (or at the top of a long form, as error-summary.md says), with links to the fields.'],
  [({ needsAttrs }) => needsAttrs.includes('data-tooltip'), 'Tooltip: it does not appear. Do not put information only in a tooltip; the button still needs an `aria-label`.'],
  [({ needsAttrs }) => needsAttrs.includes('commandfor'), 'Buttons with `commandfor`: the built-in commands (`show-modal`, `close`, `toggle-popover`, `show-popover`, `hide-popover`) work without JavaScript in current browsers; older browsers get them from the JavaScript. Custom commands that start with `--`, such as `--show-non-modal`, need JavaScript: use `show-modal` instead.'],
  [
    ({ needsAttrs }) => needsAttrs.includes('focusgroup'),
    'Arrow keys: items that are radio buttons with one `name` (ToggleGroup) move and select with the arrow keys in every browser. Other items in a `focusgroup` get arrow keys only in browsers that support `focusgroup` natively; elsewhere Tab moves between them.',
  ],
  [
    ({ clickableCard }) => clickableCard,
    'Card: a card with a link in its heading is clickable as a whole only with the JavaScript (`data-clickdelegatefor` set to the link\'s `id`); without it only the link is. A card that is itself a link (`<a class="ds-card">`, `asChild` in React) is clickable as a whole without JavaScript.',
  ],
  [({ needsTags }) => needsTags.includes('ds-suggestion'), 'Suggestion: the list does not open or filter. Use a native `<select name>` with `<option>`s, or `<input name list>` with a `<datalist>`, so the choice is sent with the form.'],
  [({ classes }) => (classes.has('ds-dropdown') || classes.has('ds-popover')) && !classes.has('rk-header'), 'Dropdown and popover: a button with `popovertarget` pointing to their `id` opens them, but they are not placed next to the button (they open in the top left corner), and `popover="manual"` ones do not close with Escape. Show the content in the page instead, or link to a page with it.'],
  [({ readonlyChoice }) => readonlyChoice, 'Read-only checkboxes, radios, switches and selects: `readonly` does not stop the user from changing them. Show the value as text; if it must be sent with the form, use a hidden field and check it on the server.'],
  [({ classes }) => classes.has('rk-donor'), 'Donor: the amount buttons and the Vipps button do nothing and the custom amount is not sent anywhere: amount and payment are handled by your callbacks. Without JavaScript, link to a donation page that works on its own, and replace every `href="#"` in the example with a real address.'],
];
const covered = ['ds-suggestion', 'ds-field', 'ds-tabs', 'ds-tablist', 'ds-tab', 'ds-tabpanel', 'ds-pagination', 'ds-breadcrumbs', 'ds-error-summary'];

// Aksel icon by its path data, so the HTML can name the icon instead of repeating the SVG.
const iconKey = (svg) => [...svg.matchAll(/ d="([^"]+)"/g)].map((m) => m[1]).join('|');
const iconNames = new Map();
for (const [name, Icon] of Object.entries(akselIcons)) {
  if (name.endsWith('Icon')) iconNames.set(iconKey(renderToStaticMarkup(React.createElement(Icon))), name);
}

const vite = await createServer({
  configFile: false,
  plugins: [react()],
  server: { middlewareMode: true },
  appType: 'custom',
  logLevel: 'error',
});
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(path.join(OUT, 'components'), { recursive: true });

const slug = (s) => s.replace(/([a-z])([A-Z])/g, '$1-$2').toLowerCase();
// Whole description on one table line; @deprecated stays visible, internal @TODO notes go.
const cell = (s) =>
  String(s ?? '')
    .split('\n')
    .filter((l) => !/^\s*@TODO/.test(l))
    .join(' ')
    .replace(/@deprecated\s*/g, '**Deprecated:** ')
    .replace(/\{@link\s+(\S+)\s*(?:\|\s*)?([^}]*)\}/g, (_, target, label) =>
      /^https?:/.test(target) ? `[${label.trim() || target}](${target})` : '`' + target + '`',
    )
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/\|/g, '\\|');
const code = (s) => '`' + s + '`';
const rkCss = fs.readFileSync(path.join(DIST, 'rk-designsystem.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const digdirCssDir = 'node_modules/@digdir/designsystemet-css/dist/src';
const rkCssForSheets = fs.readFileSync(path.join(DIST, 'rk-designsystem.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const sheets = [
  ['rk-designsystem.css', rkCssForSheets],
  ...fs
    .readdirSync(digdirCssDir)
    .filter((f) => f.endsWith('.css') && f !== 'index.css')
    .map((f) => [`@digdir/designsystemet-css ${f}`, fs.readFileSync(path.join(digdirCssDir, f), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')]),
];
// Digdir's error summary script gives it role="group" and a name from its heading in the browser; write that in
// too, as the plain-HTML note asks.
function nameErrorSummaries(html, prefix) {
  let n = 0;
  return html.replace(/<ds-error-summary\b([^>]*)>([\s\S]*?)<\/ds-error-summary>/g, (block, attrs, inner) => {
    if (/\saria-labelledby=/.test(attrs)) return block;
    const heading = inner.match(/<h[1-6]\b[^>]*>/)?.[0];
    if (!heading) return block;
    const id = heading.match(/\sid="([^"]+)"/)?.[1] ?? `${prefix}-errors-${++n}`;
    const named = heading.includes(' id="') ? heading : heading.replace(/>$/, ` id="${id}">`);
    return `<ds-error-summary${attrs} role="group" aria-labelledby="${id}">${inner.replace(heading, named)}</ds-error-summary>`;
  });
}

// Digdir's ds-field script links a field's label, description and error to its control in the browser, so the server
// HTML has none of it. Write the links into the examples, so they also work without JavaScript.
function linkFields(html, prefix) {
  let n = 0;
  const setAttr = (tag, name, value) =>
    new RegExp(`\\s${name}="`).test(tag) ? tag : tag.replace(/\s*(\/?)>$/, ` ${name}="${value}"$1>`);
  const idOf = (tag) => tag.match(/\sid="([^"]+)"/)?.[1];
  return html.replace(/<ds-field\b[^>]*>[\s\S]*?<\/ds-field>/g, (block) => {
    const controls = [...block.matchAll(/<(?:input|textarea|select)\b[^>]*>/g)].filter((m) => !/type="hidden"|\shidden(="")?[\s/>]/.test(m[0]));
    if (controls.length !== 1) return block;
    let control = controls[0][0];
    const id = idOf(control) ?? `${prefix}-field-${++n}`;
    control = setAttr(control, 'id', id);
    const described = [];
    let out = block.replace(/<label\b[^>]*>/, (label) => setAttr(label, 'for', id));
    out = out.replace(/<(p|div|span)\b[^>]*\bdata-field="(description|validation)"[^>]*>/g, (tag, el, kind) => {
      if (/\shidden(=""|\s|>)/.test(tag)) return tag;
      const own = idOf(tag) ?? `${id}-${kind}`;
      described.push([own, kind]);
      return setAttr(tag, 'id', own);
    });
    if (described.length) {
      const existing = control.match(/\saria-describedby="([^"]*)"/)?.[1].split(/\s+/).filter(Boolean) ?? [];
      const ids = [...new Set([...existing, ...described.map(([d]) => d)])].join(' ');
      control = existing.length
        ? control.replace(/\saria-describedby="[^"]*"/, ` aria-describedby="${ids}"`)
        : setAttr(control, 'aria-describedby', ids);
      if (described.some(([, kind]) => kind === 'validation')) control = setAttr(control, 'aria-invalid', 'true');
    }
    return out.replace(controls[0][0], control);
  });
}

// Components whose stylesheet has another name, or whose HTML starts with another component's block.
const cssAliases = {
  radio: ['input', 'field'],
  checkbox: ['input', 'field'],
  switch: ['input', 'field'],
  textfield: ['input', 'field'],
  textarea: ['input', 'field'],
  select: ['input', 'field'],
  tooltip: ['tooltip'],
  'spinner-loader': ['spinner'],
  'skeleton-loader': ['skeleton'],
};
const rows = [];
const extraSizes = [];
const allExports = new Set([...folders.values()].flatMap((f) => f.values));
const warnings = [];
// Links written for Storybook (/docs/<group>-<name>--docs) point to the component file whose folder or export is
// <name>; the ids in the MDX do not always match Storybook's own.
const docsIds = new Map();
const sbIds = storybookIds();
for (const [folder, ex] of folders) {
  for (const n of [folder, ...ex.values]) docsIds.set(n.toLowerCase(), `components/${slug(folder)}.md`);
}

for (const [folder, ex] of folders) {
  const dir = path.join('src/components', folder);
  const files = fs.readdirSync(dir);
  const mdxFile = files.find((f) => f.endsWith('.mdx'));
  // <Folder>.stories.tsx first; the stories of any other file (Radio/Advanced) are named after the last part of
  // its title, so AdvancedSingle does not clash with Single. A name used twice is a warning.
  const storiesFiles = files
    .filter((f) => f.endsWith('.stories.tsx'))
    .sort((a, b) => (b === `${folder}.stories.tsx`) - (a === `${folder}.stories.tsx`));
  let stories = {};
  // Without an MDX, the stories' own component description is the prose.
  let metaDescription = '';
  // Stories file (without .tsx) → its section, so a Canvas finds the story in the file its MDX imports.
  const sections = new Map();
  for (const [i, storiesFile] of storiesFiles.entries()) {
    try {
      const mod = await vite.ssrLoadModule('/' + path.join(dir, storiesFile));
      const section = i === 0 ? '' : (mod.default?.title ?? storiesFile).split('/').at(-1).replace(/\W/g, '');
      if (i === 0) metaDescription = mod.default?.parameters?.docs?.description?.component ?? '';
      sections.set(storiesFile.replace(/\.tsx$/, ''), section);
      addStories(stories, section, composeStories(mod), (w) => warnings.push(`${folder}: ${w}`));
    } catch (e) {
      warnings.push(`${folder}: stories in ${storiesFile} could not be loaded (${e.message.split('\n')[0]})`);
    }
  }
  const rendered = new Map();
  const seenSvg = new Map();
  const html = (name) => {
    if (!rendered.has(name)) {
      const consoleError = console.error;
      console.error = (msg, ...args) =>
        warnings.push(`${folder}: story ${name}: ${String(msg).replace(/%s/g, () => String(args.shift())).split('\n')[0]}`);
      try {
        rendered.set(
          name,
          // React keeps the JSX casing (noValidate, autoComplete); HTML attribute names are written in lower case.
          nameErrorSummaries(linkFields(htmlAttributeNames(
            storyHtml(
              name,
              renderToStaticMarkup(React.createElement(stories[name]), { identifierPrefix: `${slug(folder)}-${slug(name)}-` })
                // CSS-module classes from the stories' own layout are not in the package stylesheet.
                .replace(/ class="(_[a-zA-Z]+_[a-z0-9]{5}_\d+\s*)+"/g, '')
                // Storybook's own asset paths are not in the package.
                .replace(/(src|href)="\/src\/assets\/(?:[\w-]+\/)*([^"/]+)"/g, '$1="/images/$2"'),
              stories[name].tags,
              seenSvg,
              (svg) => iconNames.get(iconKey(svg)),
              (w) => warnings.push(`${folder}: ${w}`),
            ),
          ), `${slug(folder)}-${slug(name)}`), `${slug(folder)}-${slug(name)}`)
            // A line per opening tag; closing tags stay put, so empty elements stay :empty for Digdir's CSS.
            .replace(/><(?!\/)/g, '>\n<'),
        );
      } catch (e) {
        warnings.push(`${folder}: story ${name} could not be rendered on the server (${e.message.split('\n')[0]})`);
        rendered.set(name, `<!-- ${name}: could not be rendered on the server -->`);
      } finally {
        console.error = consoleError;
      }
    }
    return rendered.get(name);
  };
  // Test* stories exist for the test runner, not as examples; they were left out when loading.
  const exampleStories = Object.keys(stories);
  const allHtml = exampleStories.map(html).join('\n');
  const classes = new Set([...allHtml.matchAll(/class="([^"]+)"/g)].flatMap((m) => m[1].split(/\s+/)));
  // Render again in the order the file is written, so "the first one in this file" is the first one shown.
  rendered.clear();
  seenSvg.clear();
  if (nestsField(allHtml)) {
    warnings.push(`${folder}: a story nests ds-field inside ds-field (a Textfield inside a Field?)`);
  }
  if (!exampleStories.length) warnings.push(`${folder}: no example stories, so no HTML`);

  const deprecated = ex.values.filter((v) => DEPRECATED.includes(v));
  const experimental = ex.values.filter((v) => isExperimental(v) && !deprecated.includes(v));
  const main = ex.values.find((v) => v === folder) ?? ex.values.find((v) => !v.startsWith('EXPERIMENTAL_')) ?? ex.values[0];
  const status = deprecated.includes(main) ? 'deprecated' : isExperimental(main) ? 'experimental' : 'stable';
  const rkClasses = [...classes].filter((c) => c.startsWith('rk-'));
  const dsClasses = [...classes].filter((c) => c.startsWith('ds-'));

  let md = `---\ncomponent: ${main}\npackage: "${pkg.name}@${pkg.version}"\nstatus: ${status}\ngenerated: true\n---\n\n# ${main}\n\n`;
  const usable = ex.values.filter((v) => !DEPRECATED.includes(v));
  if (usable.length) md += '```tsx\nimport { ' + usable.join(', ') + ` } from '${pkg.name}';\n` + '```\n\n';
  const usableTypes = ex.types.filter((t) => !deprecation.has(t));
  if (usableTypes.length) md += `Types: ${usableTypes.map(code).join(', ')}.\n\n`;
  for (const t of ex.types.filter((t) => deprecation.has(t))) md += `> **Deprecated: ${code(t)}.** ${deprecation.get(t)}\n\n`;
  for (const d of deprecated) {
    const text = deprecation.get(d) ?? deprecation.get(`${main}.${d.slice(main.length)}`) ?? deprecation.get(main) ?? 'Do not use.';
    md += `> **Deprecated: ${code(d)}.** ${text}\n\n`;
  }
  for (const [k, t] of deprecation) if (ex.values.some((v) => k.startsWith(v + '.'))) md += `> **Deprecated: ${code(k)}.** ${t}\n\n`;
  if (experimental.length) md += `> Experimental: ${experimental.map(code).join(', ')}. The API can change in a minor release.\n\n`;
  if (rkClasses.length) {
    // Every class of the component's blocks in the stylesheet; those the server HTML lacks come from React state.
    const blocks = new Set(rkClasses.map((c) => c.split('__')[0].split('--')[0]));
    const all = [...new Set([...rkCss.matchAll(/\.(rk-[a-z0-9_-]+)/g)].map((m) => m[1]))].filter((c) =>
      blocks.has(c.split('__')[0].split('--')[0]),
    );
    const jsOnly = all.filter((c) => !classes.has(c));
    md += `Røde Kors component. Classes: ${all.filter((c) => classes.has(c)).map(code).join(', ')}.\n\n`;
    if (jsOnly.length) md += `In the stylesheet but not in the HTML below (other props, or added by React in the browser): ${jsOnly.map(code).join(', ')}.\n\n`;
  }
  else if (dsClasses.length) md += `Digdir Designsystemet component. Classes: ${dsClasses.slice(0, 6).map(code).join(', ')}, with ${code('data-*')} attributes.\n\n`;
  // Where its default padding, radius and colours are, so nobody has to guess them.
  // The component's own stylesheets: by name, by the alias below, or the first Digdir block in its HTML.
  const ownBlocks = (cssAliases[slug(folder)] ?? [slug(folder)]).filter((b) => fs.existsSync(path.join(digdirCssDir, `${b}.css`)));
  const usedBlocks = [...classes]
    .filter((c) => /^ds-/.test(c))
    .map((c) => c.replace(/^ds-/, '').split('__')[0].split('--')[0])
    .filter((b) => fs.existsSync(path.join(digdirCssDir, `${b}.css`)));
  const cssBlocks = ownBlocks.length ? ownBlocks : rkClasses.length ? [] : usedBlocks.slice(0, 1);
  const cssFiles = cssBlocks.map((b) => `@digdir/designsystemet-css/dist/src/${b}.css`);
  // Our stylesheet too when it has its own rules (rk-*) or overrides one of those Digdir blocks (Tag's radius).
  if (rkClasses.length || cssBlocks.some((b) => new RegExp(`\\.ds-${b}(?![\\w-])`).test(rkCssForSheets))) {
    cssFiles.push(`${pkg.name}/dist/rk-designsystem.css`);
  }
  if (cssFiles.length) md += `Default sizes, padding, radii and colours: ${cssFiles.map(code).join(', ')}.\n\n`;
  // Colours this component takes from a fixed scale, which data-color around it does not change.
  const blocks = [...new Set([...classes].filter((c) => /^(ds|rk)-/.test(c)).map((c) => c.split('__')[0].split('--')[0]))].filter(
    (b) =>
      b === `ds-${slug(folder)}` ||
      b === `ds-${slug(folder).replace(/-/g, '')}` ||
      // The stylesheets named in the line above (Radio: input and field; SkeletonLoader: skeleton).
      cssBlocks.some((c) => b === `ds-${c}`) ||
      b.startsWith(`rk-${slug(folder)}`) ||
      (rkClasses.length && b.startsWith('rk-')),
  );
  const fixed = new Set();
  for (const [, css] of sheets) {
    postcss.parse(css).walkRules((r) => {
      if (!blocks.some((b) => new RegExp(`\\.${b}(?:(?:__|--)[\\w-]+)?(?![\\w-])`).test(r.selector))) return;
      r.walkDecls((d) => {
        for (const m of d.value.matchAll(/--ds-color-([a-z-]+?)-(?:background|surface|border|text|base)-[a-z-]+/g)) {
          if (scales.includes(m[1])) fixed.add(m[0]);
        }
      });
    });
  }
  if (fixed.size) {
    md += `Takes these colours from a fixed scale, whatever ${code('data-color')} is around or on it (some only in a variant or state): ${[...fixed].sort().map(code).join(', ')}.\n\n`;
  }

  const needsTags = webTags.filter((t) => allHtml.includes(`<${t}`));
  const needsAttrs = webAttrs.filter((a) => allHtml.includes(` ${a}=`) || allHtml.includes(` ${a} `));
  // Digdir's Card sets data-clickdelegatefor in the browser, so it never shows up in the rendered HTML.
  const clickableCard = classes.has('ds-card');
  // Digdir's readonly script enforces readonly on choices; the HTML attribute alone does nothing on them.
  const readonlyChoice = /<(input[^>]*type="(checkbox|radio)"[^>]*|select[^>]*)\s(readonly=""|aria-readonly="true")/i.test(allHtml);
  const fallbackFacts = { needsTags, needsAttrs, clickableCard, classes, readonlyChoice, allHtml };
  if (fallbacks.some(([hit]) => hit(fallbackFacts)) || needsTags.length || needsAttrs.length) {
    const uses = [...needsTags.map((t) => code(`<${t}>`)), ...needsAttrs.map(code)];
    md += '**Plain HTML needs JavaScript here.** ';
    md += uses.length ? `Some of the HTML below uses ${uses.join(', ')}, whose behaviour comes from JavaScript. ` : '';
    md += 'React brings it with the component. For plain HTML this package does not ship it yet (see setup.md). Without it:\n\n';
    for (const [hit, text] of fallbacks) if (hit(fallbackFacts)) md += `- ${text}\n`;
    const others = needsTags.filter((t) => !covered.includes(t));
    if (others.length) md += `- ${others.map((t) => code(`<${t}>`)).join(', ')}: shows its static state only.\n`;
    md += '\n';
  }

  // MDX prose, with every <Canvas of={X.Story} /> replaced by that story's HTML.
  const shown = new Set();
  let purpose = '';
  if (mdxFile) {
    const mdx = fs.readFileSync(path.join(dir, mdxFile), 'utf8').replace(/\{\/\*[\s\S]*?\*\/\}/g, '');
    // The lead under the title says what the component is for.
    // Not a section heading (## Bruk) or a doc block; #### lines are lead text in these MDX files.
    const lead =
      mdx
        .split(/^# .*$/m)[1]
        ?.split(/\n\s*\n/)
        .map((p) => p.trim())
        // A section heading right above its text (## Bruk) is not part of it; lists are not a lead.
        .map((p) => p.replace(/^(?:#{1,3} .*\n)+/, '').trim())
        .find((p) => p && !/^#{1,3} /.test(p) && !/^<\w/.test(p) && !/^([-*+]|\d+\.) /.test(p) && p !== '---') ?? '';
    if (!/^[<`]{3}|^</.test(lead)) purpose = sentence(lead.replace(/^#+\s*/gm, ''));
    for (const s of missingCanvasStories(mdx, Object.keys(stories), sections)) {
      warnings.push(`${folder}: ${mdxFile} shows story ${s}, which does not exist`);
    }
    if (status !== 'deprecated') {
      const used = [...DEPRECATED, ...[...deprecation.keys()].filter((k) => k.includes('.'))].filter((d) =>
        new RegExp(`<${d.replace('.', '\\.')}[\\s>/]`).test(mdx),
      );
      if (used.length) warnings.push(`${folder}: ${mdxFile} shows deprecated ${used.join(', ')}`);
    }
    // MDX imports and doc blocks go; code inside fenced blocks stays as written.
    md += mdx
      .split(/(^```[\s\S]*?^```)/m)
      .map((part) =>
        part.startsWith('```')
          ? part
          : part
              .replace(/^import\s[\s\S]*?from\s+['"][^'"]+['"];?[ \t]*(\/\/.*)?$/gm, '')
              .replace(/^\s*import\s+['"][^'"]+['"];?[ \t]*$/gm, '')
              .replace(/^\s*<(Meta|Controls|Primary|ArgTypes)\b.*$/gm, ''),
      )
      .join('')
      .replace(/^# .*\n/m, '')
      .replace(/^#### /gm, '')
      .replace(CANVAS, (_, namespace, name) => {
        const s = canvasKey(mdx, namespace, name, sections);
        if (!stories[s]) return '';
        shown.add(s);
        return '```html\n' + html(s) + '\n```';
      })
      .replace(/\n{3,}/g, '\n\n');
    md = dropEmptyHeadings(md);
  }
  if (!mdxFile && metaDescription) md += `\n${metaDescription.trim()}\n`;
  // Every component file shows React; without a TSX example in the MDX, one is written from the first story.
  const hasReact = [...md.matchAll(/^```tsx\n([\s\S]*?)^```/gm)].some((m) => /<[A-Z]/.test(m[1]));
  if (!hasReact && storiesFiles.length) {
    const file = path.join(dir, storiesFiles[0]);
    const source = fs.readFileSync(file, 'utf8');
    const first = exampleStories.find((n) => new RegExp(`export const ${n}\\b`).test(source));
    let example = null;
    if (first) {
      example = reactExample({ source, file, storyName: first, story: stories[first], component: main });
      if (!example) warnings.push(`${folder}: story ${first} reads its args in a way no React example can be written from; add a TSX example to the MDX`);
    }
    if (first && example) {
      // The example imports every package component it uses, so it compiles as it is copied.
      const used = [...new Set([...example.matchAll(/<([A-Z]\w*)/g)].map((m) => m[1]))].filter((n) => allExports.has(n));
      const imports = /^import /m.test(example) || !used.length ? '' : `import { ${used.join(', ')} } from '${pkg.name}';\n\n`;
      md += `\n\n## React\n\n` + '```tsx\n' + imports + example + '\n```\n';
    } else if (!first) warnings.push(`${folder}: no story to write a React example from`);
  }
  // Each exported hook gets a working example from the story that uses it.
  for (const hook of ex.values.filter((v) => /^use[A-Z]/.test(v))) {
    let example = null;
    for (const storiesFile of storiesFiles) {
      const file = path.join(dir, storiesFile);
      const section = sections.get(storiesFile.replace(/\.tsx$/, '')) ?? '';
      example = hookExample({ source: fs.readFileSync(file, 'utf8'), file, hook, argsOf: (n) => stories[section + n]?.args });
      if (example) break;
    }
    if (!example) {
      warnings.push(`${folder}: no story shows ${hook}, so it has no React example`);
      continue;
    }
    const used = [...new Set([...example.matchAll(/<([A-Z]\w*)/g)].map((m) => m[1]))].filter((n) => allExports.has(n));
    const reactHooks = [...new Set([...example.matchAll(/\b(use(?:State|Id|Ref|Effect|Memo|Callback))[<(]/g)].map((m) => m[1]))];
    const imports =
      (reactHooks.length ? `import { ${reactHooks.join(', ')} } from 'react';\n` : '') +
      `import { ${[...new Set([hook, ...used])].join(', ')} } from '${pkg.name}';\n\n`;
    md += `\n\n## React: ${hook}\n\n` + '```tsx\n' + imports + example + '\n```\n';
    // Its options and what it returns, with Digdir's doc comments: the example shows only one way to use it.
    const kebab = hook.replace(/([a-z])([A-Z])/g, '$1-$2').toLowerCase();
    const apiFile = `node_modules/@digdir/designsystemet-react/dist/esm/utilities/hooks/${kebab}/${kebab}.d.ts`;
    if (fs.existsSync(apiFile)) {
      // Its imports point inside Digdir's dist; write them against the packages a reader has.
      const api = fs
        .readFileSync(apiFile, 'utf8')
        .replace(/^import "[^"]+";?$\n?/gm, '')
        .replace(/^import \{([^}]+)\} from "([^"]+)";?$/gm, (m, names, from) => {
          if (from === 'react') return `import type {${names}} from 'react';`;
          const list = names.split(',').map((n) => n.trim()).filter(Boolean);
          const ours = list.filter((n) => ownExports.has(n));
          const theirs = list.filter((n) => !ownExports.has(n));
          return [
            ours.length ? `import type { ${ours.join(', ')} } from '${pkg.name}';` : '',
            theirs.length ? `import type { ${theirs.join(', ')} } from '@digdir/designsystemet-react';` : '',
          ].filter(Boolean).join('\n');
        })
        .replace(/^export \{\};?$/gm, '')
        .trim();
      md += `\n### ${hook}: options and return value\n\nFrom Digdir's types. Types it names that are not here are in the props tables or \`${typesPath}\`.\n\n` + '```ts\n' + api + '\n```\n';
    } else warnings.push(`${folder}: no type file for ${hook} at ${apiFile}`);
  }
  const rest = exampleStories.filter((n) => !shown.has(n));
  if (rest.length) {
    md += '\n\n## More examples (HTML)\n';
    for (const n of rest) md += `\n### ${n.replace(/([a-z])([A-Z])/g, '$1 $2')}\n\n` + '```html\n' + html(n) + '\n```\n';
  }

  const memberNames = ex.values.flatMap((v) => memberOnly.get(v) ?? []);
  for (const name of [main, ...ex.values.filter((v) => v !== main), ...memberNames]) {
    // The source's props first, then the props they lack from the published types (a required children). A prop only
    // Digdir declares keeps its row but not its description, which may be written for another component
    // (Input's role, on Textfield).
    const known = metadata.get(name)?.props ?? [];
    const fromTypes = typeProps.get(name) ?? [];
    const oneOf = fromTypes.oneOf;
    const props = [
      // The published type wins over react-docgen's reading of it (Button's loading is boolean | ReactNode).
      // Except where the source has left deprecated values (data-color aliases) out of the type on purpose.
      ...known.map((k) => ({
        ...k,
        type: k.deprecatedValues ? k.type : (fromTypes.find((p) => p.name === k.name)?.type ?? k.type),
      })),
      ...fromTypes
        .filter((p) => !known.some((k) => k.name === p.name))
        .map((p) => (known.length && p.fromDigdir ? { ...p, description: '' } : p)),
    ].map((p) => ({
      ...p,
      description: (descriptionFixes[name] ?? []).reduce((d, [from, to]) => d?.replaceAll(from, to), p.description),
      defaultValue: defaultFixes[name]?.[p.name] ?? p.defaultValue,
    }));
    if (!props?.length) {
      if (!DEPRECATED.includes(name) && /^[A-Z]/.test(name) && !/Context$/.test(name) && !typeProps.has(name)) {
        warnings.push(`${folder}: no props for ${name}`);
      }
      // Say so, so a missing table never reads as "not documented".
      if (typeProps.has(name)) md += `\n\n## Props: ${name}\n\nNo props of its own: it takes the HTML attributes of the element it renders.\n`;
      continue;
    }
    md += `\n\n## Props: ${name}\n\n| Prop | Type | Default | Description |\n|---|---|---|---|\n`;
    const sizes = props.find((p) => p.name === 'data-size')?.type ?? '';
    const more = [...sizes.matchAll(/['"]([\w-]+)['"]/g)].map((m) => m[1]).filter((v) => !['sm', 'md', 'lg'].includes(v));
    if (more.length) extraSizes.push(`${code(name)} (${more.map(code).join(', ')})`);
    for (const p of props) {
      // The source leaves deprecated values (data-color aliases) out of the type and lists them here.
      const description = p.deprecatedValues
        ? `${p.description ?? ''} Deprecated values, do not use: ${p.deprecatedValues.map((v) => `${code(`'${v.value}'`)} (use ${code(`'${v.use}'`)})`).join(', ')}.`.trim()
        : p.description;
      md += `| ${code(p.name)}${p.required ? ' (required)' : ''} | ${code(cell(p.type))} | ${cell(p.defaultValue?.value ?? p.defaultValue)} | ${cell(description)} |\n`;
    }
    if (oneOf) md += `\nOne of these is required: ${oneOf.map(code).join(', ')}.\n`;
    if (fromTypes.variants) {
      md += `\nThe props of ${code(name)} are a union of ${fromTypes.variants} forms, so some only go together. Check its props type in the published types (\`${typesPath}\`) before combining them.\n`;
    }
  }

  // Only names in the Type column of the props tables.
  const typeCells = [...md.matchAll(/^\| `[^`]+`(?: \(required\))? \| `([^`]*)`/gm)].map((m) => m[1]).join(' ');
  const named = [...new Set([...typeCells.matchAll(/\b([A-Z]\w+)\b/g)].map((m) => m[1]))].filter((n) => privateTypes.has(n));
  // And the types those declarations use, so the block stands on its own; Digdir's exported ones are imported.
  for (let i = 0; i < named.length; i++) {
    for (const [, n] of privateTypes.get(named[i]).matchAll(/\b([A-Z]\w+)\b/g)) {
      if (privateTypes.has(n) && !named.includes(n)) named.push(n);
    }
  }
  const digdirImports = [
    ...new Set(named.flatMap((n) => [...privateTypes.get(n).matchAll(/\b([A-Z]\w+)\b/g)].map((m) => m[1]))),
  ].filter((n) => !privateTypes.has(n) && digdirReactExports.has(n) && !ownExports.has(n));
  if (!named.length && /ColorDefinitions/.test(typeCells)) {
    md += `\n\n\`ColorDefinitions\` and \`SeverityColorDefinitions\` in the props are the scales in [colors.md](../colors.md).\n`;
  } else if (named.length) {
    md += `\n\n## Types used in the props\n\nThis package does not export these types; write values of this shape. \`ColorDefinitions\` and \`SeverityColorDefinitions\` are the scales in [colors.md](../colors.md).\n\n` + '```ts\n' + "import type * as React from 'react';\n" + (digdirImports.length ? `import type { ${digdirImports.join(', ')} } from '@digdir/designsystemet-react';\n` : '') + '\n' + named.map((n) => privateTypes.get(n)).join('\n\n') + '\n```\n';
  }

  // Without an MDX lead: the doc comment on the export, or on its props type.
  purpose ||= sentence(docs.get(main)?.doc || docs.get(`${main}Props`)?.doc || '');
  if (!purpose) warnings.push(`${folder}: no purpose for components.md (an MDX lead under the title, or a doc comment on ${main})`);

  const file = `components/${slug(folder)}.md`;
  // Every tsx example as a file that compiles when pasted: elements side by side go in a component.
  // One that calls a hook needs "use client" in a Next.js Server Component tree.
  md = md.replace(/^```tsx\n([\s\S]*?)^```/gm, (m, body) => {
    const code = flattenCompounds(asComponent(body), pkg.name, ownExports);
    const client = needsClient(code) && !/^['"]use client['"]/m.test(code) ? "'use client';\n\n" : '';
    return '```tsx\n' + client + code + '```';
  });
  fs.writeFileSync(path.join(OUT, file), md.trim().replace(/\n{3,}/g, '\n\n') + '\n');
  rows.push({ main, status, file, purpose, values: ex.values, types: ex.types, replacement: deprecation.get(main) });
}
await vite.close();

for (const r of rows) {
  const f = path.join(OUT, r.file);
  const text = fs.readFileSync(f, 'utf8').replace(/\]\(\/docs\/([\w-]+?)--docs\)/g, (all, id) => {
    const target = resolveDocsLink(id, sbIds, docsIds);
    if (target) return `](${path.posix.relative(path.posix.dirname(r.file), target)})`;
    warnings.push(`${r.main}: link to Storybook page ${id}, which does not exist or has no file here`);
    return all;
  });
  fs.writeFileSync(f, text);
}

const link = (r, from = '') => `[${r.main}](${from}${r.file})`;
const list = (items) => items.join('\n') || '- none';
const rowOf = (name) => rows.find((r) => [...r.values, ...r.types].includes(name) || r.values.includes(name.split('.')[0]));
const inFile = (name, r) => (r && r.main !== name ? ` (in ${link(r)})` : '');
// Experimental exports that are not the main export of their file (EXPERIMENTAL_FileUpload is; none else yet).
const experimentalOther = rows.flatMap((r) => r.values.filter((v) => v !== r.main && isExperimental(v) && !DEPRECATED.includes(v)).map((v) => [v, r]));
// Every deprecated export, type and compound member in the published types.
const deprecatedNames = [...deprecation.keys()].filter((n) => rowOf(n));
const deprecatedValues = [...metadata.values()].flatMap((c) =>
  (c.props ?? []).filter((p) => p.deprecatedValues?.length).map((p) => [c.componentName, p.name, p.deprecatedValues]),
);
// Classes and data attributes the stylesheets style that no component file shows (Digdir's utilities such as
// ds-focus, attributes set by React such as data-enhanced), so none of them has to be guessed.
const componentText = fs
  .readdirSync(path.join(OUT, 'components'))
  .map((f) => fs.readFileSync(path.join(OUT, 'components', f), 'utf8'))
  .join('\n');
const shownWord = (w) => new RegExp(`(^|[^\\w-])${w.replace(/[-]/g, '\\-')}(?![\\w-])`).test(componentText);
const unshown = new Map();
for (const [sheet, css] of sheets) {
  const found = [
    ...[...css.matchAll(/\.((?:ds|rk)-[a-z0-9_-]+)/g)].map((m) => `.${m[1]}`),
    ...[...css.matchAll(/\[(data-[a-z-]+)/g)].map((m) => m[1]),
  ];
  for (const name of new Set(found)) {
    if (shownWord(name.replace(/^\./, ''))) continue;
    unshown.set(name, [...(unshown.get(name) ?? []), sheet]);
  }
}
const otherStyled = [...unshown]
  .map(([name, files]) => `- ${code(name)}: ${[...new Set(files)].join(', ')}`)
  .join('\n');
fs.writeFileSync(
  path.join(OUT, 'components.md'),
  `# Components in ${pkg.name}@${pkg.version}

What each component is for, in Norwegian from each component's docs. Read its file before using it.

${list(rows.filter((r) => r.status === 'stable').map((r) => `- ${link(r)}: ${r.purpose}`))}

## Experimental

The API can change in a minor release.

${list([
    ...rows.filter((r) => r.status === 'experimental').map((r) => `- ${link(r)}: ${r.purpose}`),
    ...experimentalOther.map(([v, r]) => `- ${code(v)}${inFile(v, r)}`),
  ])}

## Deprecated, do not use

${list(
  deprecatedNames.map((n) =>
    rowOf(n).main === n ? `- ${link(rowOf(n))}: ${rowOf(n).purpose} ${deprecation.get(n)}` : `- ${code(n)}${inFile(n, rowOf(n))}: ${deprecation.get(n)}`,
  ),
)}

## Deprecated prop values, do not use

${list(deprecatedValues.map(([c, p, v]) => `- ${code(c)} ${code(p)}: ${v.map((x) => `${code(`'${x.value}'`)} (use ${code(`'${x.use}'`)})`).join(', ')}${inFile(c, rowOf(c))}`))}

## Other exports

See setup.md for how to use them.

${otherExports}

## Other classes and attributes in the stylesheets

No component file shows these. They are Digdir's utilities and older class names, and attributes the React
components set while they run. Read the CSS file named before using one; do not use an older class name in new
code.

${otherStyled || '- none'}

## Every export, by file

${list(
  rows.map((r) => {
    const values = r.values.map(code).join(', ');
    return `- ${link(r)}: ${values}${r.types.length ? `. Types: ${r.types.map(code).join(', ')}` : ''}`;
  }),
)}
`,
);
const konfCss = fs.readFileSync('node_modules/@norwegianredcross/design-tokens/design-tokens-build/konferansesenter.css', 'utf8');
const tokenTypes = colorTypes(fs.readFileSync('node_modules/@norwegianredcross/design-tokens/design-tokens-build/types.d.ts', 'utf8'));
fs.writeFileSync(path.join(OUT, 'colors.md'), colorsMd({ css: theme, konfCss, scales, version: tokensPkg.version, colorTypes: tokenTypes }));
fs.writeFileSync(path.join(OUT, 'tokens.md'), tokensMd({ css: theme, konfCss, version: tokensPkg.version }));

// Compounds with members a Server Component cannot reach, because they have no flat export (Suggestion.Input).
const allValues = new Set([...folders.values()].flatMap((f) => f.values));
const compoundOnly = [...compoundMembers(typesFile)]
  .filter(([name]) => allValues.has(name) && !DEPRECATED.includes(name))
  .map(([name, members]) => [name, members.filter((m) => !allValues.has(name + m) && !deprecation.has(`${name}.${m}`))])
  .filter(([, members]) => members.length)
  .map(([name, members]) => `${code(name)} (${members.map((m) => code(`${name}.${m}`)).join(', ')})`)
  .join(', ');
const peers = Object.entries(pkg.peerDependencies ?? {});
const values = {
  name: pkg.name,
  version: pkg.version,
  tokens: tokensPkg.version,
  digdirCss: digdirCssVersion,
  peerInstall: peers.filter(([n]) => n.startsWith('@digdir')).map(([n, r]) => `${n}@"${r}"`).join(' '),
  peerList: peers.map(([n, r]) => `${code(n)} ${r}`).join(', '),
  compoundOnly: compoundOnly || 'none',
  extraSizes: extraSizes.join(', '),
};
for (const f of ['setup.md', 'rules.md']) {
  const text = fs.readFileSync(path.join('ai-context/llms', f), 'utf8').replace(/\{\{(\w+)\}\}/g, (m, k) => {
    if (!(k in values)) throw new Error(`ai-context/llms/${f}: unknown placeholder ${m}`);
    return values[k];
  });
  fs.writeFileSync(path.join(OUT, f), text);
}

fs.writeFileSync(
  path.join(DIST, 'llms.txt'),
  `# Røde Kors design system ${pkg.version}

> React components and plain-HTML classes for Norwegian Red Cross, built on Digdir Designsystemet (generated with ${digdirCssVersion}; the package accepts ${pkg.peerDependencies['@digdir/designsystemet-css']}) and @norwegianredcross/design-tokens (generated with ${tokensPkg.version}; the package accepts ${pkg.dependencies['@norwegianredcross/design-tokens']}). This file and every file it links are generated from the package source at build time, for exactly this version.

Use the llms.txt of the exact version installed in the project. Take that version from \`node_modules/${pkg.name}/package.json\` or the exact version in the lockfile, never from the range in the project's package.json (such as \`^2.0.0\`). For a project not yet installed, use the exact version you are about to install:
\`node_modules/${pkg.name}/dist/llms.txt\`, or \`https://cdn.jsdelivr.net/npm/${pkg.name}@<version>/dist/llms.txt\`.
This file is ${CDN} on jsDelivr. The links below are relative to it.
Do not invent components, props, classes, data attributes or tokens. These files list every component, its own props and every token in the tokens version it was generated with; native HTML attributes are not repeated here. If something is missing, check the types and CSS files of the installed version before using it.

## Start here

- [Setup](llms/setup.md): install, peers, styles for React and plain HTML, icons, language
- [Components](llms/components.md): what each component is for, the deprecated and experimental ones, and every export by file
- [Colours](llms/colors.md): the \`data-color\` scales, the role tokens for your own CSS, and every colour token with its light and dark value
- [Tokens](llms/tokens.md): typography, size and spacing, radius, border, shadow and opacity tokens with their values
- [Rules](llms/rules.md): how colour, scheme and size behave; accessibility; your own layout; what not to override

## Components

${rows.filter((r) => r.status !== 'deprecated').map((r) => `- ${link(r, 'llms/')}${r.status === 'experimental' ? ' (experimental)' : ''}`).join('\n')}
`,
);

if (reportWarnings(warnings)) process.exit(1);
console.log(`✅ dist/llms.txt and ${rows.length} component files in dist/llms/`);
