import { describe, it, expect, vi, beforeEach } from 'vitest'

const { axiosMock, logOut } = vi.hoisted(() => ({ axiosMock: vi.fn(), logOut: vi.fn() }))
vi.mock('@/services/axios', async importOriginal => ({ ...(await importOriginal()), _axios: axiosMock }))
vi.mock('@/stores/auth', () => ({ authStore: () => ({ logOut }) }))

import { handleBase } from './base'
import { t } from '@/i18n'

const LEGACY = { success: false, message: 'Dữ liệu không hợp lệ', errors: { company: 'Công ty là bắt buộc' } }
const NEW = {
    success: false,
    error: { code: 'VALIDATION_ERROR', message: 'Dữ liệu không hợp lệ', details: [{ field: 'items.3.company', message: 'Công ty là bắt buộc' }] },
}

const run = async () => {
    const toast = vi.fn()
    const callback = vi.fn()
    await handleBase({ method: 'post', url: 'experience/' }, { toast }, callback)
    return { toast, callback }
}

describe('handleBase', () => {
    beforeEach(() => {
        axiosMock.mockReset()
        logOut.mockReset()
    })

    it.each([
        ['legacy', { ...LEGACY, errorCode: 'VALIDATION_ERROR' }],
        ['new', NEW],
    ])('shows message + field errors from the %s error body', async (_, body) => {
        axiosMock.mockRejectedValue(body)
        const { toast, callback } = await run()
        expect(toast).toHaveBeenCalledWith({ message: 'Dữ liệu không hợp lệ\n- Công ty là bắt buộc ', bg: 'danger' })
        expect(callback).not.toHaveBeenCalled()
        expect(logOut).not.toHaveBeenCalled()
    })

    it('treats a 2xx body with success:false as an error', async () => {
        axiosMock.mockResolvedValue({ success: false, error: { code: 'CONFLICT', message: 'Tạo thất bại' }, data: null })
        const { toast, callback } = await run()
        expect(callback).not.toHaveBeenCalled()
        expect(toast).toHaveBeenCalledWith({ message: 'Tạo thất bại', bg: 'danger' })
    })

    // raw 5xx / unknown-code text is untranslated, never toasted as-is
    it.each([
        ['a 500', { success: false, error: { code: 'INTERNAL_SERVER_ERROR', message: 'Internal Server Error' } }],
        ['a 503', { success: false, error: { code: 'SERVICE_UNAVAILABLE', message: 'Service Unavailable' } }],
        ['a code-less body', { success: false, message: 'Internal Server Error' }],
        ['an unknown code', { success: false, error: { code: 'SOMETHING_NEW', message: 'Something new' } }],
        ['a known code with no message', { success: false, error: { code: 'NOT_FOUND', message: '' } }],
        ['a non-JSON body', '<html>502 Bad Gateway</html>'],
        ['an empty body', ''],
    ])('toasts error.server for %s', async (_, body) => {
        axiosMock.mockRejectedValue(body)
        const { toast } = await run()
        expect(toast).toHaveBeenCalledWith({ message: t('error.server'), bg: 'danger' })
    })

    it('keeps the network message when no response came back', async () => {
        axiosMock.mockRejectedValue({ success: false, error: { code: 'NETWORK_ERROR', message: t('error.network') } })
        const { toast } = await run()
        expect(toast).toHaveBeenCalledWith({ message: t('error.network'), bg: 'danger' })
    })

    it('resolves to the failure body, or undefined on success', async () => {
        axiosMock.mockRejectedValueOnce(NEW)
        expect(await handleBase({ method: 'get', url: 'award/' }, {}, vi.fn())).toBe(NEW)
        axiosMock.mockRejectedValueOnce('')
        expect(await handleBase({ method: 'get', url: 'award/' }, {}, vi.fn())).toBeTruthy()
        axiosMock.mockResolvedValueOnce({ success: true, data: [] })
        expect(await handleBase({ method: 'get', url: 'award/' }, {}, vi.fn())).toBeUndefined()
    })

    it('runs the callback and a success toast on success:true', async () => {
        const res = { success: true, message: 'OK', data: [] }
        axiosMock.mockResolvedValue(res)
        const { toast, callback } = await run()
        expect(callback).toHaveBeenCalledWith(res)
        expect(toast).toHaveBeenCalledWith({ message: 'OK', bg: 'success' })
    })

    it.each([
        ['new', { success: false, error: { code: 'TOKEN_REVOKED', message: 'x' } }],
        ['legacy', { success: false, errorCode: 'INVALID_TOKEN', message: 'x' }],
    ])('logs out on a %s token error code', async (_, body) => {
        axiosMock.mockRejectedValue(body)
        await run()
        expect(logOut).toHaveBeenCalled()
    })

    it('reports a failure through toastError when the success toast is off (silent fetch)', async () => {
        const toastError = vi.fn()
        axiosMock.mockRejectedValueOnce({ success: false, error: { code: 'RATE_LIMITED', message: 'Too many requests' } })
        await handleBase({ method: 'get', url: 'award/' }, { toast: null, toastError }, vi.fn())
        expect(toastError).toHaveBeenCalledWith({ message: 'Too many requests', bg: 'danger' })

        toastError.mockReset()
        axiosMock.mockResolvedValueOnce({ success: true, message: 'OK', data: [] })
        await handleBase({ method: 'get', url: 'award/' }, { toast: null, toastError }, vi.fn())
        expect(toastError).not.toHaveBeenCalled()
    })

    it('skips the toast only when onError claims the error', async () => {
        const toast = vi.fn()
        const onError = vi.fn(() => true)
        axiosMock.mockRejectedValueOnce(NEW)
        await handleBase({ method: 'post', url: 'project/create' }, { toast, onError }, vi.fn())
        expect(onError).toHaveBeenCalledWith(NEW)
        expect(toast).not.toHaveBeenCalled()

        axiosMock.mockRejectedValueOnce(NEW)
        await handleBase({ method: 'post', url: 'project/create' }, { toast, onError: () => false }, vi.fn())
        expect(toast).toHaveBeenCalledWith({ message: 'Dữ liệu không hợp lệ\n- Công ty là bắt buộc ', bg: 'danger' })
    })

    it('never echoes the raw Joi detail text: field label when known, generic line otherwise (#569)', async () => {
        const detail = (field: string, message: string) => ({ ...NEW, error: { ...NEW.error, details: [{ field, message }] } })
        const toast = vi.fn()
        axiosMock.mockRejectedValueOnce(detail('endDate', '"endDate" must be a number'))
        await handleBase({ method: 'post', url: 'experience/create' }, { toast }, vi.fn())
        expect(toast.mock.calls[0][0].message).toContain('- Ngày kết thúc: giá trị không hợp lệ')
        expect(toast.mock.calls[0][0].message).not.toContain('must be')

        axiosMock.mockRejectedValueOnce(detail('zzz', '"zzz" is not allowed'))
        await handleBase({ method: 'post', url: 'experience/create' }, { toast }, vi.fn())
        expect(toast).toHaveBeenLastCalledWith({ message: 'Dữ liệu không hợp lệ\n- Giá trị không hợp lệ ', bg: 'danger' })

        axiosMock.mockRejectedValueOnce(detail('description.en', '"description.en" must be a string'))
        await handleBase({ method: 'post', url: 'experience/create' }, { toast }, vi.fn())
        expect(toast).toHaveBeenLastCalledWith({ message: 'Dữ liệu không hợp lệ\n- Mô tả: giá trị không hợp lệ ', bg: 'danger' })
    })

    it('shows the API-translated detail as is, falling back only for raw Joi text (#580)', async () => {
        const detail = (field: string, message: string) => ({ ...NEW, error: { ...NEW.error, details: [{ field, message }] } })
        const toast = vi.fn()
        axiosMock.mockRejectedValueOnce(detail('email', 'Email không đúng định dạng email'))
        await handleBase({ method: 'put', url: 'candidate/update' }, { toast }, vi.fn())
        expect(toast).toHaveBeenLastCalledWith({ message: 'Dữ liệu không hợp lệ\n- Email không đúng định dạng email ', bg: 'danger' })

        axiosMock.mockRejectedValueOnce(detail('email', '"email" must be a valid string'))
        await handleBase({ method: 'put', url: 'candidate/update' }, { toast }, vi.fn())
        expect(toast).toHaveBeenLastCalledWith({ message: 'Dữ liệu không hợp lệ\n- Email: giá trị không hợp lệ ', bg: 'danger' })

        axiosMock.mockRejectedValueOnce({ error: { code: 'INTERNAL_ERROR', message: 'boom', details: [{ field: 'company', message: 'Mongo E11000 dup key' }] } })
        await handleBase({ method: 'put', url: 'experience/update' }, { toast }, vi.fn())
        expect(toast.mock.lastCall?.[0].message).not.toContain('Mongo')

        axiosMock.mockRejectedValueOnce(detail('company', ''))
        await handleBase({ method: 'put', url: 'experience/update' }, { toast }, vi.fn())
        expect(toast).toHaveBeenLastCalledWith({ message: 'Dữ liệu không hợp lệ\n- Công ty: giá trị không hợp lệ ', bg: 'danger' })
    })
})
