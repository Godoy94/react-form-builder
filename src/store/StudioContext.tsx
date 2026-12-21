import { createContext, useCallback, useEffect, useMemo, useReducer, useState, type Dispatch, type ReactNode } from 'react'
import type { FormDefinition, FormResponse, Theme } from '../types'
import { loadActiveFormId, loadForms, loadResponses, loadTheme, saveActiveFormId, saveForms, saveResponses, saveTheme } from '../services/storage'
import { createHistory, getActiveForm, historyReducer, type FormsAction, type HistoryState } from './formsReducer'

export interface Toast {
  id: number
  message: string
  tone: 'success' | 'error' | 'info'
}

export interface StudioContextValue {
  history: HistoryState
  dispatch: Dispatch<FormsAction>
  forms: FormDefinition[]
  activeForm: FormDefinition
  canUndo: boolean
  canRedo: boolean
  responses: FormResponse[]
  addResponse: (response: FormResponse) => void
  deleteResponse: (id: string) => void
  theme: Theme
  toggleTheme: () => void
  selectedFieldId: string | null
  setSelectedFieldId: (id: string | null) => void
  toasts: Toast[]
  notify: (message: string, tone?: Toast['tone']) => void
  dismissToast: (id: number) => void
}

export const StudioContext = createContext<StudioContextValue | null>(null)

function initHistory(): HistoryState {
  const forms = loadForms()
  return createHistory({ forms, activeFormId: loadActiveFormId(forms) })
}

export function StudioProvider({ children }: { children: ReactNode }) {
  const [history, dispatch] = useReducer(historyReducer, undefined, initHistory)
  const [responses, setResponses] = useState<FormResponse[]>(() => loadResponses())
  const [theme, setTheme] = useState<Theme>(() => loadTheme())
  const [selectedFieldId, setSelectedFieldId] = useState<string | null>(null)
  const [toasts, setToasts] = useState<Toast[]>([])

  const { forms, activeFormId } = history.present
  const activeForm = getActiveForm(history.present) ?? forms[0]

  useEffect(() => saveForms(forms), [forms])
  useEffect(() => saveActiveFormId(activeFormId), [activeFormId])
  useEffect(() => saveResponses(responses), [responses])
  useEffect(() => {
    saveTheme(theme)
    document.documentElement.classList.toggle('dark', theme === 'dark')
  }, [theme])

  const dismissToast = useCallback((id: number) => setToasts((list) => list.filter((t) => t.id !== id)), [])

  const notify = useCallback(
    (message: string, tone: Toast['tone'] = 'success') => {
      const id = Date.now() + Math.random()
      setToasts((list) => [...list.slice(-2), { id, message, tone }])
      window.setTimeout(() => dismissToast(id), 3200)
    },
    [dismissToast],
  )

  const addResponse = useCallback((response: FormResponse) => setResponses((list) => [response, ...list]), [])
  const deleteResponse = useCallback((id: string) => setResponses((list) => list.filter((r) => r.id !== id)), [])
  const toggleTheme = useCallback(() => setTheme((t) => (t === 'dark' ? 'light' : 'dark')), [])

  const value = useMemo<StudioContextValue | null>(() => {
    if (!activeForm) return null
    return {
      history,
      dispatch,
      forms,
      activeForm,
      canUndo: history.past.length > 0,
      canRedo: history.future.length > 0,
      responses,
      addResponse,
      deleteResponse,
      theme,
      toggleTheme,
      selectedFieldId,
      setSelectedFieldId,
      toasts,
      notify,
      dismissToast,
    }
  }, [history, forms, activeForm, responses, addResponse, deleteResponse, theme, toggleTheme, selectedFieldId, toasts, notify, dismissToast])

  if (!value) return null
  return <StudioContext.Provider value={value}>{children}</StudioContext.Provider>
}

