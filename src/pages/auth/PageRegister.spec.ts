import { describe, it, expect, vi } from 'vitest'
import { nextTick } from 'vue'
import { mount, flushPromises } from '@vue/test-utils'
import PageRegister from './PageRegister.vue'
import { i18n, setUiLang } from '@/i18n'

vi.mock('vue-router', () => ({ useRouter: () => ({ push: vi.fn() }) }))
vi.mock('@/services/auth', () => ({ handleRegister: vi.fn() }))

const stubs = { Heading: true, RouterLink: true, FontAwesomeIcon: true }

describe('PageRegister — confirm-password placeholder (#569)', () => {
    it('uses its own placeholder, not "Vui lòng nhập" + the lower-cased label', async () => {
        const w = mount(PageRegister, { global: { plugins: [i18n], stubs, provide: { spinner: null, toast: vi.fn() } } })
        await flushPromises()
        expect(w.find('input#repassword').attributes('placeholder')).toBe('Vui lòng nhập lại mật khẩu')
        expect(w.find('input#password').attributes('placeholder')).toBe('Vui lòng nhập mật khẩu')

        setUiLang('en')
        await nextTick()
        expect(w.find('input#repassword').attributes('placeholder')).toBe('Re-enter your password')
        setUiLang('vi')
    })
})
