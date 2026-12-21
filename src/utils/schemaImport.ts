import type { ConditionOperator, FieldType, FormDefinition, FormField } from '../types'
import { FIELD_TYPES, createField } from '../data/fieldTypes'
import { createId } from './id'
import { slugify, uniqueSlug } from './slug'

export type ImportResult = { ok: true; form: FormDefinition } | { ok: false; errors: string[] }

const TYPES = new Set<string>(FIELD_TYPES.map((f) => f.type))
const OPERATORS = new Set<string>(['equals', 'not_equals', 'contains', 'gte', 'lte'])

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function num(value: unknown): number | undefined {
  return typeof value === 'number' && Number.isFinite(value) ? value : undefined
}

/** Valida e converte um JSON de schema em uma definição de formulário. */
export function parseSchemaJson(source: string): ImportResult {
  let data: unknown
  try {
    data = JSON.parse(source)
  } catch {
    return { ok: false, errors: ['JSON inválido: verifique a sintaxe (vírgulas, aspas e chaves).'] }
  }
  if (!isRecord(data)) return { ok: false, errors: ['O schema deve ser um objeto JSON.'] }

  const errors: string[] = []
  if (typeof data.title !== 'string' || data.title.trim() === '') errors.push('O campo "title" é obrigatório e deve ser um texto.')
  if (!Array.isArray(data.fields)) errors.push('O campo "fields" é obrigatório e deve ser uma lista.')
  if (errors.length > 0 || !Array.isArray(data.fields)) return { ok: false, errors }

  const names: string[] = []
  const fields: FormField[] = []

  data.fields.forEach((raw, index) => {
    const pos = `Campo #${index + 1}`
    if (!isRecord(raw)) {
      errors.push(`${pos}: deve ser um objeto.`)
      return
    }
    if (typeof raw.type !== 'string' || !TYPES.has(raw.type)) {
      errors.push(`${pos}: tipo "${String(raw.type)}" não é suportado.`)
      return
    }
    if (typeof raw.label !== 'string' || raw.label.trim() === '') {
      errors.push(`${pos}: "label" é obrigatório.`)
      return
    }
    const type = raw.type as FieldType
    const wanted = typeof raw.name === 'string' && raw.name.trim() !== '' ? slugify(raw.name) : slugify(raw.label)
    const name = uniqueSlug(wanted, names)
    names.push(name)

    const validationRaw = isRecord(raw.validation) ? raw.validation : {}
    const validation: FormField['validation'] = {}
    for (const key of ['minLength', 'maxLength', 'min', 'max'] as const) {
      const v = num(validationRaw[key])
      if (v !== undefined) validation[key] = v
    }

    let condition: FormField['condition'] = null
    if (isRecord(raw.condition)) {
      const c = raw.condition
      if (typeof c.field === 'string' && typeof c.operator === 'string' && OPERATORS.has(c.operator)) {
        condition = { field: c.field, operator: c.operator as ConditionOperator, value: c.value === undefined || c.value === null ? '' : String(c.value) }
      } else {
        errors.push(`${pos}: regra condicional inválida.`)
      }
    }

    const field = createField(type, [], {
      id: createId('fld'),
      label: raw.label,
      name,
      placeholder: typeof raw.placeholder === 'string' ? raw.placeholder : '',
      helperText: typeof raw.helperText === 'string' ? raw.helperText : '',
      required: raw.required === true,
      width: raw.width === 'half' ? 'half' : 'full',
      options: Array.isArray(raw.options) ? raw.options.map(String) : [],
      validation,
      condition,
      ...(type === 'number' ? { format: raw.format === 'currency' ? ('currency' as const) : ('number' as const) } : {}),
    })
    if (type !== 'number') delete field.format
    fields.push(field)
  })

  const known = new Set(fields.map((f) => f.name))
  fields.forEach((f) => {
    if (f.condition && !known.has(f.condition.field)) {
      errors.push(`O campo "${f.label}" depende de "${f.condition.field}", que não existe no schema.`)
    }
  })

  if (errors.length > 0) return { ok: false, errors }

  const iso = new Date().toISOString()
  return {
    ok: true,
    form: {
      id: createId('form'),
      title: String(data.title).trim(),
      description: typeof data.description === 'string' ? data.description : '',
      fields,
      createdAt: iso,
      updatedAt: iso,
    },
  }
}
