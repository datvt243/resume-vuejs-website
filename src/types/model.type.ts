/**
 * Author: Đạt Võ - https://github.com/datvt243
 * Date: `--/--`
 * Description:
 */

import { phoneRegex } from '@/config/regex.config'
import { EN_FIELD_SUFFIX } from '@/utilities/index'
import { withParams } from '@/i18n'

type inputType =
    | 'text'
    | 'email'
    | 'number'
    | 'hidden'
    | 'password'
    | 'file'
    | 'date'
    | 'currency'
    | 'select'
    | 'checkbox'
    | 'radio'
    | 'textarea'
    | 'ckediter'

interface Options {
    value: string | number | boolean
    text: string
}

/** Required message naming the field; select-like fields (select, date, radio, file) ask to "choose" instead of "enter". */
export const requiredMsg = (field?: string, select = false) =>
    field ? withParams(select ? 'validation.selectRequiredField' : 'validation.requiredField', { field }) : select ? 'validation.selectRequired' : 'validation.required'

interface Part {
    name: string
    label: string
    col?: string
    placeholder?: string
    required?: boolean
    attrs?: Record<string, any>
}

export interface modelItem {
    // request
    name: string
    label: string
    type: inputType
    default: any
    // optional
    text?: string
    placeholder?: string
    valid?: (_yup: any) => any
    col?: string
    convertTo?: string
    checkedValue?: boolean
    options?: Options[]
    cellClass?: string
    // VeeForm hides the field while this returns false (values and validation stay)
    showIf?: (_values: Record<string, any>) => boolean
    [key: string]: any
}

export const defaultId: modelItem = {
    name: '_id',
    label: 'ID',
    type: 'hidden',
    valid: yup => yup.string().nullable().default(null),
    col: 'col-md-12',
    default: null,
}

export const defaultDescription = function (props: Part): modelItem {
    const result: modelItem = {
        name: props.name,
        label: props.label,
        type: 'ckediter',
        valid: yup => yup.string().trim().required(requiredMsg(props.label)),
        col: props?.col || 'col-md-12',
        convertTo: 'truncate',
        default: '',
    }
    const { required = false } = props
    if (required) {
        result.valid = yup => yup.string().trim().required(requiredMsg(props.label))
    } else {
        result.valid = yup => yup.string().trim()
    }
    return result
}

/**
 * Pair a localized (`{ vi, en }` in the backend) field with its English
 * sibling `<name>_en`. VeeForm shows one or the other via its VI | EN
 * toggle (`lang`); the English copy keeps the same rules minus `required`.
 */
export const withEnglish = function (item: modelItem): modelItem[] {
    const { valid } = item
    return [
        { ...item, lang: 'vi' },
        {
            ...item,
            name: `${item.name}${EN_FIELD_SUFFIX}`,
            label: withParams('form.englishField', { label: item.label }),
            placeholder: '',
            lang: 'en',
            // EN is optional: an empty input skips the VI rules (`min` would still reject "")
            ...(valid && { valid: (yup: any) => valid(yup).transform((v: unknown) => (v === '' ? undefined : v)).notRequired() }),
        },
    ]
}

export const defaultLink = function (props: Part): modelItem {
    return {
        name: props.name,
        label: props.label,
        type: 'text',
        valid: yup => yup.string().trim().url('validation.urlInvalid').max(100, withParams('validation.maxChars', { max: 100 })),
        col: props?.col || 'col-md-12',
        default: '',
    }
}

export const defaultDate = function (props: Part): modelItem {
    return {
        name: props.name,
        label: props.label,
        type: 'date',
        valid: yup => yup.number().required(requiredMsg(props.label, true)),
        default: +new Date('1990-01-01'),
        col: props?.col || 'col-md-12',
    }
}
const monthIndex = (ms: number) => {
    const d = new Date(ms)
    return d.getFullYear() * 12 + d.getMonth()
}

/**
 * End date that starts empty (a prefilled future date got saved unnoticed): required and after Start date
 * unless the entry's "current" box (`currentField`) is checked — then it may stay empty and the page omits it.
 */
export const endDateValid = (currentField: string) => (yup: any) =>
    yup
        .number()
        // '' / null from an empty or cleared picker → undefined, so required() reports it instead of a NaN type error
        .transform((v: number, orig: unknown) => (orig === '' || orig == null || Number.isNaN(v) ? undefined : v))
        .when(currentField, {
            is: true,
            then: (s: any) => s.notRequired(),
            otherwise: (s: any) =>
                s.required(requiredMsg('field.endDate', true)).when('startDate', {
                    // no Start date → its own required error, not a misleading "after Start date" here
                    is: (start: unknown) => typeof start === 'number',
                    // by calendar month: pickers store a time inside the month, so raw ms made a same-month pair pass or fail by pick order
                    then: (s: any) =>
                        s.test('endAfterStart', 'validation.endAfterStart', function (this: any, end: number | undefined) {
                            return end == null || monthIndex(end) > monthIndex(this.parent.startDate)
                        }),
                }),
        })

export const defaultDateStartEnd = function (isMonthPicker: boolean, currentField: string): modelItem[] {
    const _startLabel = 'field.startDate',
        _endLabel = 'field.endDate'

    return [
        {
            name: 'startDate',
            label: _startLabel,
            type: 'date',
            valid: yup => yup.number().required(requiredMsg(_startLabel, true)),
            col: 'col-md-6',
            convertTo: 'date',
            default: +new Date(),
            ...(isMonthPicker && { monthPicker: true }),
        },
        {
            name: 'endDate',
            label: _endLabel,
            type: 'date',
            valid: endDateValid(currentField),
            col: 'col-md-6',
            convertTo: 'date',
            default: null,
            ...(isMonthPicker && { monthPicker: true }),
        },
    ]
}

export const defaultCheckboxBoolean = function (props: Part): modelItem {
    const { attrs = {} } = props
    return {
        name: props.name,
        label: props.label,
        type: 'checkbox',
        placeholder: props?.placeholder || '',
        default: false,
        valid: yup => yup.boolean(),
        col: props?.col || 'col-md-12',
        cellClass: 'text-center',
        convertTo: 'boolean',
        checkedValue: false,
        ...(Object.keys(attrs).length && { ...attrs }),
    }
}

export const defaultPhone = function (props: Part): modelItem {
    return {
        name: props.name,
        label: props.label,
        type: 'text',
        inputmode: 'tel',
        valid: yup =>
            yup
                .string()
                .matches(phoneRegex, {
                    excludeEmptyString: true,
                    message: 'validation.phoneInvalid',
                })
                .required(requiredMsg(props.label)),
        default: '',
        col: 'col-md-12',
    }
}
