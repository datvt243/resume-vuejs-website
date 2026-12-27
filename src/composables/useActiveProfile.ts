/**
 * Author: Đạt Võ - https://github.com/datvt243
 * Date: `--/--`
 * Description: which CV profile (issue #116) is currently selected for
 * the PDF-export preview and the copyable public link — pure frontend
 * choice persisted to localStorage, mirroring `useCvTheme.ts`'s pattern.
 * An empty string means "no profile filter" (full data, same as before
 * this feature existed) — the stored id is NOT validated against the
 * real profiles list here (this composable doesn't fetch them); callers
 * must fall back to "no filter" themselves if the id no longer resolves
 * to a real profile (e.g. it was deleted).
 */
import { computed, ref, watch } from 'vue'
import { candidateStore } from '@/stores/candidate'

const STORAGE_KEY = 'cvActiveProfileId'

// Read at call time: a long-lived component's `activeProfileId` ref goes stale after a switch elsewhere
export const getActiveProfileId = () => localStorage.getItem(STORAGE_KEY) || ''

// One ref for the whole app, so the long-lived Header sees a switch made on Information/Preview
const activeProfileId = ref(getActiveProfileId())

watch(activeProfileId, value => {
    if (value) {
        localStorage.setItem(STORAGE_KEY, value)
    } else {
        localStorage.removeItem(STORAGE_KEY)
    }
}, { flush: 'sync' }) // sync: a resync then same-tick re-pick of the old id must still be written

export function useActiveProfile() {
    activeProfileId.value = getActiveProfileId()

    function setActiveProfile(id: string) {
        activeProfileId.value = id || ''
    }

    return { activeProfileId, setActiveProfile }
}

// Name of the profile Download CV will send, from the cached profiles list — never fetches,
// the Header also mounts logged out; '' = no profile or it no longer resolves (full CV)
export function useActiveProfileName() {
    const candidate = candidateStore()
    const { activeProfileId } = useActiveProfile()
    return computed(() => candidate.getCandidateByField('profiles').find((p: { _id: string }) => p._id === activeProfileId.value)?.name || '')
}
