import { describe, expect, it } from 'vitest'
import { placeholder } from './index'

describe('placeholder', () => {
	it('returns the package name', () => {
		expect(placeholder()).toBe('ai-common')
	})
})
