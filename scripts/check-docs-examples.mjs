// Type-checks every ```tsx block in the .mdx under src and in AI_DESIGN_SYSTEM_GUIDE.md against src/index.ts, so a
// copied example compiles.
// An example imports what it uses. Loose JSX is wrapped in a component on the same lines, so an error's line
// number is the line in the .mdx.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const OUT = 'node_modules/.tmp/docs-examples';

export function toModule(code) {
  const lines = code.replace(/\n$/, '').split('\n').map((l) => (/^\s*(\/\/\s*)?\.\.\.\s*$/.test(l) ? '' : l));
  const first = lines.findIndex((l) => l.startsWith('<'));
  if (first === -1) return `${lines.join('\n')}\nexport {};\n`;
  let last = lines.length - 1;
  while (!lines[last].trim()) last--;
  lines[first] = `export const Example = () => (<>${lines[first]}`;
  lines[last] = `${lines[last]}</>);`;
  return `${lines.join('\n')}\n`;
}

export function blocks(mdx) {
  const text = mdx.replace(/\r\n?/g, '\n');
  const found = [...text.matchAll(/^( *)```tsx[ \t]*\n([\s\S]*?)^ *```[ \t]*$/gm)].map((m) => ({
    code: m[2].replace(new RegExp(`^ {0,${m[1].length}}`, 'gm'), ''),
    line: text.slice(0, m.index).split('\n').length + 1,
  }));
  // A tsx fence the pattern misses would otherwise go unchecked.
  const opened = text.match(/^ *```tsx\b/gm)?.length ?? 0;
  if (opened !== found.length) throw new Error(`${opened} tsx fences but ${found.length} closed blocks`);
  return found;
}

export const exampleFiles = () =>
  fs
    .readdirSync('src', { recursive: true })
    .filter((f) => f.endsWith('.mdx'))
    .map((f) => path.join('src', f))
    .concat('AI_DESIGN_SYSTEM_GUIDE.md');

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  fs.rmSync(OUT, { recursive: true, force: true });
  fs.mkdirSync(path.join(OUT, 'stubs'), { recursive: true });
  // The examples import the stylesheet and set up Next.js, which is not installed here.
  fs.writeFileSync(path.join(OUT, 'stubs/styles.ts'), 'export {};\n');
  fs.writeFileSync(
    path.join(OUT, 'stubs/next.d.ts'),
    "declare module 'next/app' {\n  export type AppProps = { Component: React.ComponentType<object>; pageProps: object };\n}\n",
  );
  const origin = new Map();
  for (const mdxPath of exampleFiles()) {
    blocks(fs.readFileSync(mdxPath, 'utf8')).forEach(({ code, line }, i) => {
      const name = `${mdxPath.replace(/[/\\]/g, '_').replace(/\.mdx?$/, '')}-${i + 1}.tsx`;
      fs.writeFileSync(path.join(OUT, name), toModule(code));
      origin.set(name, { mdxPath, line });
    });
  }
  const root = path.resolve('.');
  // tsc stops type-checking when any file has a syntax error, so files with one are left out of a second run.
  const tsc = (files) => {
    fs.writeFileSync(
      path.join(OUT, 'tsconfig.json'),
      JSON.stringify({
        extends: path.join(root, 'tsconfig.app.json'),
        compilerOptions: {
          noUnusedLocals: false,
          noUnusedParameters: false,
          tsBuildInfoFile: null,
          paths: {
            '@norwegianredcross/designsystem': [path.join(root, 'src/index.ts')],
            '@norwegianredcross/designsystem/styles': [path.join(root, OUT, 'stubs/styles.ts')],
          },
        },
        include: [...files, path.join(root, 'src/vite-env.d.ts'), path.join(root, OUT, 'stubs/next.d.ts')],
      }),
    );
    try {
      execFileSync('npx', ['tsc', '-p', path.join(OUT, 'tsconfig.json'), '--pretty', 'false'], { encoding: 'utf8' });
      return '';
    } catch (e) {
      return e.stdout || e.message || 'tsc failed without output';
    }
  };
  let output = tsc([...origin.keys()]);
  const broken = new Set([...output.matchAll(/docs-examples\/([^(]+)\(\d+,\d+\): error TS1\d{3}/g)].map((m) => m[1]));
  if (broken.size) {
    const rest = [...origin.keys()].filter((f) => !broken.has(f));
    const syntax = output.split('\n').filter((l) => [...broken].some((f) => l.includes(`docs-examples/${f}(`)));
    output = [...syntax, tsc(rest)].join('\n');
  }
  const errors = output
    .split('\n')
    .filter((l) => l.trim())
    .map((l) =>
      l.replace(/^.*docs-examples\/([^(]+)\((\d+),\d+\)/, (all, f, n) => {
        const o = origin.get(f);
        return o ? `${o.mdxPath}:${o.line + Number(n) - 1}` : all;
      }),
    );
  if (errors.length) {
    for (const l of errors) console.error(`✖ ${l}`);
    console.error(`\nThe tsx examples do not type-check (generated in ${OUT}).`);
    process.exit(1);
  }
  console.log(`✅ ${origin.size} tsx examples in the .mdx and the AI guide type-check`);
}
