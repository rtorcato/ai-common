# Using @rtorcato/ai-common

`@rtorcato/ai-common` is a TypeScript building-blocks library for AI apps. It is the AI counterpart to [`@rtorcato/js-common`](https://github.com/rtorcato/js-common), ESM-only for Node.js >= 24, with one subpath export per concern and no package root export.

> **Status: early.** The package ships three subpaths, `./endpoint`, `./net` and `./providers`. Nothing is published yet. `zod` (v4) and `ai` (v7) are peer dependencies: install them alongside. `providers` also needs `@ai-sdk/anthropic` and `@ai-sdk/openai`.

## Rules

1. **Import from the subpath, never the package root.** The root has no `exports` entry, so a root import fails at resolve time (`ERR_PACKAGE_PATH_NOT_EXPORTED`) instead of silently binding nothing.

   ```ts
   // ✅ do
   import { checkEndpoint } from '@rtorcato/ai-common/endpoint'
   // ❌ don't — there is no root export; this throws at resolve time
   import { checkEndpoint } from '@rtorcato/ai-common'
   ```

2. **ESM only.** Load it with `import` (or a dynamic `import()` from CommonJS). `require('@rtorcato/ai-common/<module>')` fails with `ERR_PACKAGE_PATH_NOT_EXPORTED`.

3. **Every export name has exactly one home.** Once there is more than one module, no name is exported from two subpaths, so the module → exports table below is the only lookup you need.

4. **Reuse before you write.** Check [`js-common`](https://github.com/rtorcato/js-common) for general helpers (retries, timeouts, caching, errors) before adding one here. This library holds only what is specific to AI apps.

## Module → exports

Import from `@rtorcato/ai-common/<module>`.

`endpoint` is safe in the browser; `net` is Node.js only. `checkEndpoint` checks the URL text only, so connect with `fetchFor(kind)` from `net`, which checks the resolved address. Don't write your own.

| Module | Exports |
|---|---|
| endpoint | PROVIDER_KINDS, ProviderKind, KIND_LABEL, FIXED_URL, ProviderConfigSchema, ProviderConfig, needsKey, keyHint, destinationOf, isBlockedIp, checkEndpoint, EndpointCheck |
| net | AiNetError, fixedFetch, pinnedFetch, checkedAddress, fetchFor |
| providers | languageModel, listModels, providerErrorMessage, ProviderResult |

### Planned (not available, do not import)

| Module | Issue | What it is for |
|---|---|---|
| redact | [#7](https://github.com/rtorcato/ai-common/issues/7) (optional) | Secret redaction for text sent to a provider |

## Working in this repo

See [CLAUDE.md](CLAUDE.md) for commands, code style and how to add a module, and [CONTRIBUTING.md](CONTRIBUTING.md) for the PR workflow.
