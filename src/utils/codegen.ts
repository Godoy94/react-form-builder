import type { FormDefinition, FormField } from '../types'
import { toCamelCase, toPascalCase } from './slug'

export const SCHEMA_VERSION = 1

export interface ExportedSchema {
  schemaVersion: number
  title: string
  description: string
  fields: Omit<FormField, 'id'>[]
}

/** Serializa o formulário em um schema JSON portátil (sem ids internos). */
export function exportSchema(form: FormDefinition): ExportedSchema {
  return {
    schemaVersion: SCHEMA_VERSION,
    title: form.title,
    description: form.description,
    fields: form.fields.map((field) => {
      const { id: _id, ...rest } = field
      void _id
      const clean: Omit<FormField, 'id'> = {
        ...rest,
        options: [...field.options],
        validation: { ...field.validation },
        condition: field.condition ? { ...field.condition } : null,
      }
      if (clean.format === undefined) delete clean.format
      return clean
    }),
  }
}

export function schemaToJson(form: FormDefinition): string {
  return JSON.stringify(exportSchema(form), null, 2)
}

const q = (s: string) => JSON.stringify(s)

function zodForField(field: FormField): string {
  const checks: string[] = []
  const v = field.validation
  let base: string

  switch (field.type) {
    case 'email':
      base = 'z.string()'
      if (v.minLength !== undefined) checks.push(`.min(${v.minLength}, ${q(`Mínimo de ${v.minLength} caracteres`)})`)
      if (v.maxLength !== undefined) checks.push(`.max(${v.maxLength}, ${q(`Máximo de ${v.maxLength} caracteres`)})`)
      checks.push(`.email(${q('E-mail inválido')})`)
      break
    case 'text':
    case 'textarea':
      base = 'z.string()'
      if (field.required) checks.push(`.min(1, ${q('Campo obrigatório')})`)
      if (v.minLength !== undefined) checks.push(`.min(${v.minLength}, ${q(`Mínimo de ${v.minLength} caracteres`)})`)
      if (v.maxLength !== undefined) checks.push(`.max(${v.maxLength}, ${q(`Máximo de ${v.maxLength} caracteres`)})`)
      break
    case 'document':
      base = 'z.string()'
      checks.push(`.refine(isValidDocument, ${q('CPF/CNPJ inválido')})`)
      break
    case 'phone':
      base = 'z.string()'
      checks.push(`.regex(/^\\(?\\d{2}\\)?\\s?\\d{4,5}-?\\d{4}$/, ${q('Telefone inválido')})`)
      break
    case 'date':
      base = 'z.string()'
      checks.push(`.regex(/^\\d{4}-\\d{2}-\\d{2}$/, ${q('Data inválida')})`)
      break
    case 'number': {
      base = 'z.coerce.number()'
      if (v.min !== undefined) checks.push(`.min(${v.min})`)
      if (v.max !== undefined) checks.push(`.max(${v.max})`)
      break
    }
    case 'rating':
      base = 'z.coerce.number().int()'
      checks.push(`.min(${v.min ?? 1}).max(${v.max ?? 5})`)
      break
    case 'nps':
      base = 'z.coerce.number().int()'
      checks.push(`.min(${v.min ?? 0}).max(${v.max ?? 10})`)
      break
    case 'select':
    case 'radio': {
      const opts = field.options.length > 0 ? field.options : ['']
      base = `z.enum([${opts.map(q).join(', ')}])`
      break
    }
    case 'checkbox': {
      const opts = field.options.length > 0 ? field.options : ['']
      base = `z.array(z.enum([${opts.map(q).join(', ')}]))`
      if (field.required) checks.push(`.min(1, ${q('Selecione ao menos uma opção')})`)
      break
    }
    default:
      base = 'z.string()'
  }

  let expr = base + checks.join('')
  const conditional = field.condition !== null
  if (!field.required || conditional) {
    expr += field.type === 'text' || field.type === 'textarea' || field.type === 'email' ? ".optional().or(z.literal(''))" : '.optional()'
  }
  return expr
}

