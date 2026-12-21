// Compiles the TSX examples in the llms component files against the published types, so an example an agent
// copies has the imports and props it needs.
import fs from 'node:fs';
import path from 'node:path';
import ts from 'typescript';

// A snippet that ends in elements side by side (after any declarations they need) does not compile as a file:
// those elements go in a component, and line comments between them become JSX comments. Used by the generator,
// so the file shows what the test compiles.
export function asComponent(body) {
  const sf = ts.createSourceFile('x.tsx', body, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const imports = sf.statements.filter(
    (st) => ts.isImportDeclaration(st) || (ts.isExpressionStatement(st) && ts.isStringLiteral(st.expression))
  );
  const end = imports.length ? imports.at(-1).end : 0;
  const head = body.slice(0, end);
  const lines = body.slice(end).split('\n');
  let at = lines.findIndex((l) => /^</.test(l));
  while (at > 0 && /^\s*\/\//.test(lines[at - 1])) at--;
  if (at < 0 || /^\s*(export |function |const \w+ = \(|return)/m.test(lines.slice(at).join('\n'))) return body;
  const jsx = lines
    .slice(at)
    .join('\n')
    .trimEnd()
    .replace(/^(\s*)\/\/(.*)$/gm, (_, sp, c) => `${sp}{/*${c.replace(/\*\//g, '')} */}`)
    .split('\n')
    .map((l) => (l.trim() ? `      ${l}` : ''))
    .join('\n');
  const before = lines.slice(0, at).join('\n').trim();
  const parts = [head.trim(), before, `export function Example() {\n  return (\n    <>\n${jsx}\n    </>\n  );\n}`];
  return parts.filter(Boolean).join('\n\n') + '\n';
}

// Compound members (<Fieldset.Legend>) cannot cross a Server Component boundary: use the flat export
// (FieldsetLegend) where the package has one, and add it to the package import.
export function flattenCompounds(code, pkgName, exported) {
  const used = new Set();
  let out = code.replace(/(<\/?)([A-Z]\w*)\.([A-Z]\w*)(?=[\s>/])/g, (m, open, parent, member) => {
    const flat = parent + member;
    if (!exported.has(flat)) return m;
    used.add(flat);
    return open + flat;
  });
  if (!used.size) return code;
  const importRe = new RegExp(`import \\{([^}]*)\\} from '${pkgName.replace(/[/@]/g, (c) => `\\${c}`)}';`);
  const names = (out.match(importRe)?.[1] ?? '').split(',').map((n) => n.trim()).filter(Boolean);
  const all = [...new Set([...names, ...used])];
  const still = (n) => names.includes(n) && new RegExp(`\\b${n}\\b`).test(out.replace(importRe, ''));
  const list = all.filter((n) => used.has(n) || still(n)).sort();
  const line = `import { ${list.join(', ')} } from '${pkgName}';`;
  return importRe.test(out) ? out.replace(importRe, line) : `${line}\n${out}`;
}

// What makes an example a client module in Next.js: a hook call (also with type arguments), an event handler
// prop, or a compound member that is still there.
export function needsClient(code) {
  const sf = ts.createSourceFile('x.tsx', code, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  let found = false;
  const visit = (node) => {
    if (found) return;
    if (ts.isCallExpression(node) && ts.isIdentifier(node.expression) && /^use[A-Z]/.test(node.expression.text)) found = true;
    else if (ts.isJsxAttribute(node) && /^on[A-Z]/.test(node.name.getText(sf))) found = true;
    else if ((ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) && ts.isPropertyAccessExpression(node.tagName)) found = true;
    else ts.forEachChild(node, visit);
  };
  visit(sf);
  return found;
}

// Each tsx fence as a module, as the file shows it; a fence without imports gets the file's import block.
export function tsxModules(dir) {
  const out = [];
  for (const f of fs.readdirSync(dir).filter((f) => f.endsWith('.md'))) {
    const md = fs.readFileSync(path.join(dir, f), 'utf8');
    const fences = [...md.matchAll(/^```tsx\n([\s\S]*?)^```/gm)].map((m) => m[1]);
    const importBlock =
      fences.find((b) => /^import /m.test(b) && !/</.test(b.replace(/^import .*$/gm, ''))) ?? '';
    fences.forEach((body, i) => {
      if (body === importBlock) return;
      out.push({ name: `${f}#${i}`, src: /^import /m.test(body) ? body : importBlock + body });
    });
  }
  return out;
}

export function compileTsx(modules, pkgName, typesFile) {
  const files = new Map(modules.map((m, i) => [path.resolve(`__llms_example_${i}${m.ext ?? '.tsx'}`), m]));
  const options = {
    jsx: ts.JsxEmit.ReactJSX,
    strict: true,
    noEmit: true,
    skipLibCheck: false,
    module: ts.ModuleKind.ESNext,
    moduleResolution: ts.ModuleResolutionKind.Bundler,
    target: ts.ScriptTarget.ES2022,
    lib: ['lib.es2022.d.ts', 'lib.dom.d.ts'],
    paths: { [pkgName]: [path.resolve(typesFile)] },
    types: ['react'],
  };
  const host = ts.createCompilerHost(options);
  const read = host.readFile;
  host.readFile = (f) => files.get(path.resolve(f))?.src ?? read(f);
  const exists = host.fileExists;
  host.fileExists = (f) => files.has(path.resolve(f)) || exists(f);
  const getSf = host.getSourceFile;
  host.getSourceFile = (f, lang) =>
    files.has(path.resolve(f))
      ? ts.createSourceFile(f, files.get(path.resolve(f)).src, lang, true, f.endsWith('.d.ts') ? ts.ScriptKind.TS : ts.ScriptKind.TSX)
      : getSf(f, lang);
  const program = ts.createProgram([...files.keys()], options, host);
  const errors = [];
  for (const d of ts.getPreEmitDiagnostics(program)) {
    const m = d.file && files.get(path.resolve(d.file.fileName));
    if (!m) continue;
    const { line } = d.file.getLineAndCharacterOfPosition(d.start ?? 0);
    errors.push(
      `${m.name} line ${line + 1}: TS${d.code} ${ts.flattenDiagnosticMessageText(d.messageText, ' ')}`
    );
  }
  return errors;
}

// The `ts` blocks (prop types, hook APIs): declarations a reader copies, so they must compile too.
export function typeModules(dir) {
  const out = [];
  for (const f of fs.readdirSync(dir).filter((f) => f.endsWith('.md'))) {
    const md = fs.readFileSync(path.join(dir, f), 'utf8');
    [...md.matchAll(/^```ts\n([\s\S]*?)^```/gm)].forEach((m, i) =>
      out.push({ name: `${f}#ts${i}`, src: `${m[1]}\nexport {};\n`, ext: '.d.ts' })
    );
  }
  return out;
}
