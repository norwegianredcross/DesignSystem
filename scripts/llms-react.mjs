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
    // A render with its own state or helpers is shown whole, so the example still compiles in the reader's head.
    if (!ret?.expression || body.statements.length > 1) return { whole: f.getText(sf) };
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
  if (render?.whole) return dedent(render.whole);
  if (render?.jsx) {
    let jsx = render.jsx.replace(
      new RegExp(`\\{\\s*\\.\\.\\.${render.param ?? 'args'}\\s*\\}`, 'g'),
      props(args).trim()
    );
    if (render.param) {
      jsx = jsx.replace(new RegExp(`\\{\\s*${render.param}\\.(\\w+)\\s*\\}`, 'g'), (m, k) =>
        typeof args[k] === 'string' ? args[k] : m
      );
    }
    return dedent(jsx).replace(/ +\n/g, '\n');
  }
  const children = typeof args.children === 'string' ? args.children : '';
  return children
    ? `<${component}${props(args)}>${children}</${component}>`
    : `<${component}${props(args)} />`;
}
