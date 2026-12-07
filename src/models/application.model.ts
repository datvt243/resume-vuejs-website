/**
 * Author: Đạt Võ - https://github.com/datvt243
 * Date: `--/--`
 * Description:
 */

import type { modelItem } from '@/types/model.type.ts'
import { withParams } from '@/i18n'
import { defaultId, requiredMsg } from '@/types/model.type'

const MODEL: modelItem[] = [
    defaultId,
    {
        name: 'company',
        label: 'field.company',
        type: 'text',
        valid: yup => yup.string().trim().max(100, withParams('validation.maxChars', { max: 100 })).required(requiredMsg('field.company')),
        default: '',
        col: 'col-md-6',
    },
    {
        name: 'position',
        label: 'field.appliedPosition',
        type: 'text',
        valid: yup => yup.string().trim().max(100, withParams('validation.maxChars', { max: 100 })).required(requiredMsg('field.appliedPosition')),
        default: '',
        col: 'col-md-6',
    },
    {
        name: 'appliedDate',
        label: 'field.appliedDate',
        type: 'date',
        valid: yup => yup.number().required(requiredMsg('field.appliedDate', true)),
        col: 'col-md-6',
        convertTo: 'date',
        default: +new Date(),
    },
    {
        name: 'status',
        label: 'field.status',
        type: 'select',
        options: [
            { text: 'option.applicationStatus.applied', value: 'applied' },
            { text: 'option.applicationStatus.interview', value: 'interview' },
            { text: 'option.applicationStatus.offer', value: 'offer' },
            { text: 'option.applicationStatus.accepted', value: 'accepted' },
            { text: 'option.applicationStatus.rejected', value: 'rejected' },
        ],
        default: 'applied',
        valid: yup => yup.string().required(requiredMsg('field.status', true)),
        col: 'col-md-6',
    },
    {
        // options are filled in at runtime from the candidate's profiles; '' unlinks
        name: 'profileId',
        label: 'field.cvProfile',
        type: 'select',
        options: [],
        default: '',
        valid: yup => yup.string().nullable(),
        col: 'col-md-12',
    },
    {
        name: 'jobLink',
        label: 'field.jobLink',
        type: 'text',
        valid: yup => yup.string().trim().max(500, withParams('validation.maxChars', { max: 500 })).url('validation.urlInvalid').nullable(),
        default: '',
        col: 'col-md-12',
    },
    {
        name: 'note',
        label: 'field.note',
        type: 'textarea',
        valid: yup => yup.string().trim().max(1000, withParams('validation.maxChars', { max: 1000 })),
        default: '',
        col: 'col-md-12',
    },
]

const FINAL_STATUSES = ['accepted', 'rejected']

/**
 * Statuses a record saved as `saved` may move to, mirroring the backend's rule: forward (skips ok)
 * in option order up to offer, accepted only from offer, rejected from any open status; accepted/rejected
 * are final. No `saved` (create) → all; an unknown status counts as applied.
 */
export function allowedStatuses(saved?: string | null): string[] {
    const all = MODEL.find(f => f.name === 'status')!.options!.map(o => o.value as string)
    if (!saved) return all
    if (FINAL_STATUSES.includes(saved)) return [saved]
    const from = Math.max(all.indexOf(saved), 0)
    return all.filter((s, i) => s === 'rejected' || (s === 'accepted' ? saved === 'offer' : i >= from))
}

export default MODEL
