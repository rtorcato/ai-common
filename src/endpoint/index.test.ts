import { describe, expect, it } from 'vitest'
import {
	checkEndpoint,
	destinationOf,
	isBlockedIp,
	keyHint,
	needsKey,
	PROVIDER_KINDS,
	ProviderConfigSchema,
} from './index'

describe('isBlockedIp', () => {
	it.each([
		'169.254.169.254',
		'169.254.0.1',
		'100.100.100.200',
		'192.0.0.192',
		'0.0.0.0',
		'fe80::1',
		'fd00:ec2::254',
		'::ffff:169.254.169.254',
		'::ffff:a9fe:a9fe',
		'ff02::1',
		'::',
		'fd00:ec2::23',
		'fd20:ce::254',
		'0:0:0:0:0:ffff:a9fe:a9fe',
		'0:0:0:0:0:0:0:0',
		'fd00:0ec2::0254',
		'FE80:0:0:0:0:0:0:1',
		'[::ffff:a9fe:a9fe]',
		':',
		'a:b',
		':::',
		'::1]:80/x',
		'fe80::1%en0',
		'127.1',
		'example.com',
		'',
		// NAT64
		'64:ff9b::a9fe:a9fe',
		'64:ff9b::169.254.169.254',
		'64:ff9b::a9fe:0',
		'64:ff9b::6464:64c8',
		'64:ff9b::',
		'64:ff9b:1::a9fe:a9fe',
		'64:ff9b:1::5db8:d822',
		'64:ff9b:1:a9fe:a9:fe00::',
		// 6to4
		'2002:a9fe:a9fe::',
		'2002:a9fe:a9fe:1:2:3:4:5',
		'2002:e000:1::1',
		'2002::1',
		// IPv4-compatible
		'::169.254.169.254',
		'::a9fe:a9fe',
		'::a9fe:0',
		'::2',
		// IPv4-translated
		'::ffff:0:a9fe:a9fe',
		'::ffff:0:169.254.169.254',
		'0:0:0:0:ffff:0:a9fe:a9fe',
		'::ffff:0:0:0',
	])('blocks %s', (ip) => expect(isBlockedIp(ip)).toBe(true))
	it.each([
		'127.0.0.1',
		'::1',
		'0:0:0:0:0:0:0:1',
		'::ffff:127.0.0.1',
		'192.168.1.20',
		'10.0.0.5',
		'93.184.216.34',
		'2606:4700::1111',
		'ff::1',
		'fe8::1',
		// A public or private address stays allowed, so DNS64 networks still work.
		'64:ff9b::5db8:d822',
		'64:ff9b::c0a8:114',
		'2002:5db8:d822::1',
		'::5db8:d822',
		'::ffff:0:5db8:d822',
		// Next to the ranges above, but outside them.
		'64:ff9b:2::a9fe:a9fe',
		'64:ff9a::a9fe:a9fe',
		'2003:a9fe:a9fe::',
		'::fffe:0:a9fe:a9fe',
		'1::a9fe:a9fe',
	])('allows %s (a local Ollama or a public host)', (ip) => expect(isBlockedIp(ip)).toBe(false))
})

describe('checkEndpoint', () => {
	it('pins Anthropic and OpenAI to their fixed URLs whatever is typed', () => {
		expect(checkEndpoint('anthropic', 'https://evil.example')).toEqual({
			ok: true,
			url: 'https://api.anthropic.com',
		})
		expect(checkEndpoint('openai', null)).toEqual({ ok: true, url: 'https://api.openai.com' })
	})
	it('needs https for a compatible endpoint, but lets Ollama use http', () => {
		expect(checkEndpoint('compatible', 'http://api.example.com/v1').ok).toBe(false)
		expect(checkEndpoint('compatible', 'https://api.example.com/v1/')).toEqual({
			ok: true,
			url: 'https://api.example.com/v1',
		})
		expect(checkEndpoint('ollama', 'http://localhost:11434')).toEqual({
			ok: true,
			url: 'http://localhost:11434',
		})
	})
	it('refuses metadata and link-local hosts, credentials, queries and other schemes', () => {
		for (const u of [
			'https://169.254.169.254/latest',
			'http://169.254.169.254',
			'https://metadata.google.internal',
			'https://[fe80::1]/',
			'https://user:pw@api.example.com',
			'https://api.example.com/?x=1',
			'https://api.example.com/#x',
			'ftp://api.example.com',
			'not a url',
			'',
		]) {
			expect(checkEndpoint('compatible', u).ok, u).toBe(false)
			expect(checkEndpoint('ollama', u).ok, u).toBe(false)
		}
	})
	it.each([
		'https://metadata.google.internal./',
		'https://metadata./',
		'https://instance-data../latest',
		'https://[0:0:0:0:0:ffff:a9fe:a9fe]/',
		'https://[fd00:0ec2::0254]/',
		'https://[fd20:ce::254]/',
		'https://[64:ff9b::a9fe:a9fe]/',
		'https://[2002:a9fe:a9fe::]/',
		'https://[::169.254.169.254]/',
		'https://[::ffff:0:a9fe:a9fe]/',
	])('refuses %s', (u) => expect(checkEndpoint('compatible', u).ok).toBe(false))
	it('trims trailing slashes in linear time', () => {
		const path = `${'/'.repeat(100_000)}a`
		expect(checkEndpoint('compatible', `https://api.example.com${path}///`)).toEqual({
			ok: true,
			url: `https://api.example.com${path}`,
		})
	}, 1000)
})

describe('keyHint', () => {
	it('keeps at most 4 characters of a key', () => {
		expect(keyHint('sk-ant-abcdef1234 ')).toBe('1234')
		expect(keyHint('ab')).toBe('ab')
	})
})

describe('destinationOf', () => {
	it('says where the prompt goes', () => {
		expect(destinationOf('ollama', 'http://localhost:11434')).toBe('stays on this server')
		expect(destinationOf('anthropic', null)).toBe('goes to Anthropic')
		expect(destinationOf('compatible', 'https://api.example.com/v1')).toBe(
			'goes to api.example.com'
		)
		expect(destinationOf('compatible', null)).toBe('goes to your endpoint')
	})
})

describe('needsKey', () => {
	it('is false only for Ollama', () => {
		expect(PROVIDER_KINDS.filter((k) => !needsKey(k))).toEqual(['ollama'])
	})
})

describe('ProviderConfigSchema', () => {
	it('trims, and defaults the base URL to null', () => {
		expect(ProviderConfigSchema.parse({ kind: 'openai', model: ' m ' })).toEqual({
			kind: 'openai',
			baseUrl: null,
			model: 'm',
		})
	})
	it('refuses an unknown kind and an empty model', () => {
		expect(ProviderConfigSchema.safeParse({ kind: 'x', model: 'm' }).success).toBe(false)
		expect(ProviderConfigSchema.safeParse({ kind: 'openai', model: ' ' }).success).toBe(false)
	})
})
