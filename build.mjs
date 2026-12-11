import { rmSync } from 'node:fs'
import { build } from 'esbuild'

const isProduction = process.argv.includes('--prod')
// Set before importing the tooling so it sees the mode whether it reads NODE_ENV at load or call time.
process.env.NODE_ENV = isProduction ? 'production' : 'development'

// Clean outputs, including the tsbuildinfo, so tsc never reuses a stale one and
// emits zero .d.ts files (js-common#53).
for (const p of ['dist', 'tsconfig.build.tsbuildinfo']) rmSync(p, { recursive: true, force: true })

const { externalsPlugins, getEntryPoints, getEntrypointFolders } = await import(
	'@rtorcato/repo-tooling/esbuild'
)

const folders = await getEntrypointFolders('src')
const entryPoints = (await Promise.all(folders.map((folder) => getEntryPoints(folder)))).flat()

// Same options as repo-tooling's `buildCode`, plus `outbase: 'src'`. With a single entry point
// esbuild takes that entry's own folder as the output base and writes `dist/index.js`; every
// subpath export maps to `dist/<name>/index.js`, so the base has to be pinned to `src`.
// Drop this in favour of `buildCode` once repo-tooling exposes `outbase`.
await build({
	entryPoints,
	outbase: 'src',
	outdir: 'dist',
	platform: 'node',
	sourcemap: !isProduction,
	minify: isProduction,
	logLevel: 'info',
	splitting: true,
	format: 'esm',
	target: ['esnext'],
	bundle: true,
	chunkNames: 'chunks/[name]-[hash]',
	plugins: await externalsPlugins(),
}).catch((e) => {
	console.error(e)
	process.exit(1)
})
