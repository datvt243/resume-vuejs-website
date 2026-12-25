<script setup>
/**
 * Author: Đạt Võ - https://github.com/datvt243
 * Date: `--/--`
 * Description:
 */

import VueDatePicker from '@vuepic/vue-datepicker'
import '@vuepic/vue-datepicker/dist/main.css'
import '@/styles/vue3datepicker.scss'

import { useField } from 'vee-validate'
import { i18n, t, tr } from '@/i18n'
import { ref, watch, computed } from 'vue'
import { useTheme } from '@/composables/useTheme'

const { theme } = useTheme()

const props = defineProps({
    name: String,
    label: { type: String, default: '' },
    text: { type: String, default: '' },
    rules: { type: String, default: '' },
    value: { type: Number, default: +new Date() },
    monthPicker: { type: Boolean, default: false },
})
// the picker's own button labels are English
const ariaLabels = computed(() => ({ clearInput: t('form.clearDate') }))
watch(
    () => props.value,
    val => {
        date.value = checkValue(val)
    },
)
// ----- useField

// validate on user picks and clears only (onPick): a form reset to an empty End date must not flag it before the user acts
const { value, errorMessage, handleChange } = useField(() => props.name, undefined, { validateOnValueUpdate: false })
watch(value, (newVal, oldVal) => {
    if (newVal !== oldVal) date.value = checkValue(newVal)
})
const onPick = val => handleChange(convertToNumber(val))

// ----- useField
const date = ref(checkValue(value.value))
watch(date, (newVal, oldVal) => {
    if (JSON.stringify(newVal) !== JSON.stringify(oldVal)) {
        value.value = convertToNumber(newVal)
    }
})

// ------
function checkValue(date) {
    // empty stays empty — showing today would hide that End date isn't set
    if (date === '' || date == null) return null
    const _check = props.monthPicker
    const _date = new Date(date)
    if (_check) {
        return {
            month: _date.getMonth(),
            year: _date.getFullYear(),
        }
    }
    return +_date
}
function convertToNumber(value) {
    if (value == null) return null
    if (props.monthPicker) {
        // fixed mid-month, not today: day 29–31 rolls a shorter month over; the 1st at local midnight is the previous month on the UTC PDF server
        return +new Date(value.year, value.month, 15)
    }
    return +new Date(value)
}
function format(date) {
    let day = date.getDate(),
        month = date.getMonth() + 1,
        year = date.getFullYear()

    day = day < 10 ? `0${day}` : day
    month = month < 10 ? `0${month}` : month

    return !props.monthPicker ? `${day}/${month}/${year}` : `${month}/${year}`
}
</script>

<template>
    <div class="mb-4">
        <label :for="`dp-input-${props.name}`" class="form-label">{{ tr(props.label) }}</label>

        <VueDatePicker
            :dark="theme === 'dark'"
            :id="props.name"
            :uid="props.name"
            :locale="i18n.global.locale.value"
            :aria-labels="ariaLabels"
            v-model="date"
            @update:model-value="onPick"
            :enable-time-picker="false"
            :format="format"
            :month-picker="props.monthPicker"
            :state="errorMessage ? false : null"
            auto-apply
        ></VueDatePicker>

        <p v-if="errorMessage" :id="`${props.name}-error`" class="mb-0 mt-1 flex items-center gap-1 text-xs text-danger">
            <FontAwesomeIcon icon="fa-solid fa-circle-exclamation" aria-hidden="true" />{{ tr(errorMessage) }}
        </p>
        <p v-if="props.text" class="form-text mb-0">{{ tr(props.text) }}</p>
    </div>
</template>
