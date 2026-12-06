<script>
import { ref } from 'vue'
// module scope: a failure after the tokens are set (candidate load) swaps the layout, which remounts this page mid-request
const loginError = ref('')
</script>

<script setup>
/**
 * Author: Đạt Võ - https://github.com/datvt243
 * Date: `--/--`
 * Description:
 */
import VeeForm from '@/components/veevalidate/VeeForm.vue'

import { inject } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { handleLogin } from '@/services/auth'
import { safeRedirect } from '@/utilities'
import { authStore } from '@/stores/auth'

const route = useRoute()
const router = useRouter()
const refSpinner = inject('spinner')
const refToast = inject('toast')

const store = authStore()
// also runs when login itself flips isAuthenticated (the layout swap remounts this page), so honor ?redirect= here too
if (store.isAuthenticated) {
    router?.push(safeRedirect(route.query.redirect))
}

const formFields = [
    {
        name: 'email',
        label: 'Email',
        type: 'email',
        placeholder: 'auth.emailPlaceholder',
        autocomplete: 'username',
        /* value: 'david@gmail.com', */
        valid: yup => yup.string().email('validation.emailInvalid').required('validation.emailRequired'),
    },
    {
        name: 'password',
        label: 'auth.password',
        type: 'password',
        autocomplete: 'current-password',
        /* value: 'david243', */
        valid: yup => yup.string().required('validation.passwordRequired'),
    },
]

async function _handleLogin(values) {
    loginError.value = ''
    loginError.value = await handleLogin(values, { loading: refSpinner, toast: refToast, router })
}
</script>

<template>
    <div class="flex justify-center py-12">
        <div class="w-full max-w-md rounded-md border border-line bg-surface p-6">
            <Heading :level="1" :text="$t('auth.loginTitle')" />
            <VeeForm :fields="formFields" :submit-fn="_handleLogin" :submit-text="$t('auth.loginTitle')">
                <p v-if="loginError" class="mb-3 text-sm text-danger" role="alert">{{ loginError }}</p>
                <template #button>
                    <RouterLink to="/forgot-password" class="ms-auto self-center whitespace-nowrap text-sm">{{ $t('auth.forgotPasswordLink') }}</RouterLink>
                </template>
            </VeeForm>
            <p class="mt-4 text-sm text-fg-2">{{ $t('auth.sessionTabNote') }}</p>
            <p class="mt-2 text-sm">
                {{ $t('auth.noAccount') }} <RouterLink to="/register">{{ $t('auth.registerTitle') }}</RouterLink>
            </p>
        </div>
    </div>
</template>

