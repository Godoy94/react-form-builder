import type { Answers, AnswerValue, FormField } from '../types'
import { getVisibleFields, isEmptyValue } from './conditions'
import { isValidDocument, isValidEmail, isValidPhone } from './documents'
import { parseNumber } from './masks'

export type FormErrors = Record<string, string>

/** Valida um único campo e retorna a mensagem de erro ou null. */
export function validateField(field: FormField, value: AnswerValue | undefined): string | null {
  if (isEmptyValue(value)) {
    return field.required ? 'Este campo é obrigatório.' : null
  }

  if (field.type === 'checkbox') {
    const list = Array.isArray(value) ? value : [String(value)]
    if (field.options.length > 0 && list.some((v) => !field.options.includes(v))) {
      return 'Selecione apenas opções válidas.'
    }
    return null
  }

  const text = Array.isArray(value) ? value.join(', ') : String(value).trim()

  switch (field.type) {
    case 'email':
      if (!isValidEmail(text)) return 'Informe um e-mail válido.'
      break
    case 'document':
      if (!isValidDocument(text)) return 'CPF/CNPJ inválido. Verifique os dígitos.'
      break
    case 'phone':
      if (!isValidPhone(text)) return 'Informe um telefone válido com DDD.'
      break
    case 'date': {
      const d = new Date(`${text}T00:00:00`)
      if (!/^\d{4}-\d{2}-\d{2}$/.test(text) || Number.isNaN(d.getTime())) return 'Informe uma data válida.'
      break
    }
    case 'number':
    case 'rating':
    case 'nps': {
      const n = parseNumber(value as string | number)
      if (n === null) return 'Informe um número válido.'
      const min = field.validation.min ?? (field.type === 'rating' ? 1 : field.type === 'nps' ? 0 : undefined)
      const max = field.validation.max ?? (field.type === 'rating' ? 5 : field.type === 'nps' ? 10 : undefined)
      if (min !== undefined && n < min) return `O valor mínimo é ${min}.`
      if (max !== undefined && n > max) return `O valor máximo é ${max}.`
      return null
    }
    case 'select':
    case 'radio':
      if (field.options.length > 0 && !field.options.includes(text)) return 'Selecione uma opção válida.'
      break
    default:
      break
  }

  if (field.type === 'text' || field.type === 'textarea' || field.type === 'email') {
    const { minLength, maxLength } = field.validation
    if (minLength !== undefined && text.length < minLength) {
      return `Use pelo menos ${minLength} caracteres.`
    }
    if (maxLength !== undefined && text.length > maxLength) {
      return `Use no máximo ${maxLength} caracteres.`
    }
  }

  return null
}

/** Valida todos os campos visíveis do formulário. */
export function validateForm(fields: readonly FormField[], answers: Answers): FormErrors {
  const errors: FormErrors = {}
  for (const field of getVisibleFields(fields, answers)) {
    const error = validateField(field, answers[field.name])
    if (error) errors[field.name] = error
  }
  return errors
}

export interface Progress {
  filled: number
  total: number
  percent: number
}

/** Calcula o progresso de preenchimento considerando apenas campos visíveis. */
export function computeProgress(fields: readonly FormField[], answers: Answers): Progress {
  const visible = getVisibleFields(fields, answers)
  const tracked = visible.some((f) => f.required) ? visible.filter((f) => f.required) : visible
  const filled = tracked.filter((f) => !isEmptyValue(answers[f.name])).length
  const total = tracked.length
  return { filled, total, percent: total === 0 ? 0 : Math.round((filled / total) * 100) }
}

/** Remove das respostas os valores de campos ocultos antes de salvar. */
export function stripHiddenAnswers(fields: readonly FormField[], answers: Answers): Answers {
  const visible = new Set(getVisibleFields(fields, answers).map((f) => f.name))
  const result: Answers = {}
  for (const field of fields) {
    if (visible.has(field.name) && answers[field.name] !== undefined) result[field.name] = answers[field.name] ?? null
  }
  return result
}
