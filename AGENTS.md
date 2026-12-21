# AGENTS.md

Shared guidance for AI coding agents working in the Røde Kors Design System repository.

## Repo At A Glance

- React component library built on top of Digdir Designsystemet.
- Storybook is a component development and test workbench, not the public documentation portal.
- Authored public documentation belongs in `norwegianredcross/designportal` (local checkout: `/Users/daniel/Desktop/designsystem-docs`).
- `dist/llms.txt` and `dist/llms/**` ship in the npm package and are the agent context, one per version. `npm run build` generates them from the source (`scripts/generate-llms.mjs`); only `ai-context/llms/setup.md` and `rules.md` are hand-written.

## Non-Negotiables

- Surface terminology drift and policy conflicts instead of silently folding them into unrelated component work.
- Keep runtime code independent of portal content and Storybook tooling. The package build uses `vite.config.ts`; Storybook and browser tests use `.storybook/vite.config.ts`.
- Preserve existing documentation links until their portal replacements are working. Moving files alone does not migrate the CMS-backed portal's content.

## Agent Context

- Fix a wrong fact in llms.txt where it comes from: the component source, its stories and MDX, the tokens, or the two hand-written files. Never edit `dist/`.
- `node --test scripts/llms.test.mjs` (part of `npm run test:packaging`) checks the output against the package.
