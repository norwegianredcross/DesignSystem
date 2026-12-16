// Every token, class, colour scale and import that the docs name must exist in the build:
//   --ds-* tokens        defined by design-tokens or Digdir; a trailing * or -* is a prefix up to a hyphen
//   ds-/rk- classes      in class/className and in `backticks`, defined in dist/rk-designsystem.css or Digdir's CSS
//                        (Digdir's custom elements such as `ds-tabs` are names, not classes)
//   data-color values    as attributes, props and in the type column of a data-color props row: a scale in theme.css
//   imports              from @norwegianredcross/designsystem, exported from src/index.ts
// Reads dist/llms.txt, dist/llms/** and every .mdx under src. Needs `npm run build` first.
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const read = (f) => fs.readFileSync(f, 'utf8');
// Every theme in design-tokens, so a new theme file is picked up without a change here.
const TOKENS_DIR = 'node_modules/@norwegianredcross/design-tokens/design-tokens-build';
const THEMES = fs
  .readdirSync(TOKENS_DIR)
  .filter((f) => f.endsWith('.css'))
  .map((f) => path.join(TOKENS_DIR, f));
const TOKEN_SOURCES = [...THEMES, 'node_modules/@digdir/designsystemet-css/dist/src/index.css'];
const CLASS_SOURCES = ['dist/rk-designsystem.css', 'node_modules/@digdir/designsystemet-css/dist/src/index.css'];
const ELEMENTS = 'node_modules/@digdir/designsystemet-web/dist/custom-elements.json';
// The package names before the move to @norwegianredcross, named on the welcome page.
const OLD_PACKAGES = new Set(['rk-designsystem', 'rk-design-tokens']);

export function knownNames() {
  const tokens = new Set(TOKEN_SOURCES.flatMap((f) => [...read(f).matchAll(/(--ds-[a-zA-Z0-9-]+)\s*:/g)].map((m) => m[1])));
  const classes = new Set(CLASS_SOURCES.flatMap((f) => [...read(f).matchAll(/\.((?:ds|rk)-[\w-]+)/g)].map((m) => m[1])));
  const elements = new Set(
    JSON.parse(read(ELEMENTS))
      .modules.flatMap((m) => m.declarations ?? [])
      .map((d) => d.tagName)
      .filter(Boolean),
  );
  const scales = new Set(THEMES.flatMap((f) => [...read(f).matchAll(/\[data-color="([^"]+)"\]/g)].map((m) => m[1])));
  const exportsSet = new Set(
    [...read('src/index.ts').matchAll(/export\s+(?:type\s+)?\{([^}]+)\}\s+from/g)].flatMap((m) =>
      m[1]
        .split(',')
        .map((s) => s.trim().replace(/^type\s+/, '').split(/\s+as\s+/).at(-1))
        .filter(Boolean),
    ),
  );
  return { tokens, classes, elements, scales, exports: exportsSet };
}

const lineOf = (text, index) => text.slice(0, index).split('\n').length;

export function findProblems(text, known) {
  const problems = [];
  const add = (index, problem) => problems.push({ line: lineOf(text, index), problem });

  for (const m of text.matchAll(/(--ds-[a-zA-Z0-9-]*[a-zA-Z0-9])(-?\*)?(-<|-\$\{)?/g)) {
    const [, token, wildcard, placeholder] = m;
    // --ds-color-<farge>-surface-default and --ds-color-${scale}-… stand for a family; check the part before it.
    if (placeholder) {
      if (![...known.tokens].some((t) => t.startsWith(`${token}-`))) add(m.index, `no token starts with ${token}-`);
      continue;
    }
    const ok = wildcard
      ? [...known.tokens].some((t) => t.startsWith(`${token}-`) || (wildcard === '*' && t === token))
      : known.tokens.has(token);
    if (!ok) add(m.index, `token ${token}${wildcard ?? ''} does not exist`);
  }

  const checkClass = (c, index) => {
    if (!known.classes.has(c)) add(index, `class ${c} is not in the CSS`);
  };
  for (const m of text.matchAll(/\bclass(?:Name)?=\{?["'`]([^"'`]+)["'`]/g)) {
    for (const c of m[1].split(/\s+/).filter((c) => /^(ds|rk)-/.test(c))) checkClass(c, m.index);
  }
  for (const m of text.matchAll(/`\.?((?:ds|rk)-[\w-]+)`/g)) {
    if (!known.elements.has(m[1]) && !OLD_PACKAGES.has(m[1])) checkClass(m[1], m.index);
  }

  const checkScale = (value, index) => {
    if (!known.scales.has(value)) add(index, `data-color "${value}" is not a scale`);
  };
  // data-color="x", data-color={'x'}, 'data-color': 'x' and 'data-color'?: 'x' | 'y'.
  for (const m of text.matchAll(/data-color["']?\??\s*[=:]\s*\{?((["'])[\w-]+\2(?:\s*\\?\|\s*(["'])[\w-]+\3)*)/g)) {
    for (const v of m[1].matchAll(/['"]([\w-]+)['"]/g)) checkScale(v[1], m.index);
  }
  // The values in the type column of a data-color props row (a Markdown table or tab-separated).
  for (const m of text.matchAll(/^\s*\|?\s*`?data-color`?(?: \(required\))?\s*(\||\t)(.*)$/gm)) {
    const type = m[2].split(m[1] === '\t' ? '\t' : /(?<!\\)\|/)[0];
    for (const v of type.matchAll(/['"]([\w-]+)['"]/g)) checkScale(v[1], m.index);
  }

  for (const m of text.matchAll(/import\s+(?:type\s+)?([\w$]+\s*,\s*)?\{([^}]+)\}\s+from\s+['"]@norwegianredcross\/designsystem['"]/g)) {
    if (m[1]) add(m.index, `default import ${m[1].replace(/[\s,]/g, '')}: the package has no default export`);
    for (const name of m[2].split(',').map((s) => s.trim().replace(/^type\s+/, '').split(/\s+as\s+/)[0]).filter(Boolean)) {
      if (!known.exports.has(name)) add(m.index, `import ${name} is not exported`);
    }
  }
  for (const m of text.matchAll(/import\s+(?:type\s+)?([\w$]+)\s+from\s+['"]@norwegianredcross\/designsystem['"]/g)) {
    add(m.index, `default import ${m[1]}: the package has no default export`);
  }
  return problems;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  if (!fs.existsSync('dist/llms.txt')) {
    console.error('dist/llms.txt is missing: run npm run build first.');
    process.exit(1);
  }
  const known = knownNames();
  const files = [
    'dist/llms.txt',
    ...fs.readdirSync('dist/llms', { recursive: true }).map((f) => path.join('dist/llms', f)),
    ...fs.readdirSync('src', { recursive: true }).filter((f) => f.endsWith('.mdx')).map((f) => path.join('src', f)),
  ].filter((f) => fs.statSync(f).isFile());
  let count = 0;
  for (const f of files) {
    const seen = new Set();
    for (const { line, problem } of findProblems(read(f), known)) {
      const key = `${line} ${problem}`;
      if (seen.has(key)) continue;
      seen.add(key);
      console.error(`✖ ${f}:${line}: ${problem}`);
      count++;
    }
  }
  if (count) {
    console.error(`\n${count} claims in the docs do not match the build.`);
    process.exit(1);
  }
  console.log(`✅ tokens, classes, data-color values and imports in ${files.length} docs files exist`);
}
