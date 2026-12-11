# Roadmap

This file tracks the same work as the [GitHub issues](https://github.com/rtorcato/ai-common/issues). When one changes, change the other. Issue numbers link to the source of truth.

Only the repository owner closes a milestone. Closing one releases nothing; a release is a separate, approved step.

## Now: scaffold

- [x] [#1](https://github.com/rtorcato/ai-common/issues/1) Scaffold the repo the same way as js-common: ESM-only with subpath exports, TypeScript, Biome via the repo-tooling preset, Vitest, Changesets, CI, Dependabot, agent files and brand-kit. One placeholder subpath, no feature code.

## Next: first modules

- [ ] [#2](https://github.com/rtorcato/ai-common/issues/2) Inventory the AI plumbing already written in video-ai, design-ai, sound-ai, print3d-ai and buzz-dashboard, and pick the first 2 to 4 modules.

The first modules are expected to come from this list: providers, streaming, tool calls, structured output, cost tracking and a canned demo mode. The inventory decides the order. Replace this section with the chosen modules, and delete the `./placeholder` subpath in the same PR as the first one.

## Later

- [ ] Publishing. There is no release workflow yet. What goes in first, and how the package publishes (npm OIDC trusted publishing behind an approval-gated `release` environment, like the other torcato.dev libraries), is decided with the repository owner.
- [ ] Docs site, once there is more than one module to document.
