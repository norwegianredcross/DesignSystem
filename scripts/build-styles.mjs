// Keep all @import rules before @font-face and other rules. Turbopack rejects late imports.
// The component stylesheet exists only after Vite builds it.
import fs from 'node:fs';
import path from 'node:path';

const SOURCE = 'src/styles.css';
const FONTS_SOURCE = 'src/fonts.css';
const COMPONENT_CSS = 'dist/rk-designsystem.css';
const OUTPUT = 'dist/styles.css';
const FONT_SOURCE_DIR = 'public/fonts';
const FONT_OUTPUT_DIR = 'dist/fonts';

if (!fs.existsSync(COMPONENT_CSS)) {
  console.error(`❌ ${COMPONENT_CSS} finnes ikke — kjør vite-bygget først (npm run build).`);
  process.exit(1);
}

const base = fs.readFileSync(SOURCE, 'utf8').trimEnd();
const fonts = fs.readFileSync(FONTS_SOURCE, 'utf8').trimEnd();
if (/^@font-face/m.test(base)) {
  console.error(`❌ ${SOURCE} inneholder @font-face — de hører hjemme i ${FONTS_SOURCE} (etter alle @import).`);
  process.exit(1);
}

// Missing files cause browsers to use a fallback font without a build error.
const fontFiles = [...fonts.matchAll(/url\('\.\/fonts\/([^']+)'\)/g)].map((m) => m[1]);
if (fontFiles.length === 0) {
  console.error(`❌ Fant ingen ./fonts/-referanser i ${FONTS_SOURCE} — build-styles må oppdateres.`);
  process.exit(1);
}
fs.mkdirSync(FONT_OUTPUT_DIR, { recursive: true });
// OFL condition 2 requires the font license to ship with the fonts.
fs.copyFileSync(path.join(FONT_SOURCE_DIR, 'LICENSE.txt'), path.join(FONT_OUTPUT_DIR, 'LICENSE.txt'));
for (const file of fontFiles) {
  const from = path.join(FONT_SOURCE_DIR, file);
  if (!fs.existsSync(from)) {
    console.error(`❌ ${FONTS_SOURCE} refererer til ${from}, som ikke finnes.`);
    process.exit(1);
  }
  fs.copyFileSync(from, path.join(FONT_OUTPUT_DIR, file));
}

const output = `${base}

/* Komponentstiler bygget fra biblioteket (må ligge etter base og tema) */
@import './rk-designsystem.css';

${fonts}

/* Røde Kors bruker Source Sans 3 — temaet og den medfølgende fonten må også
   brukes på body, siden Digdir-komponentene arver font fra siden (font-family:
   inherit) uten selv å style body. Uten disse to reglene ender konsumenter
   med nettleserens standardfont selv om fonten er lastet. */
:root {
  --ds-font-family: 'Source Sans 3', sans-serif;
}

body {
  font-family: var(--ds-font-family);
}
`;

fs.writeFileSync(OUTPUT, output, 'utf8');

// With noUncheckedSideEffectImports, TypeScript needs a module declaration
// even for a stylesheet that exports nothing.
fs.writeFileSync(
  'dist/styles.d.ts',
  `// Type declaration for the side-effect import \`import '@norwegianredcross/designsystem/styles'\`.
// The stylesheet exports nothing; this file only lets TypeScript resolve it.
export {};
`,
  'utf8',
);
console.log(`✅ Skrev ${OUTPUT} og kopierte ${fontFiles.length} fontfil(er) til ${FONT_OUTPUT_DIR}.`);
