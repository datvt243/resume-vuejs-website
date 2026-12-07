<script setup>
/**
 * Author: Đạt Võ - https://github.com/datvt243
 * Date: `--/--`
 * Description:
 */

import { defineProps, defineExpose, computed, ref, watch, inject, onBeforeUnmount, nextTick } from 'vue'
import { useForm } from 'vee-validate'
import * as yup from 'yup'
import { buttonClass } from '@/lib/button.lib'
import { t } from '@/i18n'
import { useFormLang } from '@/composables/useFormLang'

import {
    FrmInput,
    FrmPwd,
    FrmTextArea,
    FrmCheckbox,
    FrmSelect,
    FrmCurrency,
    FrmCkediter,
    FrmDatePicker,
} from '@/components/veevalidate'

const props = defineProps({
    fields: { type: Array, default: () => [] },
    submitFn: { type: Function, default: () => {} },
    submitText: { type: String, default: '' },
    buttonPosition: { type: String, default: 'start' },
    // shows "Hủy", which puts the fields back to `document`
    cancelable: { type: Boolean, default: false },

    // document
    document: { type: Object, default: () => ({}) },
    resetAfterSave: { type: Boolean, default: false },
})

const getFields = computed(() => {
    return props.fields.map(e => {
        const { valid: _valid, showIf: _showIf, ...rest } = e
        return rest
    })
})
// Model-only keys: bound as-is they would render as junk DOM attributes on the Frm* part.
const toAttrs = ({ default: _default, col: _col, valid: _valid, showIf: _showIf, convertTo: _convertTo, cellClass: _cellClass, ...rest }) => rest
const getFieldId = computed(() => {
    const _find = props.fields.find(e => e.name === '_id')
    return _find ? _find : null
})

/**
 * Khởi tạo Schema - để validate
 */
const schema = computed(() => {
    const object = {}
    for (const field of props.fields) {
        object[field.name] = field?.valid?.(yup)
    }
    return yup.object(object).json()
})

/**
 * Khởi tạo From
 */
const { values, errors, setValues, resetForm, setFieldError, validate } = useForm({
    validationSchema: schema,
    /* initialValues: (() => {
        const keys = props.fields.map(e => ({ name: e.name, default: e.default }))
        const _newDoc = {}
        for (const k of keys) {
            
            _newDoc[k.name] = k.default
        }
        return _newDoc
    })(), */
})
function loadDocument(doc) {
    const keys = getFields.value.map(e => e.name)
    const _newDoc = {}
    for (const k of keys) {
        _newDoc[k] = doc[k]
    }
    setValues(_newDoc)
    dirtyBaseline.value = null
    if (!doc._id) {
        reset()
    }
}
watch(() => props.document, loadDocument, { deep: true })

/**
 * Not `meta.dirty`: `setValues` (edit) leaves vee-validate's initial values
 * empty, so a freshly loaded document already reads as dirty, and CKEditor /
 * the month picker rewrite their value on mount. Snapshot on the first focus
 * instead — by then those normalizations have settled.
 */
const dirtyBaseline = ref(null)
function snapshotValues() {
    return JSON.stringify(getFields.value.map(f => values[f.name] ?? ''))
}
function onFocusIn() {
    if (dirtyBaseline.value === null) dirtyBaseline.value = snapshotValues()
}
const isDirty = () => dirtyBaseline.value !== null && dirtyBaseline.value !== snapshotValues()
// call from the page's save-success callback — submitFn also resolves on a failed save
function markSaved() {
    dirtyBaseline.value = snapshotValues()
}

const modalDirtyGuard = inject('modalDirtyGuard', null)
modalDirtyGuard?.register(isDirty)
onBeforeUnmount(() => modalDirtyGuard?.unregister(isDirty))

defineExpose({
    reset,
    markSaved,
    // lets the page put a server-side save error under its field
    setFieldError,
})

/**
 * VI | EN toggle — only when the model has localized fields (`lang`, see
 * `withEnglish`). Hidden-language fields stay mounted (v-show) so their
 * values and validation are kept; the toggle flags a language with errors.
 */
const LANGS = ['vi', 'en']
const { formLang } = useFormLang()
const hasLocalizedFields = computed(() => getFields.value.some(f => f.lang))
const hiddenByCondition = computed(() => new Set(props.fields.filter(f => f.showIf && !f.showIf(values)).map(f => f.name)))
// resolved against current values so `.when(...)` rules (experience company/position) mark correctly
const requiredFields = computed(() => new Set(props.fields.filter(f => f.valid && !f.valid(yup).describe({ value: values[f.name], parent: values }).optional).map(f => f.name)))
function langHasError(lang) {
    return getFields.value.some(f => f.lang === lang && errors.value[f.name])
}

