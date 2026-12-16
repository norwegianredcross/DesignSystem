import fs from 'fs';
import path from 'path';
import { pathToFileURL } from 'url';

const ROOT_DIR = process.cwd();
const METADATA_FILE = path.join(ROOT_DIR, 'metadata.json');
const GUIDE_FILE = path.join(ROOT_DIR, 'AI_DESIGN_SYSTEM_GUIDE.md');
const THEME_FILE = path.join(ROOT_DIR, 'node_modules/@norwegianredcross/design-tokens/design-tokens-build/theme.css');

// Component categories mapping
const COMPONENT_CATEGORIES = {
  // Form Components
  Form: ['Button', 'Input', 'Textfield', 'Textarea', 'Select', 'Checkbox', 'Radio', 'Switch', 'DateInput', 'DatePicker'],
  // Layout Components
  Layout: ['Card', 'Divider', 'Fieldset', 'Field'],
  // Navigation Components
  Navigation: ['Breadcrumbs', 'Tabs', 'Pagination'],
  // Feedback Components
  Feedback: ['Alert', 'ErrorSummary', 'Tooltip', 'Popover', 'Dialog'],
  // Display Components
  Display: ['Avatar', 'Badge', 'Tag', 'Chip', 'SkeletonLoader', 'Spinner'],
  // Data Display Components
  DataDisplay: ['Table', 'List'],
  // Other Components
  Other: ['Link', 'Heading', 'Paragraph', 'Label', 'Details', 'Dropdown', 'Search', 'Suggestion', 'ToggleGroup', 'SkipLink', 'ValidationMessage'],
  // Custom Components (RK-specific — HeroSection/ArticleLayout were removed
  // from the library and must not be advertised to AI agents)
  Custom: ['Carousel', 'Header', 'Footer', 'Donor', 'GraphicElement'],
};

