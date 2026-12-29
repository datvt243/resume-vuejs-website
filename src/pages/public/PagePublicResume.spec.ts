import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createRouter, createMemoryHistory } from 'vue-router'
import { setActivePinia, createPinia } from 'pinia'
import PagePublicResume from './PagePublicResume.vue'
import { authStore } from '@/stores/auth'

const axiosMock = vi.fn()
vi.mock('@/services/axios', () => ({ _axios: (...args: unknown[]) => axiosMock(...args) }))

beforeEach(() => {
    localStorage.clear()
    sessionStorage.clear()
    setActivePinia(createPinia())
})

async function mountAt(path: string) {
    const router = createRouter({
        history: createMemoryHistory(),
        routes: [{ path: '/resume/:slug', name: 'public-resume', component: PagePublicResume }],
    })
    await router.push(path)
    const wrapper = mount(PagePublicResume, { global: { plugins: [router], stubs: { NoData: true } } })
    await flushPromises()
    return wrapper
}

describe('PagePublicResume — ?lang', () => {
    beforeEach(() => {
        axiosMock.mockReset()
        axiosMock.mockResolvedValue({ success: true, data: { firstName: 'Dat', introduction: 'About me' } })
    })

    it('forwards ?lang=en to the API and renders the English labels', async () => {
        const wrapper = await mountAt('/resume/dat?lang=en')

        expect(axiosMock.mock.calls[0][0]).toMatchObject({ customURL: 'api/me/dat', params: { lang: 'en' } })
        expect(wrapper.find('.cv-introduction').text()).toBe('About me')
    })

    it('sends no lang param by default or for an unsupported value', async () => {
        await mountAt('/resume/dat')
        await mountAt('/resume/dat?lang=fr')

        expect(axiosMock.mock.calls[0][0].params).toEqual({})
        expect(axiosMock.mock.calls[2][0].params).toEqual({})
    })
})

describe('PagePublicResume — visit tracking', () => {
    beforeEach(() => {
        axiosMock.mockReset()
        axiosMock.mockImplementation(async ({ method }) => (method === 'get' ? { success: true, data: { firstName: 'Dat' } } : {}))
    })

    it('records the visit with the page referrer so the backend can attribute the source', async () => {
        vi.spyOn(document, 'referrer', 'get').mockReturnValue('https://www.linkedin.com/feed/')

        await mountAt('/resume/dat')

        expect(axiosMock).toHaveBeenCalledWith({
            method: 'post',
            customURL: 'api/me/dat/visit',
            data: { referrer: 'https://www.linkedin.com/feed/' },
        })
    })

    it('sends an empty referrer for a direct visit', async () => {
        vi.spyOn(document, 'referrer', 'get').mockReturnValue('')

        await mountAt('/resume/dat')

        const visitCall = axiosMock.mock.calls.find(([opt]) => opt.method === 'post')
        expect(visitCall?.[0].data).toEqual({ referrer: '' })
    })

    it('does not record a visit when the profile is not found', async () => {
        axiosMock.mockImplementation(async () => ({ success: false }))

        await mountAt('/resume/dat')

        expect(axiosMock.mock.calls.some(([opt]) => opt.method === 'post')).toBe(false)
    })

    it('titles the tab "profile not found" when the slug matches nobody, the name when it does (#569)', async () => {
        axiosMock.mockImplementation(async () => ({ success: false }))
        await mountAt('/resume/khong-ton-tai-xyz')
        expect(document.title).toBe('Không tìm thấy hồ sơ · Resume')

        axiosMock.mockRejectedValue(new Error('404'))
        document.title = 'x'
        await mountAt('/resume/khong-ton-tai-xyz')
        expect(document.title).toBe('Không tìm thấy hồ sơ · Resume')

        axiosMock.mockReset()
        axiosMock.mockResolvedValue({ success: true, data: { firstName: 'Dat', lastName: 'Vo' } })
        await mountAt('/resume/dat')
        expect(document.title).toBe('Dat Vo · Resume')
    })

    describe('signed-in viewer', () => {
        beforeEach(() => {
            axiosMock.mockImplementation(async ({ method }) => (method === 'get' ? { success: true, data: { firstName: 'Dat', email: 'dat@example.com' } } : {}))
            authStore().setTokens({ token: 't', tokenRefresh: 'r' })
        })

        it('does not record a visit when the owner opens their own link (email compared case-insensitively)', async () => {
            authStore().setUser({ email: 'Dat@Example.com' })

            await mountAt('/resume/dat')

            expect(axiosMock.mock.calls.some(([opt]) => opt.method === 'post')).toBe(false)
        })

        it('does not record a visit when the owner opens it in a new tab (cached user, no refresh token yet)', async () => {
            authStore().setTokens()
            authStore().setUser({ email: 'dat@example.com' })

            await mountAt('/resume/dat')

            expect(axiosMock.mock.calls.some(([opt]) => opt.method === 'post')).toBe(false)
        })

        it("records the visit when someone else signed in opens the link", async () => {
            authStore().setUser({ email: 'other@example.com' })

            await mountAt('/resume/dat')

            expect(axiosMock.mock.calls.some(([opt]) => opt.method === 'post' && opt.customURL === 'api/me/dat/visit')).toBe(true)
        })
    })
})

