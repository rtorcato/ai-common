<!-- brand-kit:banner:start -->
<picture>
  <source media="(max-width: 640px)" srcset="./brand/banner-mobile.png">
  <img src="./brand/banner.png" alt="TypeScript building blocks for AI apps" width="1600">
</picture>
<!-- brand-kit:banner:end -->

# ai-common

[![CI](https://github.com/rtorcato/ai-common/actions/workflows/ci.yml/badge.svg)](https://github.com/rtorcato/ai-common/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![TypeScript](https://img.shields.io/badge/TypeScript-Ready-blue.svg)](https://www.typescriptlang.org/)
[![Node.js](https://img.shields.io/badge/Node.js-%3E%3D24.0.0-brightgreen.svg)](https://nodejs.org/)

TypeScript building blocks for AI apps: providers, streaming, tool calls, structured output, cost tracking and a canned demo mode. It is the AI counterpart to [`@rtorcato/js-common`](https://github.com/rtorcato/js-common).

> **Status: scaffold.** The repo is set up (tooling, CI, agent files) but ships no feature code yet, and nothing is published to npm. The package contains a single `./endpoint` subpath, a stub the first real module will replace. What goes in first is tracked in [ROADMAP.md](ROADMAP.md).

## Features

- **Tree-shakeable**: import only what you need via subpath exports
- **ESM only**: Node.js >= 24, no CommonJS build
- **No package root**: every module is its own subpath, so there is nothing to import by accident
- **TypeScript**: full type definitions, JSDoc on every public API

## Installation

Not published yet. Once it is:

```bash
npm install @rtorcato/ai-common
```

Always import from a subpath. The root has no export, so `import ... from '@rtorcato/ai-common'` fails with `ERR_PACKAGE_PATH_NOT_EXPORTED`.

```ts
import { placeholder } from '@rtorcato/ai-common/endpoint'
```

## Modules

| Module | Exports |
|---|---|
| `endpoint` | `placeholder` (a stub; replaced by the real endpoint helpers) |

## Development

```bash
pnpm install
pnpm verify        # typecheck + Biome + tests
pnpm build-prod    # esbuild + tsc declarations
```

See [CONTRIBUTING.md](CONTRIBUTING.md) for the PR workflow, [CLAUDE.md](CLAUDE.md) and [AGENTS.md](AGENTS.md) for agent guidance, and [SECURITY.md](SECURITY.md) to report a vulnerability.

## License

[MIT](LICENSE)
