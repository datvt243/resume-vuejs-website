/**
 * Author: Đạt Võ - https://github.com/datvt243
 * Date: `--/--`
 * Description:
 */

import type { modelItem } from '@/types/model.type.ts'
import { withParams } from '@/i18n'
import { withEnglish, requiredMsg } from '@/types/model.type'

const MODEL: modelItem[] = [
    {
        name: '_id',
        label: 'ID',
        type: 'hidden',
        valid: yup => yup.string().trim().nullable().default(null),
        col: 'col-md-12',
        default: null,
    },
    {
        name: 'name',
        label: 'field.awardName',
        type: 'text',
        valid: yup => yup.string().trim().max(50, withParams('validation.maxChars', { max: 50 })).required(requiredMsg('field.awardName')),
        default: '',
    },
    {
        name: 'organization',
        label: 'field.organization',
        type: 'text',
        valid: yup => yup.string().trim().max(50, withParams('validation.maxChars', { max: 50 })).required(requiredMsg('field.organization')),
        default: '',
    },
    {
        name: 'issueDate',
        label: 'field.awardDate',
        type: 'date',
        valid: yup => yup.number().required(requiredMsg('field.awardDate', true)),
        col: 'col-md-6',
        convertTo: 'date',
        default: +new Date(),
        monthPicker: true,
    },
    {
        name: 'link',
        label: 'Link',
        type: 'text',
        valid: yup => yup.string().trim().url('validation.urlInvalid').max(100, withParams('validation.maxChars', { max: 100 })),
        col: 'col-md-12',
        default: '',
    },
    /* {
        name: 'images',
        label: 'Hình ảnh',
        valid: yup => yup.string().trim().required(requiredMsg('Hình ảnh', true)),
        type: 'file',
        col: 'col-md-12',
        default: '',
    }, */
    ...withEnglish({
        name: 'description',
        label: 'field.description',
        type: 'ckediter',
        valid: yup => yup.string().trim().required(requiredMsg('field.description')),
        col: 'col-md-12',
        convertTo: 'truncate',
        default: '',
    }),
]

export default MODEL
