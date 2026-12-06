import { describe, it, expect, vi, beforeAll, afterEach } from 'vitest'
import { nextTick } from 'vue'

vi.mock('@/stores/auth', () => ({ authStore: () => ({ isAuthenticated: true }) }))
// page components aren't under test; keep the lazy route imports cheap
vi.mock('@/pages/dashboard/PageSkills.vue', () => ({ __esModule: true, default: {} }))
vi.mock('@/pages/dashboard/PageEducation.vue', () => ({ __esModule: true, default: {} }))
vi.mock('@/pages/auth/PageLogin.vue', () => ({ __esModule: true, default: {} }))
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
