import { describe, it, expect } from 'vitest'
import { buttonClass } from './button.lib'

describe('buttonClass — action colors', () => {
    it.each([
        ['add', 'text-success'],
        ['update', 'text-warning'],
        ['delete', 'text-danger'],
        ['clone', 'text-info'],
        ['view', 'text-info'],
    ])('%s colors ghost and secondary buttons with %s', (action, color) => {
        const ghost = buttonClass({ variant: 'ghost', action })
        expect(ghost).toContain(color)
        expect(ghost).not.toContain('text-fg-2')
        const secondary = buttonClass({ variant: 'secondary', action })
        expect(secondary).toContain(color)
        expect(secondary).toContain('border-line-strong')
        expect(secondary).not.toContain('text-fg ')
    })

    it('leaves solid variants and unknown actions on their own colors', () => {
        expect(buttonClass({ variant: 'primary', action: 'update' })).toBe(buttonClass({ variant: 'primary' }))
        expect(buttonClass({ variant: 'ghost', action: 'nope' })).toBe(buttonClass({ variant: 'ghost' }))
    })
})

describe('buttonClass — touch', () => {
    it('grows to 40px below sm and keeps the desktop size', () => {
        const square = buttonClass({ variant: 'ghost', size: 'sm', iconOnly: true, touch: true })
        expect(square).toContain('h-7 w-7')
        expect(square).toContain('max-sm:h-10 max-sm:w-10')
        expect(buttonClass({ touch: true })).toContain('h-8 px-3 max-sm:h-10')
        expect(buttonClass({ iconOnly: true })).not.toContain('max-sm:')
    })
})
