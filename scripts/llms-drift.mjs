import fs from 'node:fs';
import path from 'node:path';
import { sanitize } from 'storybook/internal/csf';

export const storybookId = (title) => sanitize(title);

export function storybookIds(dir = 'src') {
  return new Set(
    fs
      .readdirSync(dir, { recursive: true })
      .filter((f) => f.endsWith('.stories.tsx'))
      .map((f) => fs.readFileSync(path.join(dir, f), 'utf8').match(/^\s*title:\s*['"]([^'"]+)['"]/m))
      // Later titles can belong to story args. Only the first identifies the file.
      .filter(Boolean)
      .map((m) => storybookId(m[1])),
  );
}

// A nested Storybook page belongs to the component with the longest matching name.
// Return undefined if the page or component is missing.
export function resolveDocsLink(id, ids, docsIds) {
  if (!ids.has(id)) return undefined;
  const name = id.split('-').slice(1).join('');
  return [...docsIds].filter(([k]) => name.startsWith(k)).sort(([a], [b]) => b.length - a.length)[0]?.[1];
}

// Canvas props can contain =>, so the first > may still be inside the tag.
export const CANVAS = /<Canvas\b(?:(?!\/>)[^<])*?\bof=\{(\w+)\.(\w+)\}(?:(?!\/>)[^<])*?(?:\/>|>\s*<\/Canvas>)/g;

// The imported file determines the section. The main stories file has an empty section.
export function canvasKey(mdx, namespace, name, sections) {
  if (!sections) return name;
  const imported = mdx.match(new RegExp(`^import\\s+\\*\\s+as\\s+${namespace}\\s+from\\s+['"]\\./([^'"]+?)(?:\\.tsx)?['"]`, 'm'))?.[1];
  return sections.has(imported) ? sections.get(imported) + name : `${namespace}.${name}`;
}

export const missingCanvasStories = (mdx, storyNames, sections) =>
  [...mdx.matchAll(CANVAS)].map((m) => canvasKey(mdx, m[1], m[2], sections)).filter((s) => !storyNames.includes(s));

export const nestsField = (html) => /<ds-field[^>]*>(?:(?!<\/ds-field>)[\s\S])*<ds-field/.test(html);

// Any warning means the package would ship inaccurate documentation.
export function reportWarnings(warnings, log = console.error) {
  for (const w of new Set(warnings)) log(`✖ ${w}`);
  return warnings.length ? 1 : 0;
}

// A capital after an abbreviation can still be part of the same sentence.
const ABBREVIATIONS = /(?:^|\s|\()(?:f\.eks|m\.fl|bl\.a|o\.l|f\.o\.m|t\.o\.m|osv|dvs|evt|ev|ca|jf|nr|mv|inkl|pga|e\.g|i\.e|etc|vs)\.$/i;
export const sentence = (s) => {
  const text = s.replace(/\s+/g, ' ').trim();
  const ends = [...text.matchAll(/[.!?](?=\s+[A-ZÆØÅ`]|$)/g)]
    .map((m) => m.index + 1)
    .filter((e) => e === text.length || !ABBREVIATIONS.test(text.slice(0, e)));
  const end = ends.find((e) => e >= 40) ?? ends.at(-1) ?? text.length;
  return text.slice(0, end);
};

// MDX uses level-five and deeper headings as styled text.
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
      const after = lines.slice(i + 1).find((l) => l.trim() && l !== '---');
      return after !== undefined && !(level(after) <= level(line));
    })
    .join('\n');
  // Removing the last subsection can leave its parent empty.
  return once === text ? text : dropEmptyHeadings(once);
};

// React preserves JSX casing. Keep case-sensitive SVG names intact, even inside nested SVGs.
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

// Examples must exclude test stories and stories that only demonstrate deprecated APIs.
export function addStories(stories, section, composed, warn) {
  for (const [name, story] of Object.entries(composed)) {
    if (name.startsWith('Test') || story.tags?.includes('deprecated-api')) continue;
    if (stories[section + name]) warn(`two stories are named ${section + name}`);
    stories[section + name] = story;
  }
  return stories;
}

// Only client-only stories may render nothing on the server. Even when they render,
// their controls need React, so their markup cannot serve as a plain HTML example.
export function emptyRender(name, html, tags, warn) {
  if (html && tags?.includes('client-only')) return `<!-- ${name}: React only; it needs JavaScript, so no plain HTML is shown -->`;
  if (html) return html;
  if (tags?.includes('client-only')) return `<!-- ${name}: renders nothing without JavaScript; it only appears in the browser with React -->`;
  warn(`story ${name} renders nothing on the server (tag it client-only if that is intended)`);
  return html;
}

// Filter client-only markup before numbering SVGs to avoid references to unpublished images.
export const storyHtml = (name, html, tags, seen, iconName, warn) =>
  numberSvgs(emptyRender(name, html, tags, warn), seen, iconName);

// SVG numbers are local to each file. Aksel icons use their names instead.
export const numberSvgs = (html, seen, iconName = () => undefined) =>
  html.replace(/<svg([^>]*)>([\s\S]*?)<\/svg>/g, (svg, attrs, inner) => {
    const name = iconName(svg);
    // Keep title and desc elements because aria-labelledby can reference them.
    const label = (inner.match(/<(title|desc)\b[\s\S]*?<\/\1>/g) ?? []).join('');
    if (name) return `<svg${attrs}>${label}<!-- @navikt/aksel-icons ${name} --></svg>`;
    if (seen.has(svg)) return `<svg${attrs}>${label}<!-- same SVG content as SVG ${seen.get(svg)} in this file --></svg>`;
    seen.set(svg, seen.size + 1);
    return `<svg${attrs}><!-- SVG ${seen.size} -->${inner}</svg>`;
  });
