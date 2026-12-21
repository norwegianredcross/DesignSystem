// A React example for a component file without one, written from the story's own source: its docs source when it
// has one, otherwise its render function (or the component itself) with the story's args filled in.
import ts from 'typescript';

const attr = (name, v) => {
  if (typeof v === 'function' || v === undefined || v === null || name === 'children') return '';
  if (v === true) return ` ${name}`;
  if (typeof v === 'string') return ` ${name}=${JSON.stringify(v)}`;
  if (typeof v === 'number' || typeof v === 'boolean') return ` ${name}={${v}}`;
  if (typeof v === 'object' && !v.$$typeof) return ` ${name}={${JSON.stringify(v)}}`;
  return '';
};
const props = (args) =>
  Object.entries(args ?? {})
    .map(([k, v]) => attr(k, v))
    .join('');

function objectOf(sf, name) {
  let found;
  const visit = (n) => {
    if (ts.isVariableDeclaration(n) && n.name.getText(sf) === name && n.initializer) {
      let init = n.initializer;
      while (
        ts.isSatisfiesExpression?.(init) ||
        ts.isAsExpression(init) ||
        ts.isParenthesizedExpression(init)
      )
        init = init.expression;
      if (ts.isObjectLiteralExpression(init)) found = init;
    }
    if (!found) ts.forEachChild(n, visit);
  };
  visit(sf);
  return found;
}
const prop = (obj, key, sf) => obj?.properties.find((p) => p.name?.getText(sf) === key);

function renderJsx(fn, sf) {
  if (!fn) return null;
  let f = ts.isPropertyAssignment(fn) ? fn.initializer : fn;
  if (!ts.isArrowFunction(f) && !ts.isFunctionExpression(f) && !ts.isMethodDeclaration(f))
    return null;
  let body = f.body;
  if (ts.isBlock(body)) {
    const ret = body.statements.filter(ts.isReturnStatement).at(-1);
    if (!ret?.expression || body.statements.length > 1) {
      // Shown whole only when it does not read the story's args, which the reader does not have.
      const param = f.parameters[0]?.name.getText(sf);
      return param && new RegExp(`\\b${param}\\b`).test(body.getText(sf))
        ? {}
        : { whole: f.getText(sf) };
    }
    body = ret.expression;
  }
  while (ts.isParenthesizedExpression(body)) body = body.expression;
  const param = f.parameters[0]?.name.getText(sf);
  return { jsx: body.getText(sf), param };
}

function dedent(s) {
  const lines = s.split('\n');
  const indent = Math.min(
    ...lines
      .slice(1)
      .filter((l) => l.trim())
      .map((l) => l.match(/^ */)[0].length)
  );
  return [
    lines[0],
    ...lines.slice(1).map((l) => l.slice(Number.isFinite(indent) ? indent : 0)),
  ].join('\n');
}

export function reactExample({ source, file, storyName, story, component }) {
  const docs = story.parameters?.docs?.source?.code;
  if (docs) return docs.trim();
  const sf = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const metaName = source.match(/export default (\w+)/)?.[1];
  const meta = metaName ? objectOf(sf, metaName) : null;
  const own = objectOf(sf, storyName);
  const render = renderJsx(prop(own, 'render', sf) ?? prop(meta, 'render', sf), sf);
  const args = story.args ?? {};
  if (render && !render.whole && !render.jsx) return null;
  if (render?.whole) return dedent(render.whole);
  // Children that are elements cannot be written from the args: no example rather than one without them.
  if (args.children !== undefined && typeof args.children !== 'string') return null;
  if (render?.jsx) {
    const spread = `\\{\\s*\\.\\.\\.${render.param ?? 'args'}\\s*\\}`;
    // A self-closing element that spreads the args gets their text children back.
    let jsx = render.jsx.replace(
      new RegExp(`<([\\w.]+)([^<>]*?)${spread}([^<>]*?)\\s*/>`, 'g'),
      (m, tag, before, after) =>
        typeof args.children === 'string'
          ? `<${tag}${before}${props(args).trim()}${after}>${args.children}</${tag}>`
          : m
    );
    jsx = jsx.replace(new RegExp(spread, 'g'), props(args).trim());
    if (render.param) {
      const ref = `${render.param}(?:\\.(\\w+)|\\[['"]([\\w-]+)['"]\\])`;
      // name={args.x} becomes the attribute with its value; {args.x} as a child becomes the text.
      jsx = jsx
        .replace(new RegExp(`\\s([\\w-]+)=\\{\\s*${ref}\\s*\\}`, 'g'), (m, name, a, b) =>
          attr(name, args[a ?? b])
        )
        .replace(new RegExp(`\\{\\s*${ref}\\s*\\}`, 'g'), (m, a, b) =>
          typeof args[a ?? b] === 'string' ? args[a ?? b] : m
        );
      // Anything else that reads the story's args cannot be written out: no example rather than a broken one.
      if (new RegExp(`\\b${render.param}\\b`).test(jsx)) return null;
    }
    return dedent(jsx).replace(/ +\n/g, '\n');
  }
  const children = typeof args.children === 'string' ? args.children : '';
  return children
    ? `<${component}${props(args)}>${children}</${component}>`
    : `<${component}${props(args)} />`;
}

// A working example for a hook (usePagination): the first story whose render calls it, written as a component with
// the story's args filled in.
export function hookExample({ source, file, hook, argsOf }) {
  const sf = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  let found = null;
  const visit = (n) => {
    if (found) return;
    if (ts.isVariableDeclaration(n) && n.initializer && /^[A-Z]/.test(n.name.getText(sf))) {
      let init = n.initializer;
      while (ts.isSatisfiesExpression?.(init) || ts.isAsExpression(init)) init = init.expression;
      const render = ts.isObjectLiteralExpression(init) && prop(init, 'render', sf);
      const fn = render && ts.isPropertyAssignment(render) ? render.initializer : null;
      if (
        fn &&
        (ts.isArrowFunction(fn) || ts.isFunctionExpression(fn)) &&
        fn.body.getText(sf).includes(`${hook}(`)
      ) {
        found = { name: n.name.getText(sf), fn };
      }
    }
    ts.forEachChild(n, visit);
  };
  visit(sf);
  if (!found) return null;
  const { fn } = found;
  const args = argsOf(found.name) ?? {};
  const param = fn.parameters[0]?.name.getText(sf);
  let body = fn.body.getText(sf);
  if (!ts.isBlock(fn.body)) body = `{\n  return ${body};\n}`;
  if (param) {
    body = body
      .replace(new RegExp(`\\{\\s*\\.\\.\\.${param}\\s*\\}`, 'g'), props(args).trim())
      .replace(
        new RegExp(`${param}(?:\\.(\\w+)|\\[['"]([\\w-]+)['"]\\])`, 'g'),
        (m, a, b) => JSON.stringify(args[a ?? b]) ?? 'undefined'
      );
    if (new RegExp(`\\b${param}\\b`).test(body)) return null;
  }
  return `export function ${hook.replace(/^use/, '')}Example() ${dedent(body)}`;
}
