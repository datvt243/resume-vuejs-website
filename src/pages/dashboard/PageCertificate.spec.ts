import { describe, it, expect, vi, beforeEach } from 'vitest'
import { reactive } from 'vue'
import { mount } from '@vue/test-utils'
import { setActivePinia, createPinia } from 'pinia'
import PageCertificate from './PageCertificate.vue'
import { i18n } from '@/i18n'
import VeeForm from '@/components/veevalidate/VeeForm.vue'

const updateDoc = vi.hoisted(() => vi.fn())

vi.mock('@/composables/useCandidate', async () => {
    const { ref } = await import('vue')
    return { useCandidate: () => ({ certificates: ref([]), removeRecordById: vi.fn(), addRecordToList: vi.fn(), loadError: ref(null), getData: vi.fn() }) }
})
vi.mock('@/composables/useDocument', () => ({
    useDocument: () => ({ document: reactive({}), updateDoc, deleteDoc: vi.fn() }),
}))

const stubs = {
    Heading: { template: '<div><slot /></div>' },
    Button: true,
    ItemActions: true,
    LoadingGate: { template: '<div><slot /></div>' },
    NoData: true,
    ListTransition: { template: '<ul><slot /></ul>' },
    Modal: { template: '<div><slot /><slot name="footer" /></div>', methods: { show() {}, hide() {} } },
    VeeForm: { props: ['fields', 'document', 'submitFn'], template: '<div />', methods: { reset() {} } },
    FontAwesomeIcon: true,
}
const save = (values: Record<string, unknown>) => mount(PageCertificate, { global: { stubs, plugins: [i18n] } }).findComponent(VeeForm).props('submitFn')(values)

describe('PageCertificate — save payload (#569)', () => {
    beforeEach(() => {
        setActivePinia(createPinia())
        updateDoc.mockClear()
    })

    it('omits endDate when "no expiration" is checked, even with End date left empty', async () => {
        await save({ _id: '', name: 'C', organization: 'O', startDate: 1641038400000, endDate: null, isNoExpiration: true })
        expect(updateDoc.mock.calls[0][0]).toMatchObject({ isNoExpiration: true })
        expect(updateDoc.mock.calls[0][0]).not.toHaveProperty('endDate')
    })

    it('sends endDate as a number otherwise', async () => {
        await save({ _id: '', name: 'C', organization: 'O', startDate: 1641038400000, endDate: 1657022400000, isNoExpiration: false })
        expect(updateDoc.mock.calls[0][0]).toMatchObject({ endDate: 1657022400000, isNoExpiration: false })
    })
})
