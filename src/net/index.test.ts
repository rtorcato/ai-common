import { lookup } from 'node:dns/promises'
import http from 'node:http'
import net, { type AddressInfo } from 'node:net'
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { AiNetError, checkedAddress, fetchFor, fixedFetch, pinnedFetch } from './index'

// No name here resolves for real, so a connection can only reach the server through the
// addresses this mock hands to the check.
vi.mock('node:dns/promises', () => ({ lookup: vi.fn() }))

const resolvesTo = (...addresses: string[]) =>
	vi
		.mocked(lookup)
		.mockResolvedValueOnce(
			addresses.map((address) => ({ address, family: address.includes(':') ? 6 : 4 })) as never
		)

let connections = 0
const server = http.createServer(async (req, res) => {
	if (req.url === '/redirect') {
		res.writeHead(302, { location: '/' }).end()
		return
	}
	if (req.url === '/empty') {
		res.writeHead(204).end()
		return
	}
	let body = ''
	for await (const chunk of req) body += chunk
	res.end(
		JSON.stringify({
			method: req.method,
			host: req.headers.host,
			key: req.headers['x-api-key'],
			body,
		})
	)
})
server.on('connection', () => connections++)
// Writes whatever status line and headers the path asks for, and leaves the socket open.
const replies: Record<string, string> = {
	'/999': '999 Nope\r\ncontent-length: 0',
	'/upgrade': '101 Switching Protocols\r\nconnection: upgrade\r\nupgrade: websocket',
	'/101': '101 Switching Protocols',
}
const badServer = net.createServer((socket) =>
	socket.once('data', (data) => {
		const path = String(data).split(' ')[1] ?? ''
		socket.write(`HTTP/1.1 ${replies[path]}\r\n\r\n`)
	})
)

let port = 0
let badPort = 0
const listen = (s: net.Server) =>
	new Promise<number>((done) =>
		s.listen(0, '127.0.0.1', () => done((s.address() as AddressInfo).port))
	)
beforeAll(async () => {
	port = await listen(server)
	badPort = await listen(badServer)
})
afterAll(() => {
	server.close()
	badServer.close()
})
beforeEach(() => {
	vi.mocked(lookup).mockReset()
	connections = 0
})

describe('checkedAddress', () => {
	it('refuses a blocked literal and passes a local one through', async () => {
		await expect(checkedAddress('169.254.169.254')).rejects.toThrow(AiNetError)
		await expect(checkedAddress('[fe80::1]')).rejects.toThrow('not allowed')
		await expect(checkedAddress('127.0.0.1')).resolves.toEqual({ address: '127.0.0.1', family: 4 })
		await expect(checkedAddress('[::1]')).resolves.toEqual({ address: '::1', family: 6 })
		expect(lookup).not.toHaveBeenCalled()
	})
	it('refuses a name if any of its addresses is blocked', async () => {
		resolvesTo('93.184.216.34', '169.254.169.254')
		await expect(checkedAddress('mixed.test')).rejects.toThrow('not allowed')
	})
	it('refuses a name with no addresses', async () => {
		resolvesTo()
		await expect(checkedAddress('empty.test')).rejects.toThrow('did not resolve')
	})
})

describe('pinnedFetch', () => {
	it('connects to the address it checked, so a rebinding name cannot swap it', async () => {
		resolvesTo('127.0.0.1')
		resolvesTo('169.254.169.254')
		const res = await pinnedFetch(`http://rebind.test:${port}/`, {
			method: 'POST',
			headers: { 'x-api-key': 'k' },
			body: 'hello',
		})
		expect(await res.json()).toEqual({
			method: 'POST',
			host: `rebind.test:${port}`,
			key: 'k',
			body: 'hello',
		})
		expect(lookup).toHaveBeenCalledTimes(1)
	})
	it('tries each checked address, as localhost needs when only IPv4 listens', async () => {
		resolvesTo('::1', '127.0.0.1')
		const res = await pinnedFetch(`http://dual.test:${port}/`)
		expect(res.status).toBe(200)
	})
	it('reads a Request the way fetch does', async () => {
		const res = await pinnedFetch(
			new Request(`http://127.0.0.1:${port}/`, { method: 'PUT', body: 'from a Request' })
		)
		expect(await res.json()).toMatchObject({ method: 'PUT', body: 'from a Request' })
	})
	it('opens a connection per call, never a pooled one', async () => {
		for (const _ of [1, 2]) await (await pinnedFetch(`http://127.0.0.1:${port}/`)).text()
		expect(connections).toBe(2)
	})
	it('returns a bodyless response for 204', async () => {
		const res = await pinnedFetch(`http://127.0.0.1:${port}/empty`)
		expect([res.status, res.body]).toEqual([204, null])
	})
	it('refuses a redirect', async () => {
		await expect(pinnedFetch(`http://127.0.0.1:${port}/redirect`)).rejects.toThrow(
			'tried to redirect'
		)
	})
	it.each([
		['/999', 'could not be read'],
		['/101', 'could not be read'],
		['/upgrade', 'switch protocols'],
	])('rejects, without crashing or hanging, the reply to %s', async (path, message) => {
		await expect(pinnedFetch(`http://127.0.0.1:${badPort}${path}`)).rejects.toThrow(message)
	})
	it('refuses a blocked address and a non-http URL', async () => {
		await expect(pinnedFetch('https://169.254.169.254/latest/meta-data')).rejects.toThrow(
			'not allowed'
		)
		await expect(pinnedFetch('data:text/plain,hi')).rejects.toThrow('Unsupported URL')
	})
	it('stops when the signal is aborted', async () => {
		await expect(
			pinnedFetch(`http://127.0.0.1:${port}/`, { signal: AbortSignal.abort() })
		).rejects.toThrow('aborted')
	})
})

describe('fixedFetch', () => {
	it('refuses a redirect, whatever the caller asks for', async () => {
		await expect(
			fixedFetch(`http://127.0.0.1:${port}/redirect`, { redirect: 'follow' })
		).rejects.toThrow()
	})
})

describe('fetchFor', () => {
	it('pins every kind that can name its own endpoint', () => {
		expect(fetchFor('anthropic')).toBe(fixedFetch)
		expect(fetchFor('openai')).toBe(fixedFetch)
		expect(fetchFor('ollama')).toBe(pinnedFetch)
		expect(fetchFor('compatible')).toBe(pinnedFetch)
	})
})
