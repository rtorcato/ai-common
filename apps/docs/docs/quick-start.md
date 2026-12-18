---
title: Quick start
description: Validate a provider configuration and its endpoint before connecting.
---

# Quick start

Validate what a user typed, then check the URL before anything connects to it.

```ts title="provider.ts"
import {
  checkEndpoint,
  destinationOf,
  needsKey,
  ProviderConfigSchema,
} from '@rtorcato/ai-common/endpoint'

const config = ProviderConfigSchema.parse({
  kind: 'ollama',
  baseUrl: 'http://localhost:11434',
  model: 'llama3.3',
})

const endpoint = checkEndpoint(config.kind, config.baseUrl)
if (!endpoint.ok) throw new Error(endpoint.reason)

needsKey(config.kind) // false
destinationOf(config.kind, endpoint.url) // 'stays on this server'
```

## Check the address you connect to

`checkEndpoint` reads the text of the URL only. A hostname can still resolve to a
blocked address, so connect with the `net` module (Node.js only). It checks every
address the name resolves to, connects to one it checked, and refuses redirects.

```ts
import { fetchFor } from '@rtorcato/ai-common/net'
import { languageModel, listModels } from '@rtorcato/ai-common/providers'
import { generateText } from 'ai'

const fetch = fetchFor(config.kind)

const models = await listModels(config, null, { fetch })
if (!models.ok) throw new Error(models.error)

const model = languageModel(config, null, { fetch })
const { text } = await generateText({ model, prompt: 'Hello' })
```
