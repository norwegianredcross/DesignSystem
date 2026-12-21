// Bundling drops the color augmentation import. NodeNext cannot resolve its deep path,
// so embed the installed token definitions to preserve data-color checks.
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const SOURCE = path.join(ROOT, 'node_modules/@norwegianredcross/design-tokens/design-tokens-build/types.d.ts');
const TARGET = path.join(ROOT, 'dist/index.d.ts');
const MARKER = '// --- Embedded from @norwegianredcross/design-tokens/design-tokens-build/types.d.ts ---';

const source = fs.readFileSync(SOURCE, 'utf8');
// The bundled declarations already include the import from the token file.
const match = source.match(/declare module '@digdir\/designsystemet-types' \{[\s\S]*?\n\}/);
if (!match) {
  console.error('❌ Fant ikke declare module-blokken i @norwegianredcross/design-tokens/design-tokens-build/types.d.ts');
  process.exit(1);
}

let target = fs.readFileSync(TARGET, 'utf8');
if (target.includes(MARKER)) {
  target = target.slice(0, target.indexOf(MARKER)).trimEnd() + '\n';
}
fs.writeFileSync(TARGET, `${target}\n${MARKER}\n${match[0]}\n`);
console.log('✅ ColorDefinitions-augmenteringen er embeddet i dist/index.d.ts.');
