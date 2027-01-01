# Roadmap

This file tracks the same work as the [GitHub issues](https://github.com/rtorcato/ai-common/issues). When one changes, change the other. Issue numbers link to the source of truth.

Only the repository owner closes a milestone. Closing one releases nothing; a release is a separate, approved step.

## Now: scaffold

- [x] [#1](https://github.com/rtorcato/ai-common/issues/1) Scaffold the repo the same way as js-common: ESM-only with subpath exports, TypeScript, Biome via the repo-tooling preset, Vitest, Changesets, CI, Dependabot, agent files and brand-kit. One stub subpath (`./endpoint`), no feature code.

## Next: first modules

- [ ] [#2](https://github.com/rtorcato/ai-common/issues/2) Inventory the AI plumbing already written in video-ai, design-ai, sound-ai, print3d-ai and buzz-dashboard, and pick the first 2 to 4 modules.

- [x] [#4](https://github.com/rtorcato/ai-common/issues/4) `endpoint`: provider endpoint rules, safe in the browser.
- [x] [#5](https://github.com/rtorcato/ai-common/issues/5) `net`: SSRF-safe `fetch`, Node.js only.
- [x] [#6](https://github.com/rtorcato/ai-common/issues/6) `providers`: AI SDK model factory and model listing.

The inventory (https://github.com/rtorcato/ai-common/issues/2#issuecomment-7624128999) proposes extracting buzz-dashboard's provider policy into `endpoint`, `net`, `providers` and an optional `redact`. The last is [#7](https://github.com/rtorcato/ai-common/issues/7).

## Later

- [ ] [#22](https://github.com/rtorcato/ai-common/issues/22) First publish. `release.yml` is in place (npm OIDC trusted publishing behind the approval-gated `release` environment); the package is not on npm yet. At the first release, set `PUBLISHED` to `true` in `apps/docs/docusaurus.config.ts`.
- [x] [#11](https://github.com/rtorcato/ai-common/issues/11) Docs site at https://docs.torcato.dev/ai-common/ (`apps/docs`).
