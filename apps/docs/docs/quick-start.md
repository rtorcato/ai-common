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
blocked address, so code that opens the connection has to run `isBlockedIp` on the
resolved IP and connect to that same address, without following redirects.

```ts
import { lookup } from 'node:dns/promises'
import { isBlockedIp } from '@rtorcato/ai-common/endpoint'

// `hostname` keeps the brackets on an IPv6 literal, which `lookup` can't resolve.
const host = new URL(endpoint.url).hostname.replace(/^\[|\]$/g, '')
const { address } = await lookup(host)
if (isBlockedIp(address)) throw new Error('That address is not allowed.')
// Connect to `address`; a second lookup could return a different one.
```

The planned `net` module ([#5](https://github.com/rtorcato/ai-common/issues/5)) will do this for you.
