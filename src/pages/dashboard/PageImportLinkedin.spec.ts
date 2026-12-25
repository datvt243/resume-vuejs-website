import { describe, it, expect, vi, beforeEach } from 'vitest'
import { ref, reactive } from 'vue'
import { mount, flushPromises } from '@vue/test-utils'
import { setActivePinia, createPinia } from 'pinia'
import PageImportLinkedin from './PageImportLinkedin.vue'
import { i18n } from '@/i18n'

const handleBaseMock = vi.fn()
const toastMock = vi.fn()
vi.mock('@/services/base', () => ({
    handleBase: (...args: unknown[]) => handleBaseMock(...args),
}))

vi.mock('@/composables/useHelper', () => ({
    useHelper: () => ({ loading: ref(null), toast: toastMock }),
}))

vi.mock('@/composables/useCandidate', () => ({
    useCandidate: () => ({ addRecordToList: vi.fn() }),
}))

const updateDocMock = vi.fn()
vi.mock('@/composables/useDocument', () => ({
    useDocument: () => ({ document: reactive({}), updateDoc: (...args: unknown[]) => updateDocMock(...args) }),
}))

const hideMock = vi.fn()
const VeeFormStub = { name: 'VeeForm', props: ['submitFn'], render: () => null }

const stubs = {
    Heading: { props: ['text'], template: '<div><h2>{{ text }}</h2><slot /></div>' },
    SegmentedControl: true,
    Button: { props: ['text'], emits: ['click'], template: '<button class="stub-btn" @click="$emit(\'click\')">{{ text }}</button>' },
    Modal: { props: ['title'], methods: { show: () => {}, hide: () => hideMock() }, template: '<div class="stub-modal">{{ title }}<slot /></div>' },
    VeeForm: VeeFormStub,
    NoData: true,
    FontAwesomeIcon: true,
}

const parsed = {
    educations: [{ school: 'HCMUS', major: 'CS', startDate: null, endDate: null, isCurrent: false, description: '' }],
    experiences: [{ company: 'Acme', position: 'Frontend Dev', startDate: 1577836800000, endDate: null, isCurrent: true, description: '' }],
    extractedText: 'Jane Doe\nEXPERIENCE\nAcme — Frontend Dev',
}

function mountPage() {
    setActivePinia(createPinia())
    return mount(PageImportLinkedin, { global: { stubs, plugins: [i18n] } })
}

async function selectJson(wrapper: ReturnType<typeof mountPage>, content: string) {
    const input = wrapper.find('input[accept=".json,application/json"]')
    const file = new File([content], 'resume.json')
    // jsdom's File has no .text() (every supported browser does)
    Object.defineProperty(file, 'text', { value: async () => content })
    Object.defineProperty(input.element, 'files', { value: [file], configurable: true })
    await input.trigger('change')
    await flushPromises()
}

async function selectFile(wrapper: ReturnType<typeof mountPage>, accept: string, name: string, data: object) {
    handleBaseMock.mockImplementation(async (_opts, _props, cb) => cb({ data }))
    const input = wrapper.find(`input[accept="${accept}"]`)
    Object.defineProperty(input.element, 'files', { value: [new File(['x'], name)], configurable: true })
    await input.trigger('change')
    await flushPromises()
}

