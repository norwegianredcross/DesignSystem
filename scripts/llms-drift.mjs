// Drift rules the llms generator applies, kept here so they can be tested without a build.
import fs from 'node:fs';
import path from 'node:path';

// Storybook's id for a title: 'Components/Radio/Advanced' → 'components-radio-advanced'.
export const storybookId = (title) =>
  title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

export function storybookIds(dir = 'src') {
  return new Set(
    fs
      .readdirSync(dir, { recursive: true })
      .filter((f) => f.endsWith('.stories.tsx'))
      .map((f) => fs.readFileSync(path.join(dir, f), 'utf8').match(/^\s*title:\s*['"]([^'"]+)['"]/m))
      // The first title is the meta's; later ones are story args.
      .filter(Boolean)
      .map((m) => storybookId(m[1])),
  );
}

// A /docs/<id>--docs link goes to the file of the longest component name the id starts with
// (components-radio-advanced → radio). Returns undefined when Storybook has no such page or no file matches.
export function resolveDocsLink(id, ids, docsIds) {
  if (!ids.has(id)) return undefined;
  const name = id.split('-').slice(1).join('');
  return [...docsIds].filter(([k]) => name.startsWith(k)).sort(([a], [b]) => b.length - a.length)[0]?.[1];
}

// <Canvas of={Stories.Name} />, with or without other props. Props may hold `=>`, and the tag may be closed with </Canvas>.
export const CANVAS = /<Canvas\b(?:(?!\/>)[^<])*?\bof=\{\w+\.(\w+)\}(?:(?!\/>)[^<])*?(?:\/>|>\s*<\/Canvas>)/g;

// The stories an .mdx shows with <Canvas of={Stories.Name} /> that the stories file does not have.
export const missingCanvasStories = (mdx, storyNames) =>
  [...mdx.matchAll(CANVAS)].map((m) => m[1]).filter((s) => !storyNames.includes(s));

export const nestsField = (html) => /<ds-field[^>]*>(?:(?!<\/ds-field>)[\s\S])*<ds-field/.test(html);

// Every warning is docs drift that would ship to agents: print them and return the exit code.
export function reportWarnings(warnings, log = console.error) {
  for (const w of new Set(warnings)) log(`✖ ${w}`);
  return warnings.length ? 1 : 0;
}
