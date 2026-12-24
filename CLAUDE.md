# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
pnpm build-dev           # development build (esbuild + tsc declarations)
pnpm build-prod          # production build
pnpm test                # vitest
pnpm coverage            # vitest with V8 coverage (@vitest/coverage-v8)
pnpm typecheck           # tsc --noEmit
pnpm lint                # biome lint (read-only)
pnpm format              # biome format (write)
pnpm check               # biome check (lint + format)
pnpm check:fix           # biome check --fix (lint + format + autofix)
pnpm knip                # unused files, exports and dependencies
pnpm size                # per-subpath size budgets (run after build-prod)
pnpm verify              # typecheck + check + tests, the same gate as the pre-push hook
```

## Docs site

`apps/docs/` is the Docusaurus site at https://docs.torcato.dev/ai-common/, deployed from `main` by `.github/workflows/docs.yml`. API pages are generated from the JSDoc by TypeDoc, one per subpath export. Build it with `pnpm --filter @rtorcato/ai-common-docs build`. `.pnpmfile.cjs` gives TypeDoc its own TypeScript 6, because TypeScript 7 has no compiler API.

## Code Style (Biome)

- Tabs for indentation, 100-character line width
- Single quotes, semicolons only as needed (ASI), trailing commas: es5
- Prefer `export function foo()` over `export const foo = () =>` for module-level exports
- JSDoc with an `@example` on every public export

## Adding a New Module

One folder per module under `src/<name>/` with an `index.ts` and an `index.test.ts`. Every new module must also be registered in the `exports` field of `package.json` as a named subpath (e.g. `"./streaming"`), or consumers cannot import it. There is deliberately no root export: `import ... from '@rtorcato/ai-common'` fails with `ERR_PACKAGE_PATH_NOT_EXPORTED`. Do not add a `"."` entry.

`build.mjs` builds every `src/*/index.ts` into `dist/<name>/index.js`, and `.size-limit.cjs` gives each subpath a size budget automatically.

## Commits & PRs

- Conventional commits are **required**. Run `pnpm commit` for a guided prompt (commitizen).
- PRs must be **squash-merged**. Never rebase-merge or merge-commit.
- Releases use **Changesets**. A PR that changes published source adds a changeset (`pnpm changeset`: bump type + summary). **Never bump the version manually** in `package.json`.
- A merge to `main` publishes nothing: `release.yml` opens the "Version Packages" PR, merging that is the release, and `publish` waits for approval of the `release` environment. Don't merge the Version Packages PR or dispatch `release.yml` unless releasing is your job.

## Pre-commit Hooks

Husky runs `pnpm typecheck` and `pnpm check` on every commit, and `pnpm verify` on push. This can be slow, so factor it in before committing frequently.

## Notes

- `pnpm-workspace.yaml` lists `.` so Changesets sees the root package; drop it and every changeset fails with "not in the workspace".
- Every GitHub Action in `.github/workflows/` is pinned to a commit SHA with a `# vX.Y.Z` comment. Keep it that way; Dependabot bumps them.
- Tooling presets come from `@rtorcato/repo-tooling` (Biome, tsconfig, Vitest, esbuild helpers). Don't copy preset config into this repo; extend it. Run `npx @rtorcato/repo-tooling doctor` to check for drift.
- App work never adds code to this library on its own: a helper built for one app goes here only through an issue.