describe('PageImportLinkedin', () => {
    beforeEach(() => {
        handleBaseMock.mockReset()
        toastMock.mockReset()
        updateDocMock.mockReset()
        hideMock.mockReset()
    })

    it('POSTs the PDF as multipart field `file` to candidate/parse-cv-pdf', async () => {
        const wrapper = mountPage()
        await selectFile(wrapper, '.pdf,application/pdf', 'cv.pdf', parsed)

        const [opts] = handleBaseMock.mock.calls[0]
        expect(opts.method).toBe('post')
        expect(opts.url).toBe('candidate/parse-cv-pdf')
        expect(opts.data).toBeInstanceOf(FormData)
        expect((opts.data.get('file') as File).name).toBe('cv.pdf')
    })

    it('still POSTs the .zip to candidate/parse-linkedin-export', async () => {
        const wrapper = mountPage()
        await selectFile(wrapper, '.zip', 'export.zip', { educations: [], experiences: [] })

        expect(handleBaseMock.mock.calls[0][0].url).toBe('candidate/parse-linkedin-export')
    })

    it('lists parsed PDF entries for review and shows the extracted text, without saving anything', async () => {
        const wrapper = mountPage()
        await selectFile(wrapper, '.pdf,application/pdf', 'cv.pdf', parsed)

        const text = wrapper.text()
        expect(text).toContain('HCMUS')
        expect(text).toContain('Acme')
        expect(text).toContain('Nguồn: PDF')
        expect(wrapper.find('details pre').text()).toContain('EXPERIENCE')
        expect(wrapper.findAll('.stub-modal').map(m => m.text())).toEqual(
            expect.arrayContaining([expect.stringContaining('(từ PDF)')]),
        )
        // only the parse call — nothing persisted until the user submits a form
        expect(handleBaseMock).toHaveBeenCalledTimes(1)
    })

    it('hides the extracted-text block for a LinkedIn import (no extractedText)', async () => {
        const wrapper = mountPage()
        await selectFile(wrapper, '.zip', 'export.zip', { educations: parsed.educations, experiences: [] })

        expect(wrapper.find('details').exists()).toBe(false)
        expect(wrapper.text()).toContain('Nguồn: LinkedIn')
    })

    it('rejects a PDF over 5MB or a .zip over 20MB with a toast, without uploading', async () => {
        const wrapper = mountPage()
        for (const [accept, name, mb] of [['.pdf,application/pdf', 'cv.pdf', 5], ['.zip', 'export.zip', 20]] as const) {
            const input = wrapper.find(`input[accept="${accept}"]`)
            const file = new File(['x'], name)
            Object.defineProperty(file, 'size', { value: mb * 1024 * 1024 + 1 })
            Object.defineProperty(input.element, 'files', { value: [file], configurable: true })
            await input.trigger('change')
            await flushPromises()
            expect(toastMock).toHaveBeenLastCalledWith({ message: `File quá lớn, tối đa ${mb}MB`, bg: 'danger' })
        }
        expect(handleBaseMock).not.toHaveBeenCalled()
    })

    it('uploads a PDF of exactly 5MB', async () => {
        handleBaseMock.mockImplementation(async (_opts, _props, cb) => cb({ data: parsed }))
        const wrapper = mountPage()
        const input = wrapper.find('input[accept=".pdf,application/pdf"]')
        const file = new File(['x'], 'cv.pdf')
        Object.defineProperty(file, 'size', { value: 5 * 1024 * 1024 })
        Object.defineProperty(input.element, 'files', { value: [file], configurable: true })
        await input.trigger('change')
        await flushPromises()
        expect(handleBaseMock).toHaveBeenCalledTimes(1)
    })

    it('parses a JSON Resume in the browser (no backend call) and lists work/education for review', async () => {
        const wrapper = mountPage()
        await selectJson(wrapper, JSON.stringify({ work: [{ name: 'Acme', position: 'Dev', startDate: '2020-01' }], education: [{ institution: 'HCMUS', area: 'CS' }] }))

        expect(handleBaseMock).not.toHaveBeenCalled()
        const text = wrapper.text()
        expect(text).toContain('Acme')
        expect(text).toContain('HCMUS')
        expect(text).toContain('Nguồn: JSON Resume')
        expect(wrapper.find('details').exists()).toBe(false)
    })

    it('toasts an error for invalid JSON or a non-JSON-Resume file and shows no results', async () => {
        const wrapper = mountPage()
        await selectJson(wrapper, '{not json')
        expect(toastMock).toHaveBeenLastCalledWith({ message: 'File JSON không hợp lệ', bg: 'danger' })

        await selectJson(wrapper, JSON.stringify({ foo: 1 }))
        expect(toastMock).toHaveBeenLastCalledWith({ message: 'File không phải JSON Resume hợp lệ', bg: 'danger' })
        expect(wrapper.text()).not.toContain('Nguồn:')
    })

    it('closes the add modal after a successful save, so a second Save cannot create a duplicate', async () => {
        updateDocMock.mockImplementation(async (_data, cb) => cb({ data: { _id: 'new' } }))
        const wrapper = mountPage()
        const values = { startDate: '2020-01-01', endDate: '2021-01-01', description: '' }

        for (const form of wrapper.findAllComponents(VeeFormStub)) await form.props('submitFn')({ ...values })

        expect(updateDocMock).toHaveBeenCalledTimes(2)
        expect(hideMock).toHaveBeenCalledTimes(2)
    })

    it('omits endDate for an ongoing imported entry instead of sending 0 (#576)', async () => {
        updateDocMock.mockImplementation(async (_data, cb) => cb({ data: { _id: 'new' } }))
        const wrapper = mountPage()
        const values = { startDate: '2020-01-01', endDate: null, isCurrent: true, description: '' }

        for (const form of wrapper.findAllComponents(VeeFormStub)) await form.props('submitFn')({ ...values })

        expect(updateDocMock).toHaveBeenCalledTimes(2)
        for (const [data] of updateDocMock.mock.calls) {
            expect(data).not.toHaveProperty('endDate')
            expect(data.isCurrent).toBe(true)
        }
    })
})
