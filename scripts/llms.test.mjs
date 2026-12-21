// Checks the built llms.txt: every link resolves inside the package, every component folder has a file, every
// export is named,
// and npm pack ships all of it. Needs `npm run build` first.
import assert from 'node:assert/strict';
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import ts from 'typescript';
import path from 'node:path';
import test from 'node:test';
import { publishedDeprecations, publishedDocs, publishedProps } from './published-deprecations.mjs';
import { DEPRECATED } from './deprecated-exports.mjs';
import { numberSvgs } from './llms-drift.mjs';
import { contrast, contrastSection, readTokens } from './llms-tokens.mjs';
import { compileTsx, tsxModules, typeModules } from './llms-tsx.mjs';
import { readComponentProps } from './llms-props.mjs';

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
        const [rel, anchor] = url.split('#');
        const target = path.resolve(path.dirname(file), rel);
        if (anchor) {
          const slugs = fs
            .readFileSync(target, 'utf8')
            .match(/^#+ .*$/gm)
            .map((h) => h.replace(/^#+ /, '').toLowerCase().replace(/[^\w\s-]/g, '').replace(/\s+/g, '-'));
          assert.ok(slugs.includes(anchor), `${file}: ${url} has no heading #${anchor}`);
        }
        assert.ok(target.startsWith(path.resolve('dist') + path.sep), `${file}: ${url} points outside dist/`);
        assert.ok(fs.existsSync(target), `${file}: ${url} does not exist next to it`);
      }
    }
  }
});

test('llms.txt links to the files every reader needs', () => {
  const text = fs.readFileSync('dist/llms.txt', 'utf8');
  for (const file of ['setup.md', 'components.md', 'colors.md', 'tokens.md', 'rules.md']) {
    assert.match(text, new RegExp(`\\]\\(llms/${file.replace('.', '\\.')}\\)`), `llms.txt does not link to llms/${file}`);
  }
});

