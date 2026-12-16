import Link from '@docusaurus/Link'
import useBaseUrl from '@docusaurus/useBaseUrl'
import CodeBlock from '@theme/CodeBlock'
import Layout from '@theme/Layout'
import TabItem from '@theme/TabItem'
import Tabs from '@theme/Tabs'
import ThemedImage from '@theme/ThemedImage'
import clsx from 'clsx'
import type { ReactElement } from 'react'
import Install from '@site/src/components/Install'
import styles from './index.module.css'

/* ------------------------------------------------------------------ */
/* Icons                                                               */
/* ------------------------------------------------------------------ */

type IconKey = 'plug' | 'shield' | 'globe' | 'layers'

const ICONS: Record<IconKey, ReactElement> = {
	plug: (
		<>
			<path d="M12 22v-5" />
			<path d="M9 8V2M15 8V2" />
			<path d="M5 8h14v3a7 7 0 0 1-14 0z" />
		</>
	),
	shield: (
		<>
			<path d="M12 3 4 6v6c0 4.5 3.4 8.4 8 9 4.6-.6 8-4.5 8-9V6z" />
			<path d="m9 12 2 2 4-4" />
		</>
	),
	globe: (
		<>
			<circle cx="12" cy="12" r="9" />
			<path d="M3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3z" />
		</>
	),
	layers: (
		<>
			<path d="m12 2 9 5-9 5-9-5z" />
			<path d="m3 12 9 5 9-5" />
		</>
	),
}

/* ------------------------------------------------------------------ */
/* Data                                                                */
/* ------------------------------------------------------------------ */

// Only what ships today may be described as working; the rest is marked planned.
const PILLARS: { title: string; desc: string; icon: IconKey }[] = [
	{
		title: 'Four provider kinds',
		desc: 'Anthropic, OpenAI, Ollama and OpenAI-compatible, with a zod schema for the configuration.',
		icon: 'plug',
	},
	{
		title: 'Endpoint rules',
		desc: 'Custom endpoints need https (Ollama may use http), and link-local and cloud metadata hosts are refused.',
		icon: 'shield',
	},
	{
		title: 'Safe in the browser',
		desc: 'No Node imports and no network calls, so client components can import the same rules as the server.',
		icon: 'globe',
	},
	{
		title: 'More on the roadmap',
		desc: 'An SSRF-safe fetch, a model factory and secret redaction are planned, and not in the package yet.',
		icon: 'layers',
	},
]

const ISSUES = 'https://github.com/rtorcato/ai-common/issues'

const MODULES: { name: string; status: string; desc: string; to: string; chips: string[] }[] = [
	{
		name: '/endpoint',
		status: 'Available',
		desc: 'Rules for which model provider endpoints an app may use, and the configuration schema.',
		to: '/docs/api/endpoint',
		chips: ['checkEndpoint', 'isBlockedIp', 'zod'],
	},
	{
		name: '/net',
		status: 'Planned',
		desc: 'SSRF-safe fetch for Node.js that refuses redirects and blocked addresses.',
		to: `${ISSUES}/5`,
		chips: ['not available yet'],
	},
	{
		name: '/providers',
		status: 'Planned',
		desc: 'AI SDK model factory and model listing, with the fetch passed in by the caller.',
		to: `${ISSUES}/6`,
		chips: ['not available yet'],
	},
	{
		name: '/redact',
		status: 'Planned, optional',
		desc: 'Strips token-shaped strings from text before it is sent to a provider.',
		to: `${ISSUES}/7`,
		chips: ['not available yet'],
	},
]

const EXAMPLES: { label: string; file: string; code: string }[] = [
	{
		label: 'Check a URL',
		file: 'settings.ts',
		code: `import { checkEndpoint, destinationOf } from '@rtorcato/ai-common/endpoint'

const result = checkEndpoint('compatible', 'https://api.example.com/v1/')
if (result.ok) {
  result.url // 'https://api.example.com/v1'
  destinationOf('compatible', result.url) // 'goes to api.example.com'
}

checkEndpoint('compatible', 'http://api.example.com')
// { ok: false, reason: 'Use an https URL.' }`,
	},
	{
		label: 'Validate config',
		file: 'provider.ts',
		code: `import { needsKey, ProviderConfigSchema } from '@rtorcato/ai-common/endpoint'

const config = ProviderConfigSchema.parse({
  kind: 'ollama',
  baseUrl: 'http://localhost:11434',
  model: 'llama3.3',
})

needsKey(config.kind) // false`,
	},
	{
		label: 'Block an address',
		file: 'connect.ts',
		code: `import { isBlockedIp } from '@rtorcato/ai-common/endpoint'

isBlockedIp('169.254.169.254') // true: cloud metadata
isBlockedIp('192.168.1.20') // false: a local Ollama is fine`,
	},
]

