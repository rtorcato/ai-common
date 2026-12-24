// Rules for which model provider endpoints an app may use. Extracted from buzz-dashboard.
// No network, no secrets and no `node:` imports, so client components can import it.
import { z } from 'zod'

/**
 * The supported provider kinds.
 *
 * @example
 * ```typescript
 * import { PROVIDER_KINDS } from '@rtorcato/ai-common/endpoint'
 *
 * PROVIDER_KINDS // ['anthropic', 'openai', 'ollama', 'compatible']
 * ```
 */
export const PROVIDER_KINDS = ['anthropic', 'openai', 'ollama', 'compatible'] as const

/**
 * One of {@link PROVIDER_KINDS}.
 *
 * @example
 * ```typescript
 * import type { ProviderKind } from '@rtorcato/ai-common/endpoint'
 *
 * const kind: ProviderKind = 'ollama'
 * ```
 */
export type ProviderKind = (typeof PROVIDER_KINDS)[number]

/**
 * A display name for each provider kind.
 *
 * @example
 * ```typescript
 * import { KIND_LABEL } from '@rtorcato/ai-common/endpoint'
 *
 * KIND_LABEL.compatible // 'OpenAI-compatible'
 * ```
 */
export const KIND_LABEL: Record<ProviderKind, string> = {
	anthropic: 'Anthropic',
	openai: 'OpenAI',
	ollama: 'Ollama',
	compatible: 'OpenAI-compatible',
}

/**
 * Anthropic and OpenAI go to a fixed base URL; a user can't point them elsewhere.
 *
 * @example
 * ```typescript
 * import { FIXED_URL } from '@rtorcato/ai-common/endpoint'
 *
 * FIXED_URL.anthropic // 'https://api.anthropic.com'
 * FIXED_URL.ollama // undefined
 * ```
 */
export const FIXED_URL: Partial<Record<ProviderKind, string>> = {
	anthropic: 'https://api.anthropic.com',
	openai: 'https://api.openai.com',
}

/**
 * The shape of a provider configuration. It validates types and lengths only: run `baseUrl`
 * through {@link checkEndpoint} before connecting to it.
 *
 * @example
 * ```typescript
 * import { ProviderConfigSchema } from '@rtorcato/ai-common/endpoint'
 *
 * ProviderConfigSchema.parse({ kind: 'anthropic', model: 'my-model' })
 * // { kind: 'anthropic', baseUrl: null, model: 'my-model' }
 * ```
 */
export const ProviderConfigSchema = z.object({
	kind: z.enum(PROVIDER_KINDS),
	baseUrl: z.string().trim().max(500).nullable().default(null),
	model: z.string().trim().min(1).max(200),
})

/**
 * A provider configuration accepted by {@link ProviderConfigSchema}.
 *
 * @example
 * ```typescript
 * import type { ProviderConfig } from '@rtorcato/ai-common/endpoint'
 *
 * const config: ProviderConfig = { kind: 'ollama', baseUrl: 'http://localhost:11434', model: 'm' }
 * ```
 */
export type ProviderConfig = z.infer<typeof ProviderConfigSchema>

/**
 * Whether a provider kind needs an API key. A local Ollama does not.
 *
 * @example
 * ```typescript
 * import { needsKey } from '@rtorcato/ai-common/endpoint'
 *
 * needsKey('openai') // true
 * needsKey('ollama') // false
 * ```
 *
 * @param kind - The provider kind.
 * @returns `true` if requests need a key.
 */
export function needsKey(kind: ProviderKind): boolean {
	return kind !== 'ollama'
}

/**
 * The last (at most) 4 characters of a key, safe to show a user. A key of 4 characters or fewer
 * comes back whole.
 *
 * @example
 * ```typescript
 * import { keyHint } from '@rtorcato/ai-common/endpoint'
 *
 * keyHint('sk-ant-abcdef1234') // '1234'
 * ```
 *
 * @param key - The API key.
 * @returns The end of the trimmed key.
 */
export function keyHint(key: string): string {
	return key.trim().slice(-4)
}