test('setup.md has one normal and one italic @font-face, each with its file and the metric overrides', () => {
  const faces = fs.readFileSync('dist/llms/setup.md', 'utf8').match(/@font-face\s*\{[^}]*\}/g) ?? [];
  assert.equal(faces.length, 2, 'setup.md should have a normal and an italic @font-face');
  const files = { normal: 'source-sans-3-latin.woff2', italic: 'source-sans-3-latin-italic.woff2' };
  for (const [style, file] of Object.entries(files)) {
    const matching = faces.filter((f) => f.includes(`font-style: ${style};`));
    assert.equal(matching.length, 1, `expected exactly one ${style} @font-face`);
    const [face] = matching;
    assert.match(face, new RegExp(`url\\('[^']*/dist/fonts/${file.replace(/\./g, '\\.')}'\\)`), `${style} face should load ${file}`);
    for (const decl of ['ascent-override: 104.2%;', 'descent-override: 38.2%;', 'line-gap-override: 0%;']) {
      assert.ok(face.includes(decl), `${decl} missing in:\n${face}`);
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
  const expected = [...publishedDeprecations(pkg.types)];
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

// Nkom keeps 68 05 00 00–68 05 99 99 free for fiction; any other number may reach a real person.
test('every phone number in the examples is in the fictional 6805 range', () => {
  const sep = '[ .\u00a0-]';
  const phone = new RegExp(
    `(?<![\\d.-])(?:\\+47${sep}?)?[2-9](?:\\d{7}|\\d(?:${sep}\\d{2}){3}|\\d{2}${sep}\\d{2}${sep}\\d{3})(?!\\d|[.-]\\d)`,
    'g',
  );
  assert.deepEqual('Ring 22 34 56 78. Org.nr. 1.234.567.890'.match(phone), ['22 34 56 78']);
  for (const file of llmsFiles()) {
    const text = fs.readFileSync(file, 'utf8').replace(/ (d|viewBox|points)="[^"]*"/g, '');
    for (const [number] of text.matchAll(phone)) {
      assert.match(number.replace(/^\+47|\D/g, ''), /^6805\d{4}$/, `${file}: ${number}`);
    }
  }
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
  // Every data-color value the source marks deprecated.
  const values = section('Deprecated prop values, do not use');
  for (const c of readComponentProps().values()) {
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
  assert.match(read('pagination'), /^- Pagination: .*role="navigation"/m);
  assert.match(read('checkbox'), /^- "Select all" checkboxes/m);
});

test('no section heading is left empty', () => {
  // A ## to #### heading followed, past blank lines and rules, by a heading of its level or higher, or by nothing.
  for (const file of llmsFiles()) {
    const lines = fs.readFileSync(file, 'utf8').replace(/^```[\s\S]*?^```/gm, 'code').split('\n');
    const level = (l) => l.match(/^(#{1,6}) /)?.[1].length;
    lines.forEach((line, i) => {
      if (!(level(line) >= 2 && level(line) <= 4)) return;
      const next = lines.slice(i + 1).find((l) => l.trim() && l !== '---');
      assert.ok(next !== undefined && !(level(next) <= level(line)), `${file}: ${line}`);
    });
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

// Every public name in src/index.ts, read with the TypeScript parser (aliases, inline exports and `export *` too),
// not with the generator's own pattern.
const indexNames = () => {
  const source = ts.createSourceFile('index.ts', fs.readFileSync('src/index.ts', 'utf8'), ts.ScriptTarget.Latest);
  return source.statements.flatMap((s) => {
    if (ts.isExportDeclaration(s)) {
      assert.ok(s.exportClause, `src/index.ts: export * is not listed in components.md`);
      return s.exportClause.elements.map((e) => e.name.text);
    }
    const exported = ts.getModifiers?.(s)?.some((m) => m.kind === ts.SyntaxKind.ExportKeyword);
    if (!exported) return [];
    return ts.isVariableStatement(s) ? s.declarationList.declarations.map((d) => d.name.text) : [s.name?.text].filter(Boolean);
  });
};
const componentsSection = (title) => fs.readFileSync('dist/llms/components.md', 'utf8').split(`\n## ${title}\n`)[1]?.split('\n## ')[0] ?? '';
const rowNames = (section) => [...section.matchAll(/^- (?:\[(\w+)\]|`([\w.]+)`)/gm)].map((m) => m[1] ?? m[2]);

test('the deprecated list has a row for each deprecated export, type and member, and nothing else', () => {
  const expected = [...publishedDeprecations(pkg.types).keys()].sort();
  assert.deepEqual(rowNames(componentsSection('Deprecated, do not use')).sort(), expected);
});

test('the experimental list has a row for each export the types mark experimental', () => {
  const docs = publishedDocs(pkg.types);
  const deprecated = publishedDeprecations(pkg.types);
  const expected = indexNames().filter((n) => (n.startsWith('EXPERIMENTAL_') || docs.get(n)?.experimental) && !deprecated.has(n) && !n.endsWith('Props'));
  assert.ok(expected.includes('Suggestion'));
  assert.deepEqual(rowNames(componentsSection('Experimental')).sort(), expected.sort());
});

test('the by-file list in components.md names every export once', () => {
  const listed = componentsSection('Every export, by file')
    .split('\n')
    .filter((l) => l.startsWith('- '))
    .flatMap((l) => [...l.replace(/^- \[[^\]]+\]\([^)]+\): /, '').matchAll(/`([\w.]+)`/g)].map((m) => m[1]));
  const other = [...componentsSection('Other exports').matchAll(/`([\w.]+)`/g)].map((m) => m[1]).filter((n) => !n.startsWith('src/'));
  assert.deepEqual([...listed, ...other].sort(), indexNames().sort());
});

test('every stable component in components.md says what it is for', () => {
  const rows = fs.readFileSync('dist/llms/components.md', 'utf8').split('\n## ')[0].split('\n').filter((l) => l.startsWith('- ['));
  // Every component file whose front matter says stable has a row with a purpose.
  const stable = fs
    .readdirSync('dist/llms/components')
    .filter((f) => /^status: stable$/m.test(fs.readFileSync(`dist/llms/components/${f}`, 'utf8')));
  assert.ok(stable.length > 30, `only ${stable.length} stable component files`);
  for (const file of stable) {
    const row = rows.find((r) => r.includes(`(components/${file})`));
    assert.match(row ?? '', /^- \[\w+\]\([^)]+\): .{20,}/, `${file}: ${row}`);
  }
});

test('props the published types require are in the tables (known cases)', () => {
  const table = (file, name) => fs.readFileSync(`dist/llms/components/${file}.md`, 'utf8').split(`## Props: ${name}\n`)[1]?.split('\n## ')[0] ?? '';
  // Each of these fails to compile without the prop (TS2741).
  assert.match(table('breadcrumbs', 'BreadcrumbsLink'), /^\| `children` \(required\)/m);
  assert.match(table('error-summary', 'ErrorSummaryLink'), /^\| `children` \(required\)/m);
  // DateInput styles three elements: the outer wrapper's className must not go missing.
  assert.match(table('date-input', 'DateInput'), /^\| `className` \|/m);
  // <Spinner /> fails to compile (TS2322): it needs a name or aria-hidden.
  assert.match(table('spinner-loader', 'Spinner'), /^One of these is required: `aria-label`, `aria-hidden`\.$/m);
  // Avatar takes a name, a tooltip or aria-hidden (Digdir's AriaAttributes union).
  assert.match(table('avatar', 'Avatar'), /^One of these is required: `aria-label`, `data-tooltip`, `aria-hidden=\{true\}`\.$/m);
  // Suggestion's multiple and defaultSelected, Textfield's multiline and counter: some props only go together.
  assert.match(table('suggestion', 'Suggestion'), /^The props of `Suggestion` are a union of 2 forms, so some only go together\./m);
  assert.match(table('textfield', 'Textfield'), /^The props of `Textfield` are a union of 6 forms, so some only go together\./m);
});

test('every required prop in the published types is in the props table', () => {
  const values = [...fs.readFileSync('src/index.ts', 'utf8').matchAll(/export\s+\{([^}]+)\}\s+from\s+'\.\/components\/([^']+)'/g)].flatMap((m) =>
    m[1].split(',').map((s) => [s.trim(), m[2]]).filter(([n]) => /^[A-Z]/.test(n) && !DEPRECATED.includes(n)),
  );
  const props = publishedProps(pkg.types, values.map(([n]) => n));
  const slug = (s) => s.replace(/([a-z])([A-Z])/g, '$1-$2').toLowerCase();
  for (const [name, folder] of values) {
    const table = fs.readFileSync(`dist/llms/components/${slug(folder)}.md`, 'utf8').split(`## Props: ${name}\n`)[1]?.split('\n## ')[0] ?? '';
    for (const p of (props.get(name) ?? []).filter((p) => p.required)) {
      assert.match(table, new RegExp(`^\\| \`${p.name}\` \\(required\\)`, 'm'), `${name}: required ${p.name} is missing`);
    }
    const variants = props.get(name)?.variants;
    if (variants) assert.ok(table.includes(`The props of \`${name}\` are a union of ${variants} forms`), `${name}: union note is missing`);
  }
});

test('the props tables agree with an independent reading of the published types', () => {
  // Straight from the checker, not through publishedProps: a prop every form of the props type requires.
  const program = ts.createProgram([pkg.types], { strict: true, skipLibCheck: true });
  const checker = program.getTypeChecker();
  const mod = checker.getSymbolAtLocation(program.getSourceFile(pkg.types));
  const files = Object.fromEntries(
    [...fs.readFileSync('src/index.ts', 'utf8').matchAll(/export\s+\{([^}]+)\}\s+from\s+'\.\/components\/([^']+)'/g)].flatMap((m) =>
      m[1].split(',').map((n) => [n.trim(), m[2].replace(/([a-z])([A-Z])/g, '$1-$2').toLowerCase()]),
    ),
  );
  const checked = [];
  for (const sym of checker.getExportsOfModule(mod)) {
    if (!/^[A-Z]/.test(sym.name) || DEPRECATED.includes(sym.name) || !files[sym.name]) continue;
    const target = sym.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(sym) : sym;
    const decl = target.valueDeclaration;
    if (!decl) continue;
    const sig = checker.getTypeOfSymbolAtLocation(target, decl).getCallSignatures()[0];
    const param = sig?.getParameters()[0];
    if (!param) continue;
    const propsType = checker.getTypeOfSymbolAtLocation(param, decl);
    const table = fs.readFileSync(`dist/llms/components/${files[sym.name]}.md`, 'utf8').split(`## Props: ${sym.name}\n`)[1]?.split('\n## ')[0];
    assert.ok(table !== undefined, `${sym.name}: no props table in ${files[sym.name]}.md`);
    for (const p of checker.getPropertiesOfType(propsType)) {
      if (p.flags & ts.SymbolFlags.Optional || p.name === 'ref') continue;
      assert.match(table, new RegExp(`^\\| \`${p.name}\` \\(required\\)`, 'm'), `${sym.name}: required ${p.name} is not marked required`);
      checked.push(`${sym.name}.${p.name}`);
    }
  }
  // Required in the source, so a reading that finds none of them is broken.
  for (const known of ['Heading.level', 'SkipLink.href', 'Tooltip.content']) assert.ok(checked.includes(known), `${known} was not read`);
});

test('the plain-HTML notes for breadcrumbs and the error summary cover what the JavaScript adds', () => {
  const read = (n) => fs.readFileSync(`dist/llms/components/${n}.md`, 'utf8');
  // One sentence per variant, each checked on its own.
  const breadcrumbs = (read('breadcrumbs').match(/^- Breadcrumbs: .*$/m)?.[0] ?? '').split(/(?<=\.) (?=With )/);
  const variant = (start) => breadcrumbs.find((s) => s.startsWith(start)) ?? '';
  assert.match(variant('With a list of links only'), /add `role="navigation"`.*keep its `aria-label`.*`aria-current="page"` on the last link in the list/);
  assert.match(breadcrumbs[0], /on `<ds-breadcrumbs>`; the back link keeps its own `aria-label`/);
  assert.match(variant('With only a back link'), /leave out `role` and `aria-label` on `<ds-breadcrumbs>`, and `aria-current`/);
  assert.match(variant('With both'), /hides the list below 650px.*leave them out there too \(remove the `aria-label`.*keep `aria-current="page"` on the last link in the list/);
  // The back-link-only example follows the note: no aria-label on the wrapper, the back link keeps its own.
  const backOnly = read('breadcrumbs').split('### Kun tilbake-knapp')[1]?.match(/```html\n([\s\S]*?)```/)?.[1] ?? '';
  assert.match(backOnly, /^<ds-breadcrumbs class="ds-breadcrumbs">\n<a class="ds-link" aria-label="Tilbake til nivå 3"/);
  for (const file of ['error-summary', 'form']) {
    assert.match(read(file), /^- Error summary: it does not take focus.*`role="group"`.*an `id` on its heading and `aria-labelledby` pointing to it/m, file);
    // ...and every summary in the HTML has them.
    const htmlBlocks = [...read(file).matchAll(/^```html\n([\s\S]*?)^```/gm)].map((m) => m[1]).join('\n');
    for (const [summary] of htmlBlocks.matchAll(/<ds-error-summary\b[^>]*>[\s\S]*?<\/ds-error-summary>/g)) {
      const id = summary.match(/^<ds-error-summary[^>]*\srole="group" aria-labelledby="([^"]+)"/)?.[1];
      assert.ok(id && summary.includes(` id="${id}">`), `${file}: an error summary has no role or name`);
    }
  }
  assert.match(read('error-summary'), /^- Error summary: .*role="group".*aria-labelledby/m);
});

test('a repeated SVG names the numbered SVG it repeats', () => {
  let repeats = 0;
  for (const file of llmsFiles()) {
    const text = fs.readFileSync(file, 'utf8');
    // The opening tag of each numbered SVG; a repeat has the same content, so the same tag.
    const shown = new Map([...text.matchAll(/(<svg[^>]*>)\n<!-- SVG (\d+) -->/g)].map((m) => [m[2], m[1]]));
    for (const [, tag, comment] of text.matchAll(/(<svg[^>]*>)\n(?:<(?:title|desc)\b[\s\S]*?\n)?(<!-- same SVG content[^>]*-->)/g)) {
      const n = comment.match(/^<!-- same SVG content as SVG (\d+) in this file -->$/)?.[1];
      assert.ok(n && shown.has(n), `${file}: ${comment}`);
      assert.equal(tag, shown.get(n), `${file}: ${comment} does not repeat that SVG`);
      repeats += 1;
    }
  }
  assert.ok(repeats > 0, 'no repeated SVG found: the Footer stories repeat their icons');
});

test('a repeated SVG names the SVG shown in the same place before', () => {
  // Same opening tag and the same three lines of markup before it (e.g. the Footer's X link) means the same icon.
  const svgs = (text) =>
    [...text.matchAll(/<svg[^>]*>\n(?:<(?:title|desc)\b[\s\S]*?\n)?<!-- (?:SVG (\d+)|same SVG content as SVG (\d+) in this file) -->/g)].map(
      (m) => ({
        key: `${text.slice(0, m.index).split('\n').slice(-4).join('\n')}${m[0].split('\n')[0]}`,
        shown: m[1],
        repeats: m[2],
      }),
    );
  const checked = new Map();
  for (const file of llmsFiles()) {
    const found = svgs(fs.readFileSync(file, 'utf8'));
    const shownAt = new Map();
    for (const { key, shown } of found) if (shown) shownAt.set(key, [...(shownAt.get(key) ?? []), shown]);
    for (const { key, repeats } of found) {
      const shown = shownAt.get(key);
      if (!repeats || shown?.length !== 1) continue;
      assert.equal(`SVG ${repeats}`, `SVG ${shown[0]}`, `${file}: a repeat after\n${key}\nnames another SVG`);
      checked.set(file, (checked.get(file) ?? 0) + 1);
    }
  }
  const footer = checked.get(path.join('dist/llms', 'components', 'footer.md')) ?? 0;
  assert.ok(footer >= 10, `only ${footer} repeated Footer SVGs checked: the social icons repeat in every story`);
});

test('a repeated SVG names the SVG with the same content, not just any number', () => {
  const a = '<svg viewBox="0 0 1 1"><path d="M0 0"></path></svg>';
  const b = '<svg viewBox="0 0 1 1"><path d="M1 1"></path></svg>';
  const html = numberSvgs(a + b + a + b, new Map());
  assert.deepEqual(
    [...html.matchAll(/<!-- (SVG \d+|same SVG content as SVG \d+) /g)].map((m) => m[1]),
    ['SVG 1', 'SVG 2', 'same SVG content as SVG 1', 'same SVG content as SVG 2'],
  );
});

test('a deprecated component keeps its purpose next to the replacement', () => {
  const row = componentsSection('Deprecated, do not use').match(/^- \[Search\]\([^)]+\): (.*)$/m)?.[1] ?? '';
  const replacement = publishedDeprecations(pkg.types).get('Search');
  assert.ok(row.endsWith(replacement), row);
  assert.ok(row.slice(0, -replacement.length).trim().length > 20, `no purpose before the replacement: ${row}`);
});

// Coverage against the package itself, not against an older document.
const llmsText = () => llmsFiles().map((f) => fs.readFileSync(f, 'utf8')).join('\n');
const tokensBuild = 'node_modules/@norwegianredcross/design-tokens/design-tokens-build';

test('every --ds-* token in each theme of the installed tokens package is in colors.md or tokens.md', () => {
  const text = fs.readFileSync('dist/llms/colors.md', 'utf8') + fs.readFileSync('dist/llms/tokens.md', 'utf8');
  for (const theme of ['theme.css', 'konferansesenter.css']) {
    const css = fs.readFileSync(path.join(tokensBuild, theme), 'utf8');
    const tokens = [...new Set([...css.matchAll(/(--ds-[a-z0-9-]+)\s*:/g)].map((m) => m[1]))];
    const missing = tokens.filter((t) => !text.includes('`' + t + '`'));
    assert.deepEqual(missing, [], `${theme}: tokens not in llms`);
  }
});

const named = (text, word) => new RegExp(`(^|[^\\w-])${word.replace(/-/g, '\\-')}(?![\\w-])`).test(text);
const stylesheets = () => [
  fs.readFileSync('dist/rk-designsystem.css', 'utf8'),
  ...fs
    .readdirSync('node_modules/@digdir/designsystemet-css/dist/src')
    .filter((f) => f.endsWith('.css'))
    .map((f) => fs.readFileSync(path.join('node_modules/@digdir/designsystemet-css/dist/src', f), 'utf8')),
].map((css) => css.replace(/\/\*[\s\S]*?\*\//g, ''));

test('every ds-* and rk-* class and every data-* attribute the stylesheets style is named in the llms files', () => {
  const text = llmsText();
  const names = new Set(
    stylesheets().flatMap((css) => [
      ...[...css.matchAll(/\.((?:ds|rk)-[a-z0-9_-]+)/g)].map((m) => m[1]),
      ...[...css.matchAll(/\[(data-[a-z-]+)/g)].map((m) => m[1]),
    ]),
  );
  assert.deepEqual([...names].filter((n) => !named(text, n)), [], 'styled but named in no llms file');
});

test('every TSX example, placed in a component, and every type block compiles against the published types', () => {
  const errors = compileTsx(
    [...tsxModules('dist/llms/components'), ...typeModules('dist/llms/components')],
    pkg.name,
    pkg.types,
  );
  assert.deepEqual(errors, []);
});

test('every scale token row gives the konferansesenter.css value where it differs', () => {
  const konf = readTokens(fs.readFileSync(path.join(tokensBuild, 'konferansesenter.css'), 'utf8'));
  const theme = readTokens(fs.readFileSync(path.join(tokensBuild, 'theme.css'), 'utf8'));
  const colors = fs.readFileSync('dist/llms/colors.md', 'utf8');
  for (const [name, t] of theme) {
    const k = konf.get(name);
    if (!name.startsWith('--ds-color-') || !k?.light || k.light === t.light) continue;
    const row = colors.split('\n').find((l) => l.startsWith('| `' + name + '` |'));
    assert.ok(row?.includes(k.light), `${name}: konferansesenter.css ${k.light} is not in its row`);
  }
});

test('the text pairs colors.md gives for normal text reach 4.5:1 in every scale, scheme and theme', () => {
  const colors = fs.readFileSync('dist/llms/colors.md', 'utf8');
  const safe = colors.split('Normal text: these reach 4.5:1 everywhere.')[1].split('Large text and control edges only')[0];
  const pairs = [...safe.matchAll(/`([\w-]+)` on `([\w-]+)`/g)].map((m) => [m[1], m[2]]);
  assert.ok(pairs.length);
  for (const file of ['theme.css', 'konferansesenter.css']) {
    const tokens = readTokens(fs.readFileSync(path.join(tokensBuild, file), 'utf8'));
    const scales = [...colors.split('## Scales')[1].split('##')[0].matchAll(/^- `([\w-]+)`/gm)].map((m) => m[1]);
    for (const [fg, bg] of pairs) {
      for (const s of scales) {
        for (const scheme of ['light', 'dark']) {
          const f = tokens.get(`--ds-color-${s}-${fg}`)?.[scheme];
          const b = tokens.get(`--ds-color-${s}-${bg}`)?.[scheme];
          if (f && b) assert.ok(contrast(f, b) >= 4.5, `${file} ${s} ${scheme}: ${fg} on ${bg}`);
        }
      }
    }
  }
});

test('every component file has a React example', () => {
  for (const f of fs.readdirSync('dist/llms/components')) {
    const md = fs.readFileSync(path.join('dist/llms/components', f), 'utf8');
    const react = [...md.matchAll(/^```tsx\n([\s\S]*?)^```/gm)].some((m) => /<[A-Z]/.test(m[1]));
    assert.ok(react, `${f} has no React example`);
  }
});

test('rules.md has the accessibility rules', () => {
  const rules = fs.readFileSync('dist/llms/rules.md', 'utf8');
  assert.match(rules, /^## Accessibility$/m);
  for (const topic of [/semantic html/i, /h1/, /label/i, /aria-label/, /keyboard/i, /focus/i, /contrast/i, /lang/]) {
    assert.match(rules.split(/^## Accessibility$/m)[1].split(/^## /m)[0], topic);
  }
});

test('the contrast tiers sort known values correctly and refuse what they cannot check', () => {
  // Hand-picked values, independent of the theme: #767676 on white is 4.54:1 and #949494 on white 3.03:1 (WebAIM).
  const roles = ['text-default', 'text-subtle', 'base-contrast-default', 'base-contrast-subtle'];
  const backgrounds = ['background-default', 'background-tinted', 'surface-default', 'surface-tinted', 'surface-hover',
    'surface-active', 'base-default', 'base-hover', 'base-active'];
  const tokens = new Map();
  for (const r of backgrounds) tokens.set(`--ds-color-x-${r}`, { light: '#ffffff', dark: '#000000' });
  for (const r of roles) tokens.set(`--ds-color-x-${r}`, { light: '#000000', dark: '#ffffff' });
  tokens.set('--ds-color-x-text-subtle', { light: '#767676', dark: '#ffffff' });
  tokens.set('--ds-color-x-base-contrast-default', { light: '#949494', dark: '#ffffff' });
  // Below 4.5:1 only in dark mode, and only on one background.
  tokens.set('--ds-color-x-base-active', { light: '#ffffff', dark: '#949494' });
  // Below 3:1: white on white.
  tokens.set('--ds-color-x-text-default', { light: '#ffffff', dark: '#ffffff' });
  const md = contrastSection([['theme.css', tokens]], ['x']);
  const tier = (heading) => md.split(heading)[1].split('\n\n')[1];
  assert.match(tier('Normal text: these reach 4.5:1 everywhere.'), /`text-subtle` on `surface-default`/);
  assert.match(tier('Large text and control edges only'), /`base-contrast-default` on `base-default`: x light 3\.03:1/);
  assert.match(tier('Large text and control edges only'), /`base-contrast-subtle` on `base-active`: x dark 3\.03:1/);
  assert.match(tier('Normal text: these reach 4.5:1 everywhere.'), /`base-contrast-subtle` on `base-default`/);
  assert.doesNotMatch(tier('Normal text: these reach 4.5:1 everywhere.'), /`base-contrast-subtle` on `base-active`/);
  assert.match(tier('Not for text'), /`text-default` on `surface-default`: x light 1\.00:1/);

  const broken = new Map(tokens);
  broken.set('--ds-color-x-text-subtle', { light: 'var(--other)', dark: '#ffffff' });
  assert.throws(() => contrastSection([['theme.css', broken]], ['x']), /not a hex colour/);
  // A second theme that lacks the tokens must not pass as "everywhere".
  assert.throws(() => contrastSection([['theme.css', tokens], ['konferansesenter.css', new Map()]], ['x']), /konferansesenter\.css\) is missing/);
  // A difference only in dark mode in the second theme is found.
  const dark = new Map(tokens);
  dark.set('--ds-color-x-text-subtle', { light: '#767676', dark: '#333333' });
  const both = contrastSection([['theme.css', tokens], ['konferansesenter.css', dark]], ['x']);
  assert.match(both, /`text-subtle` on `background-default`: x dark in konferansesenter\.css 1\.\d\d:1/);
});


test('rules.md lists the extra sizes, read from both quote styles', () => {
  const rules = fs.readFileSync('dist/llms/rules.md', 'utf8');
  const line = rules.match(/These components take more sizes, listed in their props tables: (.*)/s)?.[1] ?? '';
  assert.match(line, /`Heading`[^;.]*`2xl`/);
  assert.match(line, /`Heading`[^;.]*`2xs`/);
});

test('every field in the plain-HTML examples links its label, description and error to its control', () => {
  for (const f of fs.readdirSync('dist/llms/components').filter((f) => f.endsWith('.md'))) {
    const md = fs.readFileSync(`dist/llms/components/${f}`, 'utf8');
    for (const [html] of md.matchAll(/^```html\n[\s\S]*?^```/gm)) {
      for (const [field] of html.matchAll(/<ds-field\b[^>]*>[\s\S]*?<\/ds-field>/g)) {
        const controls = [...field.matchAll(/<(?:input|textarea|select)\b[^>]*>/g)].map((m) => m[0]).filter((c) => !/type="hidden"|\shidden(="")?[\s/>]/.test(c));
        if (controls.length !== 1) continue;
        const id = controls[0].match(/\sid="([^"]+)"/)?.[1];
        assert.ok(id, `${f}: a field control has no id: ${controls[0]}`);
        const label = field.match(/<label\b[^>]*>/)?.[0];
        if (label) assert.match(label, new RegExp(`\\sfor="${id}"`), `${f}: label not linked to ${id}`);
        const described = controls[0].match(/\saria-describedby="([^"]*)"/)?.[1].split(' ') ?? [];
        for (const [tag] of field.matchAll(/<[^>]*\bdata-field="(?:description|validation)"[^>]*>/g)) {
          if (/\shidden/.test(tag)) continue;
          assert.ok(described.includes(tag.match(/\sid="([^"]+)"/)?.[1]), `${f}: ${tag} is not in aria-describedby of ${id}`);
        }
        if (/data-field="validation"/.test(field)) assert.match(controls[0], /aria-invalid="true"/, `${f}: ${id} has an error but no aria-invalid`);
      }
    }
  }
});

test('an example that must be a client module in Next.js says so', async () => {
  const { needsClient, flattenCompounds } = await import('./llms-tsx.mjs');
  assert.ok(needsClient('const [d, setD] = useState<Date | null>(null);'));
  assert.ok(needsClient('const r = useRef<HTMLDialogElement>(null);'));
  assert.ok(needsClient('<Button onClick={() => {}}>A</Button>'));
  assert.ok(needsClient('<Suggestion.Input />'));
  assert.ok(!needsClient('<Card><Heading level={2}>A</Heading></Card>'));
  assert.equal(
    flattenCompounds("import { Fieldset } from 'pkg';\n<Fieldset><Fieldset.Legend>A</Fieldset.Legend></Fieldset>", 'pkg', new Set(['Fieldset', 'FieldsetLegend'])),
    "import { Fieldset, FieldsetLegend } from 'pkg';\n<Fieldset><FieldsetLegend>A</FieldsetLegend></Fieldset>",
  );
  const { needsClient: check } = await import('./llms-tsx.mjs');
  for (const f of fs.readdirSync('dist/llms/components').filter((f) => f.endsWith('.md'))) {
    const md = fs.readFileSync(`dist/llms/components/${f}`, 'utf8');
    for (const [, body] of md.matchAll(/^```tsx\n([\s\S]*?)^```/gm)) {
      if (check(body)) assert.match(body, /^'use client';/, `${f}: a client example lacks 'use client'`);
    }
  }
});
