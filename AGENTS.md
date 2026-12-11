# Using @rtorcato/ai-common

`@rtorcato/ai-common` is the TypeScript building-blocks library for AI apps: providers, streaming, tool calls, structured output, cost tracking and a canned demo mode. It is the AI counterpart to [`@rtorcato/js-common`](https://github.com/rtorcato/js-common), ESM-only for Node.js >= 24, with one subpath export per concern and no package root export.

> **Status: scaffold.** The package ships a single `./endpoint` subpath, a stub, so the toolchain has something to build and test. The first real module lands there. The real modules are chosen in [ROADMAP.md](ROADMAP.md) and are not published yet.

## Rules

1. **Import from the subpath, never the package root.** The root has no `exports` entry, so a root import fails at resolve time (`ERR_PACKAGE_PATH_NOT_EXPORTED`) instead of silently binding nothing.

   ```ts
   // ✅ do
   import { placeholder } from '@rtorcato/ai-common/endpoint'
   // ❌ don't — there is no root export; this throws at resolve time
   import { placeholder } from '@rtorcato/ai-common'
   ```

2. **ESM only.** Load it with `import` (or a dynamic `import()` from CommonJS). `require('@rtorcato/ai-common/<module>')` fails with `ERR_PACKAGE_PATH_NOT_EXPORTED`.

3. **Every export name has exactly one home.** Once there is more than one module, no name is exported from two subpaths, so the module → exports table below is the only lookup you need.

4. **Reuse before you write.** Check [`js-common`](https://github.com/rtorcato/js-common) for general helpers (retries, timeouts, caching, errors) before adding one here. This library holds only what is specific to AI apps.

## Module → exports

Import from `@rtorcato/ai-common/<module>`.

| Module | Exports |
|---|---|
| endpoint | placeholder (a stub; replaced by the real endpoint helpers) |

## Working in this repo

See [CLAUDE.md](CLAUDE.md) for commands, code style and how to add a module, and [CONTRIBUTING.md](CONTRIBUTING.md) for the PR workflow.
