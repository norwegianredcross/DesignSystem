/**
 * Fails when the installed design tokens are older than the newest version in
 * package.json's range. Consumers resolve the range to the newest version, so
 * Storybook, tests and baselines would otherwise check tokens nobody gets.
 * `--warn` reports it without failing.
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';

const NAME = '@norwegianredcross/design-tokens';
const warnOnly = process.argv.includes('--warn');

const range = JSON.parse(fs.readFileSync('package.json', 'utf8')).dependencies[NAME];
const installed = JSON.parse(fs.readFileSync(`node_modules/${NAME}/package.json`, 'utf8')).version;
const report = (message) => {
  console.log(`##vso[task.logissue type=${warnOnly ? 'warning' : 'error'}]${message}`);
  if (!warnOnly) process.exit(1);
};

let published;
try {
  published = JSON.parse(
    execFileSync('npm', ['view', `${NAME}@${range}`, 'version', '--json'], { encoding: 'utf8' }),
  );
} catch (error) {
  report(`Could not look up ${NAME}@${range}: ${error.message}`);
  process.exit(0);
}

// npm lists versions in registry order, not semver order.
const parts = (version) => version.split('.').map(Number);
const newer = (a, b) => {
  const [x, y] = [parts(a), parts(b)];
  const i = x.findIndex((n, index) => n !== y[index]);
  return i !== -1 && x[i] > y[i];
};
const newest = [published].flat().reduce((max, version) => (newer(version, max) ? version : max));

if (installed === newest) {
  console.log(`${NAME} ${installed} is the newest in ${range}.`);
} else {
  report(`${NAME} is ${installed} in the lockfile, but ${newest} is published. Bump it before releasing.`);
}
