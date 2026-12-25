import { describe, it, expect, vi, afterEach } from 'vitest'
import { h } from 'vue'
import { mount, flushPromises } from '@vue/test-utils'
import { useForm } from 'vee-validate'
import FrmDatePicker from './FrmDatePicker.vue'

describe('FrmDatePicker', () => {
    it('points its label at the real date input and labels the clear button in the UI language', async () => {
        // the clear button only shows with a value set
        const Host = { setup: () => { useForm({ initialValues: { startDate: 1641038400000 } }); return () => h(FrmDatePicker, { name: 'startDate', label: 'field.startDate' }) } }
        const wrapper = mount(Host, { global: { stubs: { FontAwesomeIcon: true } } })
        await flushPromises()
        const label = wrapper.find('label')

        expect(label.text()).toBe('Ngày bắt đầu')
        expect(wrapper.find(`#${label.attributes('for')}`).element.tagName).toBe('INPUT')
        expect(wrapper.find('[aria-label="Xóa ngày"]').exists()).toBe(true)
    })

    it('sets aria-invalid on the picker input only while the field has an error', async () => {
        let form: ReturnType<typeof useForm>
        const Host = { setup: () => { form = useForm(); return () => h(FrmDatePicker, { name: 'startDate', label: 'field.startDate' }) } }
        const wrapper = mount(Host, { global: { stubs: { FontAwesomeIcon: true } } })
        await flushPromises()
        const input = () => wrapper.find('#dp-input-startDate')

        expect(input().attributes('aria-invalid')).toBeUndefined()
        form!.setFieldError('startDate', 'validation.required')
        await flushPromises()
        expect(input().attributes('aria-invalid')).toBe('true')
        form!.setFieldError('startDate', undefined)
        await flushPromises()
        expect(input().attributes('aria-invalid')).toBeUndefined()
    })

    it('shows an empty value as empty, not as today, and clearing sets it back to empty (#569)', async () => {
        let form: ReturnType<typeof useForm>
        const Host = { setup: () => { form = useForm({ initialValues: { endDate: null } }); return () => h(FrmDatePicker, { name: 'endDate', label: 'field.endDate', monthPicker: true }) } }
        const wrapper = mount(Host, { global: { stubs: { FontAwesomeIcon: true } } })
        await flushPromises()
        expect((wrapper.find('#dp-input-endDate').element as HTMLInputElement).value).toBe('')
        expect(form!.values.endDate).toBeNull()

        form!.setFieldValue('endDate', 1641038400000)
        await flushPromises()
        expect((wrapper.find('#dp-input-endDate').element as HTMLInputElement).value).toBe('01/2022')
        await wrapper.find('[aria-label="Xóa ngày"]').trigger('click')
        await flushPromises()
        expect(form!.values.endDate).toBeNull()
    })

    it('does not flag an End date reset to empty before the user acts', async () => {
        let form: ReturnType<typeof useForm>
        const Host = { setup: () => { form = useForm({ initialValues: { endDate: 1641038400000 }, validationSchema: { endDate: (v: unknown) => (v ? true : 'validation.required') } }); return () => h(FrmDatePicker, { name: 'endDate', label: 'field.endDate', monthPicker: true }) } }
        const wrapper = mount(Host, { global: { stubs: { FontAwesomeIcon: true } } })
        await flushPromises()
        form!.resetForm({ values: { endDate: null } })
        await flushPromises()
        expect(wrapper.find('#endDate-error').exists()).toBe(false)
    })

    afterEach(() => vi.useRealTimers())

    it('keeps a loaded February month on the 31st instead of rolling it to March (#577)', async () => {
        vi.useFakeTimers({ now: new Date(2026, 0, 31, 10), toFake: ['Date'] })
        let form: ReturnType<typeof useForm>
        const feb2022 = +new Date(2022, 1, 3, 9)
        const Host = { setup: () => { form = useForm(); return () => h(FrmDatePicker, { name: 'startDate', label: 'field.startDate', monthPicker: true }) } }
        const wrapper = mount(Host, { global: { stubs: { FontAwesomeIcon: true } } })
        await flushPromises()
        // an edit form loads the doc after mount — the watcher loop re-stamps it
        form!.setFieldValue('startDate', feb2022)
        await flushPromises()
        expect((wrapper.find('#dp-input-startDate').element as HTMLInputElement).value).toBe('02/2022')
        expect(form!.values.startDate).toBe(+new Date(2022, 1, 15))
        // the UTC PDF server reads the same month too
        expect(new Date(form!.values.startDate as number).getUTCMonth()).toBe(1)
    })


    it('clearing a date drops its old error and shows "required" (#579)', async () => {
        let form: ReturnType<typeof useForm>
        const start = 1709251200000
        const endDate = (v: unknown) => (v == null || v === '' ? 'validation.required' : (v as number) > start ? true : 'validation.endAfterStart')
        const Host = { setup: () => { form = useForm({ initialValues: { endDate: start - 86400000 * 60 }, validationSchema: { endDate } }); return () => h(FrmDatePicker, { name: 'endDate', label: 'field.endDate', monthPicker: true }) } }
        const wrapper = mount(Host, { global: { stubs: { FontAwesomeIcon: true } } })
        await flushPromises()
        await form!.validate()
        await flushPromises()
        expect(form!.errors.value.endDate).toBe('validation.endAfterStart')

        await wrapper.find('[aria-label="Xóa ngày"]').trigger('click')
        // the form's schema validation is debounced a few ms
        await vi.waitFor(() => expect(form!.errors.value.endDate).toBe('validation.required'))
        await flushPromises()
        expect(form!.values.endDate).toBeNull()
        expect(wrapper.find('#endDate-error').exists()).toBe(true)
    })
})
