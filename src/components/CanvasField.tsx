import { useState, type DragEvent } from 'react'
import { ArrowDown, ArrowUp, Asterisk, Columns2, Copy, GitBranch, GripVertical, Square, Trash2 } from 'lucide-react'
import { getFieldMeta, operatorLabel } from '../data/fieldTypes'
import type { FormField } from '../types'
import { fieldTone, FieldIcon } from './fieldIcons'
import { DND_FIELD } from './Palette'

interface CanvasFieldProps {
  field: FormField
  index: number
  total: number
  selected: boolean
  columns: 1 | 2
  controllerLabel?: string
  onSelect: () => void
  onMove: (toIndex: number) => void
  onDuplicate: () => void
  onDelete: () => void
  onDropField: (draggedId: string, targetIndex: number) => void
  onDropNew: (type: string, targetIndex: number) => void
}

function FieldPreview({ field }: { field: FormField }) {
  const base = 'pointer-events-none w-full rounded-lg border border-line bg-raised px-3 py-2 text-sm text-muted/80'
  switch (field.type) {
    case 'textarea':
      return <div className={`${base} h-16`}>{field.placeholder || 'Texto longo...'}</div>
    case 'select':
      return <div className={`${base} flex justify-between`}>{field.placeholder || 'Selecione uma opção'}<span aria-hidden="true">▾</span></div>
    case 'radio':
    case 'checkbox':
      return (
        <div className="flex flex-wrap gap-x-4 gap-y-1.5">
          {field.options.map((opt) => (
            <span key={opt} className="flex items-center gap-1.5 text-sm text-muted">
              <span className={`h-3.5 w-3.5 border border-line bg-raised ${field.type === 'radio' ? 'rounded-full' : 'rounded'}`} />
              {opt}
            </span>
          ))}
        </div>
      )
    case 'rating':
      return (
        <div className="flex gap-1 text-amber-400" aria-label="Avaliação de 1 a 5 estrelas">
          {[1, 2, 3, 4, 5].map((n) => (
            <span key={n} className="text-xl leading-none">★</span>
          ))}
        </div>
      )
    case 'nps':
      return (
        <div className="flex flex-wrap gap-1">
          {Array.from({ length: 11 }, (_, n) => (
            <span
              key={n}
              className={`flex h-7 w-7 items-center justify-center rounded-md border text-xs font-semibold ${
                n <= 6
                  ? 'border-rose-200 bg-rose-50 text-rose-600 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300'
                  : n <= 8
                    ? 'border-amber-200 bg-amber-50 text-amber-600 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300'
                    : 'border-emerald-200 bg-emerald-50 text-emerald-600 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300'
              }`}
            >
              {n}
            </span>
          ))}
        </div>
      )
    case 'number':
      return (
        <div className={`${base} flex items-center gap-2`}>
          {field.format === 'currency' && <span className="font-semibold">R$</span>}
          {field.placeholder || '0'}
        </div>
      )
    case 'date':
      return <div className={`${base} flex justify-between`}>dd/mm/aaaa<span aria-hidden="true">📅</span></div>
    default:
      return <div className={base}>{field.placeholder || getFieldMeta(field.type).label}</div>
  }
}

