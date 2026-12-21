import { useState, type DragEvent } from 'react'
import { Columns2, LayoutGrid, MousePointerClick, Rows3 } from 'lucide-react'
import { FIELD_TYPES } from '../data/fieldTypes'
import type { FieldType, FormDefinition } from '../types'
import { CanvasField } from './CanvasField'
import { DND_FIELD, DND_PALETTE } from './Palette'

interface CanvasProps {
  form: FormDefinition
  selectedFieldId: string | null
  columns: 1 | 2
  onColumnsChange: (columns: 1 | 2) => void
  onSelect: (id: string | null) => void
  onAdd: (type: FieldType, index?: number) => void
  onMove: (fieldId: string, toIndex: number) => void
  onDuplicate: (fieldId: string) => void
  onDelete: (fieldId: string) => void
  onMetaChange: (patch: Partial<Pick<FormDefinition, 'title' | 'description'>>) => void
}

function isFieldType(value: string): value is FieldType {
  return FIELD_TYPES.some((m) => m.type === value)
}

export function Canvas(props: CanvasProps) {
  const { form, selectedFieldId, columns } = props
  const [dropEnd, setDropEnd] = useState(false)

  const handleDropAt = (draggedId: string, targetIndex: number) => {
    const from = form.fields.findIndex((f) => f.id === draggedId)
    if (from < 0) return
    const to = from < targetIndex ? targetIndex - 1 : targetIndex
    if (to !== from) props.onMove(draggedId, to)
  }

  const handleEndDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    setDropEnd(false)
    const dragged = e.dataTransfer.getData(DND_FIELD)
    const paletteType = e.dataTransfer.getData(DND_PALETTE)
    if (dragged) handleDropAt(dragged, form.fields.length)
    else if (isFieldType(paletteType)) props.onAdd(paletteType)
  }

  const labels = new Map(form.fields.map((f) => [f.name, f.label]))

  return (
    <section className="panel flex min-h-[60vh] flex-col overflow-hidden" aria-labelledby="canvas-title">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-3">
        <div>
          <h2 id="canvas-title" className="text-sm font-semibold">
            Formulário
          </h2>
          <p className="text-xs text-muted">
            {form.fields.length} {form.fields.length === 1 ? 'campo' : 'campos'} · {form.fields.filter((f) => f.condition).length} condicionais
          </p>
        </div>
        <div className="flex items-center rounded-lg border border-line bg-raised p-0.5" role="group" aria-label="Layout do formulário">
          <button
            type="button"
            onClick={() => props.onColumnsChange(1)}
            aria-pressed={columns === 1}
            className={`flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium transition ${columns === 1 ? 'bg-surface text-ink shadow-sm' : 'text-muted hover:text-ink'}`}
          >
            <Rows3 size={14} aria-hidden="true" /> 1 coluna
          </button>
          <button
            type="button"
            onClick={() => props.onColumnsChange(2)}
            aria-pressed={columns === 2}
            className={`flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium transition ${columns === 2 ? 'bg-surface text-ink shadow-sm' : 'text-muted hover:text-ink'}`}
          >
            <Columns2 size={14} aria-hidden="true" /> 2 colunas
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto bg-canvas/60 p-4 sm:p-6">
        <div className="mx-auto max-w-3xl">
          <div className="mb-4 rounded-2xl border border-line bg-surface p-5 shadow-soft">
            <div className="mb-3 h-1.5 w-16 rounded-full bg-gradient-to-r from-indigo-500 to-fuchsia-500" aria-hidden="true" />
            <label className="sr-only" htmlFor="form-title">
              Título do formulário
            </label>
            <input
              id="form-title"
              className="w-full rounded-md bg-transparent text-xl font-bold tracking-tight outline-none focus:ring-2 focus:ring-brand-500/30"
              value={form.title}
              onChange={(e) => props.onMetaChange({ title: e.target.value })}
            />
            <label className="sr-only" htmlFor="form-description">
              Descrição do formulário
            </label>
            <textarea
              id="form-description"
              rows={2}
              className="mt-1 w-full resize-none rounded-md bg-transparent text-sm text-muted outline-none focus:ring-2 focus:ring-brand-500/30"
              value={form.description}
              onChange={(e) => props.onMetaChange({ description: e.target.value })}
            />
          </div>

          {form.fields.length === 0 ? (
            <div
              onDragOver={(e) => {
                e.preventDefault()
                setDropEnd(true)
              }}
              onDragLeave={() => setDropEnd(false)}
              onDrop={handleEndDrop}
              className={`flex flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-16 text-center transition ${
                dropEnd ? 'border-brand-500 bg-brand-50/60 dark:bg-brand-500/10' : 'border-line bg-surface/60'
              }`}
            >
              <LayoutGrid className="mb-3 text-brand-500" size={32} aria-hidden="true" />
              <p className="font-semibold">Seu formulário está vazio</p>
              <p className="mt-1 max-w-sm text-sm text-muted">Arraste campos da paleta para cá ou clique em um tipo de campo para começar.</p>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-3" data-testid="canvas-grid">
                {form.fields.map((field, index) => (
                  <CanvasField
                    key={field.id}
                    field={field}
                    index={index}
                    total={form.fields.length}
                    selected={field.id === selectedFieldId}
                    columns={columns}
                    controllerLabel={field.condition ? labels.get(field.condition.field) : undefined}
                    onSelect={() => props.onSelect(field.id)}
                    onMove={(to) => props.onMove(field.id, to)}
                    onDuplicate={() => props.onDuplicate(field.id)}
                    onDelete={() => props.onDelete(field.id)}
                    onDropField={handleDropAt}
                    onDropNew={(type, target) => {
                      if (isFieldType(type)) props.onAdd(type, target)
                    }}
                  />
                ))}
              </div>
              <div
                onDragOver={(e) => {
                  e.preventDefault()
                  setDropEnd(true)
                }}
                onDragLeave={() => setDropEnd(false)}
                onDrop={handleEndDrop}
                className={`mt-3 flex items-center justify-center gap-2 rounded-xl border-2 border-dashed px-4 py-5 text-sm transition ${
                  dropEnd ? 'border-brand-500 bg-brand-50/60 text-brand-700 dark:bg-brand-500/10' : 'border-line text-muted'
                }`}
              >
                <MousePointerClick size={16} aria-hidden="true" />
                Solte um campo aqui para adicionar ao final
              </div>
            </>
          )}
        </div>
      </div>
    </section>
  )
}
