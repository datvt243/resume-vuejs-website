/**
 * Author: Đạt Võ - https://github.com/datvt243
 * Date: `--/--`
 * Description:
 */

import type { modelItem } from '@/types/model.type.ts'
import { withParams } from '@/i18n'
import { defaultId, defaultDescription, defaultDateStartEnd, defaultCheckboxBoolean, withEnglish, requiredMsg } from '@/types/model.type'

const MODEL: modelItem[] = [
    defaultId,
    {
        name: 'name',
        label: 'field.certificateName',
        type: 'text',
        valid: yup => yup.string().trim().max(50, withParams('validation.maxChars', { max: 50 })).required(requiredMsg('field.certificateName')),
        default: '',
    },
    {
        name: 'organization',
        label: 'field.organization',
        type: 'text',
        valid: yup => yup.string().trim().max(50, withParams('validation.maxChars', { max: 50 })).required(requiredMsg('field.organization')),
        default: '',
    },
    ...defaultDateStartEnd(true, 'isNoExpiration'),
    defaultCheckboxBoolean({ name: 'isNoExpiration', label: 'field.noExpiration' }),
    /* defaultLink({ name: 'link', label: 'Link' }), */
    /* {
        name: 'images',
        label: 'Hình ảnh',
        valid: yup => yup.string().required(requiredMsg('Hình ảnh', true)),
        type: 'file',
        col: 'col-md-12',
        default: '',
    }, */
    ...withEnglish(defaultDescription({ name: 'description', label: 'field.description', required: false })),
]

export default MODEL
