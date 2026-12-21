import { useEffect, useRef, useState } from 'react'
import {
  BarChart3,
  ChevronDown,
  Code2,
  Copy,
  Eye,
  FilePlus2,
  LayoutTemplate,
  Moon,
  PenTool,
  Redo2,
  Sun,
  Trash2,
  Undo2,
  Workflow,
} from 'lucide-react'
import { TEMPLATES } from '../data/templates'
import { useStudio } from '../store/useStudio'
import type { AppView } from '../types'

const VIEWS: { id: AppView; label: string; icon: typeof Eye }[] = [
  { id: 'editor', label: 'Editor', icon: PenTool },
  { id: 'preview', label: 'Pré-visualização', icon: Eye },
  { id: 'responses', label: 'Respostas', icon: BarChart3 },
  { id: 'export', label: 'Exportar', icon: Code2 },
]

interface HeaderProps {
  view: AppView
  onViewChange: (view: AppView) => void
  responseCount: number
}

export function Header({ view, onViewChange, responseCount }: HeaderProps) {
  const { forms, activeForm, dispatch, canUndo, canRedo, theme, toggleTheme, notify, setSelectedFieldId } = useStudio()
  const [menuOpen, setMenuOpen] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)

  const closeMenu = () => {
    setMenuOpen(false)
    setConfirmDelete(false)
  }

  useEffect(() => {
    if (!menuOpen) return
    const onDown = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) closeMenu()
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeMenu()
    }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [menuOpen])


  const selectForm = (id: string) => {
    dispatch({ type: 'selectForm', formId: id })
    setSelectedFieldId(null)
    closeMenu()
  }

  return (
    <header className="sticky top-0 z-30 border-b border-line bg-surface/90 backdrop-blur">
      <div className="mx-auto flex max-w-[1600px] flex-wrap items-center gap-2 px-3 py-2.5 sm:px-5">
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-fuchsia-500 text-white shadow-lift">
            <Workflow size={19} aria-hidden="true" />
          </span>
          <div className="leading-tight">
            <p className="text-[15px] font-bold tracking-tight">FormaFlow</p>
            <p className="hidden text-[11px] text-muted sm:block">Construtor Visual de Formulários</p>
          </div>
        </div>

        <div className="relative ml-1 sm:ml-3" ref={menuRef}>
          <button
            type="button"
            className="btn-secondary max-w-[260px]"
            aria-haspopup="menu"
            aria-expanded={menuOpen}
            onClick={() => (menuOpen ? closeMenu() : setMenuOpen(true))}
          >
            <LayoutTemplate size={15} className="shrink-0 text-brand-600" aria-hidden="true" />
            <span className="truncate">{activeForm.title}</span>
            <ChevronDown size={14} className="shrink-0 text-muted" aria-hidden="true" />
          </button>
          {menuOpen && (
            <div role="menu" aria-label="Formulários" className="absolute left-0 top-full z-40 mt-2 w-[320px] rounded-xl border border-line bg-surface p-2 shadow-soft">
              <p className="px-2 pb-1 pt-1 text-[11px] font-semibold uppercase tracking-wide text-muted">Meus formulários</p>
              <ul className="max-h-56 overflow-y-auto">
                {forms.map((f) => (
                  <li key={f.id}>
                    <button
                      type="button"
                      role="menuitemradio"
                      aria-checked={f.id === activeForm.id}
                      onClick={() => selectForm(f.id)}
                      className={`flex w-full items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-left text-sm transition hover:bg-raised ${
                        f.id === activeForm.id ? 'bg-brand-50 font-semibold text-brand-800 dark:bg-brand-500/15 dark:text-brand-200' : ''
                      }`}
                    >
                      <span className="truncate">{f.title}</span>
                      <span className="shrink-0 text-[11px] text-muted">{f.fields.length} campos</span>
                    </button>
                  </li>
                ))}
              </ul>
              <div className="my-2 border-t border-line" />
              <p className="px-2 pb-1 text-[11px] font-semibold uppercase tracking-wide text-muted">Criar a partir de modelo</p>
              {TEMPLATES.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    dispatch({ type: 'createFromTemplate', templateId: t.id })
                    setSelectedFieldId(null)
                    closeMenu()
                    notify(`Modelo "${t.title}" carregado.`)
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-sm hover:bg-raised"
                >
                  <LayoutTemplate size={14} className="text-muted" aria-hidden="true" />
                  <span className="truncate">{t.title}</span>
                </button>
              ))}
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  dispatch({ type: 'createBlank' })
                  setSelectedFieldId(null)
                  closeMenu()
                  onViewChange('editor')
                  notify('Novo formulário em branco criado.')
                }}
                className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-sm hover:bg-raised"
              >
                <FilePlus2 size={14} className="text-muted" aria-hidden="true" /> Formulário em branco
              </button>
              <div className="my-2 border-t border-line" />
              <div className="flex gap-1">
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    dispatch({ type: 'duplicateForm', formId: activeForm.id })
                    setSelectedFieldId(null)
                    closeMenu()
                    notify('Formulário duplicado.')
                  }}
                  className="btn-ghost flex-1"
                >
                  <Copy size={14} aria-hidden="true" /> Duplicar
                </button>
                {confirmDelete ? (
                  <button
                    type="button"
                    role="menuitem"
                    disabled={forms.length <= 1}
                    onClick={() => {
                      dispatch({ type: 'deleteForm', formId: activeForm.id })
                      setSelectedFieldId(null)
                      setConfirmDelete(false)
                      closeMenu()
                      notify('Formulário excluído. Use Ctrl+Z para desfazer.', 'info')
                    }}
                    className="btn-danger flex-1 bg-rose-50 dark:bg-rose-500/10"
                  >
                    Confirmar exclusão
                  </button>
                ) : (
                  <button type="button" role="menuitem" disabled={forms.length <= 1} onClick={() => setConfirmDelete(true)} className="btn-danger flex-1">
                    <Trash2 size={14} aria-hidden="true" /> Excluir
                  </button>
                )}
              </div>
            </div>
          )}
        </div>

        <nav className="order-last mt-1 flex w-full items-center gap-1 overflow-x-auto rounded-xl border border-line bg-raised p-1 md:order-none md:mt-0 md:w-auto" aria-label="Seções">
          {VIEWS.map((v) => {
            const Icon = v.icon
            const active = v.id === view
            return (
              <button
                key={v.id}
                type="button"
                onClick={() => onViewChange(v.id)}
                aria-current={active ? 'page' : undefined}
                className={`flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1.5 text-sm font-medium transition md:flex-none ${
                  active ? 'bg-surface text-brand-700 shadow-sm' : 'text-muted hover:text-ink'
                }`}
              >
                <Icon size={15} aria-hidden="true" />
                {v.label}
                {v.id === 'responses' && responseCount > 0 && (
                  <span className="rounded-full bg-brand-100 px-1.5 text-[11px] font-semibold text-brand-800 dark:bg-brand-500/20 dark:text-brand-200">{responseCount}</span>
                )}
              </button>
            )
          })}
        </nav>

        <div className="ml-auto flex items-center gap-0.5">
          <button type="button" className="icon-btn" onClick={() => dispatch({ type: 'undo' })} disabled={!canUndo} aria-label="Desfazer (Ctrl+Z)" title="Desfazer (Ctrl+Z)">
            <Undo2 size={17} />
          </button>
          <button type="button" className="icon-btn" onClick={() => dispatch({ type: 'redo' })} disabled={!canRedo} aria-label="Refazer (Ctrl+Y)" title="Refazer (Ctrl+Y)">
            <Redo2 size={17} />
          </button>
          <span className="mx-1 h-5 w-px bg-line" aria-hidden="true" />
          <button
            type="button"
            className="icon-btn"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Ativar tema claro' : 'Ativar tema escuro'}
            title={theme === 'dark' ? 'Tema claro' : 'Tema escuro'}
          >
            {theme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}
          </button>
        </div>
      </div>
    </header>
  )
}
