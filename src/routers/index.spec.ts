import { describe, it, expect, vi, beforeAll, afterEach } from 'vitest'
import { nextTick } from 'vue'

const auth = vi.hoisted(() => ({ isAuthenticated: true }))
vi.mock('@/stores/auth', () => ({ authStore: () => auth }))
// page components aren't under test; keep the lazy route imports cheap
vi.mock('@/pages/dashboard/PageSkills.vue', () => ({ __esModule: true, default: {} }))
vi.mock('@/pages/dashboard/PageEducation.vue', () => ({ __esModule: true, default: {} }))
vi.mock('@/pages/auth/PageLogin.vue', () => ({ __esModule: true, default: {} }))
vi.mock('@/pages/auth/PageRegister.vue', () => ({ __esModule: true, default: {} }))
vi.mock('@/pages/auth/PageForgotPassword.vue', () => ({ __esModule: true, default: {} }))
vi.mock('@/pages/auth/PageResetPassword.vue', () => ({ __esModule: true, default: {} }))
vi.mock('@/pages/home/PageHome.vue', () => ({ __esModule: true, default: {} }))
vi.mock('@/pages/dashboard/PagePreview.vue', () => ({ __esModule: true, default: {} }))
vi.mock('@/pages/notFound/NotFound.vue', () => ({ __esModule: true, default: {} }))
vi.mock('@/pages/dashboard/PageDashboard.vue', () => ({ __esModule: true, default: {} }))

import router, { setPageTitle } from '@/routers'
import { i18n, uiLang } from '@/i18n'

const flush = async () => {
    await nextTick()
    await nextTick()
}

describe('router page title + heading focus (#533)', () => {
    beforeAll(async () => {
        uiLang.value = 'vi'
        await router.push('/dashboard/skills') // first load
        await flush()
    })
    afterEach(() => {
        uiLang.value = 'vi'
        auth.isAuthenticated = true
    })

    it('first load sets the title but leaves focus alone', () => {
        expect(document.title).toBe('Kỹ năng · Resume')
        expect(document.activeElement).toBe(document.body)
    })

    it('titles dashboard + auth routes and re-renders on language switch', async () => {
        await router.push('/dashboard/education')
        expect(document.title).toBe('Học vấn · Resume')
        uiLang.value = 'en'
        await flush()
        expect(document.title).toBe('Education · Resume')

        auth.isAuthenticated = false // signed in, the guest guard would leave /login
        await router.push('/login')
        expect(document.title).toBe('Log in · Resume')
        uiLang.value = 'vi'
        await flush()
        expect(document.title).toBe('Đăng nhập · Resume')
    })

    it('focuses the page h1 after a path change, not after a query-only change', async () => {
        document.body.innerHTML = '<button id="b">x</button><h1 tabindex="-1">Skills</h1>'
        await router.push('/dashboard/skills')
        await flush()
        const h1 = document.querySelector('h1')
        expect(document.activeElement).toBe(h1)

        const btn = document.getElementById('b') as HTMLButtonElement
        btn.focus()
        await router.replace({ query: { tab: 'soft' } })
        await flush()
        expect(document.activeElement).toBe(btn)
        document.body.innerHTML = ''
    })

    it('404 uses its own title; a page-set title survives a language switch', async () => {
        await router.push('/nope')
        expect(document.title).toBe('Không tìm thấy trang · Resume')

        await router.push('/dashboard') // parent route, no title key
        expect(document.title).toBe('Resume')
        setPageTitle('Ada Lovelace')
        uiLang.value = 'en'
        await flush()
        expect(document.title).toBe('Ada Lovelace · Resume')
    })

    it('every page route has a title key in vi and en', () => {
        const routes = router.getRoutes()
        // the bare /dashboard parent never renders alone; the public CV titles itself with the candidate's name
        expect(routes.filter(r => !r.meta.title).map(r => r.path).sort()).toEqual(['/dashboard', '/resume/:slug'])
        for (const k of routes.map(r => r.meta.title).filter((k): k is string => typeof k === 'string'))
            expect([k, i18n.global.te(k, 'vi'), i18n.global.te(k, 'en')]).toEqual([k, true, true])
    })
})

describe('router guest-only guard (#535)', () => {
    afterEach(() => {
        auth.isAuthenticated = true
    })

    it.each(['/login', '/register', '/forgot-password', '/reset-password?token=abc', '/login?redirect=/register'])(
        'sends a signed-in user on %s to the dashboard',
        async path => {
            await router.push('/dashboard/skills')
            await router.push(path)
            expect(router.currentRoute.value.fullPath).toBe('/')
        },
    )

    it('honors a safe ?redirect= target', async () => {
        await router.push('/login?redirect=/dashboard/preview')
        expect(router.currentRoute.value.fullPath).toBe('/dashboard/preview')
    })

    it('redirects on Back to a guest page, not only on first load', async () => {
        auth.isAuthenticated = false
        await router.push('/register')
        auth.isAuthenticated = true
        await router.push('/dashboard/skills') // not '/', so a no-op Back can't pass
        router.back() // jsdom fires popstate async
        await vi.waitFor(() => expect(router.currentRoute.value.fullPath).toBe('/'))
    })

    it.each([
        ['Back', () => router.back()],
        ['a hand-edited hash', () => (location.hash = '#/forgot-password')],
    ])('keeps the URL on the dashboard after %s to a guest page from it', async (_, go) => {
        auth.isAuthenticated = false
        await router.push('/register')
        auth.isAuthenticated = true
        await router.push('/')
        const popped = new Promise(r => window.addEventListener('popstate', r, { once: true }))
        go()
        await popped
        // a same-page redirect left the URL on the guest page while the dashboard stayed rendered
        await vi.waitFor(() => expect(location.hash).toBe('#/'))
        expect(router.currentRoute.value.fullPath).toBe('/')
    })

    it.each(['/login', '/register', '/forgot-password', '/reset-password?token=abc'])('leaves a signed-out user on %s', async path => {
        auth.isAuthenticated = false
        await router.push(path)
        expect(router.currentRoute.value.fullPath).toBe(path)
    })
})
