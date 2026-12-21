import fs from 'node:fs';
import path from 'node:path';
import { glob } from 'glob';
import { withCustomConfig } from 'react-docgen-typescript';

// Use the repository tsconfig so Color resolves to the theme's actual scales.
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
    // Hooks have a separate API section.
    .filter((c) => exported.has(c.displayName) && !/^use[A-Z]/.test(c.displayName))
    .map((component) => {
      // List deprecated data-color aliases separately so examples only recommend supported values.
      const source = fs.readFileSync(component.filePath, 'utf8');
      const legacyMap = source.match(/const LEGACY_COLORS = \{([^}]+)\}/)?.[1] ?? '';
      if (/export type \w+LegacyColor\b/.test(source) && !legacyMap) {
        throw new Error(`${component.filePath}: a LegacyColor type needs a LEGACY_COLORS map with the scope to use instead`);
      }
      const legacyColors = [...legacyMap.matchAll(/(\w+): '([\w-]+)'/g)].map(([, value, use]) => ({ value, use }));

      const props = Object.values(component.props).map((prop) => {
        // Docgen represents literal unions as enums.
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

  // Docgen can return multiple records for a component declared in several folders.
  // Prefer the most complete props list, then a description.
  const byName = new Map();
  for (const c of parsed) {
    const prev = byName.get(c.componentName);
    if (!prev || c.props.length > prev.props.length || (c.props.length === prev.props.length && c.description && !prev.description)) {
      byName.set(c.componentName, c);
    }
  }
  return byName;
}
