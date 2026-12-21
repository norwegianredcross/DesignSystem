import fs from 'node:fs';
import path from 'node:path';
import { glob } from 'glob';
import { withCustomConfig } from 'react-docgen-typescript';

// Props, descriptions and deprecated data-color values of every component exported from src/index.ts, read
// from the source with react-docgen-typescript and the repo's tsconfig (so Color resolves to the real scales).
export function readComponentProps(root = process.cwd()) {
  const entry = fs.readFileSync(path.join(root, 'src/index.ts'), 'utf8');
  const exported = new Set(
    [...entry.matchAll(/export\s*{\s*([^}]+)\s*}/g)].flatMap((m) =>
      m[1]
        .split(',')
        .map((s) => s.trim().split(/\s+as\s+/).pop().trim())
        .filter((s) => s && !s.startsWith('type ')),
    ),
  );

  const parser = withCustomConfig(path.join(root, 'tsconfig.app.json'), {
    savePropValueAsString: true,
    shouldExtractLiteralValuesFromEnum: true,
    shouldRemoveUndefinedFromOptional: true,
    propFilter: (prop) => !prop.parent || !prop.parent.fileName.includes('node_modules'),
  });
  const parsed = parser
    .parse(glob.sync(`${path.join(root, 'src/components')}/*/index.tsx`))
    // Hooks have their API in the component file, not a props table.
    .filter((c) => exported.has(c.displayName) && !/^use[A-Z]/.test(c.displayName))
    .map((component) => {
      // Deprecated data-color aliases (`const LEGACY_COLORS = { primary: 'primary-color-red' }`) are left out of
      // the allowed values and listed in deprecatedValues, so the llms files don't offer them.
      const source = fs.readFileSync(component.filePath, 'utf8');
      const legacyMap = source.match(/const LEGACY_COLORS = \{([^}]+)\}/)?.[1] ?? '';
      if (/export type \w+LegacyColor\b/.test(source) && !legacyMap) {
        throw new Error(`${component.filePath}: a LegacyColor type needs a LEGACY_COLORS map with the scope to use instead`);
      }
      const legacyColors = [...legacyMap.matchAll(/(\w+): '([\w-]+)'/g)].map(([, value, use]) => ({ value, use }));

      const props = Object.values(component.props).map((prop) => {
        // docgen reports literal unions as "enum" with the members in type.value.
        const isLiteralUnion = prop.type.name === 'enum' && Array.isArray(prop.type.value);
        const values = isLiteralUnion ? prop.type.value.map((v) => String(v.value).replace(/"/g, "'")) : null;
        const deprecatedValues =
          prop.name === 'data-color' && values ? legacyColors.filter((v) => values.includes(`'${v.value}'`)) : [];
        const type = values
          ? values.filter((v) => !deprecatedValues.some((d) => `'${d.value}'` === v)).join(' | ')
          : prop.type.name.replace(/"/g, "'");
        return {
          name: prop.name,
          type,
          ...(deprecatedValues.length && { deprecatedValues }),
          description: prop.description,
          defaultValue: prop.defaultValue?.value ?? null,
          required: prop.required,
        };
      });
      return { componentName: component.displayName, description: component.description, props };
    });

  // docgen gives one record per file that declares a component (Fieldset is in four folders): keep the one with
  // the most props, then the one with a description.
  const byName = new Map();
  for (const c of parsed) {
    const prev = byName.get(c.componentName);
    if (!prev || c.props.length > prev.props.length || (c.props.length === prev.props.length && c.description && !prev.description)) {
      byName.set(c.componentName, c);
    }
  }
  return byName;
}
