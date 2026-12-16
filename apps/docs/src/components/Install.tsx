import useDocusaurusContext from '@docusaurus/useDocusaurusContext'
import InstallTabs from '@rtorcato/shared-docs/components/InstallTabs'
import Admonition from '@theme/Admonition'
import type { ReactElement } from 'react'

/** The install tabs, led by a warning while the package is not on npm. */
export default function Install(): ReactElement {
	const { siteConfig } = useDocusaurusContext()
	const { published } = siteConfig.customFields as { published: boolean }
	return (
		<>
			{!published && (
				<Admonition type="warning" title="Not published yet">
					<code>@rtorcato/ai-common</code> is not on npm, so these commands fail today. They will
					work from the first release.
				</Admonition>
			)}
			{/* InstallTabs has no bottom margin of its own. */}
			<div style={{ marginBottom: 'var(--ifm-leading)' }}>
				<InstallTabs pkg="@rtorcato/ai-common zod" />
			</div>
		</>
	)
}