// Helper function to format prop type
function formatPropType(type) {
  if (!type) return 'any';
  
  // Clean up common type patterns
  let formatted = type
    .replace(/"/g, "'")
    .replace(/\|/g, ' | ')
    .replace(/\s+/g, ' ')
    .trim();
  
  // Handle enum types
  if (formatted.includes('enum')) {
    return formatted.replace(/enum\s*/, '');
  }
  
  // Handle union types with quotes
  if (formatted.includes("'")) {
    return formatted;
  }
  
  // Handle function types
  if (formatted.includes('=>')) {
    return formatted;
  }
  
  // Handle React types
  if (formatted.includes('ReactNode') || formatted.includes('ReactElement')) {
    return 'ReactNode';
  }
  
  return formatted;
}

// Renders ONE prop as a line inside the JSX example. Every emitted line must
// be VALID JSX an agent can copy verbatim: the old format produced attributes
// like `data-color?="accent" | "neutral"` (invalid `?`, invalid union value,
// dead scope names) which downstream AI agents copied into real code.
// Strategy: give the attribute a real example value; put optionality, the
// full type and the default in a trailing `//` comment (line comments between
// JSX attributes are valid). Props with no sensible literal become pure
// comment lines instead of fake attributes.
// Up to the first full stop outside `inline code`.
function firstSentence(text) {
  let inCode = false;
  for (let i = 0; i < text.length; i++) {
    if (text[i] === '`') inCode = !inCode;
    else if (text[i] === '.' && !inCode && (i === text.length - 1 || text[i + 1] === ' ')) return text.slice(0, i);
  }
  return text;
}

function formatPropLine(rawProp) {
  // docgen writes a missing default as the text "undefined".
  const prop = rawProp.defaultValue === 'undefined' ? { ...rawProp, defaultValue: null } : rawProp;
  const type = formatPropType(prop.type);
  // Deprecated props get no usage example, so agents don't copy them into new code.
  const deprecated = /@deprecated\b(.*?)(?=\n\s*@\w|$)/s.exec(prop.description ?? '');
  if (deprecated) {
    const reason = firstSentence(deprecated[1].replace(/\s+/g, ' ').trim());
    return `  // ${prop.name} — deprecated, ikke bruk${reason ? `: ${reason}` : ''}`;
  }
  const optional = prop.required ? 'PÅKREVD' : 'valgfri';
  // Defaults can be multi-line object literals — collapsed and truncated so
  // they can never break out of the single-line comment.
  let defaultNote = '';
  if (prop.defaultValue !== null && prop.defaultValue !== undefined) {
    let d = String(prop.defaultValue).replace(/\s+/g, ' ').trim();
    if (d.length > 40) d = `${d.slice(0, 37)}…`;
    defaultNote = `, default ${d}`;
  }
  const deprecatedValues = prop.deprecatedValues?.length
    ? ` (deprecated, ikke bruk: ${prop.deprecatedValues.map((v) => `'${v.value}' (bruk '${v.use}')`).join(', ')})`
    : '';
  const note = `// ${optional}${defaultNote}: ${type}${deprecatedValues}`;

  const value = examplePropValue(prop, type);
  if (value === null) {
    // No honest literal exists (ReactNode, objects, arrays, complex types) —
    // document the prop as a comment instead of inventing invalid JSX.
    return `  // ${prop.name} — ${optional}${defaultNote}: ${type}`;
  }
  return `  ${prop.name}=${value} ${note}`;
}

// Picks a real, valid example value for a prop, or null if none exists.
function examplePropValue(prop, type) {
  const def = prop.defaultValue;

  // Functions FIRST: a callback signature can itself contain string literals
  // (e.g. `(f: 'one-time' | 'monthly') => void`) and must not be mistaken
  // for a literal union.
  if (type.includes('=>')) {
    if (def && String(def).includes('=>')) return `{${String(def).replace(/\s+/g, ' ').trim()}}`;
    return `{(${callbackParams(type)}) => ${/=> void\b/.test(type) ? '{}' : 'null'}}`;
  }

  // Literal unions ('a' | 'b' | …): use the default if it is one of the
  // members, otherwise the first member.
  const literals = [...type.matchAll(/'([^']*)'/g)].map((m) => m[1]);
  if (literals.length > 0) {
    const pick = def && literals.includes(String(def).replace(/['"]/g, '')) ? String(def).replace(/['"]/g, '') : literals[0];
    return `"${pick}"`;
  }
  const numbers = /^\d+( \| \d+)*$/.test(type) ? type.split(' | ') : [];
  // A heading level of 2 adds no extra h1 to the page.
  const fallback = prop.name === 'level' && numbers.includes('2') ? '2' : numbers[0];
  if (numbers.length > 0) return `{${numbers.includes(String(def)) ? def : fallback}}`;
  // An array of objects with string fields, such as Carousel's images.
  const objects = /^\{((?: \w+: string;)+) \}\[\]$/.exec(type);
  if (objects) {
    const fields = [...objects[1].matchAll(/(\w+): string;/g)].map((m) => `${m[1]}: '…'`);
    return `{[{ ${fields.join(', ')} }]}`;
  }
  if (type === 'boolean') return `{${def === 'true' ? 'true' : 'false'}}`;
  if (type === 'number') return `{${def !== null && def !== undefined && !isNaN(Number(def)) ? Number(def) : 0}}`;
  if (type === 'string') {
    if (def !== null && def !== undefined) return `"${String(def).replace(/^['"]|['"]$/g, '')}"`;
    return '"…"';
  }
  return null;
}

// The parameter names of the first callback in a type, split at the top level so that
// generics such as ChangeEvent<HTMLInputElement, Element> stay inside their parameter.
function callbackParams(type) {
  const start = type.search(/\((?!\()/);
  const names = [];
  let depth = 0;
  let current = '';
  for (const ch of type.slice(start + 1)) {
    if ('(<{['.includes(ch)) depth++;
    if (')>}]'.includes(ch)) {
      if (depth === 0) break;
      depth--;
    }
    if (ch === ',' && depth === 0) {
      names.push(current);
      current = '';
    } else current += ch;
  }
  names.push(current);
  return names
    .map((p) => p.split(':')[0].replace('?', '').trim())
    .filter(Boolean)
    .join(', ');
}

// Props that cannot go in the same example as another prop the example sets. They stay as
// comments that say when to use them.
const EXCLUSIVE_PROPS = {
  'aria-labelledby': { with: 'aria-label', note: 'i stedet for aria-label' },
  value: { with: 'defaultValue', note: 'kontrollert, i stedet for defaultValue' },
  open: [
    { with: 'defaultOpen', note: 'kontrollert, i stedet for defaultOpen' },
    // Popover and Dropdown have no defaultOpen, and open={false} keeps them shut.
    { with: 'onOpen', note: 'kontrollert, sammen med state i onOpen og onClose' },
  ],
  // Without a "with", the prop is always a comment: a placeholder value would teach the wrong thing.
  command: { note: 'for eksempel "show-modal", sammen med commandfor' },
  commandfor: { note: 'id-en til elementet command styrer' },
  commandFor: { note: 'samme som commandfor' },
  // Avatar takes aria-label or data-tooltip.
  'data-tooltip': { with: 'aria-label', note: 'i stedet for aria-label' },
  // GraphicElement is named only when it is not hidden.
  'aria-label': { with: 'aria-hidden', note: 'sammen med aria-hidden={false}' },
  mirrored: { with: 'variant', note: 'bare med variant="isometric" og shape="heart"' },
};

// metadata.json leaves out props declared in Digdir's types, so it does not know these need children.
// The text components are here too, so that a copied example is not an empty heading or button.
const CHILDREN_FROM_DIGDIR = [
  'BreadcrumbsLink',
  'ErrorSummaryLink',
  'Button',
  'DropdownButton',
  'DropdownHeading',
  'ErrorSummaryHeading',
  'Heading',
  'Label',
  'PaginationButton',
  'Paragraph',
];
// Nor that these links need a destination.
const LINK_HREF = { Link: '/om-oss', BreadcrumbsLink: '/om-oss', ErrorSummaryLink: '#e-post' };
// Nor that a popover opens from a Button that names its id.
const POPOVER_TRIGGER = {
  Popover: { id: 'mer-info', label: 'Vis mer', imports: ['Button'], children: 'Innhold' },
  Dropdown: {
    id: 'handlinger',
    label: 'Handlinger',
    imports: ['Button', 'DropdownList', 'DropdownItem', 'DropdownButton'],
    children: '<DropdownList>\n    <DropdownItem>\n      <DropdownButton>Valg</DropdownButton>\n    </DropdownItem>\n  </DropdownList>',
  },
};

// Special notes for specific components
function getComponentNotes(componentName) {
  const notes = {
    'Heading': `**Important:** The \`level\` prop is **required** and determines the semantic HTML heading level (\`<h1>\` through \`<h6>\`). Use \`data-size\` to control visual appearance independently of semantic level.`,
    'Card': `Use \`<CardBlock>\` for content sections inside \`<Card>\`.`,
    'Breadcrumbs': `Use \`<BreadcrumbsList>\`, \`<BreadcrumbsItem>\`, and \`<BreadcrumbsLink>\` for structure.`,
    'List': `Use \`<List.Unordered>\` or \`<List.Ordered>\` with \`<List.Item>\` for items.`,
    'Details': `Use \`<Details.Summary>\` and \`<Details.Content>\` for accordion structure.`,
    'Chip': `Use \`<Chip.Button>\`, \`<Chip.Checkbox>\`, or \`<Chip.Radio>\` for different variants.`,
    'Suggestion': `Use \`<Suggestion.Input>\`, \`<Suggestion.List>\`, \`<Suggestion.Option>\`, \`<Suggestion.Empty>\`, and \`<Suggestion.Clear>\` for autocomplete structure.`,
    'Field': `Use \`<FieldDescription>\` and \`<FieldCounter>\` as children.`,
  };
  
  return notes[componentName] || null;
}

// Generate component documentation
function generateComponentDoc(component) {
  // AvatarStack needs list items, not a self-closing example with deprecated props.
  if (component.componentName === 'AvatarStack') {
    return `#### AvatarStack

\`\`\`tsx
import { AvatarStack, Avatar } from '@norwegianredcross/designsystem';

<AvatarStack aria-label="Deltakere">
  <li><Avatar aria-label="Ola Nordmann">ON</Avatar></li>
  <li><Avatar aria-label="Kari Hansen">KH</Avatar></li>
  <li>+5 deltakere</li>
</AvatarStack>
\`\`\`
`;
  }
  // Form wraps fields and buttons; a self-closing example says nothing about how to use it.
  if (component.componentName === 'Form') {
    return `#### Form

The fields fill the column and the buttons keep their own width. A label with a «Valgfritt» tag shows the tag on the same line, right after the text.

\`\`\`tsx
import { Form, Field, Label, Input, Tag, Button } from '@norwegianredcross/designsystem';

<Form action="/send" method="post">
  <Field>
    <Label htmlFor="navn">
      Navn <Tag data-size="sm">Valgfritt</Tag>
    </Label>
    <Input id="navn" name="navn" />
  </Field>
  <Button type="submit">Send</Button>
</Form>
\`\`\`
`;
  }
  // FileUpload needs a labelled native input, not a self-closing container.
  const experimentalExamples = {
    EXPERIMENTAL_FileUpload: `import { EXPERIMENTAL_FileUpload, Field, FieldDescription, Label, Button } from '@norwegianredcross/designsystem';

<form action="/upload" method="post" encType="multipart/form-data">
  <Field>
    <Label htmlFor="attachment">Vedlegg</Label>
    <EXPERIMENTAL_FileUpload>
      <FieldDescription id="attachment-help">Velg en PDF-fil.</FieldDescription>
      <Button asChild variant="secondary"><span>Velg fil</span></Button>
      <input id="attachment" type="file" name="attachment" accept="application/pdf"
        suppressHydrationWarning />
    </EXPERIMENTAL_FileUpload>
  </Field>
  <Button type="submit">Send vedlegg</Button>
</form>`,
  };
  if (experimentalExamples[component.componentName]) {
    return `#### ${component.componentName}\n\nExperimental: the API may change. Field connects descriptions when JavaScript runs. Explicit label associations keep the field named without scripts; help text remains visible.\n\n\`\`\`tsx\n${experimentalExamples[component.componentName]}\n\`\`\`\n`;
  }
  // Deprecated components get no usage example, so agents don't copy them into new code.
  if (component.deprecated !== undefined) {
    const reason = component.deprecated.replace(
      /\{@link\s+([^\s|}]+)\s*(?:\|\s*)?([^}]*?)\s*\}/g,
      (_, url, label) => `[${label || url}](${url})`,
    );
    return `#### ${component.componentName}\n\n> ⚠️ Deprecated – do not use in new code.${reason ? ` ${reason}` : ''}\n`;
  }
  const props = component.props || [];
  
  // Filter out common internal props that shouldn't be documented
  const filteredProps = props.filter(prop => 
    !prop.name.startsWith('_') && 
    prop.name !== 'ref' &&
    prop.name !== 'key'
  );
  
  // Sort props: required first, then alphabetically
  const sortedProps = filteredProps.sort((a, b) => {
    if (a.required !== b.required) {
      return b.required - a.required;
    }
    return a.name.localeCompare(b.name);
  });
  
  // Generate props documentation — every line is valid JSX or a comment.
  const trigger = POPOVER_TRIGGER[component.componentName];
  const lines = sortedProps.map((prop) =>
    trigger && prop.name === 'id' ? formatPropLine(prop).replace('id="…"', `id="${trigger.id}"`) : formatPropLine(prop),
  );
  const shown = new Set(sortedProps.filter((_, i) => !lines[i].trimStart().startsWith('//')).map((p) => p.name));
  const href = LINK_HREF[component.componentName] && !shown.has('href') ? [`  href="${LINK_HREF[component.componentName]}"`] : [];
  const propsLines = [...href, ...sortedProps.map((prop, i) => {
    const rule = [EXCLUSIVE_PROPS[prop.name] ?? []].flat().find((r) => !r.with || shown.has(r.with));
    return rule
      ? `  // ${prop.name} — ${rule.note}: ${formatPropType(prop.type)}`
      : lines[i];
  })];
  // A required child gets placeholder text, so the example closes the tag instead of self-closing.
  const needsChildren =
    CHILDREN_FROM_DIGDIR.includes(component.componentName) ||
    sortedProps.some((prop) => prop.name === 'children' && prop.required);
  
  // Check for sub-components (like CardBlock, BreadcrumbsList, etc.)
  const subComponents = [];
  if (component.componentName === 'Card') {
    subComponents.push('CardBlock');
  }
  if (component.componentName === 'Breadcrumbs') {
    subComponents.push('BreadcrumbsList', 'BreadcrumbsItem', 'BreadcrumbsLink');
  }
  if (component.componentName === 'List') {
    subComponents.push('List.Unordered', 'List.Ordered', 'List.Item');
  }
  if (component.componentName === 'Details') {
    subComponents.push('Details.Summary', 'Details.Content');
  }
  if (component.componentName === 'Chip') {
    subComponents.push('Chip.Button', 'Chip.Checkbox', 'Chip.Radio');
  }
  if (component.componentName === 'Suggestion') {
    subComponents.push('Suggestion.Input', 'Suggestion.List', 'Suggestion.Option', 'Suggestion.Empty', 'Suggestion.Clear');
  }
  if (component.componentName === 'Field') {
    subComponents.push('FieldDescription', 'FieldCounter');
  }
  
  // Generate import statement; compound members such as Chip.Button come with their parent.
  const importable = [...subComponents.filter((sc) => !sc.includes('.')), ...(trigger?.imports ?? [])];
  const imports = importable.length > 0
    ? `import { ${component.componentName}${importable.map(sc => `, ${sc}`).join('')} } from '@norwegianredcross/designsystem';`
    : `import { ${component.componentName} } from '@norwegianredcross/designsystem';`;
  
  // Chip and List are namespaces, not components, so the example uses their members.
  const namespaceExamples = {
    Chip: `<Chip.Button>Tekst</Chip.Button>`,
    List: `<List.Unordered>\n  <List.Item>Punkt</List.Item>\n</List.Unordered>`,
  };
  // The trigger and the component are siblings, so the fragment keeps the block compilable as-is.
  const triggerExample = trigger &&
    `<Button popovertarget="${trigger.id}">${trigger.label}</Button>\n<${component.componentName}\n${propsLines.join('\n')}\n>\n  ${trigger.children}\n</${component.componentName}>`;
  const componentExample = trigger
    ? `<>\n${triggerExample.replace(/^/gm, '  ')}\n</>`
    : namespaceExamples[component.componentName] ?? (subComponents.length > 0
    ? `<${component.componentName}${propsLines.length > 0 ? '\n' + propsLines.join('\n') + '\n' : ''}>\n  …\n</${component.componentName}>`
    : needsChildren
      ? `<${component.componentName}${propsLines.length > 0 ? '\n' + propsLines.join('\n') + '\n' : ''}>\n  …\n</${component.componentName}>`
      : `<${component.componentName}${propsLines.length > 0 ? '\n' + propsLines.join('\n') + '\n' : ''} />`);
  
  // Get special notes
  const notes = getComponentNotes(component.componentName);
  const notesSection = notes ? `\n\n${notes}` : '';
  
  return `#### ${component.componentName}
\`\`\`tsx
${imports}

${componentExample}
\`\`\`${notesSection}
`;
}

// Categorize components
function categorizeComponent(componentName) {
  for (const [category, components] of Object.entries(COMPONENT_CATEGORIES)) {
    if (components.includes(componentName)) {
      return category;
    }
  }
  return 'Other';
}

// Deduplicate components - keep the one with most props or better description
function deduplicateComponents(metadata) {
  const componentMap = new Map();
  
  metadata.forEach(component => {
    const name = component.componentName;
    const existing = componentMap.get(name);
    
    if (!existing) {
      componentMap.set(name, component);
    } else {
      // Keep the one with more props, or if equal, the one with description
      const existingPropsCount = existing.props?.length || 0;
      const currentPropsCount = component.props?.length || 0;
      
      if (currentPropsCount > existingPropsCount) {
        componentMap.set(name, component);
      } else if (currentPropsCount === existingPropsCount) {
        // If same props count, prefer the one with description
        if (component.description && !existing.description) {
          componentMap.set(name, component);
        }
      }
    }
  });
  
  return Array.from(componentMap.values());
}

// Generate all component documentation
function generateComponentsSection(metadata) {
  // Deduplicate components first
  const deduplicated = deduplicateComponents(metadata);
  
  // Group components by category
  const categorized = {};
  
  deduplicated.forEach(component => {
    const category = categorizeComponent(component.componentName);
    if (!categorized[category]) {
      categorized[category] = [];
    }
    categorized[category].push(component);
  });
  
  // Sort components within each category
  Object.keys(categorized).forEach(category => {
    categorized[category].sort((a, b) => 
      a.componentName.localeCompare(b.componentName)
    );
  });
  
  // Generate markdown
  const sections = [];
  
  // Form Components
  if (categorized.Form && categorized.Form.length > 0) {
    sections.push('### Form Components\n');
    categorized.Form.forEach(component => {
      sections.push(generateComponentDoc(component));
    });
  }
  
  // Layout Components
  if (categorized.Layout && categorized.Layout.length > 0) {
    sections.push('### Layout Components\n');
    categorized.Layout.forEach(component => {
      sections.push(generateComponentDoc(component));
    });
  }
  
  // Navigation Components
  if (categorized.Navigation && categorized.Navigation.length > 0) {
    sections.push('### Navigation Components\n');
    categorized.Navigation.forEach(component => {
      sections.push(generateComponentDoc(component));
    });
  }
  
  // Feedback Components
  if (categorized.Feedback && categorized.Feedback.length > 0) {
    sections.push('### Feedback Components\n');
    categorized.Feedback.forEach(component => {
      sections.push(generateComponentDoc(component));
    });
  }
  
  // Display Components
  if (categorized.Display && categorized.Display.length > 0) {
    sections.push('### Display Components\n');
    categorized.Display.forEach(component => {
      sections.push(generateComponentDoc(component));
    });
  }
  
  // Data Display Components
  if (categorized.DataDisplay && categorized.DataDisplay.length > 0) {
    sections.push('### Data Display Components\n');
    categorized.DataDisplay.forEach(component => {
      sections.push(generateComponentDoc(component));
    });
  }
  
  // Other Components
  if (categorized.Other && categorized.Other.length > 0) {
    sections.push('### Other Components\n');
    categorized.Other.forEach(component => {
      sections.push(generateComponentDoc(component));
    });
  }
  
  // Custom Components
  if (categorized.Custom && categorized.Custom.length > 0) {
    sections.push('### Custom Components\n');
    categorized.Custom.forEach(component => {
      sections.push(generateComponentDoc(component));
    });
  }
  
  return sections.join('\n');
}

// Token values in the Design Tokens section come from the theme, so they cannot drift from it.
// A line `- \`--ds-x\`: value` gets the theme's value; `(uses \`--ds-y\`)` must match the theme too.
export function syncTokenValues(guide, themeCss) {
  const values = new Map();
  for (const [, name, value] of themeCss.matchAll(/(--ds-[\w-]+)\s*:\s*([^;]+);/g)) {
    if (!values.has(name)) values.set(name, new Set());
    values.get(name).add(value.replace(/\s+/g, ' ').trim());
  }
  const valueOf = (name) => {
    const found = [...(values.get(name) ?? [])];
    if (found.length !== 1) throw new Error(`${name} has ${found.length || 'no'} values in theme.css`);
    const alias = /^var\((--ds-[\w-]+)\)$/.exec(found[0]);
    return alias ? valueOf(alias[1]) : found[0];
  };
  const start = guide.indexOf('## Design Tokens');
  const end = guide.indexOf('## Figma MCP Integration');
  if (start === -1 || end === -1) throw new Error('Could not find the Design Tokens section in the guide');
  const section = guide
    .slice(start, end)
    .replace(/^(\s*- `)(--ds-[\w-]+)(`: ).*$/gm, (_, pre, name, sep) => `${pre}${name}${sep}${valueOf(name)}`)
    .replace(/^(\s*- `)(--ds-[\w-]+)(` \(uses `)(--ds-[\w-]+)(`\))/gm, (all, pre, name, mid, used, post) => {
      const found = [...(values.get(name) ?? [])];
      const alias = found.length === 1 && /^var\((--ds-[\w-]+)\)$/.exec(found[0]);
      if (!alias) throw new Error(`${name} is not one alias in theme.css`);
      valueOf(alias[1]);
      return `${pre}${name}${mid}${alias[1]}${post}`;
    });
  return guide.slice(0, start) + section + guide.slice(end);
}

// Main function
function main() {
  console.log('🔄 Updating AI Design System Guide with component documentation...\n');
  
  // Read metadata.json
  let metadata;
  try {
    const metadataContent = fs.readFileSync(METADATA_FILE, 'utf8');
    metadata = JSON.parse(metadataContent);
    console.log(`✅ Loaded ${metadata.length} components from metadata.json`);
  } catch (error) {
    console.error(`❌ Failed to read metadata.json: ${error.message}`);
    process.exit(1);
  }
  
  // Read AI guide
  let guideContent;
  try {
    guideContent = fs.readFileSync(GUIDE_FILE, 'utf8');
    console.log('✅ Loaded AI_DESIGN_SYSTEM_GUIDE.md');
  } catch (error) {
    console.error(`❌ Failed to read AI_DESIGN_SYSTEM_GUIDE.md: ${error.message}`);
    process.exit(1);
  }
  
  // Find the Available Components section
  const startMarker = '## Available Components';
  const endMarker = '## Design Tokens';
  
  const startIndex = guideContent.indexOf(startMarker);
  const endIndex = guideContent.indexOf(endMarker);
  
  if (startIndex === -1 || endIndex === -1) {
    console.error('❌ Could not find Available Components section markers in guide');
    process.exit(1);
  }
  
  // Generate new components section
  const header = `## Available Components

All components are exported from \`@norwegianredcross/designsystem\`. Below is a comprehensive list with all props:

`;
  
  const newComponentsSection = header + generateComponentsSection(metadata);
  
  // Replace the section
  const beforeSection = guideContent.substring(0, startIndex);
  const afterSection = guideContent.substring(endIndex);
  const updatedContent = syncTokenValues(
    beforeSection + newComponentsSection + '\n\n' + afterSection,
    fs.readFileSync(THEME_FILE, 'utf8'),
  );
  
  // Write updated guide
  try {
    fs.writeFileSync(GUIDE_FILE, updatedContent, 'utf8');
    console.log('✅ Successfully updated AI_DESIGN_SYSTEM_GUIDE.md');
    console.log(`   Updated ${metadata.length} components`);
  } catch (error) {
    console.error(`❌ Failed to write updated guide: ${error.message}`);
    process.exit(1);
  }
  
  console.log('\n✨ Component documentation update complete!');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
