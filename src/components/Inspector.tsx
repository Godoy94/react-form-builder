import { ArrowDown, ArrowUp, GitBranch, Plus, Settings2, Trash2, X } from 'lucide-react'
import { OPERATORS, getFieldMeta } from '../data/fieldTypes'
import type { Condition, ConditionOperator, FieldWidth, FormField } from '../types'
import { slugify } from '../utils/slug'
import { fieldTone, FieldIcon } from './fieldIcons'

interface InspectorProps {
  field: FormField | null
  fields: FormField[]
  onChange: (patch: Partial<FormField>) => void
  onDelete: () => void
  onDuplicate: () => void
}

function Toggle({ checked, onChange, label, id }: { checked: boolean; onChange: (v: boolean) => void; label: string; id: string }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative h-6 w-11 rounded-full transition ${checked ? 'bg-indigo-600 dark:bg-indigo-500' : 'bg-line'}`}
      >
        <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition ${checked ? 'left-[22px]' : 'left-0.5'}`} />
      </button>
    </div>
  )
}

function NumberInput({ id, label, value, onChange }: { id: string; label: string; value: number | undefined; onChange: (v: number | undefined) => void }) {
  return (
    <div>
      <label htmlFor={id} className="label">
        {label}
      </label>
      <input
        id={id}
        type="number"
        className="input"
        value={value ?? ''}
        placeholder="—"
        onChange={(e) => {
          const raw = e.target.value
          onChange(raw === '' ? undefined : Number(raw))
        }}
      />
    </div>
  )
}

const TEXT_TYPES = new Set(['text', 'textarea', 'email'])
const NUMERIC_TYPES = new Set(['number', 'rating', 'nps'])
const OPTION_TYPES = new Set(['select', 'radio', 'checkbox'])

