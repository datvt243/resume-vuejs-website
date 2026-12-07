import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { setActivePinia, createPinia } from 'pinia'
import PageLogin from './PageLogin.vue'
import { i18n } from '@/i18n'

vi.mock('vue-router', () => ({ useRoute: () => ({ query: {} }), useRouter: () => ({ push: vi.fn() }) }))
const handleLogin = vi.fn()
vi.mock('@/services/auth', () => ({ handleLogin: (...args: unknown[]) => handleLogin(...args) }))

const stubs = {
    Heading: { props: ['text'], template: '<h1>{{ text }}</h1>' },
    RouterLink: { props: ['to'], template: '<a :href="to"><slot /></a>' },
    FontAwesomeIcon: true,
}
const mountPage = () => mount(PageLogin, { global: { plugins: [i18n], stubs, provide: { spinner: null, toast: vi.fn() } } })

async function submit(wrapper: ReturnType<typeof mountPage>) {
    const calls = handleLogin.mock.calls.length
    await wrapper.find('input#email').setValue('qa@example.com')
    await wrapper.find('input#password').setValue('wrong')
    await wrapper.find('form').trigger('submit')
    // VeeForm's validate() settles on a real timer
    await vi.waitFor(() => expect(handleLogin).toHaveBeenCalledTimes(calls + 1))
    await flushPromises()
}

describe('PageLogin inline login error', () => {
    beforeEach(() => {
        localStorage.clear()
        sessionStorage.clear()
        setActivePinia(createPinia())
        handleLogin.mockReset()
    })

    it('keeps a failure that lands after the page remounted (layout swap during the candidate load)', async () => {
        let fail!: (_message: string) => void
        handleLogin.mockReturnValueOnce(new Promise<string>(r => (fail = r)))
        const first = mountPage()
        await submit(first)
        first.unmount()
        const second = mountPage()

        fail('Load failed')
        await flushPromises()

        expect(second.find('[role="alert"]').text()).toBe('Load failed')
    })

    it('a successful attempt leaves no alert', async () => {
        handleLogin.mockResolvedValue(undefined)
        const wrapper = mountPage()

        await submit(wrapper)

        expect(wrapper.find('[role="alert"]').exists()).toBe(false)
    })

    it('keeps the failure reason inline, above the submit button', async () => {
        handleLogin.mockResolvedValue('Email or password is incorrect')
        const wrapper = mountPage()

        await submit(wrapper)

        const alert = wrapper.find('[role="alert"]')
        expect(alert.text()).toBe('Email or password is incorrect')
        expect(alert.element.compareDocumentPosition(wrapper.find('[data-submit]').element) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    })

    it('clears the alert while the next attempt is pending', async () => {
        handleLogin.mockResolvedValueOnce('Email or password is incorrect')
        const wrapper = mountPage()
        await submit(wrapper)
        expect(wrapper.find('[role="alert"]').exists()).toBe(true)

        handleLogin.mockReturnValueOnce(new Promise(() => {}))
        await submit(wrapper)

        expect(handleLogin).toHaveBeenCalledTimes(2)
        expect(wrapper.find('[role="alert"]').exists()).toBe(false)
    })
})
