// The documented style import must work in a fresh app without the repository lockfile.
// Check computed styles because a successful import alone cannot prove the CSS applies.
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright';
import { verifyNextFooter } from './footer-next-smoke.mjs';
import { expect } from '@playwright/test';
import { checkDeprecatedExports } from './deprecated-exports.mjs';
import { typecheckPublishedTypes } from './typecheck-published-types.mjs';
import { consumerOverrides } from './consumer-overrides.mjs';
import { verifyNextHeader } from './header-next-smoke.mjs';

const ROOT = process.cwd();
const repoPkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
// Optional exact versions reproduce regressions without the repository lockfile.
const smokeDigdir = process.env.RK_SMOKE_DIGDIR_VERSION;
const smokeCombobox = process.env.RK_SMOKE_COMBOBOX_VERSION;

function verifySuggestionDependencies(dir) {
  const appRequire = createRequire(path.join(dir, 'package.json'));
  const reactEntry = appRequire.resolve('@digdir/designsystemet-react');
  const webEntry = createRequire(reactEntry).resolve('@digdir/designsystemet-web');
  const comboboxEntry = createRequire(webEntry).resolve('@u-elements/u-combobox');
  // A nested install can give Digdir a different dependency version.
  function versionOf(entry, name) {
    for (let folder = path.dirname(entry); folder !== path.dirname(folder); folder = path.dirname(folder)) {
      const manifest = path.join(folder, 'package.json');
      if (fs.existsSync(manifest)) {
        const pkg = JSON.parse(fs.readFileSync(manifest, 'utf8'));
        if (pkg.name === name) return pkg.version;
      }
    }
    throw new Error(`Cannot locate manifest for ${name}`);
  }
  const digdir = versionOf(reactEntry, '@digdir/designsystemet-react');
  const combobox = versionOf(comboboxEntry, '@u-elements/u-combobox');
  if (smokeDigdir) expect(digdir).toBe(smokeDigdir);
  if (smokeCombobox) expect(combobox).toBe(smokeCombobox);
  console.log(`Suggestion consumer: Digdir ${digdir}, resolved u-combobox ${combobox}`);
}

async function verifySuggestionInteractions(page, label) {
  page.setDefaultTimeout(10000);
  const single = page.locator('#smoke-single');
  await expect(single.getByTestId('suggestion-root')).toHaveAttribute('data-smoke-ref', 'connected');
  // u-datalist assigns the combobox role when this standalone input gains focus.
  const singleInput = single.getByLabel('smoke-single');
  await singleInput.click();
  await singleInput.fill('sogn');
  await expect(singleInput).toHaveAttribute('role', 'combobox');
  await expect(singleInput).toHaveAttribute('aria-expanded', 'true');
  await expect(single.getByTestId('suggestion-options')).toBeVisible();
  await single.getByRole('option', { name: 'Sogndal', exact: true }).click();
  await expect(singleInput).toHaveValue('Sogndal');
  await expect.poll(() => single.evaluate(form => new FormData(form).getAll('destination')))
    .toEqual(['sogndal']);
  await single.getByRole('button', { name: 'Clear selection', exact: true }).click();
  await expect(singleInput).toHaveValue('');
  await expect(singleInput).toBeFocused();
  await singleInput.press('Tab');
  await expect.poll(() => single.evaluate(form => new FormData(form).getAll('destination')))
    .toEqual([]);
  await expect(singleInput).toHaveValue('');
  await singleInput.click();
  await expect(singleInput).toHaveValue('');
  await singleInput.press('Escape');
  await expect(single.getByTestId('suggestion-options')).not.toBeVisible();

  for (const [id, query, nextLabel, nextValue] of [
    ['smoke-multi-empty', '', 'Bergen', 'bergen'],
    ['smoke-multi-query', 'o', 'Trondheim', 'trondheim'],
  ]) {
    const form = page.locator(`#${id}`);
    await expect(form.getByTestId('suggestion-root')).toHaveAttribute('data-smoke-ref', 'connected');
    const input = form.getByLabel(id);
    await input.click();
    await expect(input).toHaveAttribute('role', 'combobox');
    if (query) await input.fill(query);
    await form.getByRole('option', { name: 'Oslo', exact: true }).click();
    await expect(input).toHaveValue(query);
    await expect.poll(() => form.evaluate(el => new FormData(el).getAll('destination')))
      .toEqual(['oslo']);
    await input.click();
    await form.getByRole('option', { name: nextLabel, exact: true }).click();
    await expect(input).toHaveValue(query);
    await expect.poll(() => form.evaluate(el => new FormData(el).getAll('destination')))
      .toEqual(['oslo', nextValue]);
    // An open list can cover the next fixture's input.
    await input.press('Escape');
    await expect(form.getByTestId('suggestion-options')).not.toBeVisible();
  }
  console.log(`✅ [${label}] Packed Suggestion clears selection and preserves empty/typed multi-select queries.`);
}

