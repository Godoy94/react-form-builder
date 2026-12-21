import { GripVertical, Plus } from 'lucide-react'
import { FIELD_TYPES } from '../data/fieldTypes'
import type { FieldType } from '../types'
import { fieldTone, FieldIcon } from './fieldIcons'

export const DND_PALETTE = 'application/x-formaflow-palette'
export const DND_FIELD = 'application/x-formaflow-field'

interface PaletteProps {
  onAdd: (type: FieldType) => void
}

export function Palette({ onAdd }: PaletteProps) {
  return (
    <aside className="panel flex flex-col overflow-hidden" aria-labelledby="palette-title">
      <div className="border-b border-line px-4 py-3">
        <h2 id="palette-title" className="text-sm font-semibold">
          Campos
        </h2>
        <p className="text-xs text-muted">Clique ou arraste para o formulário</p>
      </div>
      <ul className="grid grid-cols-2 gap-2 overflow-y-auto p-3 lg:grid-cols-1" aria-label="Tipos de campo disponíveis">
        {FIELD_TYPES.map((meta) => (
          <li key={meta.type}>
            <button
              type="button"
              draggable
              onDragStart={(e) => {
                e.dataTransfer.setData(DND_PALETTE, meta.type)
                e.dataTransfer.setData('text/plain', meta.type)
                e.dataTransfer.effectAllowed = 'copy'
              }}
              onClick={() => onAdd(meta.type)}
              aria-label={`Adicionar campo: ${meta.label}`}
              className="group flex w-full cursor-grab items-center gap-2.5 rounded-xl border border-line bg-raised px-2.5 py-2 text-left transition hover:border-brand-400 hover:bg-brand-50/60 hover:shadow-soft active:cursor-grabbing dark:hover:bg-brand-500/10"
            >
              <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${fieldTone(meta.type)}`}>
                <FieldIcon type={meta.type} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[13px] font-medium">{meta.label}</span>
                <span className="hidden truncate text-[11px] text-muted xl:block">{meta.description}</span>
              </span>
              <Plus size={14} className="hidden text-muted opacity-0 transition group-hover:opacity-100 xl:block" aria-hidden="true" />
              <GripVertical size={14} className="text-muted/50 xl:hidden" aria-hidden="true" />
            </button>
          </li>
        ))}
      </ul>
    </aside>
  )
}
