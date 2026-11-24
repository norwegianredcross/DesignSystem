import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

type Prop = { name: string; description?: string };
type Component = { componentName: string; props?: Prop[] };

const root = path.resolve(__dirname, '../..');
const metadata: Component[] = JSON.parse(fs.readFileSync(path.join(root, 'metadata.json'), 'utf8'));
const guide = fs.readFileSync(path.join(root, 'AI_DESIGN_SYSTEM_GUIDE.md'), 'utf8');

/** The tsx usage block under a component's `#### Name` heading. */
function usageBlock(name: string): string | undefined {
  const heading = guide.indexOf(`#### ${name}\n`);
  if (heading === -1) return undefined;
  const open = guide.indexOf('```tsx', heading);
  const next = guide.indexOf('\n#### ', heading + 1);
  if (open === -1 || (next !== -1 && open > next)) return undefined;
  return guide.slice(open, guide.indexOf('```', open + 6));
}

const deprecated = metadata.flatMap((component) =>
  (component.props ?? [])
    .filter((prop) => prop.description?.includes('@deprecated'))
    .map((prop) => ({ component: component.componentName, prop: prop.name })),
);

describe('AI guide and deprecated props', () => {
  it('finds deprecated props to check', () => {
    expect(deprecated.length).toBeGreaterThan(0);
  });

  it.each(deprecated)('$component: $prop has no usage example', ({ component, prop }) => {
    const block = usageBlock(component);
    if (block === undefined) return;
    const code = block.replace(/\/\/.*$/gm, '');
    expect(code).not.toMatch(new RegExp(`(^|\\s)${prop}=`, 'm'));
    // Hand-written examples (AvatarStack) may leave the prop out entirely.
    if (new RegExp(`^\\s+// ${prop} `, 'm').test(block)) {
      expect(block).toContain(`// ${prop} — deprecated`);
    }
  });
});
