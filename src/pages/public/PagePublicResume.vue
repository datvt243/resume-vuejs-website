<script setup>
/**
 * Author: Đạt Võ - https://github.com/datvt243
 * Date: `--/--`
 * Description: Public, read-only CV page reachable via a share link
 * (`/resume/:slug`) — no login required. Fetches directly from the
 * backend's already-public `GET /api/me/:value` (gated server-side by the
 * candidate's `isPublic` flag; same response for "not found" and
 * "private" so a private profile can't be distinguished from a
 * non-existent one) — issue #56. The backend resolves `:value` against
 * the candidate's vanity `slug` FIRST, falling back to `email` for
 * backward compatibility with links shared before issue #117 — this page
 * passes whatever the URL segment is through unchanged, works for either.
 * Records a visit via `POST /api/me/:value/visit` on load, completing the
 * visit-tracking feature (`dashboard-visit-count-integration`) that
 * endpoint was built for but nothing called yet.
 *
 * Layout/markup lives in the shared `CvResumeLayout.vue` (issue #119) —
 * the SAME component `PagePreview.vue` renders, so the two can never
 * drift apart. Theme comes from an OPTIONAL `?theme=` query param the
 * owner's copyable public link already carries (appended in
 * `PageInformation.vue` from their own `useCvTheme` selection) — this is
 * a pure frontend mechanism, no backend field needed, so an anonymous
 * visitor sees the same theme the owner picked without any server-side
 * preference storage. `?lang=en` (issue #182) works the same way and is
 * also forwarded to the API, which resolves the `{ vi, en }` fields.
 *
 * Deliberately bypasses `_axios`'s caller (`handleBase`)/`useCandidate`/
 * `useDocument` — those assume an authenticated dashboard context
 * (`api/v1/` prefix, toast + auto-logout-on-401 side effects that make no
 * sense for an anonymous visitor). Calls `_axios` directly with
 * `customURL` instead, which still shares the same `baseURL`/error-shape
 * handling.
 *
 * Layout note: like `NotFound.vue`, this route has no `meta.requiresAuth`
 * — `App.vue` still picks the shell by the VIEWER's own login state
 * (`LayoutDefault` if the viewer happens to be logged into their own
 * account, `LayoutAuth` otherwise), not by route. Pre-existing app-wide
 * behavior, not something newly introduced here.
 */
import { ref, computed, watch } from 'vue'
import { useRoute } from 'vue-router'
import { _axios } from '@/services/axios'
import { resolveTheme } from '@/composables/useCvTheme'
import { resolveCvLang } from '@/composables/useCvLang'
import CvResumeLayout from '@/components/cv/CvResumeLayout.vue'
import { authStore } from '@/stores/auth'
import { t } from '@/i18n'
import { setPageTitle } from '@/routers'

const route = useRoute()
const auth = authStore()

const loading = ref(true)
const notFound = ref(false)
const data = ref(null)
const theme = computed(() => resolveTheme(route.query.theme))
const lang = computed(() => resolveCvLang(route.query.lang))

// bumped per load: a slow response for a slug the user already left must not overwrite the newer one
let latestLoad = 0

// watched, not onMounted: the router reuses this component when only the slug changes
watch(() => route.params.slug, load, { immediate: true })

function showNotFound(identifier) {
    notFound.value = true
    if (route.params.slug === identifier) setPageTitle(t('publicResume.notFound'))
}

async function load(identifier) {
    const loadId = ++latestLoad
    loading.value = true
    notFound.value = false
    data.value = null
    setPageTitle()
    try {
        // Issue #116: optional `?profile=` query param (appended to the
        // copyable public link in PageInformation.vue) — the backend
        // filters each section to that profile's selected subset,
        // falling back to unfiltered on any invalid/foreign/missing id.
        const profileId = typeof route.query.profile === 'string' ? route.query.profile : undefined
        const res = await _axios({
            method: 'get',
            customURL: `api/me/${identifier}`,
            params: {
                ...(profileId ? { profile: profileId } : {}),
                ...(lang.value === 'en' ? { lang: 'en' } : {}),
            },
        })
        if (loadId !== latestLoad) return
        if (!res?.success || !res?.data) {
            showNotFound(identifier)
            return
        }
        data.value = res.data
        // same name as CvResumeLayout's h1; CV content, so not translated. Skip when the user already left (slow cold start).
        if (route.params.slug === identifier) setPageTitle(`${res.data.firstName || ''} ${res.data.lastName || ''}`.trim() || undefined)

        /**
         * Ghi nhận lượt ghé thăm — fire-and-forget, không chặn hiển thị CV
         * nếu ghi nhận thất bại.
         */
        // the owner opening their own link isn't a visit — the payload's email is the owner's for slug and email links alike.
        // Cached user, not isAuthenticated: "View my CV" opens a new tab, which has no refresh token yet.
        const viewerEmail = String(auth.getUser?.email ?? '').toLowerCase()
        if (!viewerEmail || viewerEmail !== String(res.data.email ?? '').toLowerCase()) {
            _axios({ method: 'post', customURL: `api/me/${identifier}/visit`, data: { referrer: document.referrer } }).catch(() => {})
        }
    } catch {
        if (loadId === latestLoad) showNotFound(identifier)
    } finally {
        if (loadId === latestLoad) loading.value = false
    }
}
</script>

<template>
    <div v-if="loading" class="mx-auto max-w-3xl space-y-3 px-4 py-12" aria-busy="true">
        <span class="sr-only">{{ t('publicResume.loading') }}</span>
        <div class="h-8 w-1/2 rounded bg-surface-2 motion-safe:animate-pulse"></div>
        <div class="h-4 w-1/3 rounded bg-surface-2 motion-safe:animate-pulse"></div>
        <div class="h-32 rounded bg-surface-2 motion-safe:animate-pulse"></div>
    </div>

    <NoData
        v-else-if="notFound"
        icon="fa-solid fa-circle-info"
        :title="t('publicResume.notFound')"
        :description="t('publicResume.notFoundDescription')"
    />

    <CvResumeLayout v-else :data="data" :theme="theme" :lang="lang" name-tag="h1" />
</template>
