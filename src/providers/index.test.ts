import http from 'node:http'
import type { AddressInfo } from 'node:net'
import { generateText } from 'ai'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { fetchFor, pinnedFetch } from '../net/index'
import { languageModel, listModels, providerErrorMessage } from './index'

const SECRET = 'the provider says: sk-leaked'

/** A `fetch` that records each request and answers with `body`. */
const fake = (body: unknown, status = 200) => {
	const seen: { url: string; headers: Headers }[] = []
	const fetch = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
		seen.push({ url: String(input), headers: new Headers(init?.headers) })
		return new Response(typeof body === 'string' ? body : JSON.stringify(body), { status })
	})
	return { fetch: fetch as typeof globalThis.fetch, seen }
}

const completion = {
	id: 'c',
	object: 'chat.completion',
	created: 0,
	model: 'm',
	choices: [{ index: 0, message: { role: 'assistant', content: 'hi' }, finish_reason: 'stop' }],
}
const message = {
	id: 'm',
	type: 'message',
	role: 'assistant',
	model: 'm',
	content: [{ type: 'text', text: 'hi' }],
	stop_reason: 'end_turn',
	usage: { input_tokens: 1, output_tokens: 1 },
}

afterEach(() => {
	vi.unstubAllEnvs()
	vi.restoreAllMocks()
})

