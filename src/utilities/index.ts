/**
 * Author: Đạt Võ - https://github.com/datvt243
 * Date: `--/--`
 * Description:
 */

import DOMPurify from 'dompurify'
import { t, uiLocale } from '@/i18n'

type StrDate = number | string
type formatStringDate = 'DD/MM/YYYY' | 'MM/DD/YYYY' | 'MM/YYYY'
type Str = 'dd' | 'mm' | 'yyyy'

const getDate = (date: number) => {
    const d = new Date(date)
    let _y: StrDate = d.getFullYear(),
        _m: StrDate = d.getMonth() + 1,
        _d: StrDate = d.getDate()
    _m = _m < 10 ? `0${_m}` : _m
    _d = _d < 10 ? `0${_d}` : _d
    return { d: _d, m: _m, y: _y }
}
const getObject = (data: { d: StrDate; m: StrDate; y: StrDate }): Record<string, string> => {
    const { d, m, y } = data
    return {
        dd: d + '',
        mm: m + '',
        yyyy: y + '',
    }
}

export const formatDate = (date: null | number, format: formatStringDate = 'DD/MM/YYYY'): string => {
    if (!date) return '--/--'
    const { d, m, y } = getDate(date)
    const obj = getObject({ d, m, y })

    let _result = ''

    const split = format.split('/') as Array<Str>
    for (let i = 0, _stop = split.length; i < _stop; i++) {
        const s: Str = split[i]
        const _val = obj?.[s.toLocaleLowerCase()] || ''
        _result += `${i !== 0 ? '/' : ''}${_val}`
    }

    return _result
}

export const formatDateToInput = (date: number | null): string => {
    if (!date) return '--/--'
    const { d, m, y } = getDate(date)
    return `${y}-${m}-${d}`
}

type LocalizedText = string | { vi?: string; en?: string } | null | undefined

/**
 * Some backend fields (e.g. `description`) can come back as a localized
 * object `{ vi, en }` instead of a plain string. Extract a displayable
 * string regardless of which shape was returned, defaulting to `vi`.
 */
export const getLocalizedText = (value: LocalizedText, lang: 'vi' | 'en' = 'vi'): string => {
    if (!value) return ''
    if (typeof value === 'string') return value
    return value[lang] || value.vi || value.en || ''
}

/** Suffix of the form-only sibling field that holds a localized field's English text. */
export const EN_FIELD_SUFFIX = '_en'

/**
 * Strict per-language split for editing. Unlike `getLocalizedText` there is
 * no cross-language fallback — an empty `vi` must stay empty in the VI
 * input instead of showing (and then saving) the `en` text there.
 */
export const splitLocalizedText = (value: LocalizedText): { vi: string; en: string } => {
    if (!value) return { vi: '', en: '' }
    if (typeof value === 'string') return { vi: value, en: '' }
    return { vi: value.vi || '', en: value.en || '' }
}

/**
 * Unwrap each localized field of a record into the form shape: the VI text
 * under `<name>` and the EN text under `<name>_en`.
 */
export const localizedToForm = (doc: Record<string, any> | null | undefined, names: string[]): Record<string, string> => {
    const result: Record<string, string> = {}
    for (const name of names) {
        const { vi, en } = splitLocalizedText(doc?.[name])
        result[name] = vi
        result[`${name}${EN_FIELD_SUFFIX}`] = en
    }
    return result
}

/**
 * Inverse of `localizedToForm`: fold each `<name>_en` back into the
 * `{ vi, en }` object the backend expects and drop the sibling key (it is
 * not a backend field). Returns a new object.
 */
export const localizedFromForm = <T extends Record<string, any>>(values: T, names: string[]): T => {
    const result: Record<string, any> = { ...values }
    for (const name of names) {
        const enKey = `${name}${EN_FIELD_SUFFIX}`
        result[name] = { vi: result[name] || '', en: result[enKey] || '' }
        delete result[enKey]
    }
    return result as T
}

/**
 * Set `endDate` on a timeline save payload (mutates `values`). The API
 * (joi endDate = number > startDate) rejects null and 0, so an ongoing entry
 * omits it; the display reads the ongoing flag instead.
 */
export const endDatePayload = (values: Record<string, any>, ongoing: boolean): void => {
    if (ongoing) delete values.endDate
    else values.endDate = +new Date(values.endDate)
}

/**
 * Strip scripts, event handlers and `javascript:` URLs from user-authored
 * rich text (CKEditor output, imported data) before it reaches `v-html`.
 * Access/refresh tokens are JS-readable, so any XSS here can read them.
 */
export const sanitizeHtml = (html: string | null | undefined): string => {
    if (!html) return ''
    return DOMPurify.sanitize(html)
}

/**
 * Escape a plain-text value for interpolation into an HTML string.
 */
export const escapeHtml = (text: string): string =>
    text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;')

/**
 * Groups skills by their `group`: groups listed in `groups` (the skill-group tags) first, in that order,
 * then any other group name in order of first use, then skills with no group (`name: null`). Tag groups
 * stay even when empty (so skills can be added to them); the no-group bucket only shows when used.
 * Each skill keeps its `index` in `items`, so callers can delete by it.
 */
export const groupSkills = <T extends { group?: string }>(items: T[], groups: string[]): { name: string | null; skills: (T & { index: number })[] }[] => {
    const byGroup = new Map<string | null, (T & { index: number })[]>(groups.map(name => [name, []]))
    const ungrouped: (T & { index: number })[] = []
    items.forEach((skill, index) => {
        if (!skill.group) return ungrouped.push({ ...skill, index })
        if (!byGroup.has(skill.group)) byGroup.set(skill.group, [])
        byGroup.get(skill.group)!.push({ ...skill, index })
    })
    byGroup.set(null, ungrouped)
    return [...byGroup].map(([name, skills]) => ({ name, skills })).filter(g => g.name !== null || g.skills.length)
}

/**
 * Desired salary range for display: "1.000 – 2.000 VND/tháng"; equal ends (every legacy
 * single-value record) → one number; one end → "Từ X VND/tháng" / "Đến Y VND/tháng"; none → ''.
 */
export const formatSalaryRange = (from: number | null | undefined, to: number | null | undefined): string => {
    const fmt = (n: number) => new Intl.NumberFormat(uiLocale.value).format(n)
    const hasFrom = typeof from === 'number', hasTo = typeof to === 'number'
    const range =
        hasFrom && hasTo ? (from === to ? fmt(from) : `${fmt(from)} – ${fmt(to)}`)
        : hasFrom ? t('home.salaryFrom', { value: fmt(from) })
        : hasTo ? t('home.salaryTo', { value: fmt(to) })
        : ''
    return range && t('home.salaryUnit', { value: range })
}

/**
 * Post-login target: only a path inside this app (one leading '/', not '//' or '/\\') — anything else would be an
 * open redirect. Guest-only pages are refused too: a signed-in user on /login?redirect=/login would stay on /login.
 */
export const safeRedirect = (target: unknown) =>
    typeof target === 'string' && /^\/(?![/\\])(?!(login|register|forgot-password|reset-password)([/?#]|$))/.test(target)
        ? target
        : '/'
