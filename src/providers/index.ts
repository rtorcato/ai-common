// Talking to a model provider through the AI SDK. No `node:` imports and no `fetch` of its own: the
// caller passes one, so a server gives it `fetchFor(kind)` from `net`. A provider's error body is
// never passed on; callers get one of the fixed messages here. Extracted from buzz-dashboard.
import { createAnthropic } from '@ai-sdk/anthropic'
import { createOpenAI } from '@ai-sdk/openai'
import type { LanguageModel } from 'ai'
import {
	checkEndpoint,
	FIXED_URL,
	needsKey,
	type ProviderConfig,
	type ProviderKind,
} from '../endpoint/index.js'

const MAX_LIST_BYTES = 1_000_000

/**
 * A value, or a message that is safe to show a user.
 *
 * @example
 * ```typescript
 * import type { ProviderResult } from '@rtorcato/ai-common/providers'
 *
 * const result: ProviderResult<string[]> = { ok: false, error: 'Enter the key.' }
 * ```
 */
export type ProviderResult<T> = { ok: true; value: T } | { ok: false; error: string }

/**
 * A fixed message for a provider's HTTP status. It never includes anything the provider sent.
 *
 * @example
 * ```typescript
 * import { providerErrorMessage } from '@rtorcato/ai-common/providers'
 *
 * providerErrorMessage(429) // 'The provider is rate limiting. Try again shortly.'
 * ```
 *
 * @param status - The HTTP status of the provider's response.
 * @returns A message to show the user.
 */
export function providerErrorMessage(status: number): string {
	if (status === 401 || status === 403) return 'The provider refused the key.'
	if (status === 404) return 'The provider has no such endpoint. Check the URL.'
	if (status === 429) return 'The provider is rate limiting. Try again shortly.'
	return `The provider answered HTTP ${status}.`
}

const BAD_KEY = 'The key has a line break or another character that a key cannot contain.'

// `Headers` throws on a line break or a non-Latin-1 character and quotes the value, key and all, so
// every key passes here before it goes into one. `undefined` means the key can't be used.
function cleanKey(key: string | null): string | null | undefined {
	const trimmed = key?.trim() || null
	return trimmed === null || /^[\x20-\x7e]+$/.test(trimmed) ? trimmed : undefined
}

// The OpenAI-style API root: Ollama and OpenAI take `/v1`, a compatible URL is used as typed.
const apiRoot = (kind: ProviderKind, url: string) => (kind === 'compatible' ? url : `${url}/v1`)

/**
 * The AI SDK model for a provider configuration. The key and URL come only from the arguments,
 * never from environment variables.
 *
 * An error the model throws later carries the provider's own words. Don't show it: pass its
 * status to {@link providerErrorMessage}.
 *
 * @example
 * ```typescript
 * import { fetchFor } from '@rtorcato/ai-common/net'
 * import { languageModel } from '@rtorcato/ai-common/providers'
 * import { generateText } from 'ai'
 *
 * const config = { kind: 'ollama', baseUrl: 'http://localhost:11434', model: 'llama3.3' } as const
 * const model = languageModel(config, null, { fetch: fetchFor(config.kind) })
 * const { text } = await generateText({ model, prompt: 'Hello' })
 * ```
 *
 * @param config - The provider kind, endpoint and model.
 * @param key - The API key, or `null` for a provider that needs none.
 * @param options - `fetch` makes every request. On a server pass `fetchFor(config.kind)`: it is
 * what keeps a user's URL from reaching a blocked address.
 * @returns A model for `generateText`, `streamText` and the rest.
 * @throws If `checkEndpoint` refuses the URL, or the key holds a character no key can. Neither
 * message quotes the key.
 */
