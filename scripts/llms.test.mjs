// Checks the built llms.txt: every link resolves inside the package, every component folder has a file, every
// export is named,
// and npm pack ships all of it. Needs `npm run build` first.
import assert from 'node:assert/strict';
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { publishedDeprecations } from './published-deprecations.mjs';
import { DEPRECATED } from './deprecated-exports.mjs';

const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));
const llmsFiles = () =>
  ['dist/llms.txt', ...fs.readdirSync('dist/llms', { recursive: true }).map((f) => path.join('dist/llms', f))].filter((f) =>
    fs.statSync(f).isFile(),
  );

test('llms.txt exists', () => {
  assert.ok(fs.existsSync('dist/llms.txt'), 'dist/llms.txt is missing: run npm run build');
});

test('setup.md and Storybook declare the font with the same metric overrides as src/fonts.css', () => {
  const faces = (file) => fs.readFileSync(file, 'utf8').match(/@font-face\s*\{[^}]*\}/g) ?? [];
  const overrides = (face) => face.match(/[\w-]+-override:[^;]+;/g)?.join(' ');
  const expected = overrides(faces('src/fonts.css')[0]);
  assert.ok(expected, 'src/fonts.css has no metric overrides');
  for (const file of ['dist/llms/setup.md', '.storybook/preview-head.html']) {
    assert.ok(faces(file).length, `${file} has no @font-face`);
    for (const face of faces(file)) assert.equal(overrides(face), expected, file);
  }
});

test('links between the llms files are relative and resolve inside dist/', () => {
  for (const file of llmsFiles()) {
    const text = fs.readFileSync(file, 'utf8');
    for (const [, url] of text.matchAll(/\]\(([^)\s]+)\)/g)) {
      // An absolute link to an llms file only works once that version is on the CDN, and points to its build.
      assert.doesNotMatch(url, new RegExp(`^https?://.*${pkg.name}[^/]*/dist/llms`), `${file}: ${url} is absolute`);
      if (!/^(https?:|mailto:|#)/.test(url)) {
        const target = path.resolve(path.dirname(file), url);
        assert.ok(target.startsWith(path.resolve('dist') + path.sep), `${file}: ${url} points outside dist/`);
        assert.ok(fs.existsSync(target), `${file}: ${url} does not exist next to it`);
      }
    }
  }
});

test('the HTML examples point to no Storybook-only paths', () => {
  for (const file of llmsFiles()) {
    assert.doesNotMatch(fs.readFileSync(file, 'utf8'), /(src|href)="\/(src|node_modules)\//, file);
  }
});

test('every aria-labelledby and aria-describedby in an example points to an id in the same file', () => {
  for (const file of llmsFiles()) {
    const text = fs.readFileSync(file, 'utf8');
    const ids = new Set([...text.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]));
    for (const [, refs] of text.matchAll(/ aria-(?:labelledby|describedby)="([^"]+)"/g)) {
      for (const id of refs.split(/\s+/)) assert.ok(ids.has(id), `${file}: ${id} is referenced but not in the file`);
    }
  }
});

test('every deprecated export and member in the published types has its note, with the same text', () => {
  const expected = [...publishedDeprecations(pkg.types)].filter(([name]) => !name.endsWith('Props'));
  assert.ok(expected.length > 0, `no @deprecated found in ${pkg.types}`);
  const notes = new Map(
    llmsFiles()
      .flatMap((f) => [...fs.readFileSync(f, 'utf8').matchAll(/^> \*\*Deprecated: `([^`]+)`\.\*\* (.*)$/gm)])
      .map(([, name, text]) => [name, text]),
  );
  for (const [name, text] of expected) assert.equal(notes.get(name), text, `note for ${name}`);
  for (const name of notes.keys()) assert.ok(expected.some(([n]) => n === name), `${name} is not deprecated in the types`);
});

test('the hand-kept list of deprecated exports, and their compound members, all have a note', () => {
  const text = llmsFiles().map((f) => fs.readFileSync(f, 'utf8')).join('\n');
  // DialogTrigger is also Dialog.Trigger, SearchButton also Search.Button.
  const members = DEPRECATED.map((n) => n.match(/^(Dialog|Dropdown|Popover|Search)(\w+)$/)).filter(Boolean).map(([, a, b]) => `${a}.${b}`);
  for (const name of [...DEPRECATED, ...members]) {
    assert.match(text, new RegExp(`^> \\*\\*Deprecated: \`${name.replace('.', '\\.')}\`\\.\\*\\* \\S`, 'm'), name);
  }
});

