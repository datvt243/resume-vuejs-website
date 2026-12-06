import { describe, it, expect, vi, beforeEach } from 'vitest'
import { defineComponent, h, ref } from 'vue'
import { mount, flushPromises } from '@vue/test-utils'
import { setActivePinia, createPinia } from 'pinia'
import { useCandidate } from './useCandidate'
import { candidateStore } from '@/stores/candidate'

const handleBaseMock = vi.fn()
vi.mock('@/services/base', async importOriginal => ({
    ...(await importOriginal()),
    handleBase: (...args: unknown[]) => handleBaseMock(...args),
}))

vi.mock('@/composables/useHelper', () => ({
    useHelper: () => ({ loading: ref(null), toast: vi.fn() }),
}))

// `onBeforeMount` inside the composable needs an active component instance.
// `useCandidate`'s return type has a dynamic `[field]: result` key, which
// TypeScript can't narrow per call site (falls back to a wide union
// including the other returned functions) — cast to `any` here rather
// than changing the composable's typing, which is out of this task's scope.
function withUseCandidate(field: string, collection: string | null = null) {
    let result: any
    const wrapper = mount(
        defineComponent({
            setup() {
                result = useCandidate({ field, collection })
                return () => h('div')
            },
        }),
    )
    return { result, wrapper }
}

