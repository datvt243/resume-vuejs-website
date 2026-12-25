import { describe, it, expect } from 'vitest'
import { formatDate, formatDateToInput, getLocalizedText, splitLocalizedText, localizedToForm, localizedFromForm, sanitizeHtml, escapeHtml, groupSkills, formatSalaryRange, safeRedirect, endDatePayload } from './index'
import { setUiLang } from '@/i18n'
import { nextTick } from 'vue'

describe('formatDate', () => {
    it('returns the placeholder for a falsy date', () => {
        expect(formatDate(null)).toBe('--/--')
    })

    it('formats DD/MM/YYYY by default, padding single-digit day/month', () => {
        // 2026-09-05 (month index 8 = September, day 5)
        const ts = new Date(2026, 8, 5).getTime()
        expect(formatDate(ts)).toBe('05/09/2026')
    })

    it('formats MM/DD/YYYY when requested', () => {
        const ts = new Date(2026, 0, 20).getTime() // 2026-01-20
        expect(formatDate(ts, 'MM/DD/YYYY')).toBe('01/20/2026')
    })

    it('formats MM/YYYY when requested', () => {
        const ts = new Date(2026, 11, 1).getTime() // 2026-12-01
        expect(formatDate(ts, 'MM/YYYY')).toBe('12/2026')
    })
})

describe('formatDateToInput', () => {
    it('returns the placeholder for a falsy date', () => {
        expect(formatDateToInput(null)).toBe('--/--')
    })

    it('formats as YYYY-MM-DD, padding single-digit day/month', () => {
        const ts = new Date(2026, 8, 5).getTime() // 2026-09-05
        expect(formatDateToInput(ts)).toBe('2026-09-05')
    })
})

describe('getLocalizedText', () => {
    it('returns an empty string for null/undefined', () => {
        expect(getLocalizedText(null)).toBe('')
        expect(getLocalizedText(undefined)).toBe('')
    })

    it('returns a plain string unchanged', () => {
        expect(getLocalizedText('hello')).toBe('hello')
    })

    it('picks the requested language from an {vi, en} object', () => {
        expect(getLocalizedText({ vi: 'chào', en: 'hello' }, 'en')).toBe('hello')
        expect(getLocalizedText({ vi: 'chào', en: 'hello' }, 'vi')).toBe('chào')
    })

    it('defaults to vi, then falls back to en, when the requested language is missing', () => {
        expect(getLocalizedText({ vi: 'chào' })).toBe('chào')
        expect(getLocalizedText({ en: 'hello' })).toBe('hello')
    })
})

describe('splitLocalizedText', () => {
    it('splits a {vi, en} object without falling back across languages', () => {
        expect(splitLocalizedText({ vi: 'chào', en: 'hello' })).toEqual({ vi: 'chào', en: 'hello' })
        expect(splitLocalizedText({ en: 'hello' })).toEqual({ vi: '', en: 'hello' })
    })

    it('treats a plain string as the vi text and a falsy value as empty', () => {
        expect(splitLocalizedText('chào')).toEqual({ vi: 'chào', en: '' })
        expect(splitLocalizedText(null)).toEqual({ vi: '', en: '' })
    })
})

describe('localizedToForm / localizedFromForm', () => {
    it('unwraps each named field into <name> (vi) + <name>_en', () => {
        const doc = { description: { vi: 'mô tả', en: 'desc' }, other: 'x' }
        expect(localizedToForm(doc, ['description'])).toEqual({ description: 'mô tả', description_en: 'desc' })
    })

    it('folds <name>_en back into {vi, en}, drops the sibling key and leaves other fields alone', () => {
        const values = { _id: '1', description: 'mô tả', description_en: 'desc' }
        expect(localizedFromForm(values, ['description'])).toEqual({ _id: '1', description: { vi: 'mô tả', en: 'desc' } })
        expect(values).toEqual({ _id: '1', description: 'mô tả', description_en: 'desc' })
    })

    it('round-trips a record and defaults missing halves to empty strings', () => {
        const doc = { career: { vi: 'IT' }, careerGoal: 'mục tiêu' }
        const names = ['career', 'careerGoal']
        expect(localizedFromForm(localizedToForm(doc, names), names)).toEqual({
            career: { vi: 'IT', en: '' },
            careerGoal: { vi: 'mục tiêu', en: '' },
        })
    })
})

