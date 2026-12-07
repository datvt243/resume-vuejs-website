import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import VeeForm from './VeeForm.vue'
import type { modelItem } from '@/types/model.type'
import { withEnglish } from '@/types/model.type'
import { useFormLang } from '@/composables/useFormLang'

// VeeForm.vue imports every Frm* child unconditionally (not just the ones
// a given `fields` prop actually uses) via the `@/components/veevalidate`
// barrel, including `FrmCkediter` -> `CKEditor.vue` ->
// `@ckeditor/ckeditor5-vue`, which requires `lodash-es` (an ESM-only
// package) via `require()` — that throws under Vitest/jsdom regardless of
// whether any field of type 'ckediter' is ever rendered, and even
// `vi.importActual` on the barrel re-evaluates the same broken chain. Import
// each real Frm* part file directly (bypassing both the barrel and
// FrmCkediter.vue entirely) so the mock still renders real child
// components for the field types this suite actually uses ('text',
// 'checkbox').
vi.mock('@/components/veevalidate', async () => {
    const stub = (name: string) => ({ name, render: () => null })
    return {
        FrmInput: (await import('./part/FrmInput.vue')).default,
        FrmCheckbox: (await import('./part/FrmCheckbox.vue')).default,
        FrmTextArea: (await import('./part/FrmTextArea.vue')).default,
        FrmSelect: (await import('./part/FrmSelect.vue')).default,
        FrmCurrency: (await import('./part/FrmCurrency.vue')).default,
        FrmPwd: (await import('./part/FrmPwd.vue')).default,
        FrmDatePicker: (await import('./part/FrmDatePicker.vue')).default,
        FrmCkediter: stub('FrmCkediter'),
    }
})

// Plain text/checkbox fields only — avoids mounting FrmCkediter (wraps the
// real CKEditor5 widget, not viable in jsdom) and FrmInput's optional
// FontAwesomeIcon branch (only renders when `icon` is set).
const fields: modelItem[] = [
    { name: 'name', label: 'Name', type: 'text', default: '', valid: (yup: any) => yup.string().required('required') },
    { name: 'age', label: 'Age', type: 'text', default: 'n/a' },
    { name: 'active', label: 'Active', type: 'checkbox', default: false, checkedValue: false, valid: (yup: any) => yup.boolean() },
] as unknown as modelItem[]

function mountForm(props: Record<string, unknown> = {}) {
    // `FontAwesomeIcon` is only used behind FrmInput's `v-if="props.icon"`
    // (never true here — no field sets `icon`), but Vue's compiler resolves
    // named components unconditionally at the top of the render block, so
    // it still warns "Failed to resolve component" without this stub.
    return mount(VeeForm, { props: { fields, ...props }, global: { stubs: { FontAwesomeIcon: true } } })
}

// `attachTo` trips over this @vue/test-utils + Vue 3.4 pair (see Modal.spec); focus() needs the form in the document
function mountAttached(props: Record<string, unknown>) {
    const wrapper = mountForm(props)
    document.body.appendChild(wrapper.find('form').element.parentElement as HTMLElement)
    attached.push(wrapper)
    return wrapper
}
const attached: ReturnType<typeof mountForm>[] = []
afterEach(() => {
    attached.splice(0).forEach(w => w.find('form').element.parentElement?.remove())
})

