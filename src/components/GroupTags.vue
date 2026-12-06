<script setup>
/**
 * Author: Đạt Võ - https://github.com/datvt243
 * Date: `--/--`
 * Description:
 */

import { ref, defineEmits, defineProps, watch } from 'vue'
import { buttonClass } from '@/lib/button.lib'
import { badgeClass } from '@/lib/badge.lib'
import { t } from '@/i18n'

// raised on focus so the positioned input doesn't paint over its focus ring
const addClass = `${buttonClass({ variant: 'secondary', iconOnly: true, action: 'add' })} relative focus-visible:z-10`
const tagClass = badgeClass()

const emits = defineEmits(['update:modelValue'])
const props = defineProps({
    title: { type: String, default: 'Title' },
    // ties the title to the input as its label
    inputId: { type: String, required: true },
    handleAction: { type: Function, default: () => {} },
    modelValue: { type: Array, default: () => [] },
})

const tags = ref([...props.modelValue])
watch(
    () => props.modelValue,
    val => {
        tags.value = [...val]
    },
)

const tag = ref('')
async function addTag() {
    if (!tag.value.trim()) return
    const newTags = [...tags.value, tag.value.trim()]
    tags.value = newTags
    emits('update:modelValue', newTags)
    await props.handleAction(newTags)
    tag.value = ''
}

async function removeTag(_tag, index) {
    const newTags = tags.value.filter((_, i) => i !== index)
    tags.value = newTags
    emits('update:modelValue', newTags)
    await props.handleAction(newTags)
}
</script>

<template>
    <div>
        <div class="mb-3 flex flex-wrap items-center gap-3">
            <label :for="props.inputId" class="m-0 text-sm font-medium text-fg">{{ props.title }}</label>
            <div class="m-0">
                <div class="input-group input-group-sm mb-0">
                    <input :id="props.inputId" type="text" class="form-control" :placeholder="t('form.newTag')" v-model="tag" />
                    <button :class="addClass" type="button" :aria-label="t('form.addTag')" @click="addTag()">
                        <FontAwesomeIcon icon="fa-solid fa-plus" />
                    </button>
                </div>
            </div>
        </div>
        <ul class="tag-list">
            <li v-for="(tag, i) in tags" :key="`tag${i}`">
                <span :class="[tagClass, 'max-sm:h-10 max-sm:pe-0']">
                    {{ tag }}
                    <button type="button" class="inline-flex items-center justify-center rounded-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent max-sm:h-10 max-sm:w-10"
                        :aria-label="t('form.removeTag', { tag })" @click="removeTag(tag, i)">
                        <FontAwesomeIcon icon="fa-solid fa-times" />
                    </button>
                </span>
            </li>
        </ul>
    </div>
</template>

<style scoped>
.tag-list {
    @apply m-0 flex list-none flex-wrap gap-2 p-0;
}
</style>
