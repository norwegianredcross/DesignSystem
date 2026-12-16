// Drift rules the llms generator applies, kept here so they can be tested without a build.
import fs from 'node:fs';
import path from 'node:path';
import { sanitize } from 'storybook/internal/csf';

// Storybook's id for a title: 'Components/Radio/Advanced' → 'components-radio-advanced'.
export const storybookId = (title) => sanitize(title);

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
export const CANVAS = /<Canvas\b(?:(?!\/>)[^<])*?\bof=\{(\w+)\.(\w+)\}(?:(?!\/>)[^<])*?(?:\/>|>\s*<\/Canvas>)/g;

// The key of the story a Canvas shows: the section of the stories file its namespace imports (Advanced for
// Radio/Advanced, '' for <Folder>.stories.tsx) and the export name. Without sections every story is in ''.
export function canvasKey(mdx, namespace, name, sections) {
  if (!sections) return name;
  const imported = mdx.match(new RegExp(`^import\\s+\\*\\s+as\\s+${namespace}\\s+from\\s+['"]\\./([^'"]+?)(?:\\.tsx)?['"]`, 'm'))?.[1];
  return sections.has(imported) ? sections.get(imported) + name : `${namespace}.${name}`;
}

// The stories an .mdx shows with <Canvas of={Stories.Name} /> that its stories files do not have.
export const missingCanvasStories = (mdx, storyNames, sections) =>
  [...mdx.matchAll(CANVAS)].map((m) => canvasKey(mdx, m[1], m[2], sections)).filter((s) => !storyNames.includes(s));

export const nestsField = (html) => /<ds-field[^>]*>(?:(?!<\/ds-field>)[\s\S])*<ds-field/.test(html);

// Every warning is docs drift that would ship to agents: print them and return the exit code.
export function reportWarnings(warnings, log = console.error) {
  for (const w of new Set(warnings)) log(`✖ ${w}`);
  return warnings.length ? 1 : 0;
}

// The first sentence, or the first two when the first is too short to say what the component is for. A sentence
// ends at . ! or ? before a capital or the end, but not after an abbreviation ("f.eks. Oslo").
const ABBREVIATIONS = /(?:^|\s|\()(?:f\.eks|m\.fl|bl\.a|o\.l|f\.o\.m|t\.o\.m|osv|dvs|evt|ev|ca|jf|nr|mv|inkl|pga|e\.g|i\.e|etc|vs)\.$/i;
export const sentence = (s) => {
  const text = s.replace(/\s+/g, ' ').trim();
  const ends = [...text.matchAll(/[.!?](?=\s+[A-ZÆØÅ`]|$)/g)]
    .map((m) => m.index + 1)
    .filter((e) => e === text.length || !ABBREVIATIONS.test(text.slice(0, e)));
  const end = ends.find((e) => e >= 40) ?? ends.at(-1) ?? text.length;
  return text.slice(0, end);
};

// A heading with nothing under it, such as "## Props" over the removed <Primary /> <Controls />, and two rules in a
// row where such a section was. ##### and deeper are styled text in the MDX, not section headings.
export const dropEmptyHeadings = (text) => {
  const lines = text.split('\n');
  const level = (l) => l.match(/^(#{1,6}) /)?.[1].length;
  let inFence = false;
  const once = lines
    .filter((line, i) => {
      if (line.startsWith('```')) inFence = !inFence;
      if (inFence) return true;
      const next = lines.slice(i + 1).find((l) => l.trim());
      if (line === '---' && next === '---') return false;
      if (!level(line) || level(line) > 4) return true;
      // Past any rules: content means the section is not empty.
      const after = lines.slice(i + 1).find((l) => l.trim() && l !== '---');
      return after !== undefined && !(level(after) <= level(line));
    })
    .join('\n');
  // Again, for a heading whose only subsection was empty.
  return once === text ? text : dropEmptyHeadings(once);
};

// Attribute names in lower case, as HTML writes them (React keeps noValidate, autoComplete). Values are left as they
// are, and so is SVG, whose names are case-sensitive (viewBox).
// SVG parts are found by depth, so an <svg> inside an <svg> does not end the outer one.
const splitSvg = (html) => {
  const parts = [];
  let depth = 0;
  let start = 0;
  for (const m of html.matchAll(/<svg\b|<\/svg>/g)) {
    if (m[0] === '</svg>') {
      if (depth && !--depth) {
        parts.push(html.slice(start, m.index + 6));
        start = m.index + 6;
      }
    } else if (!depth++) {
      parts.push(html.slice(start, m.index));
      start = m.index;
    }
  }
  parts.push(html.slice(start));
  return parts;
};
export const htmlAttributeNames = (html) =>
  splitSvg(html)
    .map((part) =>
      part.startsWith('<svg')
        ? part
        : part.replace(/<[a-z][\w-]*(?:\s+[^\s"'>\/=]+(?:=(?:"[^"]*"|'[^']*'|[^\s"'>]+))?)*\s*\/?>/g, (tag) =>
            tag.replace(/(\s)([^\s"'>\/=]+)(?==|\s|\/?>)|"[^"]*"|'[^']*'/g, (m, space, attr) => (attr ? space + attr.toLowerCase() : m)),
          ),
    )
    .join('');

// Adds the composed stories of one stories file under `section` (Advanced for Radio/Advanced). Test stories, and
// stories tagged `deprecated-api` that only show an API that is going away, are no example to copy.
export function addStories(stories, section, composed, warn) {
  for (const [name, story] of Object.entries(composed)) {
    if (name.startsWith('Test') || story.tags?.includes('deprecated-api')) continue;
    if (stories[section + name]) warn(`two stories are named ${section + name}`);
    stories[section + name] = story;
  }
  return stories;
}

// A story that renders nothing on the server is a mistake, unless it is tagged `client-only` (DatePicker with
// callbacks), which then says so in the example. A client-only story that does render (Dialog opened with a ref)
// would publish controls that do nothing without React, so its HTML is left out.
export function emptyRender(name, html, tags, warn) {
  if (html && tags?.includes('client-only')) return `<!-- ${name}: React only; it needs JavaScript, so no plain HTML is shown -->`;
  if (html) return html;
  if (tags?.includes('client-only')) return `<!-- ${name}: renders nothing without JavaScript; it only appears in the browser with React -->`;
  warn(`story ${name} renders nothing on the server (tag it client-only if that is intended)`);
  return html;
}

// A client-only story's HTML is dropped before its SVGs are numbered, so a later story never points at an SVG
// that is not published.
export const storyHtml = (name, html, tags, seen, iconName, warn) =>
  numberSvgs(emptyRender(name, html, tags, warn), seen, iconName);

// Each SVG is shown once with a number; a repeat in the same file names that number. `seen` lives per file.
// Icons from @navikt/aksel-icons (`iconName` returns a name) are named instead of shown.
export const numberSvgs = (html, seen, iconName = () => undefined) =>
  html.replace(/<svg([^>]*)>([\s\S]*?)<\/svg>/g, (svg, attrs, inner) => {
    const name = iconName(svg);
    // <title> and <desc> are the accessible name aria-labelledby points to; they stay.
    const label = (inner.match(/<(title|desc)\b[\s\S]*?<\/\1>/g) ?? []).join('');
    if (name) return `<svg${attrs}>${label}<!-- @navikt/aksel-icons ${name} --></svg>`;
    if (seen.has(svg)) return `<svg${attrs}>${label}<!-- same SVG content as SVG ${seen.get(svg)} in this file --></svg>`;
    seen.set(svg, seen.size + 1);
    return `<svg${attrs}><!-- SVG ${seen.size} -->${inner}</svg>`;
  });
