/**
 * Author: Đạt Võ - https://github.com/datvt243
 * Date: `--/--`
 * Description: Tính % hoàn thành hồ sơ thật — issue #59. Mỗi
 * `src/models/*.model.ts` đã tự khai báo field nào bắt buộc qua
 * `valid: yup => ...required(...)` (dùng chung schema với `VeeForm.vue`)
 * — composable này gọi lại đúng hàm `valid(yup)` đó rồi đọc
 * `schema.describe().tests` để biết field có `required` hay không, thay
 * vì hard-code lại danh sách field (drift risk nếu model đổi sau này).
 *
 * 10 section coi ngang nhau (1 điểm/section, không cộng dồn theo số field)
 * để tránh lệch trọng số — 2 section dạng object (Thông tin cơ bản,
 * Thông tin chung) có nhiều field required hơn hẳn các section dạng
 * danh sách (mỗi section danh sách chỉ có 1-2 field required/item), cộng
 * theo số field sẽ khiến điền xong 2 section object đã chiếm phần lớn %
 * dù chưa đụng tới Education/Experience/... — không khớp ví dụ của issue
 * ("chưa có Reference, chưa điền Certificate" ám chỉ SECTION còn thiếu,
 * không phải field còn thiếu).
 * - Section object: "hoàn thành" = mọi field required đều có giá trị.
 * - Section danh sách: "hoàn thành" = có ít nhất 1 bản ghi.
 */

import { computed } from 'vue'
import * as yup from 'yup'
import { candidateStore } from '@/stores/candidate'
import { useCandidate } from '@/composables/useCandidate'
import { modalDefault as informationModel } from '@/models/information.model'
import generalInformationModel from '@/models/generalInformation.model'
import type { modelItem } from '@/types/model.type'

function isRequiredField(field: modelItem): boolean {
    if (field.name === '_id' || !field.valid) return false
    try {
        // number().required() adds no 'required' test in yup 1.x — only optional: false
        const described = field.valid(yup)?.describe?.()
        return described?.optional === false || !!described?.tests?.some((t: { name?: string }) => t.name === 'required')
    } catch {
        return false
    }
}

function isFilled(value: any): boolean {
    if (value === null || value === undefined) return false
    if (typeof value === 'string') return value.trim() !== ''
    if (typeof value === 'number') return !Number.isNaN(value)
    return true
}

// list sections: store field, API collection, label, route
const LIST_SECTIONS = [
    ['educations', 'education', 'nav.education', '/dashboard/education'],
    ['experiences', 'experience', 'nav.experience', '/dashboard/experience'],
    ['projects', 'project', 'nav.project', '/dashboard/project'],
    ['awards', 'award', 'nav.award', '/dashboard/award'],
    ['certificates', 'certificate', 'nav.certificate', '/dashboard/certificate'],
    ['references', 'reference', 'nav.reference', '/dashboard/reference'],
] as const

/** `fetch: false` for a page that already loads every section itself (PagePreview), so nothing is requested twice. */
export const useProfileCompletion = ({ fetch = true } = {}) => {
    const candidate = candidateStore()
    const stored = (field: string) => (candidate.getCandidate as any)?.[field]

    // Fetch (nếu chưa cache) từng section danh sách, đảm bảo % tính đúng
    // ngay cả khi user chưa từng ghé qua trang con đó trong phiên này.
    if (fetch) {
        LIST_SECTIONS.forEach(([field, collection]) => useCandidate({ field, collection }))
        // PageHome reads the general-information document (status, position, skills, languages) from the store
        useCandidate({ field: 'generalInformation', collection: 'general-information' })
    }

    function objectSection(label: string, to: string, model: modelItem[], data: Record<string, any>) {
        const requiredFields = model.filter(isRequiredField)
        const complete = requiredFields.length > 0 && requiredFields.every(f => isFilled(data?.[f.name]))
        return { label, to, complete }
    }

    function listSection(label: string, to: string, data: any) {
        return { label, to, complete: Array.isArray(data) && data.length > 0 }
    }

    const sections = computed(() => [
        objectSection('nav.information', '/dashboard/information', informationModel, candidate.getCandidate),
        objectSection('nav.generalInformation', '/dashboard/general-information', generalInformationModel, candidate.getGeneralInformation),
        // skills + languages live on the general-information document
        listSection('nav.skills', '/dashboard/skills', ['mainSkills', 'familiarSkills', 'professionalSkills', 'personalSkills'].flatMap(k => candidate.getGeneralInformation?.[k] || [])),
        listSection('nav.languages', '/dashboard/languages', candidate.getGeneralInformation?.foreignLanguages),
        ...LIST_SECTIONS.map(([field, , label, to]) => listSection(label, to, stored(field))),
    ])

    const missingSections = computed(() => sections.value.filter(s => !s.complete))

    // a store field is set only by a successful fetch — before that (or after a failed load) empty lists don't mean "missing"
    const loaded = computed(() => !!candidate.getId && ['generalInformation', ...LIST_SECTIONS.map(([field]) => field)].every(f => stored(f) != null))

    const percent = computed(() => {
        const total = sections.value.length
        if (!total) return 0
        const complete = sections.value.filter(s => s.complete).length
        return Math.round((complete / total) * 100)
    })

    return { percent, sections, missingSections, loaded }
}
