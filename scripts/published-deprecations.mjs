// Deprecated exports and members (Dialog.Trigger) with their @deprecated text, read with the TypeScript compiler
// from the published types entry, following re-exports, so it works for one bundled .d.ts or one file per module.
import ts from 'typescript';

// Resolved as a bundler would, so the Digdir and design-tokens types (Size, Color) are found, and with a modern lib:
// without Iterable, React's ReactNode resolves to any.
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

// {@link url text} and {@link url | text} become Markdown links.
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
    // Members of a compound component (Dialog.Trigger) carry their own @deprecated.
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

// Doc comment and experimental status of each export. An export is experimental when it is tagged @experimental
// or declared as one of Digdir's EXPERIMENTAL_ components under a plain name (Suggestion).
export function publishedDocs(typesFile) {
  const program = ts.createProgram([typesFile], OPTIONS);
  const checker = program.getTypeChecker();
  const entry = checker.getSymbolAtLocation(program.getSourceFile(typesFile));
  const result = new Map();
  for (const exported of checker.getExportsOfModule(entry)) {
    const symbol = exported.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(exported) : exported;
    // A comment or tag on the export itself (export { /** @experimental */ Base as Preview }) wins over the target's.
    const comment = (s) => ts.displayPartsToString(s.getDocumentationComment(checker)).replace(/\s+/g, ' ').trim();
    // On an alias the comment sits on the export statement: /** @experimental */ export { Base as Preview }.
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

// Own props of a component export, from the published types: for exports react-docgen gives no record for, such as
// Digdir re-exports (CardBlock) and compound members (FieldCounter). Props from React's and the DOM's own types are
// left out, as react-docgen leaves them out (scripts/llms-props.mjs).
export function publishedProps(typesFile, names) {
  const program = ts.createProgram([typesFile], OPTIONS);
  const checker = program.getTypeChecker();
  const entry = checker.getSymbolAtLocation(program.getSourceFile(typesFile));
  const result = new Map();
  const exports = new Map(checker.getExportsOfModule(entry).map((e) => [e.name, e]));
  // A compound member (Suggestion.List) is read from its export's type.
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
    // A namespace of components (Chip, List) has no props of its own; its members are listed separately.
    if (!signatures.length) {
      result.set(name, null);
      continue;
    }
    // Every overload, and every member of a union of props: a prop is required only when all of them require it.
    // An overload without props counts as a variant with none, so it makes no prop required.
    const variants = signatures.flatMap((sig) => {
      const param = sig.getParameters()[0];
      if (!param) return [{ getProperties: () => [], getProperty: () => undefined }];
      const type = checker.getTypeOfSymbolAtLocation(param, decl);
      return type.isUnion() ? type.types : [type];
    });
    const byName = new Map();
    // Variants are counted by position: two overloads can share one type object.
    for (const [index, variant] of variants.entries()) {
      for (const p of variant.getProperties()) {
        // Attributes Digdir adds to every HTML element (popovertarget) are not the component's own.
        const own = (p.declarations ?? []).some(
          (d) => !/node_modules\/(@types\/react|typescript)\//.test(d.getSourceFile().fileName) && !/Attributes$/.test(d.parent?.name?.text ?? ''),
        );
        if (!own || p.name === 'ref' || p.name === 'key') continue;
        const entry = byName.get(p.name) ?? { symbol: p, types: new Set(), requiredIn: new Set(), typeIn: new Map() };
        // Without undefined, which only says the prop is optional; aliases such as ReactNode stay as they are named.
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
    // A prop typed only `undefined` or `never` is one the component does not take (Badge without children).
    const taken = [...byName].filter(([, { types }]) => [...types].some((t) => t !== 'never'));
    // The type of each variant once; a member two variants share (null) once, unless the type has nesting.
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
        // Declared only by Digdir: its description may be written for another component (Input's role on Textfield).
        fromDigdir: (p.declarations ?? []).every((d) => /node_modules\/@digdir\//.test(d.getSourceFile().fileName)),
      };
    });
    // Props that some variants require and others do not (Spinner: aria-label or aria-hidden). When every variant
    // requires one of them, the smallest such set is "one of these is required"; a prop the set does not need,
    // such as Textfield's multiline, is left out of it.
    let oneOf = taken.filter(([, { requiredIn }]) => requiredIn.size && requiredIn.size < variants.length);
    const covers = (set) => variants.every((_, i) => set.some(([, { requiredIn }]) => requiredIn.has(i)));
    if (covers(oneOf)) {
      for (const prop of [...oneOf]) if (covers(oneOf.filter((p) => p !== prop))) oneOf = oneOf.filter((p) => p !== prop);
      // With the value a variant needs when it is narrower than the prop's type (Avatar's aria-hidden={true}).
      const needed = ([name, { types, requiredIn, typeIn }]) => {
        const type = joined(new Set([...requiredIn].map((i) => typeIn.get(i))));
        if (type === joined(types)) return name;
        const values = [...new Set(type.split(' | ').map((t) => t.replace(/^"(true|false|\d+)"$/, '$1')))];
        return values.length === 1 ? `${name}={${values[0]}}` : `${name}: ${type}`;
      };
      if (oneOf.length > 1) props.oneOf = oneOf.map(needed);
    }
    // Variants that differ in what they take (Suggestion's multiple and defaultSelected): some props go together.
    const typeOf = (v, name) => {
      const p = v.getProperty(name);
      return p && checker.typeToString(checker.getTypeOfSymbolAtLocation(p, decl));
    };
    if (variants.length > 1 && taken.some(([name]) => variants.some((v) => typeOf(v, name) !== typeOf(variants[0], name)))) {
      props.variants = variants.length;
    }
    // An empty list: the component takes only the attributes of its HTML element.
    result.set(name, props);
  }
  return result;
}

// Compound members of each export (Field → Description, Counter …), from the published types.
export function compoundMembers(typesFile) {
  const program = ts.createProgram([typesFile], OPTIONS);
  const checker = program.getTypeChecker();
  const entry = checker.getSymbolAtLocation(program.getSourceFile(typesFile));
  const result = new Map();
  for (const exported of checker.getExportsOfModule(entry)) {
    const symbol = exported.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(exported) : exported;
    const decl = symbol.valueDeclaration;
    if (!decl || !/^[A-Z]/.test(exported.name)) continue;
    // Members that are components (callable, QRCode too), and theirs one level down (Modal.Tab, Group.Button); not
    // constants such as VERSION.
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
