import { describe, it, expect } from 'vitest'
import * as yup from 'yup'
import experience from './experience.model'
import education from './education.model'
import project from './project.model'
import certificate from './certificate.model'

// same schema VeeForm builds from the model
const schemaOf = (model: any[]) => yup.object(Object.fromEntries(model.filter(f => f.valid).map(f => [f.name, f.valid(yup)])))

describe.each([
    ['experience', experience, 'isCurrent'],
    ['education', education, 'isCurrent'],
    ['project', project, 'isWorking'],
    ['certificate', certificate, 'isNoExpiration'],
])('%s End date (#569)', (_name, model, current) => {
    const schema = schemaOf(model as any[])
    const start = 1641038400000

    it('starts empty, not at a future month', () => {
        const endDate = (model as any[]).find(f => f.name === 'endDate')
        expect(endDate.default ?? '').toBe('')
    })

    it('may stay empty only while the "current" box is checked', async () => {
        for (const empty of [null, '', undefined]) {
            await expect(schema.validateAt('endDate', { startDate: start, endDate: empty, [current]: true })).resolves.toBeUndefined()
            await expect(schema.validateAt('endDate', { startDate: start, endDate: empty, [current]: false })).rejects.toThrow('validation.selectRequiredField')
        }
    })

    it('reports only the missing Start date, not "after Start date", when Start date is empty', async () => {
        await expect(schema.validateAt('endDate', { startDate: undefined, endDate: start, [current]: false })).resolves.toBe(start)
    })

    it('still has to be after Start date when set', async () => {
        await expect(schema.validateAt('endDate', { startDate: start, endDate: +new Date(2021, 11, 1), [current]: false })).rejects.toThrow('validation.endAfterStart')
        const nextMonth = +new Date(2022, 1, 1)
        await expect(schema.validateAt('endDate', { startDate: start, endDate: nextMonth, [current]: false })).resolves.toBe(nextMonth)
    })

    it('compares by month, so pick order no longer decides a same-month pair (#584)', async () => {
        const early = +new Date(2024, 2, 1, 8), late = +new Date(2024, 2, 20, 18)
        await expect(schema.validateAt('endDate', { startDate: early, endDate: late, [current]: false })).rejects.toThrow('validation.endAfterStart')
        await expect(schema.validateAt('endDate', { startDate: late, endDate: early, [current]: false })).rejects.toThrow('validation.endAfterStart')
        // next month passes even when its stamp is an earlier day of the month
        const april = +new Date(2024, 3, 2)
        await expect(schema.validateAt('endDate', { startDate: late, endDate: april, [current]: false })).resolves.toBe(april)
    })
})
