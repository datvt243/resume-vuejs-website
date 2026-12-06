<script setup>
/**
 * Skills page: professional and personal skills, one tab each. Both live on the
 * `general-information` document, so this page reads and patches that collection.
 */

import VeeFormGeneralInformationUpdate from '@/components/veevalidate/VeeFormGeneralInformationUpdate.vue'
import GroupTags from '@/components/GroupTags.vue'
import PickedSkills from '@/components/PickedSkills.vue'

import { ref, computed, watch, provide, nextTick } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useDocument } from '@/composables/useDocument'
import { useCandidate } from '@/composables/useCandidate'
import { candidateStore } from '@/stores/candidate'
import { t, withParams } from '@/i18n'
import { requiredMsg } from '@/types/model.type'
import { confirmDelete, requireGeneralInformation } from '@/lib/swal.lib'
import { buttonClass } from '@/lib/button.lib'
import Swal from 'sweetalert2'
import { groupSkills } from '@/utilities/index'

const GROUP_INPUT_ID = 'skill-group-input'
// the API rejects more than this many main skills
const MAIN_SKILLS_MAX = 5
const candidate = candidateStore()

const { generalInformation, getData } = useCandidate({ field: 'generalInformation', collection: 'general-information' })
const { updatePatchDoc: patchDoc } = useDocument({ collection: 'general-information', fields: [] })
// a new account has no general-information document to patch until General information is saved
const updatePatchDoc = (payload, callback) => (payload._id ? patchDoc(payload, callback) : requireGeneralInformation())

provide(
    'candidate',
    computed(() => ({ _id: candidate.getGeneralInformation?._id || '' })),
)

const route = useRoute()
const router = useRouter()
const TABS = computed(() => [
    { value: 'professional', label: t('generalInfo.professionalSkills') },
    { value: 'personal', label: t('generalInfo.personalSkills') },
])
// the selected tab lives in the URL query (DESIGN.md §5.7), professional by default
const tab = computed({
    get: () => (route.query.tab === 'personal' ? 'personal' : 'professional'),
    set: value => router.replace({ query: { ...route.query, tab: value } }),
})

// main/familiar skills are picked from professional skills: an account without any is sent to the group input
async function goToSkillGroups() {
    await router.replace({ query: { ...route.query, tab: 'professional' } })
    await nextTick()
    document.getElementById(GROUP_INPUT_ID)?.focus()
}

/**
 * skill groups
 */
// the store and the lists on this page share one document object: saves patch it in place
// (`setGeneralInformation`), never replace it, or the lists stop seeing later changes
const info = computed(() => (Array.isArray(generalInformation.value) ? generalInformation.value[0] : generalInformation.value) || {})
const skills = computed(() => info.value.professionalSkills || [])
const skillsGroup = ref([])
watch(
    () => info.value.professionalSkillsGroup,
    val => {
        skillsGroup.value = [...(val || [])]
    },
    { immediate: true },
)
// tags plus group names skills already use (accounts can have groups that were never tags)
const groupNames = computed(() => groupSkills(skills.value, skillsGroup.value).flatMap(g => (g.name ? [g.name] : [])))

/**
 * Main/familiar skills are stored by name: follow renames (old → new name) and drop names no longer in `list`.
 * Returns only the fields that changed, to save in the same PATCH as the skills.
 */
function syncPicked(list, renamed = {}) {
    const names = new Set(list.map(skill => skill.name))
    const changed = {}
    for (const field of ['mainSkills', 'familiarSkills']) {
        const before = info.value[field] || []
        const after = before
            .map(item => ({ ...item, name: renamed[item.name] ?? item.name }))
            // a rename onto an already-picked name would list it twice
            .filter((item, i, all) => names.has(item.name) && all.findIndex(other => other.name === item.name) === i)
        if (JSON.stringify(after) !== JSON.stringify(before)) changed[field] = after
    }
    return changed
}

// the add modal fills itself from field defaults, so the clicked group goes in as the default for one open;
// kept for one more tick because opening the modal re-runs the form reset on the next flush
const presetGroup = ref('')
async function addToGroup(name, add) {
    presetGroup.value = name
    await nextTick()
    add()
    await nextTick()
    presetGroup.value = ''
}

// the API rejects a skill without a group, so deleting a group deletes its skills too
function deleteGroup(group) {
    confirmDelete({
        title: t('generalInfo.deleteGroupTitle', { name: group.name }),
        getHtml: () => t('generalInfo.deleteGroupText', { count: group.skills.length }),
        typed: true,
        callback: async () => {
            const professionalSkills = skills.value.filter(skill => skill.group !== group.name)
            const picked = syncPicked(professionalSkills)
            const payload = {
                _id: candidate.getGeneralInformation?._id,
                professionalSkillsGroup: skillsGroup.value.filter(name => name !== group.name),
                professionalSkills,
                ...picked,
            }
            await updatePatchDoc(payload, ({ data }) => {
                candidate.setGeneralInformation({
                    professionalSkills: data.professionalSkills,
                    professionalSkillsGroup: data.professionalSkillsGroup,
                    ...Object.fromEntries(Object.keys(picked).map(field => [field, data[field]])),
                })
            })
        },
    })
}

