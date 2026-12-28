import { describe, it, expect, vi, afterEach } from 'vitest'
import { ref, reactive } from 'vue'
import { mount } from '@vue/test-utils'
import { setActivePinia, createPinia } from 'pinia'
import PageExperience from './PageExperience.vue'
import { i18n } from '@/i18n'
import VeeForm from '@/components/veevalidate/VeeForm.vue'
import { useFormLang } from '@/composables/useFormLang'

const updateDoc = vi.hoisted(() => vi.fn())
const breakEntry: Record<string, any> = { _id: 'e2', isCareerBreak: true, careerBreakType: 'travel', startDate: 1641038400000, endDate: 1657022400000 }

vi.mock('@/composables/useCandidate', () => ({
    useCandidate: () => ({ experiences: ref([breakEntry]), removeRecordById: vi.fn(), addRecordToList: vi.fn() }),
}))
vi.mock('@/composables/useDocument', () => ({
    useDocument: () => ({ document: reactive({}), updateDoc, deleteDoc: vi.fn() }),
}))

const stubs = {
    Heading: { template: '<div><slot /></div>' },
    Button: { props: ['text'], emits: ['click'], template: '<button class="btn" @click="$emit(\'click\')">{{ text }}</button>' },
    LoadingGate: { template: '<div><slot /></div>' },
    NoData: true,
    ListTransition: { template: '<ul><slot /></ul>' },
    ExperienceItem: {
        props: ['modelValue'],
        emits: ['onEdit', 'onView', 'onDuplicate'],
        template: '<div><i class="exp" @click="$emit(\'onEdit\', modelValue)" /><i class="view" @click="$emit(\'onView\', modelValue)" /><i class="dup" @click="$emit(\'onDuplicate\', modelValue)" /></div>',
    },
    Modal: { props: ['title'], template: '<div><h2>{{ title }}</h2><slot /><slot name="footer" /></div>', methods: { show() {}, hide() {} } },
    VeeForm: { props: ['fields', 'document', 'submitFn'], template: '<div />', methods: { reset() {} } },
    FontAwesomeIcon: true,
}

const mountPage = () => {
    setActivePinia(createPinia())
    return mount(PageExperience, { global: { stubs, plugins: [i18n] } })
}
const field = (w: any, name: string) => (w.findComponent(VeeForm).props('fields') as any[]).find(f => f.name === name)

describe('PageExperience — experience or career break', () => {
    it('asks for the type before showing the form, then fits the form to the choice', async () => {
        const w = mountPage()
        await w.find('.btn').trigger('click')
        expect(w.find('h2').text()).toBe('Bạn muốn thêm gì?')
        expect(w.findAll('[data-type]')).toHaveLength(2)

        await w.find('[data-type="typeBreak"]').trigger('click')
        expect(w.find('[data-type]').exists()).toBe(false)
        expect(w.find('h2').text()).toBe('Thêm khoảng nghỉ việc')
        expect(w.findComponent(VeeForm).props('document').isCareerBreak).toBe(true)
        expect(field(w, 'isCareerBreak').showIf()).toBe(false)
        expect(field(w, 'isCurrent').label).toBe('field.isOnBreak')
    })

    it('opens an existing career break straight on its form', async () => {
        const w = mountPage()
        await w.find('.exp').trigger('click')
        expect(w.find('[data-type]').exists()).toBe(false)
        expect(field(w, 'isCareerBreak').default).toBe(true)
    })

    it('shows a read-only detail view that can jump to edit', async () => {
        const w = mountPage()
        await w.find('.view').trigger('click')
        const view = w.findAll('h2')[1].element.parentElement!
        expect(view.textContent).toContain('Du lịch')
        expect(view.textContent).toContain('01/2022 - 07/2022')
        await w.findAll('button').find(b => b.text() === 'Sửa')!.trigger('click')
        expect(w.findComponent(VeeForm).props('document')._id).toBe('e2')
    })

    it('switches the view description VI | EN on the shared form language', async () => {
        const { formLang } = useFormLang()
        formLang.value = 'vi'
        breakEntry.description = { vi: 'Mô tả', en: 'Desc' }
        try {
            const w = mountPage()
            await w.find('.view').trigger('click')
            const desc = () => w.find('dd.post-content').text()
            expect(desc()).toBe('Mô tả')

            await w.find('[role="radiogroup"] [data-lang="en"]').trigger('click')
            expect(desc()).toBe('Desc')
            expect(formLang.value).toBe('en')

            // EN empty → falls back to VI (fresh mount: the stub list isn't reactive)
            breakEntry.description = { vi: 'Mô tả', en: '' }
            const w2 = mountPage()
            await w2.find('.view').trigger('click')
            expect(w2.find('dd.post-content').text()).toBe('Mô tả')
        } finally {
            delete breakEntry.description
            formLang.value = 'vi'
        }
    })

    it('omits endDate (API rejects null, #565) when "currently working" is checked', async () => {
        const w = mountPage()
        await w.find('.exp').trigger('click')
        await w.findComponent(VeeForm).props('submitFn')({ _id: 'e1', startDate: 1641038400000, endDate: 1657022400000, isCurrent: true })
        expect(updateDoc.mock.calls[0][0]).toMatchObject({ isCurrent: true })
        expect(updateDoc.mock.calls[0][0]).not.toHaveProperty('endDate')
    })

    it('omits endDate when "current" is checked and End date was left empty (#569)', async () => {
        setActivePinia(createPinia())
        updateDoc.mockClear()
        const w = mount(PageExperience, { global: { stubs, plugins: [i18n] } })
        await w.findComponent(VeeForm).props('submitFn')({ _id: 'e1', startDate: 1641038400000, endDate: null, isCurrent: true })
        expect(updateDoc.mock.calls[0][0]).not.toHaveProperty('endDate')
    })
})

