import useDocusaurusContext from '@docusaurus/useDocusaurusContext'
import Pills from '@rtorcato/shared-docs/components/Pills'
import type { ReactElement } from 'react'

/**
 * The intro's meta-pill row. shared-docs `Pills` always leads with a version, so an
 * unpublished package gets the same row with "not on npm yet" in that place.
 */
export default function SitePills(): ReactElement {
	const { siteConfig } = useDocusaurusContext()
	const { version, published } = siteConfig.customFields as {
		version: string
		published: boolean
	}
	if (published) return <Pills version={version} license="MIT" node="≥ 24" format="ESM only" />
	return (
		<ul className="aic-pills">
			{['not on npm yet', 'Node ≥ 24', 'MIT', 'ESM only', 'tree-shakeable'].map((text) => (
				<li key={text}>{text}</li>
			))}
		</ul>
	)
}
