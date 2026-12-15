// The docs checks catch the drift they are for. Needs `npm run build` first (the claims are checked against dist/).
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { findProblems, knownNames } from './check-docs-claims.mjs';
import { blocks, exampleFiles, toModule } from './check-docs-examples.mjs';
import { syncTokenValues } from '../update-ai-guide-components.mjs';
import {
  addStories,
  canvasKey,
  dropEmptyHeadings,
  emptyRender,
  htmlAttributeNames,
  missingCanvasStories,
  nestsField,
  reportWarnings,
  resolveDocsLink,
  sentence,
  storybookId,
  storybookIds,
  storyHtml,
} from './llms-drift.mjs';
import { compoundMembers, publishedDocs, publishedProps } from './published-deprecations.mjs';

// Fixed names, so the rule tests keep passing when design-tokens adds, renames or removes themes and tokens.
const known = {
  tokens: new Set(['--ds-color-neutral-text-default', '--ds-color-neutral-surface-default', '--ds-heading-sm-font-size']),
  classes: new Set(['ds-button', 'rk-donor']),
  elements: new Set(['ds-tabs']),
  scales: new Set(['neutral', 'primary-color-red']),
  exports: new Set(['Chip', 'ButtonProps']),
};
const problems = (text) => findProblems(text, known).map((p) => p.problem);

test('claims: unknown tokens and wildcards are reported, up to a hyphen', () => {
  assert.deepEqual(problems('--ds-color-gray-900 --ds-nope-* --ds-colo-* --ds-col* --ds-color-neutral-text-default --ds-heading-sm-*'), [
    'token --ds-color-gray-900 does not exist',
    'token --ds-nope-* does not exist',
    'token --ds-colo-* does not exist',
    'token --ds-col* does not exist',
  ]);
});

test('claims: classes in attributes and backticks are checked; custom elements and old package names are not classes', () => {
  assert.deepEqual(
    problems("<div class=\"ds-buton ds-button\"></div> className={'rk-nope'} `ds-buton` `.rk-donor__nope` `ds-tabs` `rk-designsystem` `ds-button`"),
    ['class ds-buton is not in the CSS', 'class rk-nope is not in the CSS', 'class ds-buton is not in the CSS', 'class rk-donor__nope is not in the CSS'],
  );
});

test('claims: data-color values in attributes, props and props rows must be scales', () => {
  assert.deepEqual(
    problems(`<div data-color="brand1"></div> data-color={'accent'} 'data-color': 'neutral'
data-color\t'primary-color-red' | 'brand2' | 'neutral'\tFargetema.
| \`data-color\` | \`'neutral' \\| 'brand3'\` | neutral | Any 'x' scope. |
| data-color | "brand4" \\| "neutral" | | |
| \`colorScheme\` | \`'light' \\| 'dark'\` | | applies \`data-color-scheme\` |
Bruk \`variant\` ('primary' | 'secondary') sammen med \`data-color\`.`),
    [
      'data-color "brand1" is not a scale',
      'data-color "accent" is not a scale',
      'data-color "brand2" is not a scale',
      'data-color "brand3" is not a scale',
      'data-color "brand4" is not a scale',
    ],
  );
});

test('claims: a placeholder in a token name checks the part before it', () => {
  assert.deepEqual(
    problems('--ds-color-<farge>-surface-default --ds-color-${scale}-base --ds-nope-<x> <code>--ds-color-neutral-text-default</code> <code>--ds-color-neutral</code>'),
    ['no token starts with --ds-nope-', 'token --ds-color-neutral does not exist'],
  );
});

test("claims: tokens only Digdir's demo theme defines are not known, since the stylesheet does not ship it", () => {
  const defined = (f) => new Set([...fs.readFileSync(f, 'utf8').matchAll(/(--ds-[a-zA-Z0-9-]+)\s*:/g)].map((m) => m[1]));
  const elsewhere = new Set([
    ...defined('node_modules/@digdir/designsystemet-css/dist/src/index.css'),
    ...fs
      .readdirSync('node_modules/@norwegianredcross/design-tokens/design-tokens-build')
      .filter((f) => f.endsWith('.css'))
      .flatMap((f) => [...defined(path.join('node_modules/@norwegianredcross/design-tokens/design-tokens-build', f))]),
  ]);
  const demoOnly = [...defined('node_modules/@digdir/designsystemet-css/dist/theme/designsystemet.css')].filter((t) => !elsewhere.has(t));
  assert.ok(demoOnly.length);
  const { tokens } = knownNames();
  assert.deepEqual(demoOnly.filter((t) => tokens.has(t)), []);
});

