// Deprecation checks must follow re-exports whether declarations are bundled or split by module.
import ts from 'typescript';

// Bundler resolution finds the Digdir and token types. ReactNode resolves to any without Iterable.
const OPTIONS = {
  noEmit: true,
  skipLibCheck: true,
  strictNullChecks: true,
  target: ts.ScriptTarget.ES2022,
  lib: ['lib.es2022.d.ts', 'lib.dom.d.ts'],
  module: ts.ModuleKind.ESNext,
  moduleResolution: ts.ModuleResolutionKind.Bundler,
  jsx: ts.JsxEmit.ReactJSX,
};

const text = (tag) =>
  ts
    .displayPartsToString(tag.text ?? [])
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/\{@link\s+(\S+)\s*(?:\|\s*)?([^}]*)\}/g, (_, url, label) => `[${label.trim() || url}](${url})`);
const deprecatedText = (symbol, checker) => {
  const tag = symbol.getJsDocTags(checker).find((t) => t.name === 'deprecated');
  return tag ? text(tag) || 'Deprecated.' : undefined;
};

export function publishedDeprecations(typesFile) {
  const program = ts.createProgram([typesFile], OPTIONS);
  const checker = program.getTypeChecker();
  const entry = checker.getSymbolAtLocation(program.getSourceFile(typesFile));
  const result = new Map();
  for (const exported of checker.getExportsOfModule(entry)) {
    const symbol = exported.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(exported) : exported;
    const own = deprecatedText(exported, checker) ?? deprecatedText(symbol, checker);
    if (own) result.set(exported.name, own);
    // Compound members can carry their own deprecation notices.
    if (!(symbol.flags & ts.SymbolFlags.Value)) continue;
    const decl = symbol.valueDeclaration;
    if (!decl) continue;
    for (const member of checker.getTypeOfSymbolAtLocation(symbol, decl).getProperties()) {
      const memberText = deprecatedText(member, checker);
      if (memberText && /^[A-Z]/.test(member.name)) result.set(`${exported.name}.${member.name}`, memberText);
    }
  }
  return result;
}

// A plain export name can hide an experimental Digdir component.
export function publishedDocs(typesFile) {
  const program = ts.createProgram([typesFile], OPTIONS);
  const checker = program.getTypeChecker();
  const entry = checker.getSymbolAtLocation(program.getSourceFile(typesFile));
  const result = new Map();
  for (const exported of checker.getExportsOfModule(entry)) {
    const symbol = exported.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(exported) : exported;
    // Export prose takes precedence. Either the export or its target can mark the API experimental.
    const comment = (s) => ts.displayPartsToString(s.getDocumentationComment(checker)).replace(/\s+/g, ' ').trim();
    // An alias can carry its documentation on the export statement.
    const statement = exported.declarations?.find(ts.isExportSpecifier)?.parent?.parent;
    const statementDoc = (ts.getTextOfJSDocComment(statement?.jsDoc?.at(-1)?.comment) ?? '').replace(/\s+/g, ' ').trim();
    const doc = statementDoc || comment(exported) || comment(symbol);
    const tags = [
      ...(statement ? ts.getJSDocTags(statement).map((t) => t.tagName.text) : []),
      ...exported.getJsDocTags(checker).map((t) => t.name),
      ...symbol.getJsDocTags(checker).map((t) => t.name),
    ];
    const declared = symbol.valueDeclaration?.type?.getText() ?? '';
    const experimental = tags.includes('experimental') || /\bEXPERIMENTAL_/.test(declared);
    result.set(exported.name, { doc, experimental });
  }
  return result;
}

