import { useEffect, useState } from 'react'
import { createField } from '../data/fieldTypes'
import { useStudio } from '../store/useStudio'
import type { FieldType } from '../types'
import { Canvas } from './Canvas'
import { Inspector } from './Inspector'
import { Palette } from './Palette'

type MobilePane = 'palette' | 'canvas' | 'inspector'

export function EditorView() {
  const { activeForm, dispatch, selectedFieldId, setSelectedFieldId, notify } = useStudio()
  const [columns, setColumns] = useState<1 | 2>(2)
  const [pane, setPane] = useState<MobilePane>('canvas')

  const selected = activeForm.fields.find((f) => f.id === selectedFieldId) ?? null

  useEffect(() => {
    if (selectedFieldId && !activeForm.fields.some((f) => f.id === selectedFieldId)) setSelectedFieldId(null)
  }, [activeForm.fields, selectedFieldId, setSelectedFieldId])

  const addField = (type: FieldType, index?: number) => {
    const field = createField(type, activeForm.fields.map((f) => f.name))
    dispatch({ type: 'addField', fieldType: type, index, field })
    setSelectedFieldId(field.id)
  }

  const deleteField = (id: string) => {
    dispatch({ type: 'removeField', fieldId: id })
    if (selectedFieldId === id) setSelectedFieldId(null)
    notify('Campo excluído. Use Ctrl+Z para desfazer.', 'info')
  }

  return (
    <div>
      <div className="mb-3 flex gap-1 rounded-xl border border-line bg-raised p-1 lg:hidden" role="tablist" aria-label="Painéis do editor">
        {(
          [
            ['palette', 'Campos'],
            ['canvas', 'Formulário'],
            ['inspector', 'Propriedades'],
          ] as [MobilePane, string][]
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={pane === id}
            onClick={() => setPane(id)}
            className={`flex-1 rounded-lg px-2 py-1.5 text-sm font-medium ${pane === id ? 'bg-surface shadow-sm' : 'text-muted'}`}
          >
            {label}
          </button>
        ))}
      </div>
      <div className="grid grid-cols-1 gap-4 lg:h-[calc(100vh-150px)] lg:min-h-[620px] lg:grid-cols-[230px_minmax(0,1fr)_310px] xl:grid-cols-[250px_minmax(0,1fr)_330px]">
        <div className={`${pane === 'palette' ? '' : 'hidden'} min-h-0 lg:block lg:overflow-y-auto [&>aside]:h-full`}>
          <Palette onAdd={(type) => addField(type)} />
        </div>
        <div className={`${pane === 'canvas' ? '' : 'hidden'} min-h-0 lg:block [&>section]:h-full`}>
          <Canvas
            form={activeForm}
            selectedFieldId={selectedFieldId}
            columns={columns}
            onColumnsChange={setColumns}
            onSelect={(id) => {
              setSelectedFieldId(id)
            }}
            onAdd={addField}
            onMove={(fieldId, toIndex) => dispatch({ type: 'moveField', fieldId, toIndex })}
            onDuplicate={(fieldId) => dispatch({ type: 'duplicateField', fieldId })}
            onDelete={deleteField}
            onMetaChange={(patch) => dispatch({ type: 'updateFormMeta', patch })}
          />
        </div>
        <div className={`${pane === 'inspector' ? '' : 'hidden'} min-h-0 lg:block [&>aside]:h-full`}>
          <Inspector
            field={selected}
            fields={activeForm.fields}
            onChange={(patch) => selected && dispatch({ type: 'updateField', fieldId: selected.id, patch })}
            onDelete={() => selected && deleteField(selected.id)}
            onDuplicate={() => selected && dispatch({ type: 'duplicateField', fieldId: selected.id })}
          />
        </div>
      </div>
    </div>
  )
}

