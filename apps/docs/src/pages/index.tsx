import Link from '@docusaurus/Link'
import useBaseUrl from '@docusaurus/useBaseUrl'
import useDocusaurusContext from '@docusaurus/useDocusaurusContext'
import CodeBlock from '@theme/CodeBlock'
import InstallTabs from '@rtorcato/shared-docs/components/InstallTabs'
import FeatureGrid, { FeatureCard } from '@rtorcato/shared-docs/components/FeatureGrid'
import Layout from '@theme/Layout'
import ThemedImage from '@theme/ThemedImage'
import clsx from 'clsx'
import { type KeyboardEvent, type ReactElement, useRef, useState } from 'react'
import styles from './index.module.css'

const TAGLINE = 'TypeScript building blocks for AI apps.'

const EXAMPLES = [
	{
		pkg: 'checkEndpoint',
		code: `import { checkEndpoint } from '@rtorcato/ai-common/endpoint'

checkEndpoint('compatible', 'https://api.example.com/v1/')
// { ok: true, url: 'https://api.example.com/v1' }

checkEndpoint('compatible', 'http://api.example.com')
// { ok: false, reason: 'Use an https URL.' }`,
	},
	{
		pkg: 'destinationOf',
		code: `import { destinationOf } from '@rtorcato/ai-common/endpoint'

destinationOf('compatible', 'https://api.example.com/v1')
// 'goes to api.example.com'

destinationOf('ollama', 'http://localhost:11434')
// 'stays on this server'`,
	},
	{
		pkg: 'isBlockedIp',
		code: `import { isBlockedIp } from '@rtorcato/ai-common/endpoint'

isBlockedIp('169.254.169.254') // cloud metadata
// true

isBlockedIp('192.168.1.20') // your own network
// false`,
	},
]

const PACKAGES = [
	{
		name: 'endpoint',
		desc: 'Rules for which provider endpoints are allowed.',
		fns: ['checkEndpoint', 'destinationOf', 'isBlockedIp', 'needsKey'],
	},
	{
		name: 'net',
		desc: 'SSRF-safe fetch for Node.js: refuses redirects and blocked addresses.',
		fns: ['fetchFor', 'pinnedFetch', 'fixedFetch', 'checkedAddress'],
	},
	{
		name: 'providers',
		desc: 'An AI SDK model factory and model listing.',
		fns: ['languageModel', 'listModels', 'providerErrorMessage'],
	},
]

// Not in the package yet. Move each one to PACKAGES when it ships.
const PLANNED = [
	{ name: 'redact', desc: 'Strips token-shaped strings before text is sent.', issue: 7 },
]

function CodeCard(): ReactElement {
	const [active, setActive] = useState(0)
	const tabs = useRef<(HTMLButtonElement | null)[]>([])
	// Arrow keys move between tabs (WAI-ARIA tabs pattern, automatic activation).
	function onKeyDown(e: KeyboardEvent) {
		const last = EXAMPLES.length - 1
		const next = {
			ArrowRight: active === last ? 0 : active + 1,
			ArrowLeft: active === 0 ? last : active - 1,
			Home: 0,
			End: last,
		}[e.key]
		if (next === undefined) return
		e.preventDefault()
		setActive(next)
		tabs.current[next]?.focus()
	}
	return (
		<div className={styles.codeCard}>
			<div
				className={styles.codeTabs}
				role="tablist"
				aria-label="Example function"
				onKeyDown={onKeyDown}
			>
				{EXAMPLES.map((ex, i) => (
					<button
						key={ex.pkg}
						ref={(el) => {
							tabs.current[i] = el
						}}
						type="button"
						role="tab"
						id={`hero-tab-${ex.pkg}`}
						aria-selected={i === active}
						aria-controls="hero-tabpanel"
						tabIndex={i === active ? 0 : -1}
						className={clsx(styles.codeTab, i === active && styles.codeTabActive)}
						onClick={() => setActive(i)}
					>
						{ex.pkg}
					</button>
				))}
			</div>
			<div
				id="hero-tabpanel"
				role="tabpanel"
				aria-labelledby={`hero-tab-${EXAMPLES[active].pkg}`}
				className={styles.codePanel}
			>
				<CodeBlock language="ts">{EXAMPLES[active].code}</CodeBlock>
			</div>
		</div>
	)
}

