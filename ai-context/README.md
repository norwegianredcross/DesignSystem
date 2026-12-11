# AI Context Pipeline

This directory documents the machine-readable context published alongside the human-readable AI guide and component metadata.

## Published Outputs

- `AI_DESIGN_SYSTEM_GUIDE.md`
- `metadata.json`
- `ai-context.manifest.json`
- `dist/llms.txt` and `dist/llms/**`, in the npm package, one per version (`llmsUrl` in the manifest)

## llms.txt

`npm run build` runs `scripts/generate-llms.mjs`, which writes `llms.txt` and one Markdown file per component from
the package source: exports, deprecations, props, MDX prose and the server-rendered HTML of every example story.
Only `llms/setup.md` and `llms/rules.md` in this directory are written by hand; `{{name}}`-style placeholders are
filled in from `package.json` at build time. The generator prints a warning for a story the MDX shows but that
does not exist, a story that nests `ds-field`, and React warnings while rendering a story.

## Intent

- Keep the checked-in guide useful for engineers and AI-assisted workflows.
- Publish a structured manifest so downstream repos can refresh local rules and detect drift without scraping a giant prose document.
- Preserve the existing guide-generation flow unless a safer refactor is clearly justified.