describe('languageModel', () => {
	it.each([
		['anthropic', null, 'https://api.anthropic.com/v1/messages', message],
		['openai', null, 'https://api.openai.com/v1/chat/completions', completion],
		['ollama', 'http://localhost:11434', 'http://localhost:11434/v1/chat/completions', completion],
		['compatible', 'https://x.example/api', 'https://x.example/api/chat/completions', completion],
	] as const)('sends %s to its API through the given fetch', async (kind, baseUrl, url, body) => {
		const { fetch, seen } = fake(body)
		const model = languageModel({ kind, baseUrl, model: 'm' }, 'k', { fetch })
		expect((await generateText({ model, prompt: 'hello' })).text).toBe('hi')
		expect(seen.map((s) => s.url)).toEqual([url])
		const [{ headers }] = seen as [(typeof seen)[number]]
		expect(headers.get(kind === 'anthropic' ? 'x-api-key' : 'authorization')).toBe(
			kind === 'anthropic' ? 'k' : 'Bearer k'
		)
	})

	it.each(['anthropic', 'compatible'] as const)(
		'never sends the server’s own %s key or follows its env base URL',
		async (kind) => {
			for (const name of ['ANTHROPIC_API_KEY', 'ANTHROPIC_AUTH_TOKEN', 'OPENAI_API_KEY']) {
				vi.stubEnv(name, 'server-secret')
			}
			vi.stubEnv('ANTHROPIC_BASE_URL', 'https://elsewhere.example')
			vi.stubEnv('OPENAI_BASE_URL', 'https://elsewhere.example')
			const { fetch, seen } = fake(kind === 'anthropic' ? message : completion)
			const model = languageModel({ kind, baseUrl: 'https://x.example', model: 'm' }, null, {
				fetch,
			})
			await generateText({ model, prompt: 'hello' })
			expect(seen[0]?.url).not.toContain('elsewhere')
			expect(JSON.stringify([...(seen[0]?.headers ?? [])])).not.toContain('server-secret')
		}
	)

	it('works over net’s pinned fetch', async () => {
		const server = http.createServer((_req, res) => {
			res.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify(completion))
		})
		await new Promise<void>((done) => server.listen(0, '127.0.0.1', done))
		const baseUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}`
		const model = languageModel({ kind: 'ollama', baseUrl, model: 'm' }, null, {
			fetch: fetchFor('ollama'),
		})
		expect((await generateText({ model, prompt: 'hello' })).text).toBe('hi')
		server.close()
	})

	it('refuses an endpoint checkEndpoint refuses', () => {
		const { fetch } = fake({})
		expect(() =>
			languageModel({ kind: 'compatible', baseUrl: 'http://x.example', model: 'm' }, 'k', {
				fetch,
			})
		).toThrow('not allowed')
	})
})

describe('listModels', () => {
	const compatible = { kind: 'compatible', baseUrl: 'https://x.example/v1' } as const

	it.each([
		['anthropic', null, 'https://api.anthropic.com/v1/models?limit=100'],
		['openai', null, 'https://api.openai.com/v1/models'],
		['ollama', 'http://localhost:11434', 'http://localhost:11434/api/tags'],
		['compatible', 'https://x.example/v1', 'https://x.example/v1/models'],
	] as const)('asks %s for its list', async (kind, baseUrl, url) => {
		const { fetch, seen } = fake({ data: [{ id: 'b' }, { id: 'a' }, { id: 'a' }, { id: 7 }] })
		expect(await listModels({ kind, baseUrl }, 'k', { fetch })).toEqual({
			ok: true,
			value: ['a', 'b'],
		})
		expect(seen[0]?.url).toBe(url)
	})

	it('reads Ollama’s names, and sends no key when there is none', async () => {
		const { fetch, seen } = fake({ models: [{ name: 'llama' }] })
		const ollama = { kind: 'ollama', baseUrl: 'http://localhost:11434' } as const
		expect(await listModels(ollama, null, { fetch })).toEqual({ ok: true, value: ['llama'] })
		expect(seen[0]?.headers.has('authorization')).toBe(false)
	})

	it('asks for a key, and refuses a bad endpoint, before any request', async () => {
		const { fetch } = fake({})
		expect(await listModels(compatible, null, { fetch })).toEqual({
			ok: false,
			error: 'Enter the key.',
		})
		expect(await listModels({ kind: 'compatible', baseUrl: null }, 'k', { fetch })).toEqual({
			ok: false,
			error: 'The endpoint is not allowed.',
		})
		expect(fetch).not.toHaveBeenCalled()
	})

	it('never echoes what the provider sent', async () => {
		vi.spyOn(console, 'warn').mockImplementation(() => {})
		for (const { fetch } of [fake(SECRET, 401), fake(SECRET), fake('null')]) {
			const result = await listModels(compatible, 'k', { fetch })
			expect(result.ok).toBe(false)
			expect(JSON.stringify(result)).not.toContain('sk-leaked')
		}
		expect(JSON.stringify(vi.mocked(console.warn).mock.calls)).not.toContain('sk-leaked')
	})

	it('gives up on a list over the size limit', async () => {
		vi.spyOn(console, 'warn').mockImplementation(() => {})
		const { fetch } = fake({ data: [{ id: 'a' }], pad: 'x'.repeat(1_100_000) })
		expect(await listModels(compatible, 'k', { fetch })).toEqual({
			ok: false,
			error: 'The provider could not be reached.',
		})
	})

	it('passes on the message of a refusal by net', async () => {
		vi.spyOn(console, 'warn').mockImplementation(() => {})
		const config = { kind: 'compatible', baseUrl: 'https://[::ffff:1.2.3.4]' } as const
		const refusing = () => pinnedFetch('http://169.254.169.254/')
		expect(await listModels(config, 'k', { fetch: refusing })).toEqual({
			ok: false,
			error: 'That address is not allowed.',
		})
	})

	it('stops at the timeout', async () => {
		vi.spyOn(console, 'warn').mockImplementation(() => {})
		const hang = (_input: RequestInfo | URL, init?: RequestInit) =>
			new Promise<Response>((_, reject) => {
				init?.signal?.addEventListener('abort', () => reject(init.signal?.reason))
			})
		expect(await listModels(compatible, 'k', { fetch: hang, timeoutMs: 5 })).toEqual({
			ok: false,
			error: 'The provider could not be reached.',
		})
	})
})

describe('a key no header can hold', () => {
	// A wrapped paste, a CRLF one, a NUL, and characters outside Latin-1.
	const keys = ['sk-abc\ndef', 'sk-abc\r\ndef', 'sk-abc\0def', 'sk-abc\u2028def', 'sk-abc—def']
	const kinds = ['anthropic', 'openai', 'ollama', 'compatible'] as const

	it.each(keys)('is refused without being quoted: %j', async (key) => {
		for (const kind of kinds) {
			const config = { kind, baseUrl: 'https://x.example', model: 'm' }
			const { fetch } = fake({})
			const result = await listModels(config, key, { fetch })
			expect(result).toEqual({ ok: false, error: expect.stringContaining('line break') })
			let thrown = ''
			try {
				languageModel(config, key, { fetch })
			} catch (error) {
				thrown = String(error)
			}
			expect(thrown).toContain('line break')
			expect(`${JSON.stringify(result)}${thrown}`).not.toContain('sk-abc')
			expect(fetch).not.toHaveBeenCalled()
		}
	})

	it('is not confused with a key that only has space around it', async () => {
		const { fetch, seen } = fake({ data: [] })
		const config = { kind: 'anthropic', baseUrl: null, model: 'm' } as const
		expect((await listModels(config, ' sk-abc\n', { fetch })).ok).toBe(true)
		expect(seen[0]?.headers.get('x-api-key')).toBe('sk-abc')
		expect(await listModels(config, ' \n', { fetch })).toEqual({
			ok: false,
			error: 'Enter the key.',
		})
	})
})

describe('providerErrorMessage', () => {
	it.each([
		[401, 'refused the key'],
		[403, 'refused the key'],
		[404, 'no such endpoint'],
		[429, 'rate limiting'],
		[500, 'HTTP 500'],
	])('%i', (status, text) => expect(providerErrorMessage(status)).toContain(text))
})