function Hero(): ReactElement {
	const { version, published } = useDocusaurusContext().siteConfig.customFields as {
		version: string
		published: boolean
	}
	const mark = { light: useBaseUrl('/img/logo.svg'), dark: useBaseUrl('/img/logo-dark.svg') }
	return (
		<header className={styles.hero}>
			<div className={styles.heroGlow} aria-hidden />
			<div className={styles.heroInner}>
				{/* Decorative: the wordmark below carries the name. */}
				<div className={styles.heroMarkWrap}>
					<ThemedImage className={styles.heroMark} alt="" sources={mark} />
				</div>
				<h1 className={styles.wordmark}>
					ai<span className={styles.wmDash}>-</span>
					<span className={styles.wmCommon}>common</span>
				</h1>
				<p className={styles.tagline}>{TAGLINE}</p>
				<p className={styles.heroSub}>
					First up: rules for which model endpoints your app may call.
				</p>
				<CodeCard />
				<div className={styles.heroButtons}>
					<Link className={clsx('button button--primary button--lg', styles.cta)} to="/docs/">
						Get started →
					</Link>
					<Link className={clsx('button button--lg', styles.ctaSecondary)} to="/docs/api/endpoint">
						Browse the API
					</Link>
				</div>
				{published && (
					<div className={styles.install}>
						<InstallTabs pkg="@rtorcato/ai-common zod" />
					</div>
				)}
				<p className={styles.status}>
					{published ? `v${version}` : 'Not on npm yet'}. Node 24 or later. The API can change until
					1.0:{' '}
					<Link to="https://github.com/rtorcato/ai-common/blob/main/ROADMAP.md">
						see the roadmap
					</Link>
				</p>
			</div>
		</header>
	)
}

export default function Home(): ReactElement {
	return (
		<Layout title="ai-common" description={TAGLINE}>
			<main>
				<Hero />
				<section className={styles.section} aria-label="Why ai-common">
					<FeatureGrid>
						<FeatureCard icon="plug" title="Four provider kinds">
							Anthropic, OpenAI, Ollama and OpenAI-compatible, with a zod schema for the
							configuration.
						</FeatureCard>
						<FeatureCard icon="shield" title="Endpoint rules">
							Custom endpoints need https (Ollama may use http), and link-local and cloud metadata
							hosts are refused.
						</FeatureCard>
						<FeatureCard icon="globe" title="Rules safe in the browser">
							<code>endpoint</code> has no <code>node:</code> imports and no network calls, so
							client components can use the same rules as the server.
						</FeatureCard>
						<FeatureCard icon="package" title="Import only what you use">
							Every module is its own subpath and tree-shakeable. ESM only, Node 24 or later.
						</FeatureCard>
					</FeatureGrid>
				</section>
				<section className={styles.section}>
					<div className={styles.sectionHead}>
						<h2 className={styles.h2}>Modules</h2>
						<Link className={styles.viewAll} to="/docs/api/endpoint">
							View full API →
						</Link>
					</div>
					<div className={styles.pkgGrid}>
						{PACKAGES.map((p) => (
							<Link key={p.name} to={`/docs/api/${p.name}`} className={styles.card}>
								<h3 className={styles.cardName}>{p.name}</h3>
								<p className={styles.cardDesc}>{p.desc}</p>
								<div className={styles.chips}>
									{p.fns.map((f) => (
										<code key={f} className={styles.chip}>
											{f}
										</code>
									))}
								</div>
							</Link>
						))}
						{PLANNED.map((p) => (
							<Link
								key={p.name}
								to={`https://github.com/rtorcato/ai-common/issues/${p.issue}`}
								className={clsx(styles.card, styles.cardPlanned)}
							>
								<h3 className={styles.cardName}>{p.name}</h3>
								<p className={styles.cardDesc}>{p.desc}</p>
								<span className={styles.planned}>Planned</span>
							</Link>
						))}
					</div>
				</section>
			</main>
		</Layout>
	)
}