// Published types cover re-exports and compound members that react-docgen can miss.
// Exclude native React and DOM props to match the source tables.
export function publishedProps(typesFile, names) {
  const program = ts.createProgram([typesFile], OPTIONS);
  const checker = program.getTypeChecker();
  const entry = checker.getSymbolAtLocation(program.getSourceFile(typesFile));
  const result = new Map();
  const exports = new Map(checker.getExportsOfModule(entry).map((e) => [e.name, e]));
  for (const name of names) {
    const [root, ...path] = name.split('.');
    const exported = exports.get(root);
    if (!exported) continue;
    const symbol = exported.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(exported) : exported;
    const decl = symbol.valueDeclaration;
    if (!decl) continue;
    let type = checker.getTypeOfSymbolAtLocation(symbol, decl);
    for (const member of path) {
      const p = type.getProperty(member);
      type = p ? checker.getTypeOfSymbolAtLocation(p, decl) : null;
      if (!type) break;
    }
    if (!type) continue;
    const signatures = type.getCallSignatures();
    // Component namespaces have props only on their members.
    if (!signatures.length) {
      result.set(name, null);
      continue;
    }
    // A prop is required only if every variant requires it, including overloads with no props.
    const variants = signatures.flatMap((sig) => {
      const param = sig.getParameters()[0];
      if (!param) return [{ getProperties: () => [], getProperty: () => undefined }];
      const type = checker.getTypeOfSymbolAtLocation(param, decl);
      return type.isUnion() ? type.types : [type];
    });
    const byName = new Map();
    // Two overloads can share a type object, so count them by position.
    for (const [index, variant] of variants.entries()) {
      for (const p of variant.getProperties()) {
        // Exclude global attributes such as popovertarget from component props tables.
        const own = (p.declarations ?? []).some(
          (d) => !/node_modules\/(@types\/react|typescript)\//.test(d.getSourceFile().fileName) && !/Attributes$/.test(d.parent?.name?.text ?? ''),
        );
        if (!own || p.name === 'ref' || p.name === 'key') continue;
        const entry = byName.get(p.name) ?? { symbol: p, types: new Set(), requiredIn: new Set(), typeIn: new Map() };
        // Optionality is recorded separately, so undefined adds no information here.
        const text = checker
          .typeToString(checker.getTypeOfSymbolAtLocation(p, decl), undefined, ts.TypeFormatFlags.NoTruncation)
          .split(' | ')
          .filter((t) => t !== 'undefined')
          .join(' | ');
        if (text) entry.types.add(text);
        entry.typeIn.set(index, text);
        if (!(p.flags & ts.SymbolFlags.Optional)) entry.requiredIn.add(index);
        byName.set(p.name, entry);
      }
    }
    // A type of only undefined or never means the component rejects the prop.
    const taken = [...byName].filter(([, { types }]) => [...types].some((t) => t !== 'never'));
    // Splitting a nested union on every pipe would change its meaning.
    const joined = (types) => {
      const all = [...types].join(' | ');
      return /[<({[]/.test(all) ? all : [...new Set(all.split(' | '))].join(' | ');
    };
    const props = taken.map(([name, { symbol: p, types, requiredIn }]) => {
      const deprecated = deprecatedText(p, checker);
      const doc = ts.displayPartsToString(p.getDocumentationComment(checker)).replace(/\s+/g, ' ').trim();
      const defaultText = ts.displayPartsToString(p.getJsDocTags(checker).find((t) => t.name === 'default')?.text ?? []).trim();
      return {
        name,
        type: joined(types),
        required: requiredIn.size === variants.length,
        defaultValue: defaultText && defaultText !== 'undefined' ? defaultText : null,
        description: deprecated ? `@deprecated ${deprecated} ${doc}`.trim() : doc,
        // Descriptions inherited from Digdir can refer to another component.
        fromDigdir: (p.declarations ?? []).every((d) => /node_modules\/@digdir\//.test(d.getSourceFile().fileName)),
      };
    });
    // Report a choice only if every variant requires at least one of the listed props.
    // Omit redundant props so the list shows only the alternatives that matter.
    let oneOf = taken.filter(([, { requiredIn }]) => requiredIn.size && requiredIn.size < variants.length);
    const covers = (set) => variants.every((_, i) => set.some(([, { requiredIn }]) => requiredIn.has(i)));
    if (covers(oneOf)) {
      for (const prop of [...oneOf]) if (covers(oneOf.filter((p) => p !== prop))) oneOf = oneOf.filter((p) => p !== prop);
      // A variant can require a specific value, such as aria-hidden={true} on Avatar.
      const needed = ([name, { types, requiredIn, typeIn }]) => {
        const type = joined(new Set([...requiredIn].map((i) => typeIn.get(i))));
        if (type === joined(types)) return name;
        const values = [...new Set(type.split(' | ').map((t) => t.replace(/^"(true|false|\d+)"$/, '$1')))];
        return values.length === 1 ? `${name}={${values[0]}}` : `${name}: ${type}`;
      };
      if (oneOf.length > 1) props.oneOf = oneOf.map(needed);
    }
    // Differences between variants can restrict which props work together.
    const typeOf = (v, name) => {
      const p = v.getProperty(name);
      return p && checker.typeToString(checker.getTypeOfSymbolAtLocation(p, decl));
    };
    if (variants.length > 1 && taken.some(([name]) => variants.some((v) => typeOf(v, name) !== typeOf(variants[0], name)))) {
      props.variants = variants.length;
    }
    // An empty list means the component takes only native attributes.
    result.set(name, props);
  }
  return result;
}

export function compoundMembers(typesFile) {
  const program = ts.createProgram([typesFile], OPTIONS);
  const checker = program.getTypeChecker();
  const entry = checker.getSymbolAtLocation(program.getSourceFile(typesFile));
  const result = new Map();
  for (const exported of checker.getExportsOfModule(entry)) {
    const symbol = exported.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(exported) : exported;
    const decl = symbol.valueDeclaration;
    if (!decl || !/^[A-Z]/.test(exported.name)) continue;
    // Compound members can be nested one level deeper. Exclude static constants.
    const collect = (type, prefix, depth) =>
      type
        .getProperties()
        .filter((p) => /^[A-Z]/.test(p.name))
        .flatMap((p) => {
          const memberType = checker.getTypeOfSymbolAtLocation(p, decl);
          const own = memberType.getCallSignatures().length ? [prefix + p.name] : [];
          return depth ? [...own, ...collect(memberType, `${prefix}${p.name}.`, depth - 1)] : own;
        });
    const members = collect(checker.getTypeOfSymbolAtLocation(symbol, decl), '', 1);
    if (members.length) result.set(exported.name, members);
  }
  return result;
}