test('deprecation notes keep the replacement the types give', () => {
  const text = llmsFiles().map((f) => fs.readFileSync(f, 'utf8')).join('\n');
  // Written out by hand from src: a multi-line JSDoc, a compound member, a re-export and a {@link}.
  const expected = [
    ['EXPERIMENTAL_AvatarStack', 'Use `AvatarStack`.'],
    ['Dialog.Trigger', '`commandfor` set to the dialog\'s `id`'],
    ['PopoverTriggerContext', '`popovertarget` set to the popover\'s `id`'],
    ['Search', '[Search is being removed, what should you do?](https://designsystemet.no/en/blog/search-is-being-removed-what-should-you-do)'],
  ];
  for (const [name, part] of expected) {
    const note = text.split('\n').find((l) => l.startsWith(`> **Deprecated: \`${name}\`.**`));
    assert.ok(note?.includes(part), `${name}: ${note}`);
  }
  assert.doesNotMatch(text, /\{@link/);
});

test('deprecated data-color values name the scope to use instead', () => {
  const footer = fs.readFileSync('dist/llms/components/footer.md', 'utf8');
  assert.match(footer, /`'primary'` \(use `'primary-color-red'`\)/);
  assert.match(footer, /`'additional'` \(use `'additional-color-ocean'`\)/);
  for (const f of ['header', 'donor']) {
    assert.match(fs.readFileSync(`dist/llms/components/${f}.md`, 'utf8'), /`'primary'` \(use `'primary-color-red'`\)/, f);
  }
});

test('empty elements stay empty, so CSS :empty still matches', () => {
  for (const file of llmsFiles()) {
    assert.doesNotMatch(fs.readFileSync(file, 'utf8'), /<([a-z][\w-]*)\b[^>]*>\s+<\/\1>/, file);
  }
});

test('every component folder exported from src/index.ts has a file', () => {
  const folders = new Set(
    [...fs.readFileSync('src/index.ts', 'utf8').matchAll(/from\s+'\.\/components\/([^']+)'/g)].map((m) => m[1]),
  );
  const slug = (s) => s.replace(/([a-z])([A-Z])/g, '$1-$2').toLowerCase();
  for (const folder of folders) {
    assert.ok(fs.existsSync(`dist/llms/components/${slug(folder)}.md`), `no llms file for ${folder}`);
  }
});

test('every export in src/index.ts is named in the llms files', () => {
  const names = [...fs.readFileSync('src/index.ts', 'utf8').matchAll(/export\s+(?:type\s+)?\{([^}]+)\}/g)].flatMap((m) =>
    m[1].split(',').map((s) => s.trim().split(/\s+as\s+/).at(-1)).filter(Boolean),
  );
  const text = llmsFiles().map((f) => fs.readFileSync(f, 'utf8')).join('\n');
  const missing = names.filter((n) => !new RegExp(`\\b${n}\\b`).test(text));
  assert.deepEqual(missing, [], `exports not named in any llms file: ${missing.join(', ')}`);
});

test('the hand-written files have no unfilled placeholders', () => {
  for (const f of ['setup.md', 'rules.md']) {
    assert.doesNotMatch(fs.readFileSync(`dist/llms/${f}`, 'utf8'), /\{\{\w+\}\}/, f);
  }
});

test('npm pack ships every llms file', () => {
  const json = JSON.parse(execSync('npm pack --dry-run --json --ignore-scripts', { encoding: 'utf8' }));
  const [{ files }] = Array.isArray(json) ? json : Object.values(json);
  const packed = new Set(files.map((f) => f.path));
  for (const file of llmsFiles()) assert.ok(packed.has(file), `${file} is not in the package`);
});

