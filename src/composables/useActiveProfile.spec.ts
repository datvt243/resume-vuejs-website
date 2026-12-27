import { describe, it, expect, beforeEach } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { useActiveProfile, useActiveProfileName } from './useActiveProfile'
import { candidateStore } from '@/stores/candidate'

const STORAGE_KEY = 'cvActiveProfileId'

describe('useActiveProfile', () => {
    beforeEach(() => {
        localStorage.clear()
    })

    it('defaults to no active profile (empty string = no filter) when nothing is stored', () => {
        const { activeProfileId } = useActiveProfile()
        expect(activeProfileId.value).toBe('')
    })

    it('restores a previously-persisted profile id', () => {
        localStorage.setItem(STORAGE_KEY, 'profile-123')
        const { activeProfileId } = useActiveProfile()
        expect(activeProfileId.value).toBe('profile-123')
    })

    it('setActiveProfile persists a chosen id to localStorage', async () => {
        const { activeProfileId, setActiveProfile } = useActiveProfile()
        setActiveProfile('profile-abc')
        expect(activeProfileId.value).toBe('profile-abc')
        // watch() flushes on the next microtask/tick, not synchronously.
        await Promise.resolve()
        expect(localStorage.getItem(STORAGE_KEY)).toBe('profile-abc')
    })

    it('setActiveProfile with an empty/falsy value clears the stored id (back to "no filter")', async () => {
        const { activeProfileId, setActiveProfile } = useActiveProfile()
        setActiveProfile('profile-abc')
        await Promise.resolve()
        expect(localStorage.getItem(STORAGE_KEY)).toBe('profile-abc')

        setActiveProfile('')
        expect(activeProfileId.value).toBe('')
        await Promise.resolve()
        expect(localStorage.getItem(STORAGE_KEY)).toBeNull()
    })

    // the long-lived Header must see a switch made on another page
    it('every caller shares one active id', () => {
        const header = useActiveProfile()
        useActiveProfile().setActiveProfile('p2')
        expect(header.activeProfileId.value).toBe('p2')
    })

    it('useActiveProfileName resolves the cached profile, empty when none or unknown', () => {
        setActivePinia(createPinia())
        candidateStore().setCandidateByField({ profiles: [{ _id: 'p1', name: 'Frontend' }] })
        const name = useActiveProfileName()
        expect(name.value).toBe('')
        useActiveProfile().setActiveProfile('p1')
        expect(name.value).toBe('Frontend')
        useActiveProfile().setActiveProfile('gone')
        expect(name.value).toBe('')
    })
})
