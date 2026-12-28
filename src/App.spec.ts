import { describe, it, expect, vi } from 'vitest'
import { defineComponent, h, nextTick, onBeforeMount } from 'vue'
import { mount, flushPromises } from '@vue/test-utils'
import { createRouter, createMemoryHistory, RouterView } from 'vue-router'
import { setActivePinia, createPinia } from 'pinia'
import axios from 'axios'

vi.mock('axios', () => ({ default: { post: vi.fn().mockResolvedValue({ data: {} }) } }))
vi.mock('@/services/base', () => ({ handleBase: vi.fn() }))
vi.mock('@/composables/useAuthRedirect', () => ({ useAuthRedirect: vi.fn() }))
vi.mock('@/composables/useDownloadCv', () => ({ isDownloading: false }))
// the two layouts differ, so switching between them remounts the slot — what made the page refetch
const slotLayout = vi.hoisted(() => (name: string) => ({ default: { name, setup: (_: unknown, { slots }: any) => () => slots.default?.() } }))
vi.mock('@/pages/_layouts/LayoutDefault.vue', () => slotLayout('LayoutDefault'))
vi.mock('@/pages/_layouts/LayoutAuth.vue', () => slotLayout('LayoutAuth'))
vi.mock('@/components/Spinner.vue', () => ({ default: defineComponent({ setup: (_, { expose }) => (expose({ show() {}, hide() {} }), () => null) }) }))
vi.mock('@/components/Toasts.vue', () => ({ default: defineComponent({ render: () => null }) }))
vi.mock('@/components/DownloadOverlay.vue', () => ({ default: defineComponent({ render: () => null }) }))

import App from './App.vue'
import { authStore } from '@/stores/auth'

describe('App logout (#568)', () => {
    it('does not remount the auth-only page (and refetch its data) when logging out', async () => {
        localStorage.setItem('user', JSON.stringify({ email: 'qa@example.com' }))
        sessionStorage.setItem('refreshToken', 'rt')
        setActivePinia(createPinia())
        const auth = authStore()
        auth.setTokens({ token: 'at', tokenRefresh: 'rt' })

        const fetchData = vi.fn()
        const Home = defineComponent({ setup: () => (onBeforeMount(fetchData), () => h('p', 'home')) })
        const Login = defineComponent({ render: () => h('p', 'login') })
        const router = createRouter({
            history: createMemoryHistory(),
            routes: [
                { path: '/', component: Home, meta: { requiresAuth: true } },
                { path: '/login', component: Login },
            ],
        })
        router.push('/')
        await router.isReady()

        const wrapper = mount(App, { global: { plugins: [router], components: { RouterView } } })
        await flushPromises()
        expect(fetchData).toHaveBeenCalledTimes(1)

        await auth.logOut({ router })
        await nextTick()
        await flushPromises()

        expect(axios.post).toHaveBeenCalledTimes(1) // only auth/logout
        expect(fetchData).toHaveBeenCalledTimes(1)
        expect(router.currentRoute.value.path).toBe('/login')
        expect(wrapper.text()).toContain('login')
    })
})

describe('App logout on a public page (#581)', () => {
    const setup = async () => {
        localStorage.setItem('user', JSON.stringify({ email: 'qa@example.com' }))
        setActivePinia(createPinia())
        const auth = authStore()
        auth.setTokens({ token: 'at', tokenRefresh: 'rt' })
        const load = vi.fn()
        const Resume = defineComponent({ setup: () => (onBeforeMount(load), () => h('p', 'resume')) })
        const Login = defineComponent({ render: () => h('p', 'login') })
        const router = createRouter({
            history: createMemoryHistory(),
            routes: [
                { path: '/resume/:slug', component: Resume },
                { path: '/login', component: Login },
            ],
        })
        router.push('/resume/qa')
        await router.isReady()
        const wrapper = mount(App, { global: { plugins: [router], components: { RouterView } } })
        await flushPromises()
        expect(load).toHaveBeenCalledTimes(1)
        expect(wrapper.findComponent({ name: 'LayoutDefault' }).exists()).toBe(true)
        return { auth, load, router, wrapper }
    }

    it('does not re-run the page load before going to /login', async () => {
        const { auth, load, router, wrapper } = await setup()
        await auth.logOut({ router })
        await flushPromises()
        expect(load).toHaveBeenCalledTimes(1)
        expect(router.currentRoute.value.path).toBe('/login')
        expect(wrapper.findComponent({ name: 'LayoutAuth' }).exists()).toBe(true)
        expect(wrapper.text()).toContain('login')
    })

    it('keeps the page mounted on a forced logout, swapping the layout on the next navigation', async () => {
        const { auth, load, router, wrapper } = await setup()
        await auth.logOut()
        await flushPromises()
        expect(load).toHaveBeenCalledTimes(1)
        expect(wrapper.text()).toContain('resume')
        await router.push('/login')
        await flushPromises()
        expect(wrapper.findComponent({ name: 'LayoutAuth' }).exists()).toBe(true)
    })
})
