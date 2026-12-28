<script setup>
/**
 * Author: Đạt Võ - https://github.com/datvt243
 * Date: `--/--`
 * Description:
 */

import LayoutDefault from '@/pages/_layouts/LayoutDefault.vue'
import LayoutAuth from '@/pages/_layouts/LayoutAuth.vue'

import Spinner from '@/components/Spinner.vue'
import Toasts from '@/components/Toasts.vue'
import DownloadOverlay from '@/components/DownloadOverlay.vue'

/**
 *
 */
import { ref, reactive, provide, onMounted, watch } from 'vue'
import { useRoute } from 'vue-router'
import { authStore } from '@/stores/auth'
import { candidateStore } from '@/stores/candidate'

import { handleBase } from '@/services/base'
import { useAuthRedirect } from '@/composables/useAuthRedirect'
import { isDownloading } from '@/composables/useDownloadCv'

const store = authStore()
const candidate = candidateStore()
const route = useRoute()
useAuthRedirect()

// the layout follows auth only on navigation: swapping it remounts the page, which would re-run a public page's load on logout
const signedInLayout = ref(store.isAuthenticated)
watch(
    () => route.fullPath,
    () => (signedInLayout.value = store.isAuthenticated),
)

onMounted(async () => {
    if (store.isAuthenticated) {
        /**
         * lấy thông tin user
         */
        refSpinner?.value?.show()
        try {
            await (async () => {
                const { email } = store.getUser
                const opt = { method: 'get', url: `candidate/${email}` }
                await handleBase(opt, {}, res => {
                    candidate.setCandidate({ ...res.data })
                })
            })()
        } catch (err) {
            throw new Error(`App, ${err}`)
        } finally {
            refSpinner?.value?.hide()
        }
    }
})

/**
 * spinner
 */
const refSpinner = ref(null)
provide('spinner', refSpinner)

/**
 * Toasts
 */
const refToast = ref(null)
const toastAttrs = reactive({
    content: '',
    bg: '',
})
provide('toast', showToast)
function showToast({ message, bg }) {
    toastAttrs.content = message
    toastAttrs.bg = bg
    setTimeout(() => {
        refToast.value?.show()
    }, 100)
}
</script>

<template>
    <Spinner ref="refSpinner" />
    <div class="clearfix" :inert="refSpinner?.isColdStart || isDownloading">
        <component :is="signedInLayout ? LayoutDefault : LayoutAuth">
            <!-- signed out but /login not loaded yet: hide the auth-only page instead of leaving it up tokenless -->
            <RouterView v-if="store.isAuthenticated || !route.meta.requiresAuth" />
        </component>
    </div>
    <DownloadOverlay />
    <Toasts ref="refToast" v-bind="toastAttrs" />
</template>

<style scoped></style>
