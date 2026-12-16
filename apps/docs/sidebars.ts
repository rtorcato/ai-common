import { readFileSync } from 'node:fs'
import type { SidebarsConfig } from '@docusaurus/plugin-content-docs'

const REPO = 'https://github.com/rtorcato/ai-common'

// One generated API page per subpath export (see docusaurus.config.ts).
const { exports } = JSON.parse(
	readFileSync(new URL('../../package.json', import.meta.url), 'utf8')
) as { exports: Record<string, unknown> }

// Top-level categories render as uppercase section labels (`jt-sidebar-section`,
// from shared-docs' theme.css).
const sidebars: SidebarsConfig = {
	docs: [
		{
			type: 'category',
			label: 'Start here',
			className: 'jt-sidebar-section',
			collapsible: false,
			collapsed: false,
			items: ['index', 'installation', 'quick-start'],
		},
		{
			type: 'category',
			label: 'Reference',
			className: 'jt-sidebar-section',
			collapsible: false,
			collapsed: false,
			items: [
				{
					type: 'category',
					label: 'API reference',
					collapsed: false,
					items: Object.keys(exports).map((subpath) => ({
						type: 'doc' as const,
						id: `api/${subpath.slice(2)}/index`,
						label: subpath.slice(2),
					})),
				},
			],
		},
		{
			type: 'category',
			label: 'Project',
			className: 'jt-sidebar-section',
			collapsible: false,
			collapsed: false,
			items: [
				{ type: 'link', label: 'Roadmap', href: `${REPO}/blob/main/ROADMAP.md` },
				'changelog',
				{ type: 'link', label: 'Contributing', href: `${REPO}/blob/main/CONTRIBUTING.md` },
			],
		},
	],
}

export default sidebars