export function CanvasField(props: CanvasFieldProps) {
  const { field, index, total, selected, columns, controllerLabel, onSelect, onMove, onDuplicate, onDelete } = props
  const [dragging, setDragging] = useState(false)
  const [over, setOver] = useState(false)
  const meta = getFieldMeta(field.type)
  const span = columns === 2 && field.width === 'half' ? 'md:col-span-1' : 'md:col-span-2'

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    e.stopPropagation()
    setOver(false)
    const dragged = e.dataTransfer.getData(DND_FIELD)
    const paletteType = e.dataTransfer.getData('application/x-formaflow-palette')
    const rect = e.currentTarget.getBoundingClientRect()
    const after = e.clientY > rect.top + rect.height / 2
    const target = after ? index + 1 : index
    if (dragged) {
      props.onDropField(dragged, target)
    } else if (paletteType) {
      props.onDropNew(paletteType, target)
    }
  }

  return (
    <div
      className={`col-span-2 ${span}`}
      onDragOver={(e) => {
        e.preventDefault()
        setOver(true)
      }}
      onDragLeave={() => setOver(false)}
      onDrop={handleDrop}
    >
      <div
        role="group"
        aria-label={`Campo ${index + 1}: ${field.label}`}
        data-testid={`canvas-field-${field.name}`}
        draggable
        onDragStart={(e) => {
          e.dataTransfer.setData(DND_FIELD, field.id)
          e.dataTransfer.effectAllowed = 'move'
          setDragging(true)
        }}
        onDragEnd={() => setDragging(false)}
        onClick={onSelect}
        className={`card-field cursor-pointer ${selected ? 'border-brand-500 ring-2 ring-brand-500/25' : 'hover:border-brand-300'} ${
          dragging ? 'opacity-40' : ''
        } ${over ? 'border-dashed border-brand-500' : ''}`}
      >
        {selected && <span className="absolute inset-y-3 left-0 w-1 rounded-r bg-brand-500" aria-hidden="true" />}
        <div className="mb-2.5 flex items-start gap-2">
          <span className="mt-0.5 cursor-grab text-muted/60" title="Arraste para reordenar" aria-hidden="true">
            <GripVertical size={16} />
          </span>
          <span className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md ${fieldTone(field.type)}`}>
            <FieldIcon type={field.type} size={13} />
          </span>
          <div className="min-w-0 flex-1">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation()
                onSelect()
              }}
              aria-pressed={selected}
              className="block max-w-full truncate text-left text-sm font-semibold"
            >
              {field.label}
              {field.required && (
                <span className="ml-0.5 text-rose-500" aria-label="obrigatório">
                  *
                </span>
              )}
            </button>
            <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-muted">
              <span>{meta.label}</span>
              <span aria-hidden="true">·</span>
              <code className="rounded bg-raised px-1 font-mono">{field.name}</code>
              {field.width === 'half' && (
                <span className="chip bg-slate-100 text-slate-600 dark:bg-slate-500/15 dark:text-slate-300">
                  <Columns2 size={11} aria-hidden="true" /> ½
                </span>
              )}
              {field.width === 'full' && columns === 2 && (
                <span className="chip bg-slate-100 text-slate-500 dark:bg-slate-500/15 dark:text-slate-400">
                  <Square size={10} aria-hidden="true" /> inteira
                </span>
              )}
              {field.condition && (
                <span
                  className="chip bg-violet-100 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300"
                  title={`Mostrar quando ${controllerLabel ?? field.condition.field} ${operatorLabel(field.condition.operator)} ${field.condition.value}`}
                >
                  <GitBranch size={11} aria-hidden="true" /> Condicional
                </span>
              )}
              {field.required && (
                <span className="chip bg-rose-50 text-rose-600 dark:bg-rose-500/10 dark:text-rose-300">
                  <Asterisk size={10} aria-hidden="true" /> obrigatório
                </span>
              )}
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-0.5" onClick={(e) => e.stopPropagation()}>
            <button type="button" className="icon-btn h-7 w-7" onClick={() => onMove(index - 1)} disabled={index === 0} aria-label={`Mover ${field.label} para cima`} title="Mover para cima">
              <ArrowUp size={15} />
            </button>
            <button type="button" className="icon-btn h-7 w-7" onClick={() => onMove(index + 1)} disabled={index === total - 1} aria-label={`Mover ${field.label} para baixo`} title="Mover para baixo">
              <ArrowDown size={15} />
            </button>
            <button type="button" className="icon-btn h-7 w-7" onClick={onDuplicate} aria-label={`Duplicar ${field.label}`} title="Duplicar">
              <Copy size={15} />
            </button>
            <button type="button" className="icon-btn h-7 w-7 hover:text-rose-600" onClick={onDelete} aria-label={`Excluir ${field.label}`} title="Excluir">
              <Trash2 size={15} />
            </button>
          </div>
        </div>
        <div className="pl-6">
          <FieldPreview field={field} />
          {field.helperText && <p className="mt-1.5 text-xs text-muted">{field.helperText}</p>}
          {field.condition && (
            <p className="mt-1.5 flex items-center gap-1 text-xs text-violet-600 dark:text-violet-300">
              <GitBranch size={12} aria-hidden="true" />
              Mostrar quando <strong className="font-semibold">{controllerLabel ?? field.condition.field}</strong> {operatorLabel(field.condition.operator)}{' '}
              <strong className="font-semibold">“{field.condition.value}”</strong>
            </p>
          )}
        </div>
      </div>
    </div>
  )
}
