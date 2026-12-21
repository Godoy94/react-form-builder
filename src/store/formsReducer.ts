import type { FieldType, FormDefinition, FormField } from '../types'
import { createField } from '../data/fieldTypes'
import { createBlankForm, createFormFromTemplate, TEMPLATES } from '../data/templates'
import { createId } from '../utils/id'
import { slugify, uniqueSlug } from '../utils/slug'

export interface Workspace {
  forms: FormDefinition[]
  activeFormId: string
}

export interface HistoryState {
  past: Workspace[]
  present: Workspace
  future: Workspace[]
}

export const HISTORY_LIMIT = 50

export type FormsAction =
  | { type: 'selectForm'; formId: string }
  | { type: 'createBlank' }
  | { type: 'createFromTemplate'; templateId: string }
  | { type: 'importForm'; form: FormDefinition }
  | { type: 'duplicateForm'; formId: string }
  | { type: 'deleteForm'; formId: string }
  | { type: 'updateFormMeta'; patch: Partial<Pick<FormDefinition, 'title' | 'description'>> }
  | { type: 'addField'; fieldType: FieldType; index?: number; field?: FormField }
  | { type: 'updateField'; fieldId: string; patch: Partial<FormField> }
  | { type: 'removeField'; fieldId: string }
  | { type: 'duplicateField'; fieldId: string }
  | { type: 'moveField'; fieldId: string; toIndex: number }
  | { type: 'undo' }
  | { type: 'redo' }
  | { type: 'replaceWorkspace'; workspace: Workspace }

/** Ações que não alteram o conteúdo e, portanto, não entram no histórico. */
const NON_HISTORY: ReadonlySet<FormsAction['type']> = new Set(['selectForm', 'undo', 'redo', 'replaceWorkspace'])

export function createHistory(workspace: Workspace): HistoryState {
  return { past: [], present: workspace, future: [] }
}

export function getActiveForm(workspace: Workspace): FormDefinition | undefined {
  return workspace.forms.find((f) => f.id === workspace.activeFormId) ?? workspace.forms[0]
}

function touch(form: FormDefinition): FormDefinition {
  return { ...form, updatedAt: new Date().toISOString() }
}

function mapActive(ws: Workspace, fn: (form: FormDefinition) => FormDefinition): Workspace {
  const active = getActiveForm(ws)
  if (!active) return ws
  return { ...ws, forms: ws.forms.map((f) => (f.id === active.id ? touch(fn(f)) : f)) }
}

function cloneField(field: FormField, names: readonly string[]): FormField {
  return {
    ...field,
    id: createId('fld'),
    name: uniqueSlug(field.name, names),
    options: [...field.options],
    validation: { ...field.validation },
    condition: field.condition ? { ...field.condition } : null,
  }
}

function cloneForm(form: FormDefinition, title: string): FormDefinition {
  const iso = new Date().toISOString()
  return {
    ...form,
    id: createId('form'),
    title,
    fields: form.fields.map((f) => ({ ...f, id: createId('fld'), options: [...f.options], validation: { ...f.validation }, condition: f.condition ? { ...f.condition } : null })),
    createdAt: iso,
    updatedAt: iso,
  }
}

export function moveItem<T>(list: readonly T[], from: number, to: number): T[] {
  if (from < 0 || from >= list.length) return [...list]
  const target = Math.max(0, Math.min(to, list.length - 1))
  const next = [...list]
  const [item] = next.splice(from, 1)
  if (item === undefined) return [...list]
  next.splice(target, 0, item)
  return next
}

