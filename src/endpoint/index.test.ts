import { describe, expect, it } from 'vitest'
import { placeholder } from './index'

describe('endpoint stub', () => {
	it('returns the package name', () => {
		expect(placeholder()).toBe('ai-common')
	})
})
