// Every call to a provider goes through here. Redirects are never followed. A custom endpoint is
// resolved once, every address is checked, and the request goes to an address that was checked, so
// DNS rebinding can't swap it afterwards. Node.js only. Extracted from buzz-dashboard.
import { lookup } from 'node:dns/promises'
import http from 'node:http'
import https from 'node:https'
import { isIP, type LookupFunction } from 'node:net'
import { Readable } from 'node:stream'
import { isBlockedIp, type ProviderKind } from '../endpoint/index.js'

/**
 * A request this module refused or could not complete. Its message is safe to show a user.
 *
 * @example
 * ```typescript
 * import { AiNetError, pinnedFetch } from '@rtorcato/ai-common/net'
 *
 * try {
 *   await pinnedFetch('http://169.254.169.254/')
 * } catch (error) {
 *   if (error instanceof AiNetError) console.log(error.message) // 'That address is not allowed.'
 * }
 * ```
 */
export class AiNetError extends Error {
	// `providers` recognises these by name, without importing this Node-only module.
	override name = 'AiNetError'
}

/**
 * `fetch` for the fixed Anthropic and OpenAI URLs: redirects are refused. It does not check the
 * address, so never give it a URL a user typed; use {@link pinnedFetch} for those.
 *
 * @example
 * ```typescript
 * import { fixedFetch } from '@rtorcato/ai-common/net'
 *
 * await fixedFetch('https://api.anthropic.com/v1/models', { headers: { 'x-api-key': key } })
 * ```
 */
export const fixedFetch: typeof fetch = (input, init) =>
	fetch(input, { ...init, redirect: 'error' })

type Address = { address: string; family: 4 | 6 }

async function checkedAddresses(host: string): Promise<[Address, ...Address[]]> {
	const bare = host.replace(/^\[|\]$/g, '')
	const literal = isIP(bare)
	const found = literal
		? [{ address: bare, family: literal }]
		: await lookup(bare, { all: true, verbatim: true })
	if (found.some((a) => isBlockedIp(a.address))) {
		throw new AiNetError('That address is not allowed.')
	}
	const [first, ...rest] = found as Address[]
	if (!first) throw new AiNetError('The host did not resolve.')
	return [first, ...rest]
}

/**
 * The address to connect to for `host`. Every address the name resolves to is checked with
 * `isBlockedIp`, and one blocked address refuses the host.
 *
 * @example
 * ```typescript
 * import { checkedAddress } from '@rtorcato/ai-common/net'
 *
 * await checkedAddress('127.0.0.1') // { address: '127.0.0.1', family: 4 }
 * await checkedAddress('169.254.169.254') // throws AiNetError
 * ```
 *
 * @param host - A hostname or IP address, with or without brackets.
 * @returns The first address of the host.
 * @throws {@link AiNetError} if an address is blocked or there is none.
 */
export async function checkedAddress(host: string): Promise<Address> {
	const [first] = await checkedAddresses(host)
	return first
}

// Answers the connection's own DNS lookup with the addresses that were already checked. Node asks
// for all of them when it tries IPv6 and IPv4 in turn (the default), and for one otherwise.
const pinTo =
	(addresses: [Address, ...Address[]]): LookupFunction =>
	(_host, options, callback) => {
		if (options.all) callback(null, addresses)
		else callback(null, addresses[0].address, addresses[0].family)
	}

function toResponse(res: http.IncomingMessage): Response {
	const status = res.statusCode ?? 502
	if (status >= 300 && status < 400) throw new AiNetError('The endpoint tried to redirect.')
	const headers = new Headers()
	for (const [k, v] of Object.entries(res.headers)) {
		if (v !== undefined) headers.set(k, Array.isArray(v) ? v.join(', ') : v)
	}
	if (status === 204 || status === 205) {
		res.resume()
		return new Response(null, { status, headers })
	}
	const body = Readable.toWeb(res) as unknown as ReadableStream<Uint8Array>
	return new Response(body, { status, headers })
}

/**
 * `fetch` for an endpoint a user chose (`ollama` and `compatible`). The host is resolved once, every
 * address is checked, the connection goes to a checked address, and redirects are refused. Each
 * call opens its own connection. Loopback and private addresses are allowed, for a local Ollama.
 *
 * It does not check the scheme: run the URL through `checkEndpoint` first. It sends no
 * `accept-encoding` and does not decompress, and it has no timeout of its own, so pass a `signal`.
 *
 * @example
 * ```typescript
 * import { pinnedFetch } from '@rtorcato/ai-common/net'
 *
 * const res = await pinnedFetch('http://localhost:11434/api/tags', {
 *   signal: AbortSignal.timeout(5000),
 * })
 * ```
 *
 * @throws {@link AiNetError} if the address is blocked, the endpoint redirects or its response
 * can't be read.
 */
export const pinnedFetch: typeof fetch = async (input, init) => {
	// A Request reads every form of `input` and `init` the way the global fetch does.
	const request = new Request(input, init)
	const url = new URL(request.url)
	if (url.protocol !== 'https:' && url.protocol !== 'http:') {
		throw new AiNetError('Unsupported URL.')
	}
	const hostname = url.hostname.replace(/^\[|\]$/g, '')
	const addresses = await checkedAddresses(hostname)
	const body = request.body ? Buffer.from(await request.arrayBuffer()) : undefined
	const signal = init?.signal ?? (input instanceof Request ? input.signal : undefined)
	const mod = url.protocol === 'https:' ? https : http
	return new Promise<Response>((resolve, reject) => {
		const req = mod.request(
			{
				protocol: url.protocol,
				hostname,
				port: url.port || undefined,
				path: `${url.pathname}${url.search}`,
				method: request.method,
				headers: Object.fromEntries(request.headers),
				// Never a pooled socket: one opened elsewhere in the process was not checked.
				agent: false,
				lookup: pinTo(addresses),
				servername: isIP(hostname) ? undefined : hostname,
				signal,
			},
			(res) => {
				// A throw in here would be uncaught and end the process.
				try {
					resolve(toResponse(res))
				} catch (error) {
					res.destroy()
					reject(
						error instanceof AiNetError
							? error
							: new AiNetError('The endpoint sent a response that could not be read.')
					)
				}
			}
		)
		req.on('error', reject)
		// A 101 with upgrade headers arrives here and never as a response, and by then the socket is
		// no longer the request's, so neither `error` nor the signal would settle the promise.
		req.on('upgrade', (_res, socket) => {
			socket.destroy()
			reject(new AiNetError('The endpoint tried to switch protocols.'))
		})
		if (body) req.write(body)
		req.end()
	})
}

/**
 * The `fetch` for a provider of this kind: {@link fixedFetch} for Anthropic and OpenAI,
 * {@link pinnedFetch} for everything else.
 *
 * @example
 * ```typescript
 * import { fetchFor, fixedFetch, pinnedFetch } from '@rtorcato/ai-common/net'
 *
 * fetchFor('openai') === fixedFetch // true
 * fetchFor('ollama') === pinnedFetch // true
 * ```
 *
 * @param kind - The provider kind.
 * @returns The `fetch` to use for its requests.
 */
export const fetchFor = (kind: ProviderKind): typeof fetch =>
	kind === 'anthropic' || kind === 'openai' ? fixedFetch : pinnedFetch
