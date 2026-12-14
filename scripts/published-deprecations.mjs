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

// Doc comment and experimental status of each export. An export is experimental when it is tagged @experimental,
// its comment starts with "Experimental", or it is declared as one of Digdir's EXPERIMENTAL_ components under a
// plain name (Suggestion).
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
    const experimental = tags.includes('experimental') || /^experimental\b/i.test(doc) || /\bEXPERIMENTAL_/.test(declared);
    result.set(exported.name, { doc, experimental });
  }
  return result;
}