function fail(msg) {
  console.error(`❌ ${msg}`);
  process.exit(1);
}

function run(cmd, cwd) {
  execSync(cmd, { cwd, stdio: ['ignore', 'inherit', 'inherit'] });
}

async function verifyRenderedStyles(dir, label) {
  const server = http.createServer((req, res) => {
    const reqPath = req.url === '/' ? '/index.html' : req.url.split('?')[0];
    const filePath = path.join(dir, 'dist', path.normalize(reqPath));
    if (!filePath.startsWith(path.join(dir, 'dist')) || !fs.existsSync(filePath)) {
      res.writeHead(404).end();
      return;
    }
    const types = {
      '.html': 'text/html',
      '.js': 'text/javascript',
      '.css': 'text/css',
      '.svg': 'image/svg+xml',
      '.woff2': 'font/woff2',
    };
    res.writeHead(200, { 'content-type': types[path.extname(filePath)] ?? 'application/octet-stream' });
    res.end(fs.readFileSync(filePath));
  });
  await new Promise((resolve) => server.listen(0, resolve));
  const { port } = server.address();

  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    await page.goto(`http://127.0.0.1:${port}/`, { waitUntil: 'load' });
    await page.waitForSelector('#smoke-button');

    const result = await page.evaluate(async () => {
      const rootStyles = getComputedStyle(document.documentElement);
      const button = getComputedStyle(document.querySelector('#smoke-button'));
      // Computed font-family and fonts.check() can pass even when no font file loads.
      // Request each face explicitly because the page never uses italic.
      await document.fonts.load("400 16px 'Source Sans 3'");
      await document.fonts.load("italic 400 16px 'Source Sans 3'");
      const faces = [...document.fonts]
        .filter((face) => face.family.replace(/["']/g, '') === 'Source Sans 3')
        .map((face) => `${face.style}:${face.status}:${face.ascentOverride}/${face.descentOverride}/${face.lineGapOverride}`);
      return {
        redToken: rootStyles.getPropertyValue('--ds-color-primary-color-red-base-default').trim(),
        buttonBackground: button.backgroundColor,
        buttonRadius: button.borderRadius,
        buttonFont: button.fontFamily,
        faces,
      };
    });

    if (!result.redToken) fail(`[${label}] Token --ds-color-primary-color-red-base-default resolver ikke på :root.`);
    if (!result.buttonBackground || result.buttonBackground === 'rgba(0, 0, 0, 0)') {
      fail(`[${label}] Button har ingen bakgrunnsfarge (fikk: ${result.buttonBackground}) — Digdir-CSS/tema er ikke i effekt.`);
    }
    if (parseFloat(result.buttonRadius) <= 0) {
      fail(`[${label}] Button har ingen border-radius (fikk: ${result.buttonRadius}) — radius-tokens er ikke i effekt.`);
    }
    if (!result.buttonFont.includes('Source Sans 3')) {
      fail(`[${label}] Button bruker ikke Source Sans 3 (fikk: ${result.buttonFont}).`);
    }
    for (const style of ['normal', 'italic']) {
      if (!result.faces.some((face) => face.startsWith(`${style}:loaded:`))) {
        fail(`[${label}] Source Sans 3 (${style}) er ikke lastet i nettleseren (faces: ${result.faces.join(', ') || 'ingen'}) — fontfilen fra pakken nås ikke.`);
      }
      // The metric overrides centre text vertically in buttons, fields and chips.
      if (!result.faces.includes(`${style}:loaded:104.2%/38.2%/0%`)) {
        fail(`[${label}] Source Sans 3 (${style}) mangler ascent-, descent- eller line-gap-override (faces: ${result.faces.join(', ')}).`);
      }
    }
    console.log(
      `✅ [${label}] Computed styles OK: token=${result.redToken}, bg=${result.buttonBackground}, radius=${result.buttonRadius}`,
    );
    await verifySuggestionInteractions(page, label);
  } finally {
    await browser.close();
    server.close();
  }
}

if (!fs.existsSync(path.join(ROOT, 'dist/index.js'))) {
  fail('dist/ mangler — kjør `npm run build` før røyktesten.');
}
// Each published JS module must start with 'use client' so Next.js Server Components
// can import it directly without a wrapper.
const distJsFiles = [];
(function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full);
    else if (entry.name.endsWith('.js')) distJsFiles.push(full);
  }
})(path.join(ROOT, 'dist'));
if (distJsFiles.length < 40) {
  fail(`dist inneholder bare ${distJsFiles.length} JS-filer — preserveModules-bygget er trolig brutt.`);
}
for (const file of distJsFiles) {
  if (!fs.readFileSync(file, 'utf8').trimStart().startsWith('"use client"')) {
    fail(`${path.relative(ROOT, file)} mangler 'use client'-banneret.`);
  }
}
if (fs.existsSync(path.join(ROOT, 'dist/node_modules'))) {
  fail('dist/node_modules finnes — en avhengighet ble bundlet i stedet for å være external (sjekk subpath-imports).');
}
// Storybook images must stay out of the npm package.
if (fs.readdirSync(path.join(ROOT, 'dist')).some((f) => /\.(png|svg|jpe?g)$/.test(f))) {
  fail('dist inneholder bilder fra public/ — publicDir er ikke slått av i bibliotekbygget.');
}
// The style entry must ship component styles and resolve fonts locally via relative URLs.
const stylesCss = fs.readFileSync(path.join(ROOT, 'dist/styles.css'), 'utf8');
if (!stylesCss.includes('rk-designsystem.css')) {
  fail('dist/styles.css importerer ikke rk-designsystem.css — komponentstiler leveres ikke.');
}
// Consumer bundlers set NODE_ENV, so the library build must preserve the development warning.
if (!fs.readFileSync(path.join(ROOT, 'dist/utils/warnIfStylesMissing.js'), 'utf8').includes('without the design system CSS')) {
  fail('dist/utils/warnIfStylesMissing.js mangler advarselen om manglende CSS.');
}
// Plain Node cannot load CSS imports during server rendering.
try {
  await import(pathToFileURL(path.join(ROOT, 'dist/index.js')).href);
} catch (error) {
  fail(`dist/index.js kan ikke lastes i Node uten bundler: ${error.message.split('\n')[0]}`);
}
if (stylesCss.includes('fonts.googleapis.com')) {
  fail('dist/styles.css ber om fonten fra Google — fonten skal leveres fra pakken (dist/fonts).');
}
if (!fs.existsSync(path.join(ROOT, 'dist/fonts/LICENSE.txt'))) {
  fail('dist/fonts/LICENSE.txt mangler — OFL krever at lisensteksten følger fontfilene.');
}
for (const font of ['source-sans-3-latin.woff2', 'source-sans-3-latin-italic.woff2']) {
  if (!stylesCss.includes(`./fonts/${font}`)) fail(`dist/styles.css har ingen @font-face for ./fonts/${font}.`);
  if (!fs.existsSync(path.join(ROOT, 'dist/fonts', font))) fail(`dist/fonts/${font} mangler — build-styles kopierte den ikke.`);
}

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'rk-pack-smoke-'));
console.log(`Arbeidskatalog: ${tmp}`);

