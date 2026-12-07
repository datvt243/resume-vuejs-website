/**
 * Author: Đạt Võ - https://github.com/datvt243
 * Date: `--/--`
 * Description:
 */

import { nextTick, watch } from 'vue'
import { createWebHashHistory, createRouter } from 'vue-router'
import { authStore } from '@/stores/auth'
import { i18n, t } from '@/i18n'
import { safeRedirect } from '@/utilities'

const routes = [
    { path: '/', component: () => import('@/pages/home/PageHome.vue'), meta: { requiresAuth: true, title: 'nav.overview' } },
    { path: '/login', name: 'login', component: () => import('@/pages/auth/PageLogin.vue'), meta: { title: 'auth.loginTitle' } },
    { path: '/register', name: 'register', component: () => import('@/pages/auth/PageRegister.vue'), meta: { title: 'auth.registerTitle' } },
    { path: '/forgot-password', name: 'forgot-password', component: () => import('@/pages/auth/PageForgotPassword.vue'), meta: { title: 'auth.forgotTitle' } },
    { path: '/reset-password', name: 'reset-password', component: () => import('@/pages/auth/PageResetPassword.vue'), meta: { title: 'auth.resetTitle' } },
    // no requiresAuth and no signed-in redirect: the emailed link must work in any tab (#460)
    { path: '/confirm-email-change', name: 'confirm-email-change', component: () => import('@/pages/auth/PageConfirmEmailChange.vue'), meta: { title: 'auth.confirmEmailTitle' } },
    {
        path: '/resume/:slug',
        name: 'public-resume',
        component: () => import('@/pages/public/PagePublicResume.vue'),
        // No requiresAuth — this is the public share-link page (issue #56).
        // The :slug param is looked up against the backend's own public
        // endpoint (GET /api/me/:value, gated server-side by isPublic),
        // which resolves by vanity slug FIRST, falling back to email for
        // backward compatibility with links shared before issue #117 —
        // same single route/param works for both, no separate fallback
        // route needed.
    },
    {
        path: '/dashboard',
        name: 'dashboard',
        component: () => import('@/pages/dashboard/PageDashboard.vue'),
        meta: { requiresAuth: true },
        children: [
            {
                path: 'information',
                name: 'information',
                component: () => import('@/pages/dashboard/PageInformation.vue'),
                meta: { requiresAuth: true, title: 'nav.information' },
            },
            {
                path: 'general-information',
                name: 'generalInformation',
                component: () => import('@/pages/dashboard/PageGeneralInformation.vue'),
                meta: { requiresAuth: true, title: 'nav.generalInformation' },
            },
            {
                path: 'skills',
                name: 'skills',
                component: () => import('@/pages/dashboard/PageSkills.vue'),
                meta: { requiresAuth: true, title: 'nav.skills' },
            },
            {
                path: 'languages',
                name: 'languages',
                component: () => import('@/pages/dashboard/PageLanguages.vue'),
                meta: { requiresAuth: true, title: 'nav.languages' },
            },
            {
                path: 'education',
                name: 'education',
                component: () => import('@/pages/dashboard/PageEducation.vue'),
                meta: { requiresAuth: true, title: 'nav.education' },
            },
            {
                path: 'experience',
                name: 'experience',
                component: () => import('@/pages/dashboard/PageExperience.vue'),
                meta: { requiresAuth: true, title: 'crud.experience.title' },
            },
            {
                path: 'project',
                name: 'project',
                component: () => import('@/pages/dashboard/PageProject.vue'),
                meta: { requiresAuth: true, title: 'nav.project' },
            },
            {
                path: 'award',
                name: 'award',
                component: () => import('@/pages/dashboard/PageAward.vue'),
                meta: { requiresAuth: true, title: 'nav.award' },
            },
            {
                path: 'certificate',
                name: 'certificate',
                component: () => import('@/pages/dashboard/PageCertificate.vue'),
                meta: { requiresAuth: true, title: 'nav.certificate' },
            },
            {
                path: 'reference',
                name: 'reference',
                component: () => import('@/pages/dashboard/PageReference.vue'),
                meta: { requiresAuth: true, title: 'nav.reference' },
            },
            {
                path: 'application',
                name: 'application',
                component: () => import('@/pages/dashboard/PageApplication.vue'),
                meta: { requiresAuth: true, title: 'nav.application' },
            },
            {
                path: 'import-linkedin',
                name: 'import-linkedin',
                component: () => import('@/pages/dashboard/PageImportLinkedin.vue'),
                meta: { requiresAuth: true, title: 'nav.importCv' },
            },
            {
                path: 'ats-check',
                name: 'ats-check',
                component: () => import('@/pages/dashboard/PageAtsCheck.vue'),
                meta: { requiresAuth: true, title: 'ats.title' },
            },
            {
                path: 'salary-calculator',
                name: 'salary-calculator',
                component: () => import('@/pages/dashboard/PageSalaryCalculator.vue'),
                meta: { requiresAuth: true, title: 'salary.title' },
            },
            {
                path: 'profile',
                name: 'profile',
                component: () => import('@/pages/dashboard/PageProfile.vue'),
                meta: { requiresAuth: true, title: 'nav.cvProfile' },
            },
            {
                path: 'visits',
                name: 'visits',
                component: () => import('@/pages/dashboard/PageVisits.vue'),
                meta: { requiresAuth: true, title: 'visits.title' },
            },
            {
                path: 'preview',
                name: 'preview',
                component: () => import('@/pages/dashboard/PagePreview.vue'),
                meta: { requiresAuth: true, title: 'preview.title' },
            },
            {
                path: 'account-settings',
                name: 'account-settings',
                component: () => import('@/pages/dashboard/PageAccountSettings.vue'),
                meta: { requiresAuth: true, title: 'nav.accountSettings' },
            },
        ],
    },
    {
        path: '/:pathMatch(.*)*',
        name: 'notfound',
        component: () => import('@/pages/notFound/NotFound.vue'),
        meta: { title: 'notFound.title' },
    },
]

