// Deprecated exports and members (Dialog.Trigger) with their @deprecated text, read with the TypeScript compiler
// from the published types entry, following re-exports, so it works for one bundled .d.ts or one file per module.
import ts from 'typescript';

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
  const program = ts.createProgram([typesFile], { noEmit: true, skipLibCheck: true });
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
  const program = ts.createProgram([typesFile], { noEmit: true, skipLibCheck: true });
  const checker = program.getTypeChecker();
  const entry = checker.getSymbolAtLocation(program.getSourceFile(typesFile));
  const result = new Map();
  for (const exported of checker.getExportsOfModule(entry)) {
    const symbol = exported.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(exported) : exported;
    const doc = ts.displayPartsToString(symbol.getDocumentationComment(checker)).replace(/\s+/g, ' ').trim();
    const tags = symbol.getJsDocTags(checker).map((t) => t.name);
    const declared = symbol.valueDeclaration?.type?.getText() ?? '';
    const experimental = tags.includes('experimental') || /\bEXPERIMENTAL_/.test(declared);
    result.set(exported.name, { doc, experimental });
  }
  return result;
}

// Own props of a component export, from the published types: for exports react-docgen gives no record for, such as
// Digdir re-exports (CardBlock) and compound members (FieldCounter). Props from React's and the DOM's own types are
// left out, as they are in metadata.json.
export function publishedProps(typesFile, names) {
  // Resolved as a bundler would, so the Digdir and design-tokens types (Size, Color) are found.
  const program = ts.createProgram([typesFile], {
    noEmit: true,
    skipLibCheck: true,
    module: ts.ModuleKind.ESNext,
    moduleResolution: ts.ModuleResolutionKind.Bundler,
    jsx: ts.JsxEmit.ReactJSX,
  });
  const checker = program.getTypeChecker();
  const entry = checker.getSymbolAtLocation(program.getSourceFile(typesFile));
  const result = new Map();
  for (const exported of checker.getExportsOfModule(entry)) {
    if (!names.includes(exported.name)) continue;
    const symbol = exported.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(exported) : exported;
    const decl = symbol.valueDeclaration;
    if (!decl) continue;
    const [signature] = checker.getTypeOfSymbolAtLocation(symbol, decl).getCallSignatures();
    const param = signature?.getParameters()[0];
    // A namespace of components (Chip, List) has no props of its own; its members are listed separately.
    if (!signature) result.set(exported.name, null);
    if (!param) continue;
    const props = checker
      .getTypeOfSymbolAtLocation(param, decl)
      .getProperties()
      // Attributes Digdir adds to every HTML element (popovertarget) are not the component's own.
      .filter((p) =>
        (p.declarations ?? []).some(
          (d) => !/node_modules\/(@types\/react|typescript)\//.test(d.getSourceFile().fileName) && !/Attributes$/.test(d.parent?.name?.text ?? ''),
        ),
      )
      .filter((p) => p.name !== 'ref' && p.name !== 'key')
      .map((p) => {
        const type = checker.typeToString(checker.getTypeOfSymbolAtLocation(p, decl), undefined, ts.TypeFormatFlags.NoTruncation);
        const deprecated = deprecatedText(p, checker);
        const doc = ts.displayPartsToString(p.getDocumentationComment(checker)).replace(/\s+/g, ' ').trim();
        const defaultTag = p.getJsDocTags(checker).find((t) => t.name === 'default');
        return {
          name: p.name,
          type: type.replace(/ \| undefined$/, ''),
          required: !(p.flags & ts.SymbolFlags.Optional),
          defaultValue: defaultTag && ts.displayPartsToString(defaultTag.text ?? []).trim() !== 'undefined' ? ts.displayPartsToString(defaultTag.text ?? []).trim() : null,
          description: deprecated ? `@deprecated ${deprecated} ${doc}`.trim() : doc,
        };
      });
    // An empty list: the component takes only the attributes of its HTML element.
    result.set(exported.name, props);
  }
  return result;
}

// Compound members of each export (Field → Description, Counter …), from the published types.
export function compoundMembers(typesFile) {
  const program = ts.createProgram([typesFile], { noEmit: true, skipLibCheck: true });
  const checker = program.getTypeChecker();
  const entry = checker.getSymbolAtLocation(program.getSourceFile(typesFile));
  const result = new Map();
  for (const exported of checker.getExportsOfModule(entry)) {
    const symbol = exported.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(exported) : exported;
    const decl = symbol.valueDeclaration;
    if (!decl || !/^[A-Z]/.test(exported.name)) continue;
    const members = checker
      .getTypeOfSymbolAtLocation(symbol, decl)
      .getProperties()
      .map((p) => p.name)
      .filter((n) => /^[A-Z]/.test(n));
    if (members.length) result.set(exported.name, members);
  }
  return result;
}