// renames the tag (if it is one) and moves every skill of the group, in one save
async function renameGroup(group) {
    const { value } = await Swal.fire({
        title: t('generalInfo.renameGroupTitle', { name: group.name }),
        input: 'text',
        inputValue: group.name,
        showCancelButton: true,
        reverseButtons: true,
        cancelButtonText: t('common.cancel'),
        confirmButtonText: t('common.save'),
        customClass: { confirmButton: buttonClass({ variant: 'primary' }), cancelButton: buttonClass({ variant: 'secondary' }) },
        buttonsStyling: false,
        inputValidator: input => {
            const name = input.trim()
            if (!name) return t('validation.requiredField', { field: t('generalInfo.group') })
            if (name !== group.name && groupNames.value.includes(name)) return t('generalInfo.groupExists')
        },
    })
    const name = value?.trim()
    if (!name || name === group.name) return
    const payload = {
        _id: candidate.getGeneralInformation?._id,
        professionalSkillsGroup: skillsGroup.value.map(tag => (tag === group.name ? name : tag)),
        professionalSkills: skills.value.map(skill => (skill.group === group.name ? { ...skill, group: name } : skill)),
    }
    await updatePatchDoc(payload, ({ data }) => {
        candidate.setGeneralInformation({ professionalSkills: data.professionalSkills, professionalSkillsGroup: data.professionalSkillsGroup })
    })
}

// saves one picked-skills field (mainSkills, familiarSkills); resolves true on success
async function savePicked(field, list) {
    let saved = false
    await updatePatchDoc({ _id: candidate.getGeneralInformation?._id, [field]: list }, ({ data }) => {
        candidate.setGeneralInformation({ [field]: data[field] })
        saved = true
    })
    return saved
}

async function handleUpdateGroup(list) {
    await updatePatchDoc({ _id: candidate.getGeneralInformation?._id, professionalSkillsGroup: list }, ({ data }) => {
        candidate.setGeneralInformation({ professionalSkillsGroup: data.professionalSkillsGroup })
    })
}

const professionalSkillFields = computed(() => [
    {
        name: 'name',
        label: 'generalInfo.skill',
        type: 'text',
        valid: yup => yup.string().trim().max(100, withParams('validation.maxChars', { max: 100 })).required(requiredMsg('generalInfo.skill')),
        default: '',
    },
    {
        name: 'exp',
        label: 'generalInfo.skillYears',
        type: 'number',
        valid: yup => yup.number().typeError('validation.number').positive('validation.positive').required(requiredMsg('generalInfo.skillYears')),
        default: '',
    },
    {
        name: 'group',
        label: 'generalInfo.group',
        type: 'select',
        options: groupNames.value.map(i => ({ value: i, text: i })),
        valid: yup => yup.string().required(requiredMsg('generalInfo.group', true)),
        default: presetGroup.value,
    },
])

const personalSkillFields = [
    {
        name: 'name',
        label: 'generalInfo.skill',
        type: 'text',
        valid: yup => yup.string().trim().max(100, withParams('validation.maxChars', { max: 100 })).required(requiredMsg('generalInfo.skill')),
        default: '',
    },
]
</script>

