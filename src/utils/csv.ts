import type { FormDefinition, FormResponse } from '../types'
import { formatDateBR } from './masks'

/** Escapa um valor para CSV (separador ";", padrão do Excel em pt-BR). */
export function escapeCsv(value: unknown): string {
  const text = value === null || value === undefined ? '' : Array.isArray(value) ? value.join(', ') : String(value)
  return /[";\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text
}

export function responsesToCsv(form: FormDefinition, responses: readonly FormResponse[]): string {
  const header = ['Enviado em', ...form.fields.map((f) => f.label)]
  const rows = responses.map((r) => [formatDateBR(r.submittedAt), ...form.fields.map((f) => escapeCsv(r.answers[f.name]))])
  return [header.map(escapeCsv).join(';'), ...rows.map((row) => row.join(';'))].join('\n')
}

/** Dispara o download de um arquivo de texto no navegador. */
export function downloadTextFile(filename: string, content: string, mime = 'text/plain;charset=utf-8'): void {
  const blob = new Blob([content], { type: mime })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}
