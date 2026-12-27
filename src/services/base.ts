/**
 * Author: Đạt Võ - https://github.com/datvt243
 * Date: `--/--`
 * Description:
 */

import { toValue } from 'vue'
import { authStore } from '@/stores/auth'
import { subURL } from '@/config/api.config'
import { _axios, TOKEN_ERROR_CODES, errorCodeOf } from '@/services/axios'
import { i18n, t } from '@/i18n'

/** codes whose message the API localizes for the user — any other (5xx, unknown, none) gets `error.server` */
const USER_MESSAGE_CODES = [
    'NETWORK_ERROR',
    'BAD_REQUEST',
    'VALIDATION_ERROR',
    'NOT_FOUND',
    'ROUTE_NOT_FOUND',
    'CONFLICT',
    'MALFORMED_JSON',
    'PAYLOAD_TOO_LARGE',
    'FILE_INVALID_TYPE',
    'RATE_LIMITED',
    'UNAUTHORIZED',
    ...TOKEN_ERROR_CODES,
    'INVALID_CREDENTIALS',
    'EMAIL_EXISTS',
    'FORBIDDEN',
    'INSUFFICIENT_PERMISSIONS',
    'CSRF_TOKEN_INVALID',
]

/** a failed load's `loadError`: no response blames the network, anything else the server */
export const loadErrorKind = (err?: Parameters<typeof errorCodeOf>[0]) => (errorCodeOf(err) === 'NETWORK_ERROR' ? 'network' : 'server')
export const loadErrorDescription = (kind: unknown) => t(kind === 'network' ? 'error.loadListDescription' : 'error.server')

/** resolves to the error body when the request failed, undefined on success */
export const handleBase = async (axiosOptions, props, callback) => {
    /**
     *
     */
    return await handleFrameFetch(axiosOptions, props, callback, async (axiosOptions, toast, callback) => {
        const { method, url, data = null, params = null, customURL = null } = axiosOptions

        const _props = (() => {
            const _result = {
                method,
                url: customURL ? customURL : `${subURL}${url}`,
            }
            data && (_result.data = data)
            params && (_result.params = params)
            return _result
        })()

        // `toastError` lets a silent fetch (toast: null) still report a failure
        const __helper = _helper({ toast, toastError: props.toastError ?? toast, onError: props.onError })
        let failure
        await _axios(_props)
            .then(res => {
                // some endpoints answer 2xx with success:false (API-STANDARD C1)
                if (res?.success === false) {
                    failure = res
                    return __helper.error(res)
                }
                callback?.(res)
                __helper.success(res)
            })
            .catch(err => {
                // an empty proxy body ('') must still read as a failure
                failure = err || { success: false }
                __helper.error(err)
            })
        return failure
    })
}

const handleFrameFetch = async (axiosOptions, props, callback, action) => {
    const { loading = null, toast = null } = props

    /**
     * spinner loading
     */
    toValue(loading)?.show()

    /**
     * fetch data
     *
     */
    try {
        return await action?.(axiosOptions, toast, callback)
    } finally {
        /**
         * spinner hide
         */
        toValue(loading)?.hide()
    }
}

const _helper = props => {
    const { toast, toastError, onError } = props
    return {
        success: res => {
            const { message = '' } = res
            toast?.({
                message: message,
                bg: 'success',
            })
        },
        error: err => {
            // a caller that shows the error itself (e.g. under a form field) returns true to skip the toast
            if (onError?.(err)) return
            // read both the new `error` envelope and the legacy flat body (API-STANDARD C6)
            const serverMessage = err?.error?.message ?? err?.message ?? ''
            // raw 5xx / unknown-code text is untranslated backend detail, never shown as-is
            const userFacing = USER_MESSAGE_CODES.includes(errorCodeOf(err))
            const message = userFacing && serverMessage ? serverMessage : t('error.server')
            const errors = err?.error?.details ?? err?.errors ?? {}

            /**
             * báo lỗi
             */
            const _message = []

            /**
             *
             */
            message && _message.push(message)

            /**
             *
             */
            if (errors && Object.keys(errors).length) {
                for (const [key, mess] of Object.entries(errors)) {
                    // `{ field, message }` or legacy `{ <field>: message }`; the API translates known Joi types, only its untranslated fallback is raw Joi text (`"label" ...`)
                    const text = String((mess as { message?: string })?.message ?? (typeof mess === 'string' ? mess : '')).trim()
                    if (userFacing && text && !text.startsWith('"')) {
                        _message.push(`- ${text} `)
                        continue
                    }
                    const path = String((mess as { field?: string })?.field ?? (Array.isArray(errors) ? '' : key)).split('.')
                    // nearest labelled segment: `items.3.company` → company, `description.en` → description
                    const labelKey = path.reverse().map(seg => `field.${seg}`).find(k => i18n.global.te(k))
                    _message.push(`- ${labelKey ? t('error.invalidField', { label: t(labelKey) }) : t('error.invalidValue')} `)
                }
            }

            /**
             * show toast
             */
            toastError?.({
                message: _message.join('\n') + '',
                bg: 'danger',
            })

            /**
             * lỗi trả về là token error thì logout
             */
            if (TOKEN_ERROR_CODES.includes(errorCodeOf(err))) {
                const store = authStore()
                store?.logOut()
            }
        },
    }
}