function reset() {
    // reset về default của TỪNG field (model.default), không phải luôn
    // '' — field ngày (startDate/endDate...) có default là timestamp số,
    // hardcode '' làm yup cast '' -> NaN, chặn luôn việc tạo mới
    resetForm({
        values: getFields.value.reduce((obj, e) => ({ ...obj, [e.name]: e.default ?? '' }), {}),
    })
    dirtyBaseline.value = null
}

const submitting = ref(false)
const formEl = ref(null)
// Save stays enabled (DESIGN.md §4.3): an invalid submit shows every error and focuses the first one instead.
// not `submitting`: validate() settles on a timer, and the spinner should only show once the request starts
let inFlight = false
async function onSubmit() {
    if (inFlight) return
    inFlight = true
    try {
        const { valid } = await validate()
        if (!valid) {
            await focusFirstError()
            return
        }

        const result = props?.submitFn?.(values)

        if (props.resetAfterSave) {
            reset()
        }

        submitting.value = true
        await result
    } finally {
        submitting.value = false
        inFlight = false
    }
}
async function focusFirstError() {
    const invalid = getFields.value.filter(f => f.type !== 'hidden' && errors.value[f.name] && !hiddenByCondition.value.has(f.name))
    // an error in the language on screen wins; switch language only when all errors are in the hidden one
    const first = invalid.find(f => !f.lang || f.lang === formLang.value) || invalid[0]
    if (!first) return
    if (first.lang && first.lang !== formLang.value) formLang.value = first.lang
    await nextTick()
    formEl.value?.querySelector(`[data-field="${first.name}"]`)?.querySelector('input:not([type=hidden]), select, textarea, [contenteditable="true"]')?.focus()
}

const submitClass = buttonClass({ variant: 'primary' })
const cancelClass = buttonClass({ variant: 'ghost' })
const justify = { start: 'justify-start', center: 'justify-center', end: 'justify-end', between: 'justify-between' }

const objComponent = {
    checkbox: FrmCheckbox,
    currency: FrmCurrency,
    select: FrmSelect,
    textarea: FrmTextArea,
    ckediter: FrmCkediter,
    password: FrmPwd,
    date: FrmDatePicker,
    text: FrmInput,
    default: FrmInput,
}
</script>

<template>
    <!-- scroll-mb keeps a focused control clear of the sticky button bar when focus scrolls it into view. -->
    <form ref="formEl" class="form [&_*]:scroll-mb-20" novalidate @focusin="onFocusIn" @submit.prevent="onSubmit">
        <div v-if="hasLocalizedFields" class="mb-4 inline-flex rounded bg-surface-2 p-0.5" role="radiogroup" :aria-label="t('form.contentLang')">
            <button
                v-for="l in LANGS"
                :key="l"
                type="button"
                role="radio"
                :aria-checked="formLang === l ? 'true' : 'false'"
                class="inline-flex h-7 items-center gap-1 rounded-sm px-3 text-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
                :class="formLang === l ? 'bg-accent-subtle font-semibold text-accent shadow-sm' : 'text-fg-2 hover:text-fg'"
                :data-lang="l"
                @click="formLang = l"
            >
                {{ l.toUpperCase() }}<span v-if="langHasError(l)" class="text-danger" :title="t('form.langHasError')">!</span>
            </button>
        </div>
        <div class="row">
            <template v-for="el in getFields.filter(f => f.type !== 'hidden')" :key="el.name">
                <div v-show="(!el.lang || el.lang === formLang) && !hiddenByCondition.has(el.name)" :data-field="el.name" :class="['col-12', el?.col || 'col-md-12', { 'is-required': requiredFields.has(el.name) }]">
                    <component :is="objComponent?.[`${el.type}`] || objComponent['default']" :key="el?.name" v-bind="toAttrs(el)" />
                </div>
            </template>
        </div>
        <FrmInput v-if="getFieldId" key="_id" v-bind="toAttrs(getFieldId)" type="hidden" label="" class="!mb-0" />
        <!-- Extra non-field content (e.g. a checklist) between the fields and the sticky button bar. -->
        <slot></slot>
        <div class="sticky bottom-0 z-10 flex flex-wrap items-center gap-2 border-t border-line bg-surface py-3" :class="justify[props.buttonPosition] || 'justify-start'">
            <slot name="cancel"></slot>
            <button v-if="props.cancelable" type="button" :class="cancelClass" :disabled="submitting" @click="loadDocument(props.document)">{{ t('common.cancel') }}</button>
            <button type="submit" data-submit :class="submitClass" :disabled="submitting" :aria-busy="submitting ? 'true' : undefined">
                <FontAwesomeIcon v-if="submitting" icon="fa-solid fa-spinner" spin aria-hidden="true" />
                {{ submitText || t('common.save') }}
            </button>
            <slot name="button"></slot>
        </div>
    </form>
</template>
