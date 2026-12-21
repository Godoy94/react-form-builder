import type { Answers, AnswerValue, Condition, FormField } from '../types'

export function isEmptyValue(value: AnswerValue | undefined): boolean {
  if (value === null || value === undefined) return true
  if (Array.isArray(value)) return value.length === 0
  if (typeof value === 'string') return value.trim() === ''
  return false
}

function toText(value: AnswerValue | undefined): string {
  if (value === null || value === undefined) return ''
  if (Array.isArray(value)) return value.join(', ')
  return String(value)
}

function toNumber(value: AnswerValue | undefined): number | null {
  if (value === null || value === undefined || Array.isArray(value)) return null
  if (typeof value === 'number') return Number.isFinite(value) ? value : null
  const cleaned = value.trim()
  if (!cleaned) return null
  const n = Number(cleaned.replace(',', '.'))
  return Number.isFinite(n) ? n : null
}

const normalize = (s: string) => s.trim().toLocaleLowerCase('pt-BR')

/** Avalia uma regra condicional contra o valor atual do campo controlador. */
export function evaluateCondition(condition: Condition, answers: Answers): boolean {
  const actual = answers[condition.field]
  const expected = condition.value
  switch (condition.operator) {
    case 'equals':
      if (Array.isArray(actual)) return actual.some((v) => normalize(v) === normalize(expected))
      return normalize(toText(actual)) === normalize(expected)
    case 'not_equals':
      if (Array.isArray(actual)) return !actual.some((v) => normalize(v) === normalize(expected))
      return normalize(toText(actual)) !== normalize(expected)
    case 'contains':
      if (Array.isArray(actual)) return actual.some((v) => normalize(v).includes(normalize(expected)))
      return normalize(toText(actual)).includes(normalize(expected))
    case 'gte': {
      const a = toNumber(actual)
      const b = toNumber(expected)
      return a !== null && b !== null && a >= b
    }
    case 'lte': {
      const a = toNumber(actual)
      const b = toNumber(expected)
      return a !== null && b !== null && a <= b
    }
    default:
      return true
  }
}

/**
 * Retorna os campos visíveis de acordo com as regras condicionais.
 * Um campo cuja regra depende de um campo oculto também fica oculto.
 */
export function getVisibleFields(fields: readonly FormField[], answers: Answers): FormField[] {
  const byName = new Map(fields.map((f) => [f.name, f]))
  const cache = new Map<string, boolean>()

  const visible = (field: FormField, visiting: Set<string>): boolean => {
    const cached = cache.get(field.id)
    if (cached !== undefined) return cached
    if (!field.condition) {
      cache.set(field.id, true)
      return true
    }
    if (visiting.has(field.id)) return false
    visiting.add(field.id)
    const controller = byName.get(field.condition.field)
    let result = evaluateCondition(field.condition, answers)
    if (result && controller && controller.id !== field.id) {
      result = visible(controller, visiting)
    }
    visiting.delete(field.id)
    cache.set(field.id, result)
    return result
  }

  return fields.filter((f) => visible(f, new Set()))
}