/* ------------------------------------------------------------------ */
/* Sections                                                            */
/* ------------------------------------------------------------------ */

function Hero(): ReactElement {
	const mark = {
		light: useBaseUrl('/img/logo.svg'),
		dark: useBaseUrl('/img/logo-dark.svg'),
	}
	return (
		<header className={styles.hero}>
			<div className={styles.heroGlow} aria-hidden />
			<div className={styles.heroInner}>
				{/* Decorative: the H1 carries the name. */}
				<div className={styles.heroMarkWrap} aria-hidden>
					<ThemedImage className={styles.heroMark} alt="" sources={mark} />
				</div>
				<h1 className={styles.wordmark}>
					<span className={styles.wmAi}>ai</span>
					<span className={styles.wmDash}>-</span>
					<span className={styles.wmCommon}>common</span>
				</h1>
				<p className={styles.tagline}>
					TypeScript building blocks for AI apps, starting with the rules for which model provider
					endpoints an app may use. Early and pre-1.0: not on npm yet.
				</p>

				<div className={styles.heroBody}>
					<CodeWindow />
				</div>

				<div className={styles.heroActions}>
					<div className={styles.heroButtons}>
						<Link
							className={clsx('button button--primary button--lg', styles.cta)}
							to="/docs/quick-start"
						>
							Get started →
						</Link>
						<Link className={clsx('button button--lg', styles.ctaSecondary)} to="/docs/">
							Browse the docs
						</Link>
					</div>
					<div className={styles.install}>
						<Install />
					</div>
				</div>
			</div>
		</header>
	)
}

function CodeWindow(): ReactElement {
	return (
		<div className={styles.codeWindow}>
			<Tabs className={styles.codeTabs}>
				{EXAMPLES.map((ex) => (
					<TabItem key={ex.label} value={ex.label} label={ex.label}>
						<div className={styles.codeFile}>{ex.file}</div>
						<CodeBlock language="ts" className={styles.codePre}>
							{ex.code}
						</CodeBlock>
					</TabItem>
				))}
			</Tabs>
		</div>
	)
}

function Pillars(): ReactElement {
	return (
		<section className={styles.section}>
			<div className={styles.pillarGrid}>
				{PILLARS.map((p) => (
					<div key={p.title} className={styles.pillar}>
						<div className={styles.pillarIcon}>
							<svg
								className={styles.pillarIconSvg}
								viewBox="0 0 24 24"
								fill="none"
								stroke="currentColor"
								strokeWidth={1.6}
								strokeLinecap="round"
								strokeLinejoin="round"
								aria-hidden="true"
							>
								{ICONS[p.icon]}
							</svg>
						</div>
						<div className={styles.pillarTitle}>{p.title}</div>
						<div className={styles.pillarDesc}>{p.desc}</div>
					</div>
				))}
			</div>
		</section>
	)
}

function Modules(): ReactElement {
	return (
		<section className={styles.section}>
			<div className={styles.sectionHead}>
				<div>
					<h2 className={styles.h2}>One subpath per concern</h2>
					<p className={styles.sub}>One module is in the repo today. The others are planned.</p>
				</div>
				<Link className={styles.viewAll} to="/docs/">
					Browse the docs →
				</Link>
			</div>
			<div className={styles.catGrid}>
				{MODULES.map((m) => (
					<Link key={m.name} to={m.to} className={styles.card}>
						<div className={styles.cardHead}>
							<div className={styles.cardName}>{m.name}</div>
							<div className={styles.cardCount}>{m.status}</div>
						</div>
						<p className={styles.cardDesc}>{m.desc}</p>
						<div className={styles.chips}>
							{m.chips.map((ch) => (
								<span key={ch} className={styles.chip}>
									{ch}
								</span>
							))}
						</div>
					</Link>
				))}
			</div>
		</section>
	)
}

export default function Home(): ReactElement {
	return (
		<Layout
			title="ai-common"
			description="TypeScript building blocks for AI apps, starting with the rules for which model provider endpoints an app may use."
		>
			<main style={{ paddingBottom: 54 }}>
				<Hero />
				<Pillars />
				<Modules />
			</main>
		</Layout>
	)
}