describe('VeeForm', () => {
    it('renders one input per visible field, skipping type "hidden"', () => {
        const hiddenFields = [...fields, { name: '_id', label: 'ID', type: 'hidden', default: null }] as unknown as modelItem[]
        const wrapper = mountForm({ fields: hiddenFields })

        // 2 text inputs (name, age) + 1 checkbox (active) = 3 visible controls;
        // the hidden `_id` field renders via the dedicated `FrmInput type="hidden"`
        // branch, not the main v-for loop.
        expect(wrapper.findAll('input[type="text"]')).toHaveLength(2)
        expect(wrapper.findAll('input[type="checkbox"]')).toHaveLength(1)
    })

    it('renders default-slot content after the fields and before the button bar', () => {
        const wrapper = mount(VeeForm, {
            props: { fields },
            slots: { default: '<div class="extra">extra</div>' },
            global: { stubs: { FontAwesomeIcon: true } },
        })
        const children = Array.from(wrapper.find('form').element.children)
        const extra = children.findIndex(el => el.classList.contains('extra'))

        expect(extra).toBeGreaterThan(children.findIndex(el => el.classList.contains('row')))
        expect(extra).toBeLessThan(children.findIndex(el => el.querySelector('[data-submit]')))
    })

    // `form.trigger('submit')` = what the browser fires for a click on the type="submit" button or Enter in a field
    const submit = async (wrapper: ReturnType<typeof mountForm>) => {
        await wrapper.find('form').trigger('submit')
        await flushPromises()
        // validate() settles on a real timer, like the field-level debounce noted below
        await new Promise(r => setTimeout(r, 50))
        await flushPromises()
    }

    it('submit button is type="submit" and stays enabled, pristine or after a required field was cleared', async () => {
        const wrapper = mountForm()
        await flushPromises()
        const button = () => wrapper.find('button[data-submit]')
        expect(button().attributes('type')).toBe('submit')
        expect(button().attributes('disabled')).toBeUndefined()

        await wrapper.find('input[type="text"]').setValue('Dat')
        await wrapper.find('input[type="text"]').setValue('')
        await wrapper.find('input[type="text"]').trigger('blur')
        await vi.waitFor(() => expect(wrapper.text()).toContain('required'))
        expect(button().attributes('disabled')).toBeUndefined()
    })

    it('submitting while valid calls submitFn once with the current form values', async () => {
        const submitFn = vi.fn()
        const wrapper = mountForm({ submitFn })
        await wrapper.find('input[type="text"]').setValue('Dat')
        await flushPromises()

        await submit(wrapper)

        expect(submitFn).toHaveBeenCalledTimes(1)
        expect(submitFn.mock.calls[0][0]).toMatchObject({ name: 'Dat' })
    })

    it('submitting a pristine form with an empty required field calls nothing, shows the error and focuses the field', async () => {
        const submitFn = vi.fn()
        const wrapper = mountAttached({ fields, submitFn })
        await flushPromises()

        await submit(wrapper)

        expect(submitFn).not.toHaveBeenCalled()
        expect(wrapper.text()).toContain('required')
        expect(document.activeElement).toBe(wrapper.find('input#name').element)
    })

    it('with two invalid fields, focus goes to the first one in field order', async () => {
        const two = [
            { name: 'first', label: 'First', type: 'text', default: '', valid: (yup: any) => yup.string().required('required') },
            { name: 'second', label: 'Second', type: 'text', default: '', valid: (yup: any) => yup.string().required('required') },
        ] as unknown as modelItem[]
        const wrapper = mountAttached({ fields: two })
        ;(wrapper.find('input#second').element as HTMLInputElement).focus()

        await submit(wrapper)

        expect(document.activeElement).toBe(wrapper.find('input#first').element)
    })

    it('a second submit while submitFn is pending does not call it again', async () => {
        let resolve!: () => void
        const submitFn = vi.fn(() => new Promise<void>(r => (resolve = r)))
        const wrapper = mountForm({ submitFn })
        await wrapper.find('input[type="text"]').setValue('Dat')
        await flushPromises()

        await submit(wrapper)
        await submit(wrapper)
        expect(submitFn).toHaveBeenCalledTimes(1)

        resolve()
        await flushPromises()
    })

    it('exposed reset() restores each field to its own model default, not a blind ""', async () => {
        // Regression-shaped test for the class of bug in issue #4 (`e.nam`
        // typo silently breaking reset()) — asserts reset() actually reads
        // each field's declared `default`, including a non-empty-string one
        // ('n/a' for `age`), not a single hardcoded value for every field.
        const wrapper = mountForm()
        await wrapper.find('input[type="text"]').setValue('Dat')
        await flushPromises()
        expect(wrapper.find('input[type="text"]').element.valueOf()).toBeTruthy()

        wrapper.vm.reset()
        await flushPromises()

        const textInputs = wrapper.findAll('input[type="text"]')
        expect((textInputs[0].element as HTMLInputElement).value).toBe('')
        expect((textInputs[1].element as HTMLInputElement).value).toBe('n/a')
    })

    it('changing the `document` prop to a record with no _id resets the form to defaults', async () => {
        const wrapper = mountForm({ document: { name: 'Dat', age: '30' } })
        await flushPromises()

        await wrapper.setProps({ document: { name: '', age: '' } })
        await flushPromises()

        const textInputs = wrapper.findAll('input[type="text"]')
        // no `_id` on the new document -> watcher's own `reset()` call wins,
        // `age` goes back to its model default ('n/a'), not the empty string
        // that was just assigned on the prop.
        expect((textInputs[1].element as HTMLInputElement).value).toBe('n/a')
    })

    it('changing the `document` prop to a record WITH _id loads its values without resetting to defaults', async () => {
        const wrapper = mountForm({ document: {} })
        await flushPromises()

        await wrapper.setProps({ document: { _id: 'e1', name: 'Dat', age: '30' } })
        await flushPromises()

        const textInputs = wrapper.findAll('input[type="text"]')
        expect((textInputs[0].element as HTMLInputElement).value).toBe('Dat')
        expect((textInputs[1].element as HTMLInputElement).value).toBe('30')
    })

    it('resetAfterSave clears the form back to defaults right after a valid submit', async () => {
        const wrapper = mountForm({ resetAfterSave: true })
        const textInputs = wrapper.findAll('input[type="text"]')
        await textInputs[0].setValue('Dat')
        await textInputs[1].setValue('30')
        await flushPromises()

        await submit(wrapper)

        // 'age' has a non-empty model default ('n/a') — a bare resetForm()
        // would empty it instead of restoring that default
        expect((textInputs[0].element as HTMLInputElement).value).toBe('')
        expect((textInputs[1].element as HTMLInputElement).value).toBe('n/a')
    })

    it('"Hủy" only shows when cancelable, and puts edited fields back to the loaded document', async () => {
        expect(mountForm().text()).not.toContain('Hủy')

        const wrapper = mountForm({ cancelable: true, document: {} })
        await wrapper.setProps({ document: { _id: 'e1', name: 'Dat', age: '30' } })
        await flushPromises()
        const textInputs = wrapper.findAll('input[type="text"]')
        await textInputs[0].setValue('changed')

        const cancel = wrapper.findAll('button').find(b => b.text() === 'Hủy')!
        await cancel.trigger('click')
        await flushPromises()

        expect((textInputs[0].element as HTMLInputElement).value).toBe('Dat')
    })

    it('disables submit and shows a spinner while submitFn is pending', async () => {
        let resolve!: () => void
        const submitFn = vi.fn(() => new Promise<void>(r => (resolve = r)))
        const wrapper = mountForm({ submitFn })
        await wrapper.find('input[type="text"]').setValue('Dat')
        await flushPromises()

        await submit(wrapper)
        expect(wrapper.find('button[data-submit]').attributes('disabled')).toBeDefined()
        expect(wrapper.find('button[data-submit]').attributes('aria-busy')).toBe('true')

        resolve()
        await flushPromises()
        expect(wrapper.find('button[data-submit]').attributes('disabled')).toBeUndefined()
        expect(wrapper.find('button[data-submit]').attributes('aria-busy')).toBeUndefined()
    })

    describe('VI | EN toggle', () => {
        const localizedFields = [
            { name: 'title', label: 'Title', type: 'text', default: '' },
            ...withEnglish({ name: 'summary', label: 'Summary', type: 'text', default: '', valid: (yup: any) => yup.string().required('required') }),
        ] as unknown as modelItem[]

        const isVisible = (el: Element) => (el.closest('[class*="col-"]') as HTMLElement).style.display !== 'none'

        beforeEach(() => {
            useFormLang().formLang.value = 'vi'
        })

        it('is not rendered for a form without localized fields', () => {
            expect(mountForm().find('[data-lang]').exists()).toBe(false)
        })

        it('shows the VI field by default and swaps to the EN field on toggle, non-localized fields stay visible', async () => {
            const wrapper = mountForm({ fields: localizedFields })
            const [title, summaryVi, summaryEn] = wrapper.findAll('input[type="text"]').map(w => w.element)

            expect([isVisible(title), isVisible(summaryVi), isVisible(summaryEn)]).toEqual([true, true, false])

            await wrapper.find('[data-lang="en"]').trigger('click')
            expect([isVisible(title), isVisible(summaryVi), isVisible(summaryEn)]).toEqual([true, false, true])
        })

        it('keeps both languages in the submitted values and only requires the VI copy', async () => {
            const submitFn = vi.fn()
            const wrapper = mountForm({ fields: localizedFields, submitFn })
            const inputs = wrapper.findAll('input[type="text"]')
            await inputs[1].setValue('tóm tắt')
            await wrapper.find('[data-lang="en"]').trigger('click')
            await inputs[2].setValue('summary')
            await flushPromises()

            await submit(wrapper)

            expect(submitFn).toHaveBeenCalledTimes(1)
            expect(submitFn.mock.calls[0][0]).toMatchObject({ summary: 'tóm tắt', summary_en: 'summary' })
        })

        it('submitting with the only error on the hidden EN copy switches to EN and focuses it', async () => {
            const enRequired = [
                { name: 'title', label: 'Title', type: 'text', default: '', valid: (yup: any) => yup.string().required('required') },
                { name: 'title_en', label: 'Title', type: 'text', default: '', lang: 'en', valid: (yup: any) => yup.string().required('required') },
            ] as unknown as modelItem[]
            const wrapper = mountAttached({ fields: enRequired })
            await wrapper.find('input#title').setValue('tiêu đề')

            await submit(wrapper)

            expect(wrapper.find('[data-lang="en"]').attributes('aria-checked')).toBe('true')
            expect(document.activeElement).toBe(wrapper.find('input#title_en').element)
        })

        it('an error in the shown language wins over an earlier one in the hidden language', async () => {
            const mixed = [
                { name: 'title_en', label: 'Title', type: 'text', default: '', lang: 'en', valid: (yup: any) => yup.string().required('required') },
                { name: 'title', label: 'Title', type: 'text', default: '', lang: 'vi', valid: (yup: any) => yup.string().required('required') },
            ] as unknown as modelItem[]
            const wrapper = mountAttached({ fields: mixed })

            await submit(wrapper)

            expect(wrapper.find('[data-lang="vi"]').attributes('aria-checked')).toBe('true')
            expect(document.activeElement).toBe(wrapper.find('input#title').element)
        })

        it('keeps the chosen language for the next form mounted (shared across forms)', async () => {
            const first = mountForm({ fields: localizedFields })
            await first.find('[data-lang="en"]').trigger('click')
            first.unmount()

            const second = mountForm({ fields: localizedFields })
            expect(second.find('[data-lang="en"]').attributes('aria-checked')).toBe('true')
            expect(second.find('[data-lang="vi"]').attributes('aria-checked')).toBe('false')
        })

        it('flags the hidden language that has a validation error', async () => {
            const wrapper = mountForm({ fields: localizedFields })
            const inputs = wrapper.findAll('input[type="text"]')
            await inputs[1].setValue('x')
            await inputs[1].setValue('')
            await wrapper.find('[data-lang="en"]').trigger('click')

            await vi.waitFor(() => expect(wrapper.find('[data-lang="vi"]').text()).toContain('!'))
            expect(wrapper.find('[data-lang="en"]').text()).not.toContain('!')
        })
    })

    it('markSaved() makes the modal dirty guard read clean until the next edit',async () => {
        let isDirty!: () => boolean
        const wrapper = mount(VeeForm, {
            props: { fields },
            global: { stubs: { FontAwesomeIcon: true }, provide: { modalDirtyGuard: { register: (fn: () => boolean) => (isDirty = fn), unregister: () => {} } } },
        })
        const input = wrapper.find('input[type="text"]')
        await wrapper.find('form').trigger('focusin')
        await input.setValue('Dat')
        await flushPromises()
        expect(isDirty()).toBe(true)

        ;(wrapper.vm as unknown as { markSaved: () => void }).markSaved()
        expect(isDirty()).toBe(false)

        await input.setValue('Dat 2')
        await flushPromises()
        expect(isDirty()).toBe(true)
    })

    it('hides a field while its showIf returns false, keeping it mounted', async () => {
        const conditional = [
            { name: 'active', label: 'Active', type: 'checkbox', default: false, checkedValue: false },
            { name: 'reason', label: 'Reason', type: 'text', default: '', showIf: (v: any) => !!v.active },
        ] as unknown as modelItem[]
        const wrapper = mountForm({ fields: conditional })
        await flushPromises()
        const reason = () => wrapper.find('input[name="reason"], input#reason').element.closest('.col-12') as HTMLElement
        expect(reason().style.display).toBe('none')

        await wrapper.find('input[type="checkbox"]').setValue(true)
        await flushPromises()
        expect(reason().style.display).toBe('')
        expect(wrapper.find('input#reason').attributes('showif')).toBeUndefined()
    })

    it('keeps model config off the DOM but passes real HTML attributes to the control', async () => {
        const configFields = [
            { name: '_id', label: 'ID', type: 'hidden', default: null, col: 'col-md-6' },
            { name: 'slug', label: 'Slug', type: 'text', default: '', col: 'col-md-6', convertTo: 'truncate', cellClass: 'x', autocomplete: 'off', valid: (yup: any) => yup.string() },
            { name: 'kind', label: 'Kind', type: 'select', default: 'a', options: [{ value: 'a', text: 'A' }] },
            { name: 'active', label: 'Active', type: 'checkbox', default: false, checkedValue: false },
            { name: 'start', label: 'Start', type: 'date', default: 0, monthPicker: true },
        ] as unknown as modelItem[]
        const wrapper = mountForm({ fields: configFields })
        await flushPromises()

        expect(wrapper.findAll('[default],[col],[valid],[convertto],[options],[showif],[cellclass],[checkedvalue],[monthpicker]')).toHaveLength(0)
        expect(wrapper.find('input#slug').attributes('autocomplete')).toBe('off')
        // the hidden _id input's wrapper must beat FrmInput's own mb-4 (later in the CSS), hence the important modifier
        expect(wrapper.find('form > .\\!mb-0 input[type="hidden"]').exists()).toBe(true)
    })

    it('flags an invalid text field with aria-invalid and aria-describedby, and clears both once fixed', async () => {
        const wrapper = mountForm()
        await flushPromises()
        await submit(wrapper)
        const input = () => wrapper.find('input#name')

        expect(input().attributes('aria-invalid')).toBe('true')
        expect(input().attributes('aria-describedby')).toBe('name-error')
        expect(wrapper.find('#name-error').exists()).toBe(true)

        await input().setValue('Ann')
        await new Promise(r => setTimeout(r, 50))
        await flushPromises()
        expect(input().attributes('aria-invalid')).toBeUndefined()
        expect(input().attributes('aria-describedby')).toBeUndefined()
    })
})
