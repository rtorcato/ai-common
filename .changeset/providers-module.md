---
"@rtorcato/ai-common": minor
---

Add the `providers` module: `languageModel`, `listModels` and `providerErrorMessage`, extracted from buzz-dashboard. You pass the `fetch`; on a server use `fetchFor(kind)` from `net`. `ai` (v7) is a new peer dependency, `@ai-sdk/anthropic` and `@ai-sdk/openai` (v4) are optional peers needed only by this module, and `zod` must now be 4.1.8 or later, as the AI SDK requires.