<template>
    <div class="max-w-4xl space-y-6">
        <Heading :level="1" :text="$t('nav.skills')">
            <Button @click="getData?.()" icon="fa-solid fa-repeat" type="ghost" :aria-label="$t('common.reload')" />
        </Heading>

        <PickedSkills
            :title="$t('generalInfo.mainSkills')"
            :add-text="$t('generalInfo.mainSkillsPick')"
            :description="$t('generalInfo.mainSkillsDescription', { max: MAIN_SKILLS_MAX })"
            :pick-title="$t('generalInfo.mainSkillsPick')"
            :model-value="info.mainSkills || []"
            :skills="skills"
            :groups="groupNames"
            :max="MAIN_SKILLS_MAX"
            :save="list => savePicked('mainSkills', list)"
            @need-skills="goToSkillGroups"
        />
        <PickedSkills
            :title="$t('generalInfo.familiarSkills')"
            :add-text="$t('generalInfo.familiarSkillsPick')"
            :description="$t('generalInfo.familiarSkillsDescription')"
            :pick-title="$t('generalInfo.familiarSkillsPick')"
            :model-value="info.familiarSkills || []"
            :skills="skills"
            :groups="groupNames"
            :save="list => savePicked('familiarSkills', list)"
            @need-skills="goToSkillGroups"
        />

        <Tabs v-model="tab" :tabs="TABS" :aria-label="$t('nav.skills')">
            <template #professional>
                <VeeFormGeneralInformationUpdate
                    key="professionalSkills"
                    :model-value="generalInformation"
                    :heading="$t('generalInfo.professionalSkills')"
                    in-tab
                    :add-text="$t('generalInfo.addProfessionalSkill')"
                    :description="$t('generalInfo.professionalSkillsDescription')"
                    field-key="professionalSkills"
                    has-button-add
                    :fields="professionalSkillFields"
                    :sync-payload="syncPicked"
                >
                    <template #group>
                        <GroupTags :title="$t('generalInfo.skillGroups')" :input-id="GROUP_INPUT_ID" v-model="skillsGroup" :handle-action="handleUpdateGroup" />
                    </template>
                    <template #list="{ items, remove, add, edit }">
                        <div v-if="items.length || skillsGroup.length" class="divide-y divide-line rounded-md border border-line bg-surface px-4">
                            <section v-for="group in groupSkills(items, skillsGroup)" :key="group.name ?? ''" class="py-4">
                                <div class="mb-2 flex flex-wrap items-center gap-2">
                                    <h3 class="m-0 text-md font-semibold text-fg">{{ group.name ?? $t('generalInfo.ungrouped') }}</h3>
                                    <template v-if="group.name">
                                        <Button :text="$t('generalInfo.addSkill')" icon="fa-solid fa-plus" action="add" type="ghost" size="sm" :aria-label="$t('generalInfo.addSkillToGroup', { name: group.name })" @click="addToGroup(group.name, add)" />
                                        <!-- rename + delete wrap as a pair; 12px apart below sm (DESIGN.md §8) -->
                                        <span class="ms-auto flex items-center gap-2 max-sm:gap-3">
                                            <Button icon="fa-solid fa-square-pen" type="ghost" action="update" size="sm" touch :aria-label="$t('generalInfo.renameGroup', { name: group.name })" @click="renameGroup(group)" />
                                            <Button icon="fa-solid fa-trash" type="ghost" action="delete" size="sm" touch :aria-label="$t('generalInfo.deleteGroup', { name: group.name })" @click="deleteGroup(group)" />
                                        </span>
                                    </template>
                                </div>
                                <ul class="m-0 flex list-none flex-wrap gap-2 p-0">
                                    <li v-for="skill in group.skills" :key="skill.index">
                                        <span class="inline-flex h-7 items-center gap-1.5 rounded-sm bg-surface-2 px-2.5 text-sm max-sm:h-10">
                                            <button
                                                type="button"
                                                class="rounded-sm font-medium text-fg hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent max-sm:h-10"
                                                :aria-label="$t('generalInfo.editSkill', { name: skill.name })"
                                                @click="edit(skill.index)"
                                            >
                                                {{ skill.name }}
                                            </button>
                                            <span v-if="skill.exp" class="text-fg-3">· {{ $t('generalInfo.skillYearsShort', { n: skill.exp }) }}</span>
                                            <button
                                                type="button"
                                                class="inline-flex items-center justify-center rounded-sm text-fg-3 hover:text-danger focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent max-sm:-me-2.5 max-sm:h-10 max-sm:w-10"
                                                :aria-label="$t('generalInfo.deleteSkill', { name: skill.name })"
                                                @click="remove(skill.index)"
                                            >
                                                <FontAwesomeIcon icon="fa-solid fa-xmark" />
                                            </button>
                                        </span>
                                    </li>
                                </ul>
                            </section>
                        </div>
                        <NoData v-else :title="$t('generalInfo.professionalSkillsEmpty')" :description="$t('generalInfo.professionalSkillsEmptyText')">
                            <Button icon="fa-solid fa-plus" action="add" :text="$t('generalInfo.addSkillGroup')" @click="goToSkillGroups()" />
                        </NoData>
                    </template>
                </VeeFormGeneralInformationUpdate>
            </template>
            <template #personal>
                <VeeFormGeneralInformationUpdate
                    key="personalSkills"
                    :model-value="generalInformation"
                    :heading="$t('generalInfo.personalSkills')"
                    :description="$t('generalInfo.personalSkillsDescription')"
                    in-tab
                    :add-text="$t('generalInfo.addPersonalSkill')"
                    field-key="personalSkills"
                    has-button-add
                    :fields="personalSkillFields"
                >
                    <template #empty="{ add }">
                        <NoData :title="$t('generalInfo.personalSkillsEmpty')" :description="$t('generalInfo.personalSkillsDescription')">
                            <Button icon="fa-solid fa-plus" action="add" :text="$t('generalInfo.addPersonalSkill')" @click="add()" />
                        </NoData>
                    </template>
                </VeeFormGeneralInformationUpdate>
            </template>
        </Tabs>
    </div>
</template>