describe('PageExperience — #583 retrying a failed duplicate', () => {
    it('still creates a new entry (POST, no _id) on the second save after the first failed', async () => {
        const w = mountPage()
        updateDoc.mockClear() // mock never calls the success callback = the save failed
        await w.find('.dup').trigger('click')
        const submit = w.findComponent(VeeForm).props('submitFn')
        await submit({ _id: 'e2', isCareerBreak: true, careerBreakType: 'travel', startDate: 1641038400000, endDate: 1657022400000 })
        await submit({ _id: 'e2', isCareerBreak: true, careerBreakType: 'travel', startDate: 1641038400000, endDate: 1657022400000 })
        expect(updateDoc.mock.calls.map(c => c[0]._id)).toEqual([null, null])
    })
})

describe('PageExperience — #442 no manual order', () => {
    it('has no drag-and-drop and no "drag to sort" hint', () => {
        const w = mountPage()
        expect(w.find('[draggable="true"]').exists()).toBe(false)
        expect(w.text()).not.toContain(i18n.global.t('common.dragToSort'))
    })
})


describe('PageExperience — #559 copy title / description from the view', () => {
    // the view shows the list's own object, so restore it only after the test is done with it
    const saved = { ...breakEntry }
    const clipboard = Object.getOwnPropertyDescriptor(navigator, 'clipboard')
    afterEach(() => {
        if (clipboard) Object.defineProperty(navigator, 'clipboard', clipboard)
        else delete (navigator as any).clipboard
        Object.keys(breakEntry).forEach(k => delete breakEntry[k])
        Object.assign(breakEntry, saved)
    })
    const setup = async (entry: Record<string, any>, writeText = vi.fn().mockResolvedValue(undefined)) => {
        Object.keys(breakEntry).forEach(k => delete breakEntry[k])
        Object.assign(breakEntry, entry)
        Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true })
        const toast = vi.fn()
        setActivePinia(createPinia())
        const w = mount(PageExperience, { global: { stubs, plugins: [i18n], provide: { toast } } })
        await w.find('.view').trigger('click')
        const copy = async (which: string) => {
            await w.find(`[data-copy="${which}"]`).trigger('click')
            await new Promise(r => setTimeout(r))
        }
        return { w, writeText, toast, copy }
    }

    it('copies the job title (position only) and shows a success toast', async () => {
        const { writeText, toast, copy } = await setup({ _id: 'j1', position: 'Dev', company: 'Acme', startDate: 1641038400000 })
        await copy('copyTitle')
        expect(writeText).toHaveBeenCalledWith('Dev')
        expect(toast).toHaveBeenCalledWith({ message: i18n.global.t('common.copied'), bg: 'success' })
    })

    it('#561 copies the career-break type shown beside the button, in the view language', async () => {
        const { formLang } = useFormLang()
        const uiLocale = i18n.global.locale.value
        const contentLang = formLang.value
        formLang.value = 'vi'
        i18n.global.locale.value = 'vi'
        try {
            const { w, writeText, copy } = await setup({ ...breakEntry, description: { vi: '<p>Mô tả</p>', en: '<p>Desc</p>' } })
            await copy('copyTitle')
            expect(writeText).toHaveBeenLastCalledWith('Du lịch')
            await w.find('[role="radiogroup"] [data-lang="en"]').trigger('click')
            expect(w.find('[data-copy="copyTitle"]').element.parentElement?.textContent).toContain('Travel')
            expect(w.findAll('h2')[1].text()).toBe('Career break — Travel')
            await copy('copyTitle')
            expect(writeText).toHaveBeenLastCalledWith('Travel')
            await copy('copyDescription')
            expect(writeText).toHaveBeenLastCalledWith('Desc')
        } finally {
            formLang.value = contentLang
            i18n.global.locale.value = uiLocale
        }
    })

    it('#561 has no title button when the row shows no title (no break type, or empty position)', async () => {
        const a = await setup({ ...breakEntry, careerBreakType: '' })
        expect(a.w.find('[data-copy="copyTitle"]').exists()).toBe(false)
        const b = await setup({ _id: 'j2', position: '', company: 'Acme', startDate: 1641038400000 })
        expect(b.w.find('[data-copy="copyTitle"]').exists()).toBe(false)
        expect(b.w.text()).toContain('Acme')
    })

    it('copies the shown description language as plain text, with fallback', async () => {
        const { formLang } = useFormLang()
        formLang.value = 'vi'
        try {
            const a = await setup({ ...breakEntry, description: { vi: '<p>Mô tả</p>', en: '<p>Desc</p>' } })
            await a.copy('copyDescription')
            expect(a.writeText).toHaveBeenLastCalledWith('Mô tả')
            await a.w.find('[role="radiogroup"] [data-lang="en"]').trigger('click')
            await a.copy('copyDescription')
            expect(a.writeText).toHaveBeenLastCalledWith('Desc')

            const b = await setup({ ...breakEntry, description: { vi: '<p>Mô tả</p>', en: '' } })
            await b.copy('copyDescription')
            expect(b.writeText).toHaveBeenLastCalledWith('Mô tả')

            formLang.value = 'vi'
            const c = await setup({ ...breakEntry, description: { vi: '<p>A &amp; B</p><ul><li>x</li><li>y</li></ul>', en: '' } })
            await c.copy('copyDescription')
            expect(c.writeText).toHaveBeenLastCalledWith('A & B\n- x\n- y')

            const d = await setup({ ...breakEntry, description: { vi: '<ul><li>Lead<ul><li>Hiring</li></ul></li></ul>', en: '' } })
            await d.copy('copyDescription')
            expect(d.writeText).toHaveBeenLastCalledWith('- Lead\n  - Hiring')

            const o = await setup({ ...breakEntry, description: { vi: '<ol><li>One</li><li>Two<ul><li>Sub</li></ul></li></ol>', en: '' } })
            await o.copy('copyDescription')
            expect(o.writeText).toHaveBeenLastCalledWith('1. One\n2. Two\n  - Sub')

            const s = await setup({ ...breakEntry, description: { vi: '<style>p{margin:0}</style><p>Led team</p><script>x()</script>', en: '' } })
            await s.copy('copyDescription')
            expect(s.writeText).toHaveBeenLastCalledWith('Led team')

            const e = await setup({ ...breakEntry, description: { vi: 'R&D team', en: '' } })
            await e.copy('copyDescription')
            expect(e.writeText).toHaveBeenLastCalledWith('R&D team')
        } finally {
            formLang.value = 'vi'
        }
    })

    it('hides the description button when both languages are empty', async () => {
        const { w } = await setup({ ...breakEntry, description: { vi: '', en: '' } })
        expect(w.find('[data-copy="copyDescription"]').exists()).toBe(false)
        expect(w.find('[data-copy="copyTitle"]').exists()).toBe(true)
    })

    it('shows an error toast when the clipboard rejects', async () => {
        const { toast, copy } = await setup({ ...breakEntry }, vi.fn().mockRejectedValue(new Error('denied')))
        await copy('copyTitle')
        expect(toast).toHaveBeenCalledWith({ message: i18n.global.t('common.copyFailed'), bg: 'danger' })
    })
})