const router = createRouter({
    history: createWebHashHistory(),
    routes,
})

const GUEST_ONLY = ['login', 'register', 'forgot-password', 'reset-password']

router?.beforeEach((to, from, next) => {
    // every navigation, incl. Back and a hand-edited hash; safeRedirect refuses guest pages, so no loop
    if (GUEST_ONLY.includes(String(to.name)) && authStore().isAuthenticated) {
        const target = safeRedirect(to.query.redirect)
        // Back to a guest page from the target: abort so vue-router restores the URL (a same-page redirect leaves it on the guest hash)
        if (from.matched.length && router.resolve(target).fullPath === from.fullPath) next(false)
        else next(target)
    } else if (to.matched.some(record => record.meta.requiresAuth)) {
        const store = authStore()
        const isAuthenticated = store.isAuthenticated

        if (!isAuthenticated) {
            next({ name: 'login', query: { redirect: to.fullPath } })
        } else {
            next()
        }
    } else {
        next()
    }
})

/** Tab title `<page> · Resume`, or the bare brand with no page. PagePublicResume passes the candidate's name. */
export function setPageTitle(page?: string) {
    document.title = page ? t('common.pageTitle', { page }) : 'Resume'
}

const routeTitle = () => {
    const key = router.currentRoute.value.meta.title
    return typeof key === 'string' ? t(key) : undefined
}

// WCAG 2.4.2 (#533): per-page title, and focus on the new page's h1 so screen readers announce the change
router.afterEach((to, from, failure) => {
    const firstLoad = !from.matched.length
    if (failure || (!firstLoad && to.path === from.path)) return // query-only change (Skills tab) keeps title + focus
    setPageTitle(routeTitle())
    // first load: the browser already announces the new document, and focus stays before the header
    if (!firstLoad) nextTick(() => document.querySelector<HTMLElement>('h1')?.focus())
})

// language switch re-renders the title in place; a route without a key (public CV) keeps the title its page set
watch(i18n.global.locale, () => {
    const page = routeTitle()
    if (page) setPageTitle(page)
})

export default router
