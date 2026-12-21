# Agent context

`npm run build` runs `scripts/generate-llms.mjs`, which writes `dist/llms.txt` and `dist/llms/**` (in the npm
package, one per version) from the package source: exports, deprecations, props, MDX prose, the server-rendered
HTML of every example story, and the tokens. Only `llms/setup.md` and `llms/rules.md` in this directory are written
by hand; `{{name}}`-style placeholders are filled in from `package.json` at build time. The generator prints a
warning for a story the MDX shows but that does not exist, a story that nests `ds-field`, and React warnings while
rendering a story. `scripts/llms.test.mjs` checks the output against the package.
