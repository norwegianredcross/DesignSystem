import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

// Steps run in file order, also inside the `${{ if … }}` blocks. Comments are left out.
const lines = fs
  .readFileSync('azure-pipelines/release.yml', 'utf8')
  .split('\n')
  .filter((line) => !/^\s*#/.test(line));
const indent = (line) => line.match(/^\s*/)[0].length;

// The step whose text matches, with its position and indent. Steps at the job's own indent run in every mode.
const steps = [];
for (const [i, line] of lines.entries()) {
  if (!/^\s*- (script|bash|task|checkout):/.test(line)) continue;
  const end = lines.findIndex((l, j) => j > i && l.trim() && indent(l) <= indent(line));
  steps.push({ index: i, indent: indent(line), text: lines.slice(i, end === -1 ? undefined : end).join('\n') });
}
const jobIndent = Math.min(...steps.map((s) => s.indent));
const step = (pattern) => {
  const found = steps.filter((s) => pattern.test(s.text));
  assert.equal(found.length, 1, `one step matches ${pattern}`);
  return found[0];
};

test('every mode bumps, regenerates the AI artefacts, builds and checks before it pushes or publishes', () => {
  const bump = step(/^\s*npm version /m);
  assert.match(bump.text, /^\s*npm version "\$\{\{ parameters\.bump \}\}" /m, 'release and dry-run bump');
  assert.match(bump.text, /^\s*npm version "pre\$\{\{ parameters\.bump \}\}" /m, 'prerelease bumps');
  const generators = step(/^\s*npm run generate-metadata$/m);
  const generated = ['generate-metadata', 'update-ai-guide-components', 'generate-ai-context-manifest'].map((name) =>
    generators.text.search(new RegExp(`^\\s*npm run ${name}$`, 'm')),
  );
  assert.ok(generated.every((at, i) => at !== -1 && (!i || generated[i - 1] < at)), 'all three AI generators run, in order');
  const order = [
    bump,
    generators,
    step(/^\s*- script: npm run build$/m),
    step(/^\s*- script: npm run check:docs$/m),
    step(/^\s*- script: npm run test:packaging$/m),
  ];
  for (const [i, s] of order.entries()) {
    assert.equal(s.indent, jobIndent, `${s.text.split('\n')[0].trim()} runs in every mode`);
    assert.doesNotMatch(s.text, /^\s*(condition|continueOnError|enabled):/m, `${s.text.split('\n')[0].trim()} always runs and fails the job`);
    if (i) assert.ok(order[i - 1].index < s.index, `${s.text.split('\n')[0].trim()} runs after the step before it`);
  }
  const builds = lines.filter((l) => /npm run build(?![\w:-])/.test(l));
  assert.equal(builds.length, 1, 'the package is built once, so nothing rebuilds it after the checks');
  const last = order.at(-1).index;
  assert.ok(last < step(/git push origin HEAD:refs\/heads\/main/).index, 'checks run before the push');
  assert.ok(last < step(/git push origin "refs\/tags\//).index, 'checks run before the tag push');
  assert.ok(last < step(/^\s*npm publish/m).index, 'checks run before the publish');
});

test('the release publishes the build it checked', () => {
  const publishes = lines.filter((l) => /^\s*npm publish/.test(l));
  assert.equal(publishes.length, 3);
  for (const line of publishes) assert.match(line, /--ignore-scripts(\s|$)/, line);
  // The packaging test packs without prepack too, so it tests the same build.
  const smoke = fs.readFileSync('scripts/packaging-smoke.mjs', 'utf8');
  assert.match(smoke, /npm pack --ignore-scripts\s/);
});