describe('sanitizeHtml', () => {
    it('returns an empty string for empty input', () => {
        expect(sanitizeHtml('')).toBe('')
        expect(sanitizeHtml(null)).toBe('')
        expect(sanitizeHtml(undefined)).toBe('')
    })

    it('keeps CKEditor formatting markup', () => {
        const html = '<p>Hello <strong>bold</strong></p><ul><li>one</li></ul>'
        expect(sanitizeHtml(html)).toBe(html)
    })

    it('strips scripts, event handlers and javascript: URLs', () => {
        expect(sanitizeHtml('<p>ok</p><script>alert(1)</script>')).toBe('<p>ok</p>')
        expect(sanitizeHtml('<img src="x" onerror="alert(1)">')).toBe('<img src="x">')
        expect(sanitizeHtml('<a href="javascript:alert(1)">x</a>')).toBe('<a>x</a>')
    })
})

describe('escapeHtml', () => {
    it('escapes HTML-significant characters', () => {
        expect(escapeHtml(`<img src=x onerror="a('b')">&`)).toBe('&lt;img src=x onerror=&quot;a(&#39;b&#39;)&quot;&gt;&amp;')
    })

    it('leaves plain names unchanged', () => {
        expect(escapeHtml('Đạt Võ')).toBe('Đạt Võ')
    })
})

describe('groupSkills', () => {
    it('puts tag groups first in tag order (kept when empty), then other groups by first use, then no-group skills', () => {
        const items = [
            { name: 'Vue', group: 'Frontend' },
            { name: 'Git' },
            { name: 'Go', group: 'Not a tag' },
            { name: 'Node', group: 'Backend' },
            { name: 'React', group: 'Frontend' },
            { name: 'Jira', group: '' },
        ]
        expect(groupSkills(items, ['Backend', 'Frontend', 'Empty'])).toEqual([
            { name: 'Backend', skills: [{ name: 'Node', group: 'Backend', index: 3 }] },
            { name: 'Frontend', skills: [{ name: 'Vue', group: 'Frontend', index: 0 }, { name: 'React', group: 'Frontend', index: 4 }] },
            { name: 'Empty', skills: [] },
            { name: 'Not a tag', skills: [{ name: 'Go', group: 'Not a tag', index: 2 }] },
            { name: null, skills: [{ name: 'Git', index: 1 }, { name: 'Jira', group: '', index: 5 }] },
        ])
        expect(groupSkills([], ['A'])).toEqual([{ name: 'A', skills: [] }])
        expect(groupSkills([], [])).toEqual([])
    })
})

describe('formatSalaryRange', () => {
    it('formats a range, equal ends as one number, one end with From/To, none as empty — with the VND/month unit (#569)', async () => {
        setUiLang('vi')
        await nextTick()
        expect(formatSalaryRange(1000, 2000)).toBe('1.000 – 2.000 VND/tháng')
        expect(formatSalaryRange(1500, 1500)).toBe('1.500 VND/tháng')
        expect(formatSalaryRange(25000000, 30000000)).toBe('25.000.000 – 30.000.000 VND/tháng')
        expect(formatSalaryRange(1000, null)).toBe('Từ 1.000 VND/tháng')
        expect(formatSalaryRange(null, null)).toBe('')
        setUiLang('en')
        await nextTick() // i18n.global.locale follows uiLang through a watcher
        expect(formatSalaryRange(null, 2000)).toBe('To 2,000 VND/month')
        expect(formatSalaryRange(1000, 2000)).toBe('1,000 – 2,000 VND/month')
        expect(formatSalaryRange(25000000, 25000000)).toBe('25,000,000 VND/month')
        setUiLang('vi')
    })
})

describe('safeRedirect', () => {
    it.each(['/dashboard/preview', '/dashboard/preview?x=1', '/', '/login-help'])('keeps the internal path %s', path => {
        expect(safeRedirect(path)).toBe(path)
    })

    it.each([undefined, '', 'https://a.com', '//a.com', '/\\a.com', 'javascript:alert(1)', ['/dashboard/preview'], '/login', '/login?redirect=/x', '/register', '/reset-password?token=abc'])(
        'falls back to / for %j',
        target => {
            expect(safeRedirect(target)).toBe('/')
        },
    )
})

describe('endDatePayload', () => {
    it('omits endDate for an ongoing entry, never sends null or 0', () => {
        const v: Record<string, any> = { endDate: null }
        endDatePayload(v, true)
        expect(v).not.toHaveProperty('endDate')
    })

    it('converts endDate to a timestamp for a finished entry', () => {
        const v: Record<string, any> = { endDate: '2021-01-01' }
        endDatePayload(v, false)
        expect(v.endDate).toBe(+new Date('2021-01-01'))
    })
})