describe('PagePublicResume — slug change in the same tab', () => {
    beforeEach(() => {
        axiosMock.mockReset()
        axiosMock.mockImplementation(async ({ method, customURL }) =>
            method === 'get' ? (customURL === 'api/me/missing' ? { success: false } : { success: true, data: { firstName: customURL.split('/').pop(), introduction: customURL } }) : {},
        )
    })

    it('refetches when only the slug changes (the router reuses the component)', async () => {
        const router = createRouter({
            history: createMemoryHistory(),
            routes: [{ path: '/resume/:slug', name: 'public-resume', component: PagePublicResume }],
        })
        await router.push('/resume/alice')
        const wrapper = mount({ template: '<RouterView />' }, { global: { plugins: [router], stubs: { NoData: { template: '<p class="no-data" />' } } } })
        await flushPromises()
        expect(wrapper.find('.cv-introduction').text()).toBe('api/me/alice')

        await router.push('/resume/bob')
        await flushPromises()
        expect(axiosMock.mock.calls.filter(([opt]) => opt.method === 'get').map(([opt]) => opt.customURL)).toEqual(['api/me/alice', 'api/me/bob'])
        expect(wrapper.find('.cv-introduction').text()).toBe('api/me/bob')

        await router.push('/resume/missing')
        await flushPromises()
        expect(wrapper.find('.cv-introduction').exists()).toBe(false)
        expect(wrapper.find('.no-data').exists()).toBe(true)
    })

    it.each([
        ['succeeds', { success: true, data: { firstName: 'alice', introduction: 'api/me/alice' } }],
        ['fails', { success: false }],
    ])('ignores a slow earlier slug that %s after the new one loaded (#582)', async (_, lateAlice) => {
        let answerAlice: (_v: unknown) => void = () => {}
        axiosMock.mockImplementation(({ method, customURL }) => {
            if (method !== 'get') return Promise.resolve({})
            if (customURL === 'api/me/alice') return new Promise((r) => (answerAlice = r))
            return Promise.resolve({ success: true, data: { firstName: 'Bob', lastName: 'B', introduction: customURL } })
        })
        const router = createRouter({
            history: createMemoryHistory(),
            routes: [{ path: '/resume/:slug', name: 'public-resume', component: PagePublicResume }],
        })
        await router.push('/resume/alice')
        const wrapper = mount({ template: '<RouterView />' }, { global: { plugins: [router], stubs: { NoData: { template: '<p class="no-data" />' } } } })
        await router.push('/resume/bob')
        await flushPromises()
        expect(wrapper.find('.cv-introduction').text()).toBe('api/me/bob')

        answerAlice(lateAlice)
        await flushPromises()
        expect(wrapper.find('.cv-introduction').text()).toBe('api/me/bob')
        expect(wrapper.find('.no-data').exists()).toBe(false)
        expect(document.title).toBe('Bob B · Resume')
    })
})