try {
  // Skip prepack to check the same build the release pipeline publishes.
  const packOutput = execSync(`npm pack --ignore-scripts --pack-destination ${JSON.stringify(tmp)}`, { cwd: ROOT })
    .toString()
    .trim()
    .split('\n')
    .pop();
  const tarball = path.join(tmp, packOutput);
  console.log(`Pakket: ${packOutput}`);

  console.warn('Consumer dependency exception: exclude Aksel 8.17.1 (missing compiled icons; see README).');

  const dev = repoPkg.devDependencies;
  const appDir = path.join(tmp, 'app');
  fs.mkdirSync(path.join(appDir, 'src'), { recursive: true });
  fs.writeFileSync(
    path.join(appDir, 'package.json'),
    JSON.stringify({ name: 'rk-smoke-app', private: true, type: 'module', overrides: consumerOverrides }, null, 2),
  );
  fs.writeFileSync(
    path.join(appDir, 'index.html'),
    `<!doctype html><html lang="no"><head><meta charset="utf-8"><title>Smoke</title></head>
<body><div id="root"></div><script type="module" src="/src/main.jsx"></script></body></html>`,
  );
  fs.writeFileSync(
    path.join(appDir, 'src/main.jsx'),
    `import { useState } from 'react';
import { createRoot } from 'react-dom/client';
import '@norwegianredcross/designsystem/styles';
import { Alert, Button, GraphicElement, Suggestion } from '@norwegianredcross/designsystem';

const options = [
  { label: 'Sogndal', value: 'sogndal' },
  { label: 'Oslo', value: 'oslo' },
  { label: 'Bergen', value: 'bergen' },
  { label: 'Trondheim', value: 'trondheim' },
];

// Set both clear labels: 1.21 uses aria-label; 1.22 applies data-sr-clear.
function SuggestionFixture({ id, multiple = false }) {
  const [selected, setSelected] = useState(multiple ? [] : null);
  return (
    <form id={id}>
      <Suggestion multiple={multiple} selected={selected} onSelectedChange={setSelected} name="destination"
        data-testid="suggestion-root"
        data-sr-clear="Clear selection"
        ref={node => { if (node) node.dataset.smokeRef = 'connected'; }}>
        <Suggestion.Input aria-label={id} />
        <Suggestion.Clear aria-label="Clear selection" />
        <Suggestion.List data-testid="suggestion-options">
          {options.map(option => (
            <Suggestion.Option key={option.value} value={option.value} label={option.label}>
              {option.label}
            </Suggestion.Option>
          ))}
        </Suggestion.List>
      </Suggestion>
    </form>
  );
}

createRoot(document.getElementById('root')).render(
  <main>
    <Alert data-color="info">Viktig melding</Alert>
    <Button id="smoke-button">Gi 250 kr</Button>
    <GraphicElement shape="cross" aria-hidden />
    <SuggestionFixture id="smoke-single" />
    <SuggestionFixture id="smoke-multi-empty" multiple />
    <SuggestionFixture id="smoke-multi-query" multiple />
  </main>,
);
`,
  );
  fs.writeFileSync(
    path.join(appDir, 'vite.config.js'),
    `import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
export default defineConfig({ base: './', plugins: [react()] });
`,
  );

  // Let npm install runtime dependencies from the package manifest unless the test pins u-combobox.
  const deps = [
    JSON.stringify(tarball),
    `react@${dev.react}`,
    `react-dom@${dev['react-dom']}`,
    JSON.stringify(`@digdir/designsystemet-react@${smokeDigdir ?? dev['@digdir/designsystemet-react']}`),
    JSON.stringify(`@digdir/designsystemet-css@${smokeDigdir ?? dev['@digdir/designsystemet-css']}`),
    ...(smokeCombobox ? [JSON.stringify(`@u-elements/u-combobox@${smokeCombobox}`)] : []),
    `vite@${dev.vite}`,
    `@vitejs/plugin-react@${dev['@vitejs/plugin-react']}`,
    `typescript@${dev.typescript}`,
    `@types/react@${dev['@types/react']}`,
    `@types/react-dom@${dev['@types/react-dom']}`,
    '@arethetypeswrong/cli@0.18.5',
  ].join(' ');
  console.log('Installerer tarball + avhengigheter i konsument-appen …');
  run(`npm install --no-audit --no-fund --loglevel=error ${deps}`, appDir);
  verifySuggestionDependencies(appDir);

  // Resolve the documented style import from the consumer app so Node uses the packed exports map.
  fs.writeFileSync(
    path.join(appDir, 'resolve-test.mjs'),
    `import { fileURLToPath } from 'node:url';
console.log(fileURLToPath(import.meta.resolve('@norwegianredcross/designsystem/styles')));
`,
  );
  let resolvedStyles;
  try {
    resolvedStyles = execSync('node resolve-test.mjs', { cwd: appDir, stdio: 'pipe' }).toString().trim();
  } catch (error) {
    console.error(String(error.stderr ?? error));
    fail("'@norwegianredcross/designsystem/styles' resolver ikke fra konsumentens node_modules — sjekk \"exports\" i package.json.");
  }
  if (!fs.existsSync(resolvedStyles)) fail(`'@norwegianredcross/designsystem/styles' peker på ${resolvedStyles}, som ikke finnes i tarballen.`);
  console.log('✅ README-ens stilimport resolver fra den pakkede pakken.');

  console.log('Bygger konsument-appen …');
  run('npx vite build --logLevel error', appDir);

  // Keep skipLibCheck off so every import in the published declarations must resolve
  // from the consumer's installation.
  fs.writeFileSync(
    path.join(appDir, 'src/typecheck.tsx'),
    `import '@norwegianredcross/designsystem/styles';
import { createRef, type ComponentProps, type ComponentRef } from 'react';
import {
  Alert, Badge, BadgePosition, Button, DatePicker, Donor, Footer,
  GraphicElement, Header, Suggestion, Tag, AvatarStack, EXPERIMENTAL_FileUpload,
  type AlertProps, type ButtonProps, type DatePickerProps, type DonorProps,
  type SuggestionProps, type TagProps, type AvatarStackProps, type FileUploadProps,
} from '@norwegianredcross/designsystem';

// Using the prop types standalone forces tsc to resolve and expand them the
// way a consumer's IDE does.
const button: ButtonProps = { children: 'Gi 250 kr' };
const tag: TagProps = { children: 'Ny' };
const stack: AvatarStackProps = { expandable: true, 'aria-label': 'Participants' };
const avatarStack = (
  <AvatarStack {...stack} ref={createRef<HTMLUListElement>()}>
    <li>Ola</li>
  </AvatarStack>
);
void avatarStack;
const upload: FileUploadProps = { 'data-color': 'primary-color-red' };
const fileUpload = (
  <EXPERIMENTAL_FileUpload {...upload} ref={createRef<HTMLDivElement>()}>
    <input type="file" aria-label="Attachment" />
  </EXPERIMENTAL_FileUpload>
);
void fileUpload;
const suggestionRef = createRef<ComponentRef<typeof Suggestion>>();
const singleSuggestion = (
  <Suggestion ref={suggestionRef} selected={null} onSelectedChange={item => {
    const label: string | undefined = item?.label;
    void label;
  }}>
    <Suggestion.Input />
    <Suggestion.Clear />
    <Suggestion.Toggle />
    <Suggestion.List>
      <Suggestion.Option value="oslo">Oslo</Suggestion.Option>
      <Suggestion.Empty>No matches</Suggestion.Empty>
    </Suggestion.List>
  </Suggestion>
);
const multipleSuggestion = <Suggestion multiple selected={[]} onSelectedChange={items => {
  const values: string[] = items.map(item => item.value);
  void values;
}} />;
void singleSuggestion;
void multipleSuggestion;

// data-color is compile-checked: the published d.ts embeds @norwegianredcross/design-tokens'
// ColorDefinitions augmentation, so real scopes pass and dead scopes fail.
// The expect-error directive inverts the check — if 'accent' ever compiles
// again (augmentation lost), the unused directive itself becomes the error.
// (NB: a comment line must not BEGIN with the directive name — TypeScript
// treats any leading "@ts-expect-error" comment as a real directive.)
const realScope: ButtonProps = { 'data-color': 'primary-color-red' };
// @ts-expect-error -- 'accent' is not an RK theme scope
const deadScope: ButtonProps = { 'data-color': 'accent' };
void realScope;
void deadScope;

type Fixture = {
  alert: AlertProps;
  donor: DonorProps;
  date: DatePickerProps;
  suggestion: SuggestionProps;
  header: ComponentProps<typeof Header>;
  footer: ComponentProps<typeof Footer>;
  badge: ComponentProps<typeof Badge>;
  badgePosition: ComponentProps<typeof BadgePosition>;
  graphic: ComponentProps<typeof GraphicElement>;
  suggestionComponent: ComponentProps<typeof Suggestion>;
  datePicker: ComponentProps<typeof DatePicker>;
  donorComponent: ComponentProps<typeof Donor>;
};

export function App(props: Fixture) {
  return (
    <main>
      <Alert {...props.alert} />
      <Button {...button} />
      <Tag {...tag} />
    </main>
  );
}
`,
  );
  typecheckPublishedTypes(appDir, ['bundler', 'NodeNext']);

  // The package supports ESM only, so CommonJS resolution failures are outside its contract.
  console.log('Kjører attw mot tarballen …');
  // Use the JSON report because attw can exit with an error even for ignored problems.
  const allowedAttwProblem = (p) => p.resolutionKind === 'node10' || p.resolutionKind === 'node16-cjs';
  // Redirect the report to a file because execSync can truncate stdout on failure.
  const attwReport = path.join(tmp, 'attw.json');
  execSync(
    `npx attw ${JSON.stringify(tarball)} --entrypoints . --format json > ${JSON.stringify(attwReport)} || true`,
    { cwd: appDir, stdio: ['ignore', 'ignore', 'inherit'], shell: '/bin/bash' },
  );
  const attwJson = fs.readFileSync(attwReport, 'utf8');
  if (!attwJson.trim().startsWith('{')) {
    console.error(attwJson);
    fail('attw kunne ikke analysere tarballen.');
  }
  const attwProblems = (JSON.parse(attwJson).analysis?.problems ?? []).filter((p) => !allowedAttwProblem(p));
  if (attwProblems.length > 0) {
    console.error(JSON.stringify(attwProblems, null, 2));
    fail('attw rapporterer problemer med de publiserte typene.');
  }
  console.log('✅ attw: ingen problemer i ESM-oppløsningene.');

  const deprecations = checkDeprecatedExports(appDir, '@norwegianredcross/designsystem');
  if (deprecations.errors.length || deprecations.missing.length || deprecations.unexpected.length) {
    console.error(JSON.stringify(deprecations, null, 2));
    fail('De publiserte typene markerer ikke riktige API-er som deprecated.');
  }
  console.log('✅ Deprecated API-er er markert i de publiserte typene.');

  // The ESM-only package must reject require() from CommonJS consumers.
  const installedPkg = JSON.parse(
    fs.readFileSync(path.join(appDir, 'node_modules/@norwegianredcross/designsystem/package.json'), 'utf8'),
  );
  if (installedPkg.main || installedPkg.exports?.['.']?.require) {
    fail('Pakken averterer fortsatt en CJS-inngang (main/exports.require) — kontrakten er ESM-only.');
  }
  let requireRejected = false;
  try {
    // A .cjs file exercises Node's require condition.
    fs.writeFileSync(path.join(appDir, 'require-test.cjs'), "require('@norwegianredcross/designsystem');\n");
    execSync('node require-test.cjs', { cwd: appDir, stdio: 'pipe' });
  } catch {
    requireRejected = true;
  }
  if (!requireRejected) {
    fail("require('@norwegianredcross/designsystem') lyktes — ESM-only-kontrakten håndheves ikke.");
  }
  console.log('✅ ESM-only: ingen CJS-inngang averteres, og require() feiler eksplisitt.');

  const assetsDir = path.join(appDir, 'dist/assets');
  const cssBundle = fs
    .readdirSync(assetsDir)
    .filter((f) => f.endsWith('.css'))
    .map((f) => fs.readFileSync(path.join(assetsDir, f), 'utf8'))
    .join('\n');
  if (!cssBundle.includes('--ds-color-')) fail('Tokens (--ds-color-*) mangler i konsumentens CSS-bundle.');
  if (!cssBundle.includes('.ds-button')) fail('Digdir base-CSS (.ds-button) mangler i konsumentens CSS-bundle.');
  if (!cssBundle.includes('--rk-graphic-element-color')) {
    fail('Komponentstilene fra rk-designsystem.css mangler i konsumentens CSS-bundle.');
  }
  if (!cssBundle.includes('.ds-paragraph.ds-paragraph[data-weight')) {
    fail('Paragraph sine data-weight-regler mangler i konsumentens CSS-bundle.');
  }
  if (!cssBundle.includes('.rk-header__') || /\._header_/.test(cssBundle)) {
    fail('Header skal ha stabile klasser (rk-header__*) i konsumentens CSS-bundle, ikke hashede.');
  }
  // The consumer bundler must copy the font files and rewrite the @font-face URLs.
  const fontAssets = fs.readdirSync(assetsDir).filter((f) => f.endsWith('.woff2'));
  if (fontAssets.length < 2) fail(`Forventet to woff2-filer i konsumentens build, fant ${fontAssets.length}.`);
  if (!cssBundle.includes('@font-face') || !fontAssets.every((f) => cssBundle.includes(f))) {
    fail('@font-face i konsumentens CSS-bundle peker ikke på de kopierte fontfilene.');
  }
  if (cssBundle.includes('fonts.googleapis.com')) fail('Konsumentens CSS-bundle ber fortsatt om fonten fra Google.');
  if (!cssBundle.includes('.rk-carousel__slide') || /\._(carouselContainer|slideInner|dotGroup)_/.test(cssBundle)) {
    fail('Carousel skal ha stabile klasser (rk-carousel__*) i konsumentens CSS-bundle, ikke hashede.');
  }
  if (!/--rk-styles:\s*1/.test(cssBundle)) fail('--rk-styles mangler i konsumentens CSS-bundle; komponentene vil advare feilaktig.');
  if (!cssBundle.includes('.rk-footer__') || /\._(footer|dpMain|contactSection)_/.test(cssBundle)) {
    fail('Footer skal ha stabile klasser (rk-footer__*) i konsumentens CSS-bundle, ikke hashede.');
  }
  if (!cssBundle.includes('--dsc-tag-border-radius:var(--ds-border-radius-default)') && !cssBundle.includes('--dsc-tag-border-radius: var(--ds-border-radius-default)')) {
    fail('Tag sin radius-overstyring mangler i konsumentens CSS-bundle.');
  }
  if (!cssBundle.includes('.rk-date-input__input-wrapper') || /\._(inputWrapper|suffixButton)_/.test(cssBundle)) {
    fail('DateInput skal ha stabile klasser (rk-date-input__*) i konsumentens CSS-bundle, ikke hashede.');
  }
  if (!cssBundle.includes('.rk-date-picker__day') || /\._(calendarContainer|dateCell|otherMonth)_/.test(cssBundle)) {
    fail('DatePicker skal ha stabile klasser (rk-date-picker__*) i konsumentens CSS-bundle, ikke hashede.');
  }
  if (!cssBundle.includes('.rk-donor__') || /\._(donor|vippsButton|amountSection)_/.test(cssBundle)) {
    fail('Donor skal ha stabile klasser (rk-donor__*) i konsumentens CSS-bundle, ikke hashede.');
  }
  if (!/\.ds-alert\s*>\s*\.ds-heading:first-child/.test(cssBundle)) {
    fail('Alert sin tittelavstand mangler i konsumentens CSS-bundle.');
  }
  console.log('✅ CSS-bundle inneholder tokens, Digdir base, komponentstiler og pakkens egne fontfiler.');

  await verifyRenderedStyles(appDir, 'React 19');

  // A fresh React 17 install must fail with ERESOLVE. In an existing tree npm can
  // silently downgrade dependencies and mark the tree invalid.
  const freshDir = path.join(tmp, 'fresh-react17');
  fs.mkdirSync(freshDir);
  fs.writeFileSync(
    path.join(freshDir, 'package.json'),
    JSON.stringify({
      name: 'rk-smoke-react17',
      private: true,
      dependencies: {
        react: '17.0.2',
        'react-dom': '17.0.2',
        '@norwegianredcross/designsystem': `file:${tarball}`,
      },
    }),
  );
  let incompatibleRejected = false;
  try {
    execSync('npm install --dry-run --loglevel=error', { cwd: freshDir, stdio: 'pipe' });
  } catch {
    incompatibleRejected = true;
  }
  if (!incompatibleRejected) {
    fail('npm godtok react@17 uten konflikt — peer-kontrakten fanger ikke inkompatible verter.');
  }
  console.log('✅ Inkompatibel React (17) avvises av peer-kontrakten.');

  // The oldest supported React version must build and render without React 19 types.
  console.log('React 18.3-konsument …');
  const app18Dir = path.join(tmp, 'app-react18');
  fs.mkdirSync(path.join(app18Dir, 'src'), { recursive: true });
  for (const f of ['index.html', 'vite.config.js', 'src/main.jsx', 'src/typecheck.tsx']) {
    fs.copyFileSync(path.join(appDir, f), path.join(app18Dir, f));
  }
  fs.writeFileSync(
    path.join(app18Dir, 'package.json'),
    JSON.stringify({ name: 'rk-smoke-app-react18', private: true, type: 'module', overrides: consumerOverrides }, null, 2),
  );
  const deps18 = [
    JSON.stringify(tarball),
    'react@18.3.1',
    'react-dom@18.3.1',
    '@types/react@18',
    '@types/react-dom@18',
    JSON.stringify(`@digdir/designsystemet-react@${smokeDigdir ?? dev['@digdir/designsystemet-react']}`),
    JSON.stringify(`@digdir/designsystemet-css@${smokeDigdir ?? dev['@digdir/designsystemet-css']}`),
    ...(smokeCombobox ? [JSON.stringify(`@u-elements/u-combobox@${smokeCombobox}`)] : []),
    `vite@${dev.vite}`,
    `@vitejs/plugin-react@${dev['@vitejs/plugin-react']}`,
    `typescript@${dev.typescript}`,
  ].join(' ');
  run(`npm install --no-audit --no-fund --loglevel=error ${deps18}`, app18Dir);
  verifySuggestionDependencies(app18Dir);
  run('npx vite build --logLevel error', app18Dir);
  // The React 19 fixture covers NodeNext. Only the React types differ for this check.
  typecheckPublishedTypes(app18Dir, ['bundler']);
  await verifyRenderedStyles(app18Dir, 'React 18.3');

  // A consumer importing only Button must not bundle Donor or Carousel.
  console.log('Tree-shaking-sjekk (Button-only-app) …');
  // The package preserves modules, so the markers can appear in different files.
  const libDistDir = path.join(appDir, 'node_modules/@norwegianredcross/designsystem/dist');
  const libFiles = [];
  (function walkLib(dir) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walkLib(full);
      else if (entry.name.endsWith('.js')) libFiles.push(full);
    }
  })(libDistDir);
  const libBundle = libFiles.map((f) => fs.readFileSync(f, 'utf8')).join('\n');
  // A marker's absence from the app means nothing unless it exists in the library.
  if (!/vipps/i.test(libBundle) || !libBundle.includes('embla')) {
    fail('Markørene (vipps/embla) finnes ikke lenger i biblioteksbundlen — oppdater tree-shaking-sjekken.');
  }
  // Nesting the fixture lets Node resolve the same dependencies as the consumer app.
  const shakeDir = path.join(appDir, 'shake');
  fs.mkdirSync(path.join(shakeDir, 'src'), { recursive: true });
  fs.writeFileSync(
    path.join(shakeDir, 'index.html'),
    `<!doctype html><html lang="no"><head><meta charset="utf-8"><title>Shake</title></head>
<body><div id="root"></div><script type="module" src="/src/main.jsx"></script></body></html>`,
  );
  fs.writeFileSync(
    path.join(shakeDir, 'src/main.jsx'),
    `import { createRoot } from 'react-dom/client';
import { Button } from '@norwegianredcross/designsystem';

createRoot(document.getElementById('root')).render(<Button>Knapp</Button>);
`,
  );
  fs.writeFileSync(
    path.join(shakeDir, 'vite.config.js'),
    `import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
export default defineConfig({ base: './', plugins: [react()] });
`,
  );
  run('npx vite build --logLevel error', shakeDir);
  const shakeJs = fs
    .readdirSync(path.join(shakeDir, 'dist/assets'))
    .filter((f) => f.endsWith('.js'))
    .map((f) => fs.readFileSync(path.join(shakeDir, 'dist/assets', f), 'utf8'))
    .join('\n');
  if (/vipps/i.test(shakeJs)) {
    fail('Button-only-bundlen inneholder Donor-kode (vipps) — tree-shaking er brutt.');
  }
  if (shakeJs.includes('embla')) {
    fail('Button-only-bundlen inneholder Carousel/embla-kode — tree-shaking er brutt.');
  }
  // Allow normal growth in React DOM and Button while catching imports of the entire library.
  const SHAKE_BUDGET = 550_000;
  if (shakeJs.length > SHAKE_BUDGET) {
    fail(`Button-only-bundlen er ${shakeJs.length} bytes (budsjett ${SHAKE_BUDGET}) — tree-shaking er trolig brutt.`);
  }
  console.log(`✅ Tree-shaking OK: Button-only-bundle ${shakeJs.length} bytes, uten Donor/Carousel-markører.`);

  await verifyNextHeader(tarball, path.join(tmp, 'next-header'), dev);
  await verifyNextFooter(tarball, path.join(tmp, 'next-footer'), dev);

  console.log('✅ Pakke-røyktest bestått.');
} finally {
  fs.rmSync(tmp, { recursive: true, force: true });
}
