/**
 * Author: Đạt Võ - https://github.com/datvt243
 * Date: `--/--`
 * Description: Fetch-once-and-cache the authenticated candidate's own
 * profile visits. Backend `GET /api/v1/candidate/visits` (bearer auth,
 * resume-nodejs-api) returns the visit list as `data` and its count as
 * `meta.total` (standard list envelope) — both cached on `candidateStore`
 * (`visitCount` + `visits`, same generic `setCandidateByField`/
 * `getCandidateByField` mechanism every other CV section already uses)
 * so every `LayoutDefault`-wrapped page shares one fetch instead of each
 * page fetching its own copy. `PageHome.vue`'s stat card reads the cache
 * directly via a `computed` instead of calling `useVisits()` again
 * (stale-snapshot-ref risk). The list is only the API's first page now;
 * `PageVisits.vue` pages the table itself.
 */

import type { Response } from '@/types/api.type'
import { ref, onBeforeMount } from 'vue'
import { candidateStore } from '@/stores/candidate'
import { handleBase, loadErrorKind } from '@/services/base'
import { useHelper } from '@/composables/useHelper'

export const useVisits = () => {
    const candidate = candidateStore()
    const { loading, toast } = useHelper()
    // `visitCount` starts unset (undefined) — null-check, not falsy-check,
    // so a real cached count of 0 isn't mistaken for "not fetched yet"
    // (same class of bug as issue #9/useDocument's `f.default || ''`).
    const count = ref((candidate.getCandidate as any)?.visitCount ?? null)
    const visits = ref((candidate.getCandidate as any)?.visits ?? [])

    onBeforeMount(async () => {
        if (count.value !== null) return
        await getData()
    })

    async function getData() {
        let loaded = false
        const failure = await handleBase(
            {
                method: 'get',
                url: 'candidate/visits',
            },
            { loading, toast: null, toastError: toast },
            (res: Response) => {
                const list = Array.isArray(res.data) ? res.data : []
                count.value = res.meta?.total ?? list.length
                visits.value = list
                candidate.setCandidateByField({ visitCount: count.value, visits: visits.value })
                loaded = true
            },
        )
        // cached next to the data so pages reading the cache can tell a failed load from 0 views
        candidate.setCandidateByField({ visitsLoadError: loaded ? false : loadErrorKind(failure) })
    }

    return { count, visits, getData }
}