describe('useCandidate', () => {
    beforeEach(() => {
        handleBaseMock.mockReset()
        setActivePinia(createPinia())
    })

    it('fetches from the API on mount when there is no cached data, then caches it in candidateStore', async () => {
        handleBaseMock.mockImplementation(async (_opt, _props, cb) =>
            cb({ success: true, message: '', data: [{ _id: '1', startDate: 100 }] }),
        )

        const { result } = withUseCandidate('educations')
        await flushPromises()

        expect(handleBaseMock).toHaveBeenCalledTimes(1)
        const [axiosOpt] = handleBaseMock.mock.calls[0]
        // no explicit collection given -> strips the trailing 's' from the field name
        expect(axiosOpt).toMatchObject({ method: 'get', url: 'education/' })
        expect(result.educations.value).toEqual([{ _id: '1', startDate: 100 }])
        expect(candidateStore().getCandidateByField('educations')).toEqual([{ _id: '1', startDate: 100 }])
    })

    it('uses the explicit collection name instead of the field-name heuristic when given', async () => {
        handleBaseMock.mockImplementation(async (_opt, _props, cb) => cb({ success: true, message: '', data: [] }))

        withUseCandidate('educations', 'education-override')
        await flushPromises()

        const [axiosOpt] = handleBaseMock.mock.calls[0]
        expect(axiosOpt).toMatchObject({ url: 'education-override/' })
    })

    it('skips the fetch entirely when candidateStore already has cached data for that field', async () => {
        candidateStore().setCandidateByField({ educations: [{ _id: 'cached' }] })

        const { result } = withUseCandidate('educations')
        await flushPromises()

        expect(handleBaseMock).not.toHaveBeenCalled()
        expect(result.educations.value).toEqual([{ _id: 'cached' }])
    })

    it('does not refetch a list that was fetched and came back empty', async () => {
        candidateStore().setCandidateByField({ awards: [] })

        withUseCandidate('awards')
        await flushPromises()

        expect(handleBaseMock).not.toHaveBeenCalled()
    })

    it('sorts fetched list results by startDate descending', async () => {
        handleBaseMock.mockImplementation(async (_opt, _props, cb) =>
            cb({
                success: true,
                message: '',
                data: [
                    { _id: 'old', startDate: 100 },
                    { _id: 'new', startDate: 300 },
                    { _id: 'mid', startDate: 200 },
                ],
            }),
        )

        const { result } = withUseCandidate('educations')
        await flushPromises()

        expect(result.educations.value.map((e: { _id: string }) => e._id)).toEqual(['new', 'mid', 'old'])
    })

    it.each([
        ['awards', 'issueDate'],
        ['applications', 'appliedDate'],
    ])('sorts %s by %s descending', async (field, key) => {
        handleBaseMock.mockImplementation(async (_opt, _props, cb) =>
            cb({ success: true, message: '', data: [{ _id: 'old', [key]: 100 }, { _id: 'new', [key]: 300 }, { _id: 'mid', [key]: 200 }] }),
        )
        const { result } = withUseCandidate(field)
        await flushPromises()

        expect(result[field].value.map((e: { _id: string }) => e._id)).toEqual(['new', 'mid', 'old'])
    })

    it('addRecordToList re-sorts the list after adding or updating a record', async () => {
        candidateStore().setCandidateByField({ educations: [{ _id: 'a', startDate: 300 }, { _id: 'b', startDate: 100 }] })
        const { result } = withUseCandidate('educations')
        await flushPromises()

        result.addRecordToList({ _id: 'c', startDate: 200 })
        expect(result.educations.value.map((e: { _id: string }) => e._id)).toEqual(['a', 'c', 'b'])

        result.addRecordToList({ _id: 'b', startDate: 400 })
        expect(result.educations.value.map((e: { _id: string }) => e._id)).toEqual(['b', 'a', 'c'])
        expect(candidateStore().getCandidateByField('educations').map((e: { _id: string }) => e._id)).toEqual(['b', 'a', 'c'])
    })

    it('addRecordToList pushes a brand-new record (no _id)', async () => {
        handleBaseMock.mockImplementation(async (_opt, _props, cb) => cb({ success: true, message: '', data: [] }))
        const { result } = withUseCandidate('educations')
        await flushPromises()

        result.addRecordToList({ name: 'new one' })

        expect(result.educations.value).toEqual([{ name: 'new one' }])
        expect(candidateStore().getCandidateByField('educations')).toEqual([{ name: 'new one' }])
    })

    it('sorting a cached list does not reorder the array held in candidateStore', async () => {
        candidateStore().setCandidateByField({
            educations: [
                { _id: 'old', startDate: 100 },
                { _id: 'new', startDate: 300 },
            ],
        })

        const { result } = withUseCandidate('educations')
        await flushPromises()

        expect(result.educations.value.map((e: { _id: string }) => e._id)).toEqual(['new', 'old'])
        expect(candidateStore().getCandidateByField('educations').map((e: { _id: string }) => e._id)).toEqual(['old', 'new'])
    })

    it('addRecordToList syncs a record without _id into candidateStore', async () => {
        candidateStore().setCandidateByField({ educations: [{ _id: '1', startDate: 100 }] })
        const { result } = withUseCandidate('educations')
        await flushPromises()

        result.addRecordToList({ name: 'new one' })

        expect(candidateStore().getCandidateByField('educations')).toEqual([{ _id: '1', startDate: 100 }, { name: 'new one' }])
    })

    it('updateField writes the given values into candidateStore', () => {
        const { result } = withUseCandidate('generalInformation')

        result.updateField({ field: 'skills', values: ['vue'] })

        expect(candidateStore().getCandidateByField('skills')).toEqual(['vue'])
    })

    it('addRecordToList replaces an existing record in place when the _id matches', async () => {
        handleBaseMock.mockImplementation(async (_opt, _props, cb) =>
            cb({ success: true, message: '', data: [{ _id: '1', name: 'old' }] }),
        )
        const { result } = withUseCandidate('educations')
        await flushPromises()

        result.addRecordToList({ _id: '1', name: 'updated' })

        expect(result.educations.value).toEqual([{ _id: '1', name: 'updated' }])
    })

    it('removeRecordById filters the record out and syncs candidateStore', async () => {
        handleBaseMock.mockImplementation(async (_opt, _props, cb) =>
            cb({
                success: true,
                message: '',
                data: [
                    { _id: '1', name: 'a' },
                    { _id: '2', name: 'b' },
                ],
            }),
        )
        const { result } = withUseCandidate('educations')
        await flushPromises()

        result.removeRecordById('1')

        expect(result.educations.value).toEqual([{ _id: '2', name: 'b' }])
        expect(candidateStore().getCandidateByField('educations')).toEqual([{ _id: '2', name: 'b' }])
    })

    it('updateGeneralInformationByField delegates to candidateStore.setGeneralInformation', () => {
        candidateStore().setCandidate({ generalInformation: { fullName: 'Dat' } })
        const { result } = withUseCandidate('generalInformation')

        result.updateGeneralInformationByField({ fullName: 'Vo Dat' })

        expect(candidateStore().getGeneralInformation).toEqual({ fullName: 'Vo Dat' })
    })
    it('flags loadError when the load fails, and clears it on a successful retry', async () => {
        // no response blames the network, any other failure the server
        handleBaseMock.mockImplementation(async () => ({ success: false, error: { code: 'NETWORK_ERROR', message: 'x' } }))
        const { result } = withUseCandidate('educations')
        await flushPromises()
        expect(result.loadError.value).toBe('network')

        handleBaseMock.mockImplementation(async () => ({ success: false, error: { code: 'INTERNAL_SERVER_ERROR', message: 'x' } }))
        await result.getData()
        expect(result.loadError.value).toBe('server')

        handleBaseMock.mockImplementation(async (_opt, _props, cb) => cb({ success: true, message: '', data: [] }))
        await result.getData()
        expect(result.loadError.value).toBe(false)
    })

    describe('#442 backend order', () => {
        const idsOf = (list: { _id: string }[]) => list.map(e => e._id)

        it('reorder shows the new order at once, PUTs every id, stores order = index, no success toast', async () => {
            candidateStore().setCandidateByField({ projects: [{ _id: 'A', startDate: 2 }, { _id: 'B', startDate: 1 }] })
            const { result } = withUseCandidate('projects')
            await flushPromises()
            let shownDuringRequest: string[] = []
            handleBaseMock.mockImplementation(async (_opt, _props, cb) => {
                shownDuringRequest = idsOf(result.projects.value)
                cb({ success: true, data: null })
            })

            const [a, b] = result.projects.value
            await result.reorder([b, a])

            const [opt, props] = handleBaseMock.mock.calls[0]
            expect(opt).toEqual({ method: 'put', url: 'project/reorder', data: { ids: ['B', 'A'] } })
            expect(props.toast).toBeNull()
            expect(props.toastError).toBeTypeOf('function')
            expect(shownDuringRequest).toEqual(['B', 'A'])
            expect(result.projects.value).toMatchObject([{ _id: 'B', order: 0 }, { _id: 'A', order: 1 }])
            expect(candidateStore().getCandidateByField('projects')).toMatchObject([{ _id: 'B', order: 0 }, { _id: 'A', order: 1 }])
        })

        it('reorder puts the old order back when the request fails', async () => {
            candidateStore().setCandidateByField({ educations: [{ _id: 'A', startDate: 2 }, { _id: 'B', startDate: 1 }] })
            const { result } = withUseCandidate('educations', 'education')
            await flushPromises()
            handleBaseMock.mockImplementation(async () => {}) // error path: callback never runs

            const [a, b] = result.educations.value
            await result.reorder([b, a])

            expect(handleBaseMock.mock.calls[0][0].url).toBe('education/reorder')
            expect(idsOf(result.educations.value)).toEqual(['A', 'B'])
            expect(idsOf(candidateStore().getCandidateByField('educations'))).toEqual(['A', 'B'])
        })

        it('an edited entry keeps its place even though the update response has no order; a new one goes last', async () => {
            candidateStore().setCandidateByField({
                educations: [
                    { _id: 'A', startDate: 1, order: 0 },
                    { _id: 'B', startDate: 9, order: 1 },
                ],
            })
            const { result } = withUseCandidate('educations')
            await flushPromises()

            result.addRecordToList({ _id: 'A', startDate: 1, school: 'edited' })
            expect(idsOf(result.educations.value)).toEqual(['A', 'B'])

            result.addRecordToList({ _id: 'N', startDate: 99 })
            expect(idsOf(result.educations.value)).toEqual(['A', 'B', 'N'])
        })

        it('ignores a second drop while the first reorder is still saving', async () => {
            candidateStore().setCandidateByField({ projects: [{ _id: 'A', startDate: 3 }, { _id: 'B', startDate: 2 }, { _id: 'C', startDate: 1 }] })
            const { result } = withUseCandidate('projects')
            await flushPromises()
            let finish = () => {}
            handleBaseMock.mockImplementation((_opt, _props, cb) => new Promise<void>(r => (finish = () => (cb({ success: true }), r()))))

            const [a, b, c] = result.projects.value
            const first = result.reorder([b, a, c])
            await result.reorder([c, b, a])
            finish()
            await first

            expect(handleBaseMock).toHaveBeenCalledTimes(1)
            expect(idsOf(result.projects.value)).toEqual(['B', 'A', 'C'])
        })
    })
})