/**
 * Where the prompt goes, in words. A local model stays on the server's side.
 *
 * @example
 * ```typescript
 * import { destinationOf } from '@rtorcato/ai-common/endpoint'
 *
 * destinationOf('compatible', 'https://api.example.com/v1') // 'goes to api.example.com'
 * destinationOf('ollama', 'http://localhost:11434') // 'stays on this server'
 * ```
 *
 * @param kind - The provider kind.
 * @param baseUrl - The configured endpoint; only read for `compatible`.
 * @returns A short phrase to show before anything is sent.
 */
export function destinationOf(kind: ProviderKind, baseUrl: string | null): string {
	if (kind === 'ollama') return 'stays on this server'
	if (kind === 'compatible') {
		try {
			return `goes to ${new URL(baseUrl ?? '').host}`
		} catch {
			return 'goes to your endpoint'
		}
	}
	return `goes to ${KIND_LABEL[kind]}`
}

// Not node:net: client components import this file, and a browser bundle can't take Node built-ins.
const V4 = /^(?:(?:25[0-5]|2[0-4]\d|1?\d?\d)\.){3}(?:25[0-5]|2[0-4]\d|1?\d?\d)$/

// The URL parser writes each IPv6 address one way (RFC 5952, an embedded IPv4 as hex) and throws
// on anything that isn't one, so the checks below only have to match that spelling.
function canonicalV6(s: string): string | null {
	// Keeps `]`, `/` and friends away from the parser, which would read past the address.
	if (!/^[0-9a-f:.]+$/i.test(s)) return null
	try {
		return new URL(`http://[${s}]`).hostname.slice(1, -1)
	} catch {
		return null
	}
}

function isBlockedV4(a: string): boolean {
	const [o1 = 0, o2 = 0] = a.split('.').map(Number)
	return (
		o1 === 0 ||
		(o1 === 169 && o2 === 254) ||
		a === '100.100.100.200' ||
		a === '192.0.0.192' ||
		o1 >= 224
	)
}

// The eight 16-bit groups of an address as canonicalV6 writes it: hex only, at most one `::`.
function groupsOf(v6: string): number[] {
	const [head, tail] = v6
		.split('::')
		.map((part) => (part ? part.split(':').map((g) => Number.parseInt(g, 16)) : []))
	if (!tail) return head ?? []
	const zeros = new Array<number>(8 - (head?.length ?? 0) - tail.length).fill(0)
	return [...(head ?? []), ...zeros, ...tail]
}

// IPv6 ranges that carry an IPv4 address which a translator or tunnel sends the traffic on to:
// the leading groups that mark each range, and the group where the IPv4 address starts.
const EMBEDDED_V4: [prefix: number[], at: number][] = [
	[[0, 0, 0, 0, 0, 0xffff], 6], // IPv4-mapped, ::ffff:0:0/96
	[[0, 0, 0, 0, 0xffff, 0], 6], // IPv4-translated, ::ffff:0:0:0/96
	[[0, 0, 0, 0, 0, 0], 6], // IPv4-compatible, ::/96
	[[0x64, 0xff9b, 0, 0, 0, 0], 6], // NAT64, 64:ff9b::/96
	[[0x2002], 1], // 6to4, 2002::/16
]

// AWS instance metadata and EKS Pod Identity, and GCE metadata.
const METADATA_V6 = new Set(['fd00:ec2::254', 'fd00:ec2::23', 'fd20:ce::254'])

// A loop, not a `+$` regex: that one takes quadratic time on a long run that isn't at the end.
function trimEnd(s: string, char: string): string {
	let end = s.length
	while (s[end - 1] === char) end--
	return s.slice(0, end)
}

/**
 * Whether an IP address is link-local, cloud metadata, multicast or unspecified, which a custom
 * endpoint may never reach. Loopback and private ranges are allowed, for a local Ollama. Anything
 * that is not an IP address is blocked.
 *
 * An IPv6 address that carries an IPv4 one (IPv4-mapped, -translated or -compatible, NAT64
 * `64:ff9b::/96` or 6to4) is judged by that IPv4 address. All of `64:ff9b:1::/48` is blocked. A
 * network's own NAT64 prefix can't be recognised.
 *
 * @example
 * ```typescript
 * import { isBlockedIp } from '@rtorcato/ai-common/endpoint'
 *
 * isBlockedIp('169.254.169.254') // true
 * isBlockedIp('192.168.1.20') // false
 * isBlockedIp('64:ff9b::a9fe:a9fe') // true: 169.254.169.254 behind NAT64
 * ```
 *
 * @param ip - An IPv4 or IPv6 address, with or without brackets.
 * @returns `true` if the address must not be connected to.
 */
