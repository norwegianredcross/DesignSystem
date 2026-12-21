// Compiles the TSX examples in the llms component files against the published types, so an example an agent
// copies has the imports and props it needs.
import fs from 'node:fs';
import path from 'node:path';
import ts from 'typescript';

// Each tsx fence as a module: a fence without imports gets the file's import block; a fence that is only JSX is
// wrapped in a fragment, since a snippet may show a few elements side by side.
export function tsxModules(dir) {
  const out = [];
  for (const f of fs.readdirSync(dir).filter((f) => f.endsWith('.md'))) {
    const md = fs.readFileSync(path.join(dir, f), 'utf8');
    const fences = [...md.matchAll(/^```tsx\n([\s\S]*?)^```/gm)].map((m) => m[1]);
    const importBlock =
      fences.find((b) => /^import /m.test(b) && !/</.test(b.replace(/^import .*$/gm, ''))) ?? '';
    fences.forEach((body, i) => {
      if (body === importBlock) return;
      let src = /^import /m.test(body) ? body : importBlock + body;
      const sf = ts.createSourceFile('x.tsx', src, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
      const imports = sf.statements.filter(
        (st) =>
          ts.isImportDeclaration(st) ||
          (ts.isExpressionStatement(st) && ts.isStringLiteral(st.expression))
      );
      const end = imports.length ? imports.at(-1).end : 0;
      const head = src.slice(0, end);
      const rest = src.slice(end);
      // Snippets end in elements side by side, after any declarations they need: those elements go in a
      // fragment, and line comments between them become JSX comments.
      const lines = rest.split('\n');
      let at = lines.findIndex((l) => /^</.test(l));
      while (at > 0 && /^\s*\/\//.test(lines[at - 1])) at--;
      if (
        at >= 0 &&
        !/^\s*(export |function |const \w+ = \(|return)/m.test(lines.slice(at).join('\n'))
      ) {
        const jsx = lines
          .slice(at)
          .join('\n')
          .replace(/^(\s*)\/\/(.*)$/gm, (_, sp, c) => `${sp}{/*${c.replace(/\*\//g, '')} */}`);
        src = `${head}\n${lines.slice(0, at).join('\n')}\nexport const Example = () => (<>\n${jsx}\n</>);\n`;
      }
      out.push({ name: `${f}#${i}`, src });
    });
  }
  return out;
}

export function compileTsx(modules, pkgName, typesFile) {
  const files = new Map(modules.map((m, i) => [path.resolve(`__llms_example_${i}.tsx`), m]));
  const options = {
    jsx: ts.JsxEmit.ReactJSX,
    strict: true,
    noEmit: true,
    skipLibCheck: true,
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
      ? ts.createSourceFile(f, files.get(path.resolve(f)).src, lang, true, ts.ScriptKind.TSX)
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

// The `ts` blocks under "Types used in the props": declarations a reader copies, so they must compile too.
export function typeModules(dir) {
  const out = [];
  for (const f of fs.readdirSync(dir).filter((f) => f.endsWith('.md'))) {
    const md = fs.readFileSync(path.join(dir, f), 'utf8');
    const section = md.split(/^## Types used in the props$/m)[1];
    const block = section?.match(/^```ts\n([\s\S]*?)^```/m)?.[1];
    if (block) out.push({ name: `${f}#types`, src: `${block}\nexport {};\n` });
  }
  return out;
}