test('claims: data-color unions in types, and indented or required props rows, are checked', () => {
  assert.deepEqual(
    problems(`type P = { 'data-color'?: 'neutral' | "brand1" };
const s = { 'data-color': 'neutral' | 'brand2' };
  | \`data-color\` (required) | \`'brand3'\` | | |`),
    ['data-color "brand1" is not a scale', 'data-color "brand2" is not a scale', 'data-color "brand3" is not a scale'],
  );
});

test('claims: imports must be named exports of the package', () => {
  assert.deepEqual(problems("import Foo, { Chip, Nope, type ButtonProps } from '@norwegianredcross/designsystem';\nimport Bar from '@norwegianredcross/designsystem';"), [
    'default import Foo: the package has no default export',
    'import Nope is not exported',
    'default import Bar: the package has no default export',
  ]);
});

test('claims: problems carry the line they are on', () => {
  assert.deepEqual(findProblems('ok\n\n--ds-nope', known), [{ line: 3, problem: 'token --ds-nope does not exist' }]);
});

test('the checks run from a path with a space and æøå', () => {
  // Node percent-encodes such a path in import.meta.url, which once made both scripts exit 0 without checking.
  const dir = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'Røde Kors ')));
  try {
    // Its own node_modules, so the examples check clears no files in this checkout. The claims check reads this at load.
    fs.mkdirSync(path.join(dir, 'node_modules/@norwegianredcross/design-tokens/design-tokens-build'), { recursive: true });
    // dir has neither dist/ nor src/, so a check that runs must fail.
    for (const [script, error] of [
      ['check-docs-claims.mjs', /dist\/llms.txt is missing/],
      ['check-docs-examples.mjs', /scandir 'src'/],
    ]) {
      fs.copyFileSync(path.join('scripts', script), path.join(dir, script));
      assert.throws(
        () => execFileSync(process.execPath, [path.join(dir, script)], { cwd: dir, stdio: 'pipe', encoding: 'utf8' }),
        (e) => error.test(e.stderr),
        script,
      );
    }
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('examples: loose JSX is wrapped on the same lines, so line numbers match the .mdx', () => {
  const [block] = blocks("text\n```tsx\nimport { Button } from 'x';\n\nconst a = 1;\n...\n<Button>{a}</Button>\n<Button />\n```\n");
  assert.equal(block.line, 3);
  const lines = toModule(block.code).split('\n');
  assert.equal(lines[0], "import { Button } from 'x';");
  assert.equal(lines[2], 'const a = 1;');
  assert.equal(lines[3], '');
  assert.equal(lines[4], 'export const Example = () => (<><Button>{a}</Button>');
  assert.equal(lines[5], '<Button /></>);');
});

test('examples: an example without its import fails the type-check', () => {
  fs.mkdirSync('node_modules/.tmp', { recursive: true });
  const dir = fs.mkdtempSync(path.join('node_modules/.tmp', 'docs-example-test-'));
  try {
    fs.writeFileSync(path.join(dir, 'a.tsx'), toModule('<Button>Hei</Button>'));
    fs.writeFileSync(
      path.join(dir, 'tsconfig.json'),
      JSON.stringify({ extends: path.resolve('tsconfig.app.json'), compilerOptions: { tsBuildInfoFile: null }, include: ['a.tsx'] }),
    );
    assert.throws(
      () => execFileSync('npx', ['tsc', '-p', path.join(dir, 'tsconfig.json')], { encoding: 'utf8', stdio: 'pipe' }),
      (e) => /Cannot find name 'Button'/.test(e.stdout),
    );
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('llms: a Storybook link resolves only to a page that exists', () => {
  assert.equal(storybookId('Components/Radio/Advanced'), 'components-radio-advanced');
  assert.equal(storybookId('Komponenter/Søk'), 'komponenter-søk');
  const ids = storybookIds();
  const docsIds = new Map([
    ['radio', 'components/radio.md'],
    ['alert', 'components/alert.md'],
  ]);
  assert.equal(resolveDocsLink('components-radio-advanced', ids, docsIds), 'components/radio.md');
  assert.equal(resolveDocsLink('components-alert', ids, docsIds), 'components/alert.md');
  assert.equal(resolveDocsLink('components-alertx', ids, docsIds), undefined);
  assert.equal(resolveDocsLink('komponenter-alert', ids, docsIds), undefined);
});

test('llms: a Canvas that shows a story the stories file does not have is found', () => {
  const mdx = '<Canvas of={AlertStories.Preview} />\n<Canvas of={AlertStories.DoesNotExist} />\n<Canvas layout="padded" of={AlertStories.Gone} sourceState="shown" />' +
    '\n<Canvas additionalActions={[{ title: "x", onClick: () => {} }]} of={AlertStories.Arrow} />\n<Canvas of={AlertStories.Open}></Canvas>';
  assert.deepEqual(missingCanvasStories(mdx, ['Preview', 'Variants']), ['DoesNotExist', 'Gone', 'Arrow', 'Open']);
});

test('llms: only the meta title of a stories file is a Storybook page', () => {
  const ids = storybookIds();
  assert.ok(ids.has('components-alert'));
  assert.ok(!ids.has('stor-alert'));
});

test('llms: a Field inside a Field is found', () => {
  assert.ok(nestsField('<ds-field><label></label><ds-field></ds-field></ds-field>'));
  assert.ok(!nestsField('<ds-field></ds-field><ds-field></ds-field>'));
});

test('llms: any warning fails the build', () => {
  const lines = [];
  assert.equal(reportWarnings(['a', 'a', 'b'], (l) => lines.push(l)), 1);
  assert.deepEqual(lines, ['✖ a', '✖ b']);
  assert.equal(reportWarnings([], () => {}), 0);
});

test('llms: attribute names go to lower case; values and SVG keep theirs', () => {
  assert.equal(
    htmlAttributeNames('<form noValidate=""><input aria-label="Se caseKey=AbCd" autoComplete="name" readOnly/></form>'),
    '<form novalidate=""><input aria-label="Se caseKey=AbCd" autocomplete="name" readonly/></form>',
  );
  assert.equal(htmlAttributeNames("<a title='x fooBar=1' href=\"/A\">Tekst fooBar=2</a>"), "<a title='x fooBar=1' href=\"/A\">Tekst fooBar=2</a>");
  assert.equal(htmlAttributeNames('<svg viewBox="0 0 1 1"><path d="M0"/></svg><ds-field popoverTarget="x">'), '<svg viewBox="0 0 1 1"><path d="M0"/></svg><ds-field popovertarget="x">');
  const nested = '<svg><svg></svg><linearGradient gradientUnits="userSpaceOnUse"></linearGradient></svg><p tabIndex="0">';
  assert.equal(htmlAttributeNames(nested), '<svg><svg></svg><linearGradient gradientUnits="userSpaceOnUse"></linearGradient></svg><p tabindex="0">');
});

test('llms: only empty headings go, and a rule before content keeps the heading', () => {
  assert.equal(dropEmptyHeadings('## Props\n\n---\n\n## Bruk\n\nTekst'), '\n---\n\n## Bruk\n\nTekst');
  assert.equal(dropEmptyHeadings('## Real section\n\n---\n\nBody.'), '## Real section\n\n---\n\nBody.');
  assert.equal(dropEmptyHeadings('## Props\n\n### `Tabs`\n\n---\n\n## Next\n\nx'), '\n\n---\n\n## Next\n\nx');
  assert.equal(dropEmptyHeadings('## Kode\n\n### Eksempel\n\nx'), '## Kode\n\n### Eksempel\n\nx');
  assert.equal(dropEmptyHeadings('##### Tekst\n\n## Neste\n\nx'), '##### Tekst\n\n## Neste\n\nx');
  assert.equal(dropEmptyHeadings('```md\n## In code\n```\n'), '```md\n## In code\n```\n');
});

test('llms: a purpose sentence does not end at an abbreviation', () => {
  assert.equal(sentence('Bruk denne for å velge ett av flere valg, f.eks. Oslo eller Bergen. Mer.'), 'Bruk denne for å velge ett av flere valg, f.eks. Oslo eller Bergen.');
  assert.equal(sentence('`Badge` viser status eller antall (f.eks. uleste varsler). Mer tekst.'), '`Badge` viser status eller antall (f.eks. uleste varsler).');
  assert.equal(sentence('Kort. Den andre setningen sier mer om komponenten.'), 'Kort. Den andre setningen sier mer om komponenten.');
  assert.equal(sentence('Viser en liste over steder brukeren kan velge, ev. Oslo eller Bergen. Mer.'), 'Viser en liste over steder brukeren kan velge, ev. Oslo eller Bergen.');
});

test('llms: test stories and deprecated-api stories are left out; a name used twice is a warning', () => {
  const warnings = [];
  const stories = addStories({ Default: {} }, '', { Default: {}, TestFocus: {}, Old: { tags: ['deprecated-api'] }, New: { tags: ['autodocs'] } }, (w) => warnings.push(w));
  assert.deepEqual(Object.keys(stories), ['Default', 'New']);
  assert.deepEqual(warnings, ['two stories are named Default']);
  assert.deepEqual(Object.keys(addStories({ Single: {} }, 'Advanced', { Single: {} }, (w) => warnings.push(w))), ['Single', 'AdvancedSingle']);
  assert.equal(warnings.length, 1);
});

test('llms: an empty render is a warning unless the story is tagged client-only', () => {
  const warnings = [];
  assert.equal(emptyRender('A', '<p>x</p>', [], (w) => warnings.push(w)), '<p>x</p>');
  assert.match(emptyRender('B', '', ['client-only'], (w) => warnings.push(w)), /^<!-- B: renders nothing without JavaScript/);
  assert.equal(emptyRender('D', '<button>x</button>', ['client-only'], (w) => warnings.push(w)), '<!-- D: React only; it needs JavaScript, so no plain HTML is shown -->');
  assert.deepEqual(warnings, []);
  emptyRender('C', '', ['autodocs'], (w) => warnings.push(w));
  assert.deepEqual(warnings, ['story C renders nothing on the server (tag it client-only if that is intended)']);
});

test('llms: a client-only story does not take an SVG number a later story points at', () => {
  const seen = new Map();
  const svg = '<svg viewBox="0 0 1 1"><path d="M0 0"></path></svg>';
  storyHtml('Hidden', `<button>${svg}</button>`, ['client-only'], seen, () => undefined, () => {});
  assert.equal(storyHtml('Shown', `<p>${svg}</p>`, [], seen, () => undefined, () => {}), '<p><svg viewBox="0 0 1 1"><!-- SVG 1 --><path d="M0 0"></path></svg></p>');
});

test('llms: props, experimental tags and compound members are read from the types as declared', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'llms-types-'));
  const file = path.join(dir, 'index.d.ts');
  fs.writeFileSync(
    file,
    `declare const Base: () => null;
/** @experimental */
export { Base as Preview };
export declare function Spinner(props: { 'aria-label': string; size?: 'sm' | 'md' } | { 'aria-hidden': true; size?: 'sm' | 'md' | undefined }): null;
export declare function Item(props: { label: string; open?: boolean }): null;
export declare function Avatar(props: { 'aria-label': string; 'aria-hidden'?: boolean | 'true' | 'false' } | { 'aria-label'?: string; 'aria-hidden': true | 'true' }): null;
export declare const Field: (() => null) & { Description: () => null; VERSION: string; QRCode: () => null; Group: { Button: () => null } };
export declare const Modal: (() => null) & { Tab: (() => null) & { Panel: () => null } };
export declare function Toggle(): null;
export declare function Toggle(props: { x: number }): null;
type Shared = { needed: string };
export declare function Rep(props: Shared): null;
export declare function Rep(props: Shared, extra?: string): null;
`,
  );
  try {
    assert.equal(publishedDocs(file).get('Preview').experimental, true);
    assert.deepEqual(compoundMembers(file).get('Field'), ['Description', 'QRCode', 'Group.Button']);
    assert.deepEqual(compoundMembers(file).get('Modal'), ['Tab', 'Tab.Panel']);
    const props = publishedProps(file, ['Spinner', 'Item', 'Toggle', 'Rep', 'Avatar']);
    // Two overloads sharing one props type still require its props.
    assert.deepEqual(props.get('Rep').map((p) => [p.name, p.required]), [['needed', true]]);
    assert.deepEqual(props.get('Toggle').map((p) => [p.name, p.required]), [['x', false]]);
    const spinner = props.get('Spinner');
    assert.deepEqual(spinner.map((p) => [p.name, p.type, p.required]), [
      ['aria-label', 'string', false],
      ['size', '"sm" | "md"', false],
      ['aria-hidden', 'true', false],
    ]);
    assert.deepEqual(spinner.oneOf, ['aria-label', 'aria-hidden']);
    // aria-hidden={false} does not compile: the note names the value that counts.
    assert.deepEqual(props.get('Avatar').oneOf, ['aria-label', 'aria-hidden={true}']);
    assert.deepEqual(props.get('Item').map((p) => [p.name, p.type, p.required]), [
      ['label', 'string', true],
      ['open', 'boolean', false],
    ]);
    assert.equal(props.get('Item').oneOf, undefined);
  } finally {
    fs.rmSync(dir, { recursive: true });
  }
});

test('llms: a Canvas finds its story in the stories file its namespace imports', () => {
  const mdx = "import * as RadioStories from './Radio.stories';\nimport * as AdvancedStories from './Radio.styles.stories';\n";
  const sections = new Map([['Radio.stories', ''], ['Radio.styles.stories', 'Advanced']]);
  assert.equal(canvasKey(mdx, 'RadioStories', 'WithError', sections), 'WithError');
  assert.equal(canvasKey(mdx, 'AdvancedStories', 'WithError', sections), 'AdvancedWithError');
  assert.equal(canvasKey(mdx, 'Unknown', 'WithError', sections), 'Unknown.WithError');
  const shown = `${mdx}<Canvas of={AdvancedStories.RadioGroup} />\n<Canvas of={RadioStories.Gone} />`;
  assert.deepEqual(missingCanvasStories(shown, ['AdvancedRadioGroup', 'RadioGroup'], sections), ['Gone']);
});

test('examples: indented tsx blocks are found, and the AI guide is checked', () => {
  const [block] = blocks('  text\n  ```tsx\n  <Button>Hei</Button>\n  ```\n');
  assert.equal(block.code, '<Button>Hei</Button>\n');
  assert.equal(block.line, 3);
  assert.ok(exampleFiles().includes('AI_DESIGN_SYSTEM_GUIDE.md'));
  assert.equal(blocks('```tsx \r\n<A />\r\n  ```\r\n')[0].code, '<A />\n');
  assert.throws(() => blocks('```tsx\n<A />\n'), /1 tsx fences but 0 closed blocks/);
});

test('AI guide: token values come from the theme', () => {
  const theme = ':root { --ds-a: 2px; --ds-base: 9rem; --ds-b: var(--ds-base); --ds-c: var(--ds-a); --ds-d: red; } .x { --ds-d: blue; }';
  const guide = (lines) => `intro --ds-a: 1px\n## Design Tokens\n${lines}\n## Figma MCP Integration\n`;
  assert.equal(
    syncTokenValues(guide('- `--ds-a`: 3px\n- `--ds-b`: 1rem\n- `--ds-c` (uses `--ds-b`)\n- `--ds-d` — prose'), theme),
    guide('- `--ds-a`: 2px\n- `--ds-b`: 9rem\n- `--ds-c` (uses `--ds-a`)\n- `--ds-d` — prose'),
  );
  assert.throws(() => syncTokenValues(guide('- `--ds-gone`: 1px'), theme), /--ds-gone has no values/);
  assert.throws(() => syncTokenValues(guide('- `--ds-d`: red'), theme), /--ds-d has 2 values/);
  assert.throws(() => syncTokenValues(guide('- `--ds-d` (uses `--ds-a`)'), theme), /--ds-d is not one alias/);
  const gone = ':root { --ds-c: var(--ds-gone); }';
  assert.throws(() => syncTokenValues(guide('- `--ds-c` (uses `--ds-gone`)'), gone), /--ds-gone has no values/);
});
