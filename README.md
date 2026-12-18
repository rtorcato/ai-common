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

TypeScript building blocks for AI apps. The first planned modules cover calling a model provider safely: endpoint rules, SSRF-safe fetch, a model factory and secret redaction. It is the AI counterpart to [`@rtorcato/js-common`](https://github.com/rtorcato/js-common).

> **Status: early.** Three modules, `endpoint`, `net` and `providers`, are in the repo. Nothing is published to npm yet. The planned modules are listed [below](#modules).

**Docs:** https://docs.torcato.dev/ai-common/

## Features

- **Tree-shakeable**: import only what you need via subpath exports
- **ESM only**: Node.js >= 24, no CommonJS build
- **No package root**: every module is its own subpath, so there is nothing to import by accident
- **TypeScript**: full type definitions, JSDoc on every public API

## Installation

Not published yet. Once it is:

```bash
npm install @rtorcato/ai-common zod
```

`zod` (v4) and `ai` (v7) are peer dependencies, so the app's own copies are used. The `providers` module also needs the two provider packages:

```bash
npm install ai @ai-sdk/anthropic @ai-sdk/openai
```

Always import from a subpath. The root has no export, so `import ... from '@rtorcato/ai-common'` fails with `ERR_PACKAGE_PATH_NOT_EXPORTED`.

```ts
import { checkEndpoint } from '@rtorcato/ai-common/endpoint'

checkEndpoint('compatible', 'https://api.example.com/v1/')
// { ok: true, url: 'https://api.example.com/v1' }
```

## Modules

`endpoint`, `net` and `providers` are available. `redact` is planned and not yet usable.

| Module | Status | What it is for |
|---|---|---|
| `endpoint` | Available | Rules for which provider endpoints are allowed. No `node:` imports, so it is safe in the browser |
| `net` | Available | SSRF-safe `fetch` for Node.js: refuses redirects and blocked addresses |
| `providers` | Available | AI SDK model factory and model listing, with the `fetch` passed in by the caller |
| `redact` | Planned, optional ([#7](https://github.com/rtorcato/ai-common/issues/7)) | Strips token-shaped strings from text before it is sent to a provider |

## Development

```bash
pnpm install
pnpm verify        # typecheck + Biome + tests
pnpm build-prod    # esbuild + tsc declarations
```

See [CONTRIBUTING.md](CONTRIBUTING.md) for the PR workflow, [CLAUDE.md](CLAUDE.md) and [AGENTS.md](AGENTS.md) for agent guidance, and [SECURITY.md](SECURITY.md) to report a vulnerability.

## License

[MIT](LICENSE)