export function workspaceReducer(ws: Workspace, action: FormsAction): Workspace {
  switch (action.type) {
    case 'selectForm':
      return ws.forms.some((f) => f.id === action.formId) ? { ...ws, activeFormId: action.formId } : ws

    case 'createBlank': {
      const form = createBlankForm()
      return { forms: [...ws.forms, form], activeFormId: form.id }
    }

    case 'createFromTemplate': {
      const template = TEMPLATES.find((t) => t.id === action.templateId)
      if (!template) return ws
      const form = createFormFromTemplate(template)
      const titles = ws.forms.map((f) => f.title)
      if (titles.includes(form.title)) {
        let i = 2
        while (titles.includes(`${form.title} (${i})`)) i += 1
        form.title = `${form.title} (${i})`
      }
      return { forms: [...ws.forms, form], activeFormId: form.id }
    }

    case 'importForm':
      return { forms: [...ws.forms, action.form], activeFormId: action.form.id }

    case 'duplicateForm': {
      const source = ws.forms.find((f) => f.id === action.formId)
      if (!source) return ws
      const copy = cloneForm(source, `${source.title} (cópia)`)
      const index = ws.forms.findIndex((f) => f.id === source.id)
      const forms = [...ws.forms]
      forms.splice(index + 1, 0, copy)
      return { forms, activeFormId: copy.id }
    }

    case 'deleteForm': {
      if (ws.forms.length <= 1) return ws
      const index = ws.forms.findIndex((f) => f.id === action.formId)
      if (index < 0) return ws
      const forms = ws.forms.filter((f) => f.id !== action.formId)
      const activeFormId = ws.activeFormId === action.formId ? (forms[Math.max(0, index - 1)]?.id ?? forms[0]?.id ?? '') : ws.activeFormId
      return { forms, activeFormId }
    }

    case 'updateFormMeta':
      return mapActive(ws, (form) => ({ ...form, ...action.patch }))

    case 'addField':
      return mapActive(ws, (form) => {
        const field = action.field ?? createField(action.fieldType, form.fields.map((f) => f.name))
        const fields = [...form.fields]
        const index = action.index === undefined ? fields.length : Math.max(0, Math.min(action.index, fields.length))
        fields.splice(index, 0, field)
        return { ...form, fields }
      })

    case 'updateField':
      return mapActive(ws, (form) => {
        const current = form.fields.find((f) => f.id === action.fieldId)
        if (!current) return form
        const patch = { ...action.patch }
        let renamedFrom: string | null = null
        if (patch.name !== undefined) {
          const others = form.fields.filter((f) => f.id !== current.id).map((f) => f.name)
          const next = slugify(patch.name)
          patch.name = others.includes(next) ? uniqueSlug(next, others) : next
          if (patch.name !== current.name) renamedFrom = current.name
        }
        const fields = form.fields.map((f) => {
          if (f.id === current.id) return { ...f, ...patch }
          if (renamedFrom && f.condition?.field === renamedFrom) return { ...f, condition: { ...f.condition, field: patch.name as string } }
          return f
        })
        return { ...form, fields }
      })

    case 'removeField':
      return mapActive(ws, (form) => {
        const removed = form.fields.find((f) => f.id === action.fieldId)
        if (!removed) return form
        return {
          ...form,
          fields: form.fields
            .filter((f) => f.id !== action.fieldId)
            .map((f) => (f.condition?.field === removed.name ? { ...f, condition: null } : f)),
        }
      })

    case 'duplicateField':
      return mapActive(ws, (form) => {
        const index = form.fields.findIndex((f) => f.id === action.fieldId)
        const source = form.fields[index]
        if (!source) return form
        const copy = cloneField(source, form.fields.map((f) => f.name))
        const fields = [...form.fields]
        fields.splice(index + 1, 0, copy)
        return { ...form, fields }
      })

    case 'moveField':
      return mapActive(ws, (form) => {
        const from = form.fields.findIndex((f) => f.id === action.fieldId)
        if (from < 0) return form
        return { ...form, fields: moveItem(form.fields, from, action.toIndex) }
      })

    case 'replaceWorkspace':
      return action.workspace

    default:
      return ws
  }
}

export function historyReducer(state: HistoryState, action: FormsAction): HistoryState {
  if (action.type === 'undo') {
    const previous = state.past[state.past.length - 1]
    if (!previous) return state
    return { past: state.past.slice(0, -1), present: previous, future: [state.present, ...state.future] }
  }
  if (action.type === 'redo') {
    const [next, ...rest] = state.future
    if (!next) return state
    return { past: [...state.past, state.present], present: next, future: rest }
  }
  const present = workspaceReducer(state.present, action)
  if (present === state.present) return state
  if (NON_HISTORY.has(action.type)) return { ...state, present }
  return { past: [...state.past, state.present].slice(-HISTORY_LIMIT), present, future: [] }
}