export function languageModel(
	config: ProviderConfig,
	key: string | null,
	options: { fetch: typeof fetch }
): LanguageModel {
	const endpoint = checkEndpoint(config.kind, config.baseUrl)
	if (!endpoint.ok) throw new Error('The endpoint is not allowed.')
	const apiKey = cleanKey(key)
	if (apiKey === undefined) throw new Error(BAD_KEY)
	// An empty string, not `undefined`, or the SDK would read the server's own key from the env.
	if (config.kind === 'anthropic') {
		return createAnthropic({
			apiKey: apiKey ?? '',
			baseURL: `${FIXED_URL.anthropic}/v1`,
			fetch: options.fetch,
		})(config.model)
	}
	return createOpenAI({
		apiKey: apiKey ?? 'none',
		baseURL: apiRoot(config.kind, endpoint.url),
		fetch: options.fetch,
	}).chat(config.model)
}

// Reads at most `MAX_LIST_BYTES`, so an endpoint can't fill the memory with an endless list.
async function readCapped(res: Response): Promise<string> {
	const decoder = new TextDecoder()
	let text = ''
	let bytes = 0
	for await (const chunk of res.body ?? []) {
		bytes += chunk.byteLength
		// Leaving the loop cancels the body.
		if (bytes > MAX_LIST_BYTES) throw new Error('List too long.')
		text += decoder.decode(chunk, { stream: true })
	}
	return text + decoder.decode()
}

/**
 * The model ids the key can use, sorted. Also the "is it reachable" check.
 *
 * @example
 * ```typescript
 * import { fetchFor } from '@rtorcato/ai-common/net'
 * import { listModels } from '@rtorcato/ai-common/providers'
 *
 * const result = await listModels({ kind: 'ollama', baseUrl: 'http://localhost:11434' }, null, {
 *   fetch: fetchFor('ollama'),
 * })
 * if (result.ok) console.log(result.value)
 * ```
 *
 * @param config - The provider kind and endpoint; no model is needed yet.
 * @param key - The API key, or `null` for a provider that needs none.
 * @param options - `fetch` as for {@link languageModel}; `timeoutMs` defaults to 10000.
 * @returns The ids, or a message to show the user. It does not throw for a provider's failure.
 */
export async function listModels(
	config: Pick<ProviderConfig, 'kind' | 'baseUrl'>,
	key: string | null,
	options: { fetch: typeof fetch; timeoutMs?: number }
): Promise<ProviderResult<string[]>> {
	const { kind, baseUrl } = config
	const endpoint = checkEndpoint(kind, baseUrl)
	if (!endpoint.ok) return { ok: false, error: 'The endpoint is not allowed.' }
	const apiKey = cleanKey(key)
	if (apiKey === undefined) return { ok: false, error: BAD_KEY }
	if (needsKey(kind) && !apiKey) return { ok: false, error: 'Enter the key.' }
	const { url } = endpoint
	const path = {
		anthropic: `${url}/v1/models?limit=100`,
		openai: `${url}/v1/models`,
		ollama: `${url}/api/tags`,
		compatible: `${url}/models`,
	}[kind]
	const headers = new Headers({ accept: 'application/json' })
	if (kind === 'anthropic') {
		headers.set('x-api-key', apiKey ?? '')
		headers.set('anthropic-version', '2023-06-01')
	} else if (apiKey) {
		headers.set('authorization', `Bearer ${apiKey}`)
	}
	try {
		const res = await options.fetch(path, {
			headers,
			signal: AbortSignal.timeout(options.timeoutMs ?? 10_000),
		})
		if (!res.ok) {
			await res.body?.cancel().catch(() => {})
			return { ok: false, error: providerErrorMessage(res.status) }
		}
		const json = JSON.parse(await readCapped(res)) as {
			data?: { id?: unknown }[]
			models?: { name?: unknown }[]
		}
		const ids = [
			...(json.data ?? []).map((m) => m.id),
			...(json.models ?? []).map((m) => m.name),
		].filter((x): x is string => typeof x === 'string' && x.length > 0 && x.length < 200)
		return { ok: true, value: [...new Set(ids)].sort() }
	} catch (error) {
		// The name only: a message could quote the response or the request.
		const name = error instanceof Error ? error.name : 'error'
		console.warn('ai-common: provider check failed:', name)
		// `net`'s own messages are fixed text. Matched by name: importing it would pull in `node:`.
		return {
			ok: false,
			error:
				error instanceof Error && name === 'AiNetError'
					? error.message
					: 'The provider could not be reached.',
		}
	}
}