function needsDocumentHelper(form: FormDefinition): boolean {
  return form.fields.some((f) => f.type === 'document')
}

/** Gera um schema Zod (TypeScript) a partir dos campos e validações. */
export function generateZodSchema(form: FormDefinition): string {
  const name = `${toCamelCase(form.title)}Schema`
  const lines: string[] = []
  lines.push("import { z } from 'zod'")
  lines.push('')
  if (needsDocumentHelper(form)) {
    lines.push('const onlyDigits = (v: string) => v.replace(/\\D/g, \'\')')
    lines.push('')
    lines.push('function isValidDocument(value: string): boolean {')
    lines.push('  const d = onlyDigits(value)')
    lines.push('  if (/^(\\d)\\1+$/.test(d)) return false')
    lines.push('  if (d.length === 11) {')
    lines.push('    const calc = (len: number) => {')
    lines.push('      let sum = 0')
    lines.push('      for (let i = 0; i < len; i += 1) sum += Number(d[i]) * (len + 1 - i)')
    lines.push('      const rest = (sum * 10) % 11')
    lines.push('      return rest === 10 ? 0 : rest')
    lines.push('    }')
    lines.push('    return calc(9) === Number(d[9]) && calc(10) === Number(d[10])')
    lines.push('  }')
    lines.push('  if (d.length === 14) {')
    lines.push('    const calc = (len: number) => {')
    lines.push('      const w = len === 12 ? [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2] : [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]')
    lines.push('      let sum = 0')
    lines.push('      for (let i = 0; i < len; i += 1) sum += Number(d[i]) * (w[i] ?? 0)')
    lines.push('      const rest = sum % 11')
    lines.push('      return rest < 2 ? 0 : 11 - rest')
    lines.push('    }')
    lines.push('    return calc(12) === Number(d[12]) && calc(13) === Number(d[13])')
    lines.push('  }')
    lines.push('  return false')
    lines.push('}')
    lines.push('')
  }
  lines.push(`// ${form.title}`)
  lines.push(`export const ${name} = z.object({`)
  for (const field of form.fields) {
    if (field.condition) {
      lines.push(`  // Visível quando "${field.condition.field}" ${field.condition.operator} "${field.condition.value}"`)
    }
    lines.push(`  ${/^[a-z_][a-z0-9_]*$/i.test(field.name) ? field.name : q(field.name)}: ${zodForField(field)},`)
  }
  lines.push('})')
  lines.push('')
  lines.push(`export type ${toPascalCase(form.title)}Data = z.infer<typeof ${name}>`)
  lines.push('')
  return lines.join('\n')
}

function tsTypeForField(field: FormField): string {
  switch (field.type) {
    case 'number':
    case 'rating':
    case 'nps':
      return 'number'
    case 'select':
    case 'radio':
      return field.options.length > 0 ? field.options.map(q).join(' | ') : 'string'
    case 'checkbox':
      return field.options.length > 0 ? `Array<${field.options.map(q).join(' | ')}>` : 'string[]'
    default:
      return 'string'
  }
}

/** Gera a interface TypeScript correspondente às respostas do formulário. */
export function generateTsInterface(form: FormDefinition): string {
  const lines: string[] = []
  lines.push(`/** Respostas do formulário "${form.title.replace(/\*\//g, '')}" */`)
  lines.push(`export interface ${toPascalCase(form.title)}Response {`)
  for (const field of form.fields) {
    const optional = !field.required || field.condition !== null
    lines.push(`  /** ${field.label.replace(/\*\//g, '')}${field.condition ? ' (condicional)' : ''} */`)
    lines.push(`  ${/^[a-z_][a-z0-9_]*$/i.test(field.name) ? field.name : q(field.name)}${optional ? '?' : ''}: ${tsTypeForField(field)}`)
  }
  lines.push('}')
  lines.push('')
  return lines.join('\n')
}