test('components.md says what every component is for, and lists every deprecated export and member', () => {
  const text = fs.readFileSync('dist/llms/components.md', 'utf8');
  const section = (title) => text.split(`\n## ${title}\n`)[1]?.split('\n## ')[0] ?? '';
  for (const line of text.split('\n').filter((l) => /^- \[\w+\]\(components\//.test(l))) {
    assert.match(line, /\): \S.{10,}/, `no purpose: ${line}`);
    assert.doesNotMatch(line.replace(/`[^`]*`/g, ''), /#|<\w/, `purpose with Markdown or MDX left in it: ${line}`);
  }
  const deprecatedRows = section('Deprecated, do not use').split('\n');
  const deprecated = [...publishedDeprecations(pkg.types).keys()].filter((n) => !n.endsWith('Props'));
  for (const name of deprecated) {
    const row = [`- \`${name}\``, `- [${name}]`];
    assert.ok(deprecatedRows.some((l) => row.some((start) => l.startsWith(start))), `${name} has no row in the deprecated list`);
  }
  // Deprecated exports are only in that list, not with the components to use.
  const stable = text.split('\n## ')[0];
  for (const name of DEPRECATED) assert.doesNotMatch(stable, new RegExp(`\\[${name}\\]`), `${name} is listed as stable`);
  // Every data-color value metadata.json marks deprecated.
  const values = section('Deprecated prop values, do not use');
  for (const c of JSON.parse(fs.readFileSync('metadata.json', 'utf8'))) {
    for (const p of c.props ?? []) {
      for (const { value, use } of p.deprecatedValues ?? []) {
        assert.match(values, new RegExp(`\`${c.componentName}\` \`${p.name}\`:.*'${value}'\` \\(use \`'${use}'\`\\)`), `${c.componentName} ${p.name} ${value}`);
      }
    }
  }
});

test('an export the types mark experimental is listed as experimental', () => {
  const text = fs.readFileSync('dist/llms/components.md', 'utf8');
  const experimental = text.split('## Experimental')[1].split('\n## ')[0];
  for (const name of ['Suggestion', 'EXPERIMENTAL_FileUpload']) assert.match(experimental, new RegExp(`\\b${name}\\b`), name);
  assert.match(fs.readFileSync('dist/llms/components/suggestion.md', 'utf8'), /^status: experimental$/m);
});

test('the front matter of every component file is plain YAML', () => {
  for (const file of llmsFiles().filter((f) => f.includes('/components/'))) {
    const [, front] = fs.readFileSync(file, 'utf8').match(/^---\n([\s\S]*?)\n---\n/) ?? [];
    assert.ok(front, `${file}: no front matter`);
    // A plain scalar may not start with @ or another YAML indicator, so anything else is quoted.
    for (const line of front.split('\n')) assert.match(line, /^[a-z]+: (?:[\w.-]+|"[^"\\]*")$/, `${file}: ${line}`);
  }
});

test('every stories file of a component is in its llms file', () => {
  const radio = fs.readFileSync('dist/llms/components/radio.md', 'utf8');
  for (const name of ['Advanced Single', 'Advanced Radio Group', 'Advanced With Error', 'Advanced Inline']) {
    assert.match(radio, new RegExp(`^### ${name}$`, 'm'), name);
  }
});

test('every exported component with props of its own has a props table', () => {
  const field = fs.readFileSync('dist/llms/components/field.md', 'utf8');
  assert.match(field, /^## Props: FieldCounter$/m);
  assert.match(field, /^\| `limit` \(required\) \| `number` \|/m);
  assert.match(fs.readFileSync('dist/llms/components/card.md', 'utf8'), /^## Props: CardBlock$/m);
});

test('no HTML example is empty', () => {
  for (const file of llmsFiles()) {
    assert.doesNotMatch(fs.readFileSync(file, 'utf8'), /```html\n\s*```/, file);
  }
});

test('the plain-HTML notes cover the names and landmarks the JavaScript adds', () => {
  const read = (n) => fs.readFileSync(`dist/llms/components/${n}.md`, 'utf8');
  assert.match(read('dialog'), /^- Dialog: .*aria-labelledby/m);
  assert.match(read('breadcrumbs'), /^- Breadcrumbs: .*role="navigation".*aria-current="page"/m);
  assert.match(read('pagination'), /^- Pagination: .*role="navigation"/m);
  assert.match(read('checkbox'), /^- "Select all" checkboxes/m);
});

test('no section heading is left empty', () => {
  for (const file of llmsFiles()) {
    assert.doesNotMatch(fs.readFileSync(file, 'utf8'), /^## .*\n+(---\n|## )/m, file);
  }
  assert.doesNotMatch(fs.readFileSync('dist/llms/components/select.md', 'utf8'), /^## Props$/m);
});

test('the HTML examples use HTML attribute names, not JSX ones', () => {
  const form = fs.readFileSync('dist/llms/components/form.md', 'utf8').split('```html')[1];
  assert.match(form, / novalidate=""/);
  assert.doesNotMatch(form, /autoComplete=|noValidate=/);
});

test('no two rules in a row', () => {
  for (const file of llmsFiles()) {
    assert.doesNotMatch(fs.readFileSync(file, 'utf8'), /^---\n\s*---$/m, file);
  }
});

test('stories kept only for a deprecated API are not examples', () => {
  for (const name of ['dialog', 'dropdown', 'popover']) {
    const text = fs.readFileSync(`dist/llms/components/${name}.md`, 'utf8');
    assert.doesNotMatch(text, /^### Default Trigger$/m, name);
  }
});

const selectedOptions = (select) =>
  (select.match(/<option [^>]*>/g) ?? []).filter((o) => o.includes('selected=""'));

test('a select with a disabled placeholder has a selected option', () => {
  // Otherwise the browser selects the first enabled option and the placeholder never shows.
  const doc = fs.readFileSync('dist/llms/components/select.md', 'utf8');
  const section = doc.split(/^## More examples/m)[1]?.split(/^### Default$/m)[1]?.split(/^##/m)[0];
  assert.ok(section, 'no Default example under More examples');
  const select = section.match(/<select[\s\S]*?<\/select>/)?.[0] ?? '';
  assert.deepEqual(selectedOptions(select), ['<option value="" disabled="" selected="">'], section);
});

test('the required select with an error keeps its placeholder selected', () => {
  // A selected real option would satisfy required and hide the error.
  const doc = fs.readFileSync('dist/llms/components/select.md', 'utf8');
  const select = doc.match(/<select [^>]*name="error-select"[\s\S]*?<\/select>/)?.[0];
  assert.ok(select, 'no error-select example');
  assert.deepEqual(selectedOptions(select), ['<option value="" disabled="" selected="">'], select);
});