export function Inspector({ field, fields, onChange, onDelete, onDuplicate }: InspectorProps) {
  if (!field) {
    return (
      <aside className="panel flex flex-col overflow-hidden" aria-labelledby="inspector-title">
        <div className="border-b border-line px-4 py-3">
          <h2 id="inspector-title" className="text-sm font-semibold">
            Propriedades
          </h2>
          <p className="text-xs text-muted">Selecione um campo para editar</p>
        </div>
        <div className="flex flex-1 flex-col items-center justify-center px-6 py-12 text-center">
          <Settings2 size={30} className="mb-3 text-muted/60" aria-hidden="true" />
          <p className="text-sm text-muted">Nenhum campo selecionado. Clique em um campo do formulário para configurar rótulo, validações e lógica condicional.</p>
        </div>
      </aside>
    )
  }

  const meta = getFieldMeta(field.type)
  const controllers = fields.filter((f) => f.id !== field.id)
  const controller = field.condition ? fields.find((f) => f.name === field.condition?.field) : undefined
  const controllerOptions = controller && controller.options.length > 0 ? controller.options : null

  const setValidation = (key: keyof FormField['validation'], value: number | undefined) => {
    const validation = { ...field.validation }
    if (value === undefined || Number.isNaN(value)) delete validation[key]
    else validation[key] = value
    onChange({ validation })
  }

  const setOption = (index: number, value: string) => {
    const options = [...field.options]
    options[index] = value
    onChange({ options })
  }

  const moveOption = (index: number, dir: -1 | 1) => {
    const target = index + dir
    if (target < 0 || target >= field.options.length) return
    const options = [...field.options]
    const a = options[index]
    const b = options[target]
    if (a === undefined || b === undefined) return
    options[index] = b
    options[target] = a
    onChange({ options })
  }

  const setCondition = (patch: Partial<Condition>) => {
    if (!field.condition) return
    onChange({ condition: { ...field.condition, ...patch } })
  }

  return (
    <aside className="panel flex flex-col overflow-hidden" aria-labelledby="inspector-title">
      <div className="flex items-center gap-2.5 border-b border-line px-4 py-3">
        <span className={`flex h-8 w-8 items-center justify-center rounded-lg ${fieldTone(field.type)}`}>
          <FieldIcon type={field.type} />
        </span>
        <div className="min-w-0 flex-1">
          <h2 id="inspector-title" className="text-sm font-semibold">
            Propriedades
          </h2>
          <p className="truncate text-xs text-muted">{meta.label}</p>
        </div>
      </div>

      <div className="flex-1 space-y-5 overflow-y-auto p-4">
        <section className="space-y-3" aria-label="Conteúdo do campo">
          <div>
            <label htmlFor="insp-label" className="label">
              Rótulo
            </label>
            <input id="insp-label" className="input" value={field.label} onChange={(e) => onChange({ label: e.target.value })} />
          </div>
          <div>
            <label htmlFor="insp-name" className="label">
              Nome técnico
            </label>
            <input
              id="insp-name"
              className="input font-mono text-[13px]"
              value={field.name}
              spellCheck={false}
              onChange={(e) => onChange({ name: e.target.value })}
              onBlur={(e) => onChange({ name: slugify(e.target.value) })}
              aria-describedby="insp-name-help"
            />
            <p id="insp-name-help" className="mt-1 text-[11px] text-muted">
              Usado como chave nas respostas e no schema.
            </p>
          </div>
          {!OPTION_TYPES.has(field.type) && field.type !== 'rating' && field.type !== 'nps' && (
            <div>
              <label htmlFor="insp-placeholder" className="label">
                Placeholder
              </label>
              <input id="insp-placeholder" className="input" value={field.placeholder} onChange={(e) => onChange({ placeholder: e.target.value })} />
            </div>
          )}
          <div>
            <label htmlFor="insp-helper" className="label">
              Texto de ajuda
            </label>
            <input id="insp-helper" className="input" value={field.helperText} onChange={(e) => onChange({ helperText: e.target.value })} />
          </div>
          <Toggle id="insp-required" label="Obrigatório" checked={field.required} onChange={(required) => onChange({ required })} />
          <div>
            <span className="label" id="insp-width-label">
              Largura
            </span>
            <div className="grid grid-cols-2 gap-1 rounded-lg border border-line bg-raised p-1" role="radiogroup" aria-labelledby="insp-width-label">
              {(['full', 'half'] as FieldWidth[]).map((w) => (
                <button
                  key={w}
                  type="button"
                  role="radio"
                  aria-checked={field.width === w}
                  onClick={() => onChange({ width: w })}
                  className={`rounded-md px-2 py-1.5 text-xs font-medium transition ${field.width === w ? 'bg-surface text-ink shadow-sm' : 'text-muted hover:text-ink'}`}
                >
                  {w === 'full' ? 'Inteira (1/1)' : 'Metade (1/2)'}
                </button>
              ))}
            </div>
          </div>
          {field.type === 'number' && (
            <div>
              <label htmlFor="insp-format" className="label">
                Formato
              </label>
              <select id="insp-format" className="input" value={field.format ?? 'number'} onChange={(e) => onChange({ format: e.target.value === 'currency' ? 'currency' : 'number' })}>
                <option value="number">Número</option>
                <option value="currency">Moeda (R$)</option>
              </select>
            </div>
          )}
        </section>

        {(TEXT_TYPES.has(field.type) || NUMERIC_TYPES.has(field.type)) && (
          <section className="space-y-3 border-t border-line pt-4" aria-label="Validações">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-muted">Validações</h3>
            <div className="grid grid-cols-2 gap-2">
              {TEXT_TYPES.has(field.type) ? (
                <>
                  <NumberInput id="insp-minlen" label="Mín. caracteres" value={field.validation.minLength} onChange={(v) => setValidation('minLength', v)} />
                  <NumberInput id="insp-maxlen" label="Máx. caracteres" value={field.validation.maxLength} onChange={(v) => setValidation('maxLength', v)} />
                </>
              ) : (
                <>
                  <NumberInput id="insp-min" label="Valor mínimo" value={field.validation.min} onChange={(v) => setValidation('min', v)} />
                  <NumberInput id="insp-max" label="Valor máximo" value={field.validation.max} onChange={(v) => setValidation('max', v)} />
                </>
              )}
            </div>
          </section>
        )}

        {OPTION_TYPES.has(field.type) && (
          <section className="space-y-2 border-t border-line pt-4" aria-label="Opções">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-muted">Opções</h3>
            <ul className="space-y-1.5">
              {field.options.map((opt, i) => (
                <li key={i} className="flex items-center gap-1">
                  <input className="input py-1.5" value={opt} aria-label={`Opção ${i + 1}`} onChange={(e) => setOption(i, e.target.value)} />
                  <button type="button" className="icon-btn h-7 w-7" onClick={() => moveOption(i, -1)} disabled={i === 0} aria-label={`Mover opção ${i + 1} para cima`}>
                    <ArrowUp size={14} />
                  </button>
                  <button type="button" className="icon-btn h-7 w-7" onClick={() => moveOption(i, 1)} disabled={i === field.options.length - 1} aria-label={`Mover opção ${i + 1} para baixo`}>
                    <ArrowDown size={14} />
                  </button>
                  <button
                    type="button"
                    className="icon-btn h-7 w-7 hover:text-rose-600"
                    onClick={() => onChange({ options: field.options.filter((_, idx) => idx !== i) })}
                    disabled={field.options.length <= 1}
                    aria-label={`Remover opção ${i + 1}`}
                  >
                    <X size={14} />
                  </button>
                </li>
              ))}
            </ul>
            <button type="button" className="btn-secondary w-full" onClick={() => onChange({ options: [...field.options, `Opção ${field.options.length + 1}`] })}>
              <Plus size={14} aria-hidden="true" /> Adicionar opção
            </button>
          </section>
        )}

        <section className="space-y-3 border-t border-line pt-4" aria-label="Lógica condicional">
          <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted">
            <GitBranch size={13} aria-hidden="true" /> Lógica condicional
          </h3>
          <Toggle
            id="insp-conditional"
            label="Exibir condicionalmente"
            checked={field.condition !== null}
            onChange={(on) =>
              onChange({
                condition: on ? { field: controllers[0]?.name ?? '', operator: 'equals', value: controllers[0]?.options[0] ?? '' } : null,
              })
            }
          />
          {field.condition && (
            <div className="space-y-2 rounded-xl border border-violet-200 bg-violet-50/60 p-3 dark:border-violet-500/30 dark:bg-violet-500/10">
              <p className="text-xs font-medium text-violet-700 dark:text-violet-300">Mostrar este campo quando</p>
              <div>
                <label htmlFor="cond-field" className="sr-only">
                  Campo controlador
                </label>
                <select id="cond-field" className="input" value={field.condition.field} onChange={(e) => setCondition({ field: e.target.value })}>
                  {controllers.length === 0 && <option value="">Nenhum outro campo</option>}
                  {controllers.map((c) => (
                    <option key={c.id} value={c.name}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="cond-operator" className="sr-only">
                  Operador
                </label>
                <select id="cond-operator" className="input" value={field.condition.operator} onChange={(e) => setCondition({ operator: e.target.value as ConditionOperator })}>
                  {OPERATORS.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="cond-value" className="sr-only">
                  Valor de comparação
                </label>
                {controllerOptions ? (
                  <select id="cond-value" className="input" value={field.condition.value} onChange={(e) => setCondition({ value: e.target.value })}>
                    <option value="">Selecione...</option>
                    {controllerOptions.map((o) => (
                      <option key={o} value={o}>
                        {o}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input id="cond-value" className="input" placeholder="Valor" value={field.condition.value} onChange={(e) => setCondition({ value: e.target.value })} />
                )}
              </div>
            </div>
          )}
        </section>
      </div>

      <div className="flex gap-2 border-t border-line p-3">
        <button type="button" className="btn-secondary flex-1" onClick={onDuplicate}>
          Duplicar
        </button>
        <button type="button" className="btn-danger flex-1 border border-rose-200 dark:border-rose-500/30" onClick={onDelete}>
          <Trash2 size={14} aria-hidden="true" /> Excluir
        </button>
      </div>
    </aside>
  )
}