export function isBlockedIp(ip: string): boolean {
	const a = ip.replace(/^\[|\]$/g, '')
	if (V4.test(a)) return isBlockedV4(a)
	const v6 = canonicalV6(a)
	if (v6 === null) return true
	// Loopback sits inside ::/96 but carries no IPv4 address.
	if (v6 === '::1') return false
	const g = groupsOf(v6)
	// 64:ff9b:1::/48 is each network's own NAT64 space, so where the IPv4 sits isn't known.
	if (g[0] === 0x64 && g[1] === 0xff9b && g[2] === 1) return true
	const range = EMBEDDED_V4.find(([prefix]) => prefix.every((group, i) => g[i] === group))
	if (range) {
		const [hi = 0, lo = 0] = g.slice(range[1])
		return isBlockedV4(`${hi >> 8}.${hi & 255}.${lo >> 8}.${lo & 255}`)
	}
	// fe80::/10 (link-local) and ff00::/8 (multicast).
	return /^fe[89ab][0-9a-f]:/.test(v6) || /^ff[0-9a-f]{2}:/.test(v6) || METADATA_V6.has(v6)
}

const METADATA_HOSTS = new Set(['metadata.google.internal', 'metadata', 'instance-data'])

/**
 * The result of {@link checkEndpoint}: the normalised URL, or why it was refused.
 *
 * @example
 * ```typescript
 * import { checkEndpoint, type EndpointCheck } from '@rtorcato/ai-common/endpoint'
 *
 * const result: EndpointCheck = checkEndpoint('openai', null)
 * ```
 */
export type EndpointCheck = { ok: true; url: string } | { ok: false; reason: string }

/**
 * The base URL a provider may use. Anthropic and OpenAI get their fixed URL; a `compatible`
 * endpoint must be https; Ollama may be http. Userinfo, query and fragment are refused, and a
 * literal blocked IP or metadata name fails here.
 *
 * This checks the text of the URL only. A name that *resolves* to a blocked address has to be
 * caught at connect time, by checking the resolved address with {@link isBlockedIp}.
 *
 * @example
 * ```typescript
 * import { checkEndpoint } from '@rtorcato/ai-common/endpoint'
 *
 * checkEndpoint('compatible', 'https://api.example.com/v1/')
 * // { ok: true, url: 'https://api.example.com/v1' }
 * checkEndpoint('compatible', 'http://api.example.com')
 * // { ok: false, reason: 'Use an https URL.' }
 * ```
 *
 * @param kind - The provider kind.
 * @param raw - The URL a user typed; ignored for Anthropic and OpenAI.
 * @returns The URL to use, or the reason to show the user.
 */
export function checkEndpoint(kind: ProviderKind, raw: string | null | undefined): EndpointCheck {
	const fixed = FIXED_URL[kind]
	if (fixed) return { ok: true, url: fixed }
	let u: URL
	try {
		u = new URL((raw ?? '').trim())
	} catch {
		return { ok: false, reason: 'Enter the endpoint as a full URL.' }
	}
	if (u.protocol !== 'https:' && !(kind === 'ollama' && u.protocol === 'http:')) {
		return {
			ok: false,
			reason: kind === 'ollama' ? 'Use an http or https URL.' : 'Use an https URL.',
		}
	}
	if (u.username || u.password || u.search || u.hash) {
		return { ok: false, reason: 'Leave credentials, query and fragment out of the URL.' }
	}
	// A trailing dot names the same host. An IPv6 host keeps its brackets; the parser only lets a
	// valid address through, so anything else here is a name or a dotted IPv4.
	const host = trimEnd(u.hostname, '.')
	const literal = host.startsWith('[') || V4.test(host)
	if (METADATA_HOSTS.has(host) || (literal && isBlockedIp(host))) {
		return { ok: false, reason: 'That address is not allowed.' }
	}
	return { ok: true, url: `${u.origin}${trimEnd(u.pathname, '/')}` }
}
