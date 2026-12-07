import { describe, it, expect } from 'vitest'
import { h } from 'vue'
import { mount, flushPromises } from '@vue/test-utils'
import { useForm } from 'vee-validate'
import FrmDatePicker from './FrmDatePicker.vue'

describe('FrmDatePicker', () => {
    it('points its label at the real date input and labels the clear button in the UI language', async () => {
        const wrapper = mount(FrmDatePicker, { props: { name: 'startDate', label: 'field.startDate' }, global: { stubs: { FontAwesomeIcon: true } } })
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
})
