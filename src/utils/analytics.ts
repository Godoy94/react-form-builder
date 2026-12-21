import type { AnswerValue, FormDefinition, FormField, FormResponse } from '../types'
import { isEmptyValue } from './conditions'
import { parseNumber } from './masks'

export interface DistributionItem {
  label: string
  count: number
  percent: number
}

export interface FormStats {
  total: number
  lastSubmittedAt: string | null
  averageRating: number | null
  npsScore: number | null
  npsBreakdown: { promoters: number; passives: number; detractors: number } | null
  completionRate: number
}

function numeric(value: AnswerValue | undefined): number | null {
  if (value === undefined || Array.isArray(value)) return null
  return parseNumber(value)
}

export function responsesForForm(responses: readonly FormResponse[], formId: string): FormResponse[] {
  return responses.filter((r) => r.formId === formId).sort((a, b) => b.submittedAt.localeCompare(a.submittedAt))
}

export function computeStats(form: FormDefinition, responses: readonly FormResponse[]): FormStats {
  const total = responses.length
  const ratingFields = form.fields.filter((f) => f.type === 'rating')
  const npsField = form.fields.find((f) => f.type === 'nps')

  const ratings: number[] = []
  for (const r of responses) {
    for (const f of ratingFields) {
      const n = numeric(r.answers[f.name])
      if (n !== null) ratings.push(n)
    }
  }

  let npsScore: number | null = null
  let npsBreakdown: FormStats['npsBreakdown'] = null
  if (npsField) {
    const scores = responses.map((r) => numeric(r.answers[npsField.name])).filter((n): n is number => n !== null)
    const promoters = scores.filter((s) => s >= 9).length
    const detractors = scores.filter((s) => s <= 6).length
    const passives = scores.length - promoters - detractors
    npsBreakdown = { promoters, passives, detractors }
    npsScore = scores.length === 0 ? null : Math.round(((promoters - detractors) / scores.length) * 100)
  }

  let answered = 0
  let possible = 0
  for (const r of responses) {
    for (const f of form.fields) {
      possible += 1
      if (!isEmptyValue(r.answers[f.name])) answered += 1
    }
  }

  return {
    total,
    lastSubmittedAt: responses[0]?.submittedAt ?? null,
    averageRating: ratings.length === 0 ? null : Math.round((ratings.reduce((a, b) => a + b, 0) / ratings.length) * 10) / 10,
    npsScore,
    npsBreakdown,
    completionRate: possible === 0 ? 0 : Math.round((answered / possible) * 100),
  }
}

function withPercent(items: { label: string; count: number }[], total: number): DistributionItem[] {
  return items.map((i) => ({ ...i, percent: total === 0 ? 0 : Math.round((i.count / total) * 100) }))
}

/** Distribuição de respostas de um campo (opções, notas ou faixas numéricas). */
export function distributionForField(field: FormField, responses: readonly FormResponse[]): DistributionItem[] {
  const values = responses.map((r) => r.answers[field.name])

  if (field.type === 'select' || field.type === 'radio' || field.type === 'checkbox') {
    const counts = new Map<string, number>(field.options.map((o) => [o, 0]))
    let answered = 0
    for (const v of values) {
      if (isEmptyValue(v)) continue
      answered += 1
      const list = Array.isArray(v) ? v : [String(v)]
      for (const item of list) counts.set(item, (counts.get(item) ?? 0) + 1)
    }
    return withPercent([...counts.entries()].map(([label, count]) => ({ label, count })), answered)
  }

  if (field.type === 'rating') {
    const items = [1, 2, 3, 4, 5].map((n) => ({ label: `${n} ★`, count: 0 }))
    let answered = 0
    for (const v of values) {
      const n = numeric(v)
      if (n === null || n < 1 || n > 5) continue
      answered += 1
      const item = items[Math.round(n) - 1]
      if (item) item.count += 1
    }
    return withPercent(items, answered)
  }

  if (field.type === 'nps') {
    const items = Array.from({ length: 11 }, (_, n) => ({ label: String(n), count: 0 }))
    let answered = 0
    for (const v of values) {
      const n = numeric(v)
      if (n === null || n < 0 || n > 10) continue
      answered += 1
      const item = items[Math.round(n)]
      if (item) item.count += 1
    }
    return withPercent(items, answered)
  }

  if (field.type === 'number') {
    const nums = values.map(numeric).filter((n): n is number => n !== null)
    if (nums.length === 0) return []
    const min = Math.min(...nums)
    const max = Math.max(...nums)
    if (min === max) return [{ label: String(min), count: nums.length, percent: 100 }]
    const buckets = 5
    const size = (max - min) / buckets
    const items = Array.from({ length: buckets }, (_, i) => ({
      label: `${Math.round(min + i * size).toLocaleString('pt-BR')}–${Math.round(min + (i + 1) * size).toLocaleString('pt-BR')}`,
      count: 0,
    }))
    for (const n of nums) {
      const idx = Math.min(buckets - 1, Math.floor((n - min) / size))
      const item = items[idx]
      if (item) item.count += 1
    }
    return withPercent(items, nums.length)
  }

  const filled = values.filter((v) => !isEmptyValue(v)).length
  return withPercent(
    [
      { label: 'Preenchido', count: filled },
      { label: 'Em branco', count: values.length - filled },
    ],
    values.length,
  )
}

export function formatAnswer(value: AnswerValue | undefined): string {
  if (isEmptyValue(value)) return '—'
  if (Array.isArray(value)) return value.join(', ')
  return String(value)
}

/** Filtra respostas por texto livre em qualquer resposta. */
export function filterResponses(responses: readonly FormResponse[], query: string): FormResponse[] {
  const q = query.trim().toLocaleLowerCase('pt-BR')
  if (!q) return [...responses]
  return responses.filter((r) => Object.values(r.answers).some((v) => formatAnswer(v).toLocaleLowerCase('pt-BR').includes(q)))
}
