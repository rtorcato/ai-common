import { readFileSync } from 'node:fs'
import type * as Preset from '@docusaurus/preset-classic'
import type { Config } from '@docusaurus/types'
import { footerCopyright, versionChip } from '@rtorcato/shared-docs'
import { themes as prismThemes } from 'prism-react-renderer'
import { getTypedocPlugins } from '../../scripts/typedoc.mjs'

// The html-valued helpers (version chip) bypass Docusaurus's link rewriting, so
// they need the base URL spelled out.
const BASE_URL = '/ai-common/'
const REPO = 'rtorcato/ai-common'
const NPM = 'https://www.npmjs.com/package/@rtorcato/ai-common'

/**
 * Flip to `true` at the first npm release. Until then the site shows no version
 * chip and no npm link (both would be wrong), and says the package is unpublished.
 */
const PUBLISHED = false

const { version, exports } = JSON.parse(
	readFileSync(new URL('../../package.json', import.meta.url), 'utf8')
) as { version: string; exports: Record<string, unknown> }

// One API page per subpath export, so a new module gets its page without an edit here.
const modules = Object.keys(exports).map((subpath) => subpath.slice(2))

const npmLink = PUBLISHED ? [{ href: NPM, label: 'npm' }] : []

const config: Config = {
	title: 'ai-common',
	tagline: 'TypeScript building blocks for AI apps.',
	favicon: 'img/favicon.svg',

	url: 'https://docs.torcato.dev',
	baseUrl: BASE_URL,

	organizationName: 'rtorcato',
	projectName: 'ai-common',

	customFields: { version, published: PUBLISHED, modules },

	onBrokenLinks: 'throw',

	markdown: {
		format: 'detect',
		hooks: {
			onBrokenMarkdownLinks: 'warn',
		},
	},

	i18n: {
		defaultLocale: 'en',
		locales: ['en'],
	},

	headTags: [
		{
			// headTags hrefs are raw: the baseUrl prefix is NOT added for you.
			tagName: 'link',
			attributes: {
				rel: 'apple-touch-icon',
				sizes: '512x512',
				href: `${BASE_URL}img/favicon-512.png`,
			},
		},
	],

	presets: [
		[
			'classic',
			{
				docs: {
					sidebarPath: './sidebars.ts',
					// The site root is the home page (src/pages/index.tsx).
					routeBasePath: '/docs',
					showLastUpdateTime: true,
					editUrl: `https://github.com/${REPO}/edit/main/apps/docs/`,
				},
				blog: false,
				theme: {
					customCss: './src/css/custom.css',
				},
			} satisfies Preset.Options,
		],
	],

	plugins: [
		// One call per module so each page is titled with its import path.
		...modules.flatMap((id) =>
			getTypedocPlugins([id], {
				overrides: {
					name: `@rtorcato/ai-common/${id}`,
					basePath: '../..',
					disableGit: true,
					sourceLinkTemplate: `https://github.com/${REPO}/blob/main/src/${id}/{path}#L{line}`,
				},
			})
		),
		// `torcato.dev /` navbar breadcrumb + `← torcato.dev` drawer row. The footer
		// row comes from footerCopyright() below.
		'@rtorcato/shared-docs/docusaurus',
		[
			'@easyops-cn/docusaurus-search-local',
			{
				hashed: true,
				indexDocs: true,
				indexBlog: false,
				docsRouteBasePath: '/docs',
				highlightSearchTermsOnTargetPage: true,
				searchBarShortcutHint: false,
			},
		],
	],

	themeConfig: {
		image: 'img/social-card.png',
		colorMode: {
			defaultMode: 'dark',
			respectPrefersColorScheme: true,
		},
		// Pre-v1: no Projects dropdown and no Projects footer column. The site stays
		// out of the cross-library nav until it has a v1 release.
		navbar: {
			title: 'ai-common',
			logo: {
				alt: 'ai-common',
				src: 'img/favicon.svg',
				width: 26,
				height: 26,
			},
			items: [
				{
					to: '/docs/',
					position: 'left',
					label: 'Docs',
					activeBaseRegex: '^/ai-common/docs/(?!api|changelog)',
				},
				{ to: `/docs/api/${modules[0]}`, position: 'left', label: 'API', activeBaseRegex: '/api/' },
				{ to: '/docs/changelog', position: 'left', label: 'Changelog' },
				...(PUBLISHED
					? [
							{
								type: 'html' as const,
								position: 'right' as const,
								value: versionChip(version, `${BASE_URL}docs/changelog`),
							},
						]
					: []),
				{ href: `https://github.com/${REPO}`, label: 'GitHub', position: 'right' },
				...npmLink.map((link) => ({ ...link, position: 'right' as const })),
			],
		},
		footer: {
			style: 'dark',
			links: [
				{
					title: 'Docs',
					items: [
						{ label: 'Installation', to: '/docs/installation' },
						{ label: 'API reference', to: `/docs/api/${modules[0]}` },
						{ label: 'Changelog', to: '/docs/changelog' },
					],
				},
				{
					title: 'Resources',
					items: [
						{ label: 'GitHub', href: `https://github.com/${REPO}` },
						...npmLink,
						{ label: 'Roadmap', href: `https://github.com/${REPO}/blob/main/ROADMAP.md` },
					],
				},
				{
					title: 'Community',
					items: [
						{ label: 'rtorcato', href: 'https://github.com/rtorcato' },
						{ label: 'Issues', href: `https://github.com/${REPO}/issues` },
						{ label: 'License (MIT)', href: `https://github.com/${REPO}/blob/main/LICENSE` },
					],
				},
			],
			copyright: footerCopyright(),
		},
		// `theme` is the LIGHT-mode Prism theme and `darkTheme` the dark one; the
		// shared stylesheet assumes this pairing.
		prism: {
			theme: prismThemes.vsLight,
			darkTheme: prismThemes.vsDark,
			additionalLanguages: ['bash', 'json', 'typescript'],
		},
	} satisfies Preset.ThemeConfig,
}

export default config
