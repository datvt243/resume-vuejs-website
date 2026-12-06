/**
 * Author: Đạt Võ - https://github.com/datvt243
 * Date: `--/--`
 * Description:
 */

import type { modelItem } from '@/types/model.type.ts'
import { withParams } from '@/i18n'
import { defaultId, defaultDescription, defaultDate, defaultPhone, withEnglish, requiredMsg } from '@/types/model.type'

const modalDefault: modelItem[] = [
    defaultId,
    {
        name: 'firstName',
        label: 'field.familyName',
        type: 'text',
        autocomplete: 'family-name',
        valid: yup => yup.string().min(0).max(15, withParams('validation.maxChars', { max: 15 })).required(requiredMsg('field.familyName')),
        default: '',
        col: 'col-md-6',
    },
    {
        name: 'lastName',
        label: 'field.givenName',
        type: 'text',
        autocomplete: 'given-name',
        valid: yup => yup.string().min(0).max(35, withParams('validation.maxChars', { max: 35 })).required(requiredMsg('field.givenName')),
        default: '',
        col: 'col-md-6',
    },
    {
        name: 'gender',
        label: 'field.gender',
        type: 'select',
        options: [
            { value: 0, text: 'option.gender.female' },
            { value: 1, text: 'option.gender.male' },
        ],
        valid: yup => yup.string().required(requiredMsg('field.gender', true)),
        default: 0,
        col: 'col-md-6',
    },
    {
        name: 'marital',
        label: 'field.marital',
        type: 'select',
        options: [
            { value: 0, text: 'option.marital.single' },
            { value: 1, text: 'option.marital.married' },
        ],
        valid: yup => yup.string().required(requiredMsg('field.marital', true)),
        default: 0,
        col: 'col-md-6',
    },
    defaultDate({ name: 'birthday', label: 'field.birthday' }),
    {
        name: 'address',
        label: 'field.address',
        type: 'text',
        autocomplete: 'street-address',
        valid: yup => yup.string().max(255, withParams('validation.maxChars', { max: 255 })).required(requiredMsg('field.address')),
        default: '',
        col: 'col-md-12',
    },

    { ...defaultPhone({ name: 'phone', label: 'field.phone' }), autocomplete: 'tel' },
    ...withEnglish(defaultDescription({ name: 'introduction', label: 'field.introduction' })),
]

const modalSocial: modelItem[] = [
    {
        name: 'socialMedia.github',
        label: 'Github',
        type: 'text',
        default: '',
        col: 'col-md-12',
    },
    {
        name: 'socialMedia.linkedin',
        label: 'Linkedin',
        type: 'text',
        default: '',
        col: 'col-md-12',
    },
    {
        name: 'socialMedia.website',
        label: 'Website',
        type: 'text',
        default: '',
        col: 'col-md-12',
    },
]

// yup's .url() also passes ftp:// and protocol-relative //host, so pin the scheme too
export const validSocialUrl: modelItem['valid'] = yup =>
    yup.string().trim().url('validation.urlInvalid').matches(/^https?:\/\//i, { message: 'validation.urlInvalid', excludeEmptyString: true })

// PATCH replaces the whole `socialMedia` object and the form only submits links the user
// touched (untouched ones are `undefined`) — keep the stored ones, drop cleared ones (the API rejects '', omitting removes it)
export function socialMediaPayload(stored: Record<string, string> = {}, edited: Record<string, string | undefined> = {}): Record<string, string> {
    const touched = Object.entries(edited).filter(([, v]) => v !== undefined)
    return Object.fromEntries(Object.entries({ ...stored, ...Object.fromEntries(touched) }).filter((e): e is [string, string] => !!e[1]))
}

export { modalDefault, modalSocial }
