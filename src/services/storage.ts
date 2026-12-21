import type { FormDefinition, FormResponse, Theme } from '../types'
import { createInitialForms } from '../data/templates'
import { createSampleResponses } from '../data/sampleResponses'

export const STORAGE_KEYS = {
  forms: 'formaflow:forms',
  activeForm: 'formaflow:active-form',
  responses: 'formaflow:responses',
  theme: 'formaflow:theme',
} as const

function read<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : null
  } catch {
    return null
  }
}

function write(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // Armazenamento indisponível (modo privado/cota): segue apenas em memória.
  }
}

function isForm(value: unknown): value is FormDefinition {
  if (typeof value !== 'object' || value === null) return false
  const f = value as Partial<FormDefinition>
  return typeof f.id === 'string' && typeof f.title === 'string' && Array.isArray(f.fields)
}

export function loadForms(): FormDefinition[] {
  const stored = read<unknown>(STORAGE_KEYS.forms)
  if (Array.isArray(stored)) {
    const forms = stored.filter(isForm)
    if (forms.length > 0) return forms
  }
  return createInitialForms()
}

export function saveForms(forms: FormDefinition[]): void {
  write(STORAGE_KEYS.forms, forms)
}

export function loadActiveFormId(forms: readonly FormDefinition[]): string {
  const stored = read<unknown>(STORAGE_KEYS.activeForm)
  if (typeof stored === 'string' && forms.some((f) => f.id === stored)) return stored
  return forms[0]?.id ?? ''
}

export function saveActiveFormId(id: string): void {
  write(STORAGE_KEYS.activeForm, id)
}

export function loadResponses(): FormResponse[] {
  const stored = read<unknown>(STORAGE_KEYS.responses)
  if (Array.isArray(stored)) return stored as FormResponse[]
  return createSampleResponses()
}

export function saveResponses(responses: FormResponse[]): void {
  write(STORAGE_KEYS.responses, responses)
}

export function loadTheme(): Theme {
  const stored = read<unknown>(STORAGE_KEYS.theme)
  if (stored === 'light' || stored === 'dark') return stored
  if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches) return 'dark'
  return 'light'
}

export function saveTheme(theme: Theme): void {
  write(STORAGE_KEYS.theme, theme)
}
