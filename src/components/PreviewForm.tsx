import { useMemo, useState, type FormEvent } from 'react'
import { CheckCircle2, RotateCcw, Send, Star } from 'lucide-react'
import type { Answers, AnswerValue, FormDefinition, FormField, FormResponse } from '../types'
import { getVisibleFields } from '../utils/conditions'
import { createId } from '../utils/id'
import { maskDocument, maskPhone } from '../utils/masks'
import { computeProgress, stripHiddenAnswers, validateField, validateForm, type FormErrors } from '../utils/validation'

interface PreviewFormProps {
  form: FormDefinition
  onSubmit: (response: FormResponse) => void
}

interface FieldInputProps {
  field: FormField
  value: AnswerValue | undefined
  error?: string
  onChange: (value: AnswerValue) => void
  onBlur: () => void
}

function describedBy(field: FormField, error?: string): string | undefined {
  const ids = [field.helperText ? `${field.id}-help` : null, error ? `${field.id}-error` : null].filter(Boolean)
  return ids.length ? ids.join(' ') : undefined
}

function FieldInput({ field, value, error, onChange, onBlur }: FieldInputProps) {
  const id = `preview-${field.id}`
  const text = value === null || value === undefined || Array.isArray(value) ? '' : String(value)
  const invalid = error ? true : undefined
  const common = {
    id,
    'aria-invalid': invalid,
    'aria-describedby': describedBy(field, error),
    'aria-required': field.required || undefined,
    onBlur,
  }
  const cls = `input ${error ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/20' : ''}`

  switch (field.type) {
    case 'textarea':
      return <textarea {...common} className={`${cls} min-h-[96px]`} placeholder={field.placeholder} value={text} onChange={(e) => onChange(e.target.value)} maxLength={field.validation.maxLength} />
    case 'email':
      return <input {...common} type="email" className={cls} placeholder={field.placeholder} value={text} onChange={(e) => onChange(e.target.value)} autoComplete="email" />
    case 'document':
      return <input {...common} inputMode="numeric" className={cls} placeholder={field.placeholder || '000.000.000-00'} value={text} onChange={(e) => onChange(maskDocument(e.target.value))} />
    case 'phone':
      return <input {...common} type="tel" inputMode="tel" className={cls} placeholder={field.placeholder || '(00) 00000-0000'} value={text} onChange={(e) => onChange(maskPhone(e.target.value))} />
    case 'number':
      return (
        <div className="relative">
          {field.format === 'currency' && <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-sm font-semibold text-muted">R$</span>}
          <input {...common} inputMode="decimal" className={`${cls} ${field.format === 'currency' ? 'pl-10' : ''}`} placeholder={field.placeholder} value={text} onChange={(e) => onChange(e.target.value)} />
        </div>
      )
    case 'date':
      return <input {...common} type="date" className={cls} value={text} onChange={(e) => onChange(e.target.value)} />
    case 'select':
      return (
        <select {...common} className={cls} value={text} onChange={(e) => onChange(e.target.value)}>
          <option value="">{field.placeholder || 'Selecione uma opção'}</option>
          {field.options.map((o) => (
            <option key={o} value={o}>
              {o}
            </option>
          ))}
        </select>
      )
    case 'radio':
      return (
        <div role="radiogroup" aria-labelledby={`${id}-label`} aria-describedby={describedBy(field, error)} className="flex flex-wrap gap-2" onBlur={onBlur}>
          {field.options.map((o) => {
            const checked = text === o
            return (
              <label
                key={o}
                className={`flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-sm transition ${
                  checked ? 'border-brand-500 bg-brand-50 text-brand-800 dark:bg-brand-500/15 dark:text-brand-200' : 'border-line bg-surface hover:border-brand-300'
                }`}
              >
                <input type="radio" name={id} value={o} checked={checked} onChange={() => onChange(o)} className="accent-indigo-600" />
                {o}
              </label>
            )
          })}
        </div>
      )
    case 'checkbox': {
      const list = Array.isArray(value) ? value : []
      return (
        <div role="group" aria-labelledby={`${id}-label`} aria-describedby={describedBy(field, error)} className="flex flex-wrap gap-2" onBlur={onBlur}>
          {field.options.map((o) => {
            const checked = list.includes(o)
            return (
              <label
                key={o}
                className={`flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-sm transition ${
                  checked ? 'border-brand-500 bg-brand-50 text-brand-800 dark:bg-brand-500/15 dark:text-brand-200' : 'border-line bg-surface hover:border-brand-300'
                }`}
              >
                <input
                  type="checkbox"
                  value={o}
                  checked={checked}
                  onChange={() => onChange(checked ? list.filter((v) => v !== o) : [...list, o])}
                  className="accent-indigo-600"
                />
                {o}
              </label>
            )
          })}
        </div>
      )
    }
    case 'rating': {
      const current = Number(text) || 0
      return (
        <div role="radiogroup" aria-labelledby={`${id}-label`} aria-describedby={describedBy(field, error)} className="flex items-center gap-1" onBlur={onBlur}>
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              type="button"
              role="radio"
              aria-checked={current === n}
              aria-label={`${n} ${n === 1 ? 'estrela' : 'estrelas'}`}
              onClick={() => onChange(current === n ? null : n)}
              className="rounded-md p-1 transition hover:scale-110"
            >
              <Star size={28} className={n <= current ? 'fill-amber-400 text-amber-400' : 'text-line'} aria-hidden="true" />
            </button>
          ))}
          {current > 0 && <span className="ml-2 text-sm text-muted">{current}/5</span>}
        </div>
      )
    }
    case 'nps': {
      const current = text === '' ? null : Number(text)
      return (
        <div role="radiogroup" aria-labelledby={`${id}-label`} aria-describedby={describedBy(field, error)} onBlur={onBlur}>
          <div className="grid grid-cols-11 gap-1">
            {Array.from({ length: 11 }, (_, n) => {
              const selected = current === n
              const tone = n <= 6 ? 'bg-rose-500' : n <= 8 ? 'bg-amber-500' : 'bg-emerald-500'
              return (
                <button
                  key={n}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  aria-label={`Nota ${n}`}
                  onClick={() => onChange(selected ? null : n)}
                  className={`flex h-9 items-center justify-center rounded-lg border text-sm font-semibold transition sm:h-10 ${
                    selected ? `${tone} border-transparent text-white shadow-sm` : 'border-line bg-surface hover:border-brand-400'
                  }`}
                >
                  {n}
                </button>
              )
            })}
          </div>
          <div className="mt-1.5 flex justify-between text-[11px] text-muted">
            <span>Nada provável</span>
            <span>Extremamente provável</span>
          </div>
        </div>
      )
    }
    default:
      return <input {...common} type="text" className={cls} placeholder={field.placeholder} value={text} onChange={(e) => onChange(e.target.value)} maxLength={field.validation.maxLength} />
  }
}

export function PreviewForm({ form, onSubmit }: PreviewFormProps) {
  const [answers, setAnswers] = useState<Answers>({})
  const [touched, setTouched] = useState<Record<string, boolean>>({})
  const [submitted, setSubmitted] = useState(false)
  const [errors, setErrors] = useState<FormErrors>({})
  const [done, setDone] = useState<FormResponse | null>(null)

  const visible = useMemo(() => getVisibleFields(form.fields, answers), [form.fields, answers])
  const progress = useMemo(() => computeProgress(form.fields, answers), [form.fields, answers])

  const errorFor = (field: FormField): string | undefined => {
    if (submitted) return errors[field.name]
    if (touched[field.name]) return validateField(field, answers[field.name]) ?? undefined
    return undefined
  }

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    const nextErrors = validateForm(form.fields, answers)
    setErrors(nextErrors)
    setSubmitted(true)
    const firstError = visible.find((f) => nextErrors[f.name])
    if (firstError) {
      const el = document.getElementById(`preview-${firstError.id}`)
      el?.focus()
      return
    }
    const response: FormResponse = {
      id: createId('resp'),
      formId: form.id,
      submittedAt: new Date().toISOString(),
      answers: stripHiddenAnswers(form.fields, answers),
    }
    onSubmit(response)
    setDone(response)
  }

  const reset = () => {
    setAnswers({})
    setTouched({})
    setErrors({})
    setSubmitted(false)
    setDone(null)
  }

  if (done) {
    return (
      <div className="mx-auto max-w-2xl">
        <div className="panel flex flex-col items-center px-6 py-14 text-center" role="status">
          <span className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-300">
            <CheckCircle2 size={34} aria-hidden="true" />
          </span>
          <h2 className="text-xl font-bold">Resposta enviada com sucesso!</h2>
          <p className="mt-2 max-w-md text-sm text-muted">
            Sua resposta para <strong>{form.title}</strong> foi salva localmente. Confira na aba <strong>Respostas</strong>.
          </p>
          <button type="button" className="btn-primary mt-6" onClick={reset}>
            <RotateCcw size={15} aria-hidden="true" /> Enviar outra resposta
          </button>
        </div>
      </div>
    )
  }

  const errorCount = submitted ? visible.filter((f) => errors[f.name]).length : 0

  return (
    <div className="mx-auto max-w-2xl">
      <div className="mb-4 panel px-5 py-4">
        <div className="mb-2 flex items-center justify-between text-sm">
          <span className="font-medium">Progresso de preenchimento</span>
          <span className="font-semibold text-brand-700" data-testid="progress-percent">
            {progress.percent}%
          </span>
        </div>
        <div
          className="h-2.5 overflow-hidden rounded-full bg-line"
          role="progressbar"
          aria-label="Progresso de preenchimento"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={progress.percent}
        >
          <div className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-fuchsia-500 transition-all duration-300" style={{ width: `${progress.percent}%` }} />
        </div>
        <p className="mt-1.5 text-xs text-muted">
          {progress.filled} de {progress.total} campos obrigatórios preenchidos
        </p>
      </div>

      <form className="panel overflow-hidden" onSubmit={handleSubmit} noValidate aria-label={`Pré-visualização: ${form.title}`}>
        <div className="h-2 bg-gradient-to-r from-indigo-500 via-violet-500 to-fuchsia-500" aria-hidden="true" />
        <div className="border-b border-line px-6 py-5">
          <h2 className="text-xl font-bold tracking-tight">{form.title}</h2>
          {form.description && <p className="mt-1 text-sm text-muted">{form.description}</p>}
          <p className="mt-2 text-xs text-muted">
            <span className="text-rose-500">*</span> Campos obrigatórios
          </p>
        </div>

        {form.fields.length === 0 ? (
          <p className="px-6 py-10 text-center text-sm text-muted">Este formulário ainda não possui campos.</p>
        ) : (
          <div className="grid grid-cols-1 gap-5 px-6 py-6 md:grid-cols-2">
            {visible.map((field) => {
              const error = errorFor(field)
              const grouped = ['radio', 'checkbox', 'rating', 'nps'].includes(field.type)
              return (
                <div key={field.id} className={field.width === 'half' ? 'md:col-span-1' : 'md:col-span-2'} data-testid={`preview-field-${field.name}`}>
                  {grouped ? (
                    <span id={`preview-${field.id}-label`} className="mb-1.5 block text-sm font-medium">
                      {field.label}
                      {field.required && (
                        <span className="ml-0.5 text-rose-500" aria-hidden="true">
                          *
                        </span>
                      )}
                    </span>
                  ) : (
                    <label htmlFor={`preview-${field.id}`} className="mb-1.5 block text-sm font-medium">
                      {field.label}
                      {field.required && (
                        <span className="ml-0.5 text-rose-500" aria-hidden="true">
                          *
                        </span>
                      )}
                    </label>
                  )}
                  <FieldInput
                    field={field}
                    value={answers[field.name]}
                    error={error}
                    onChange={(value) => setAnswers((prev) => ({ ...prev, [field.name]: value }))}
                    onBlur={() => setTouched((prev) => ({ ...prev, [field.name]: true }))}
                  />
                  {field.helperText && (
                    <p id={`${field.id}-help`} className="mt-1 text-xs text-muted">
                      {field.helperText}
                    </p>
                  )}
                  {error && (
                    <p id={`${field.id}-error`} className="mt-1 text-xs font-medium text-rose-600 dark:text-rose-400" role="alert">
                      {error}
                    </p>
                  )}
                </div>
              )
            })}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line bg-raised px-6 py-4">
          <p className="text-xs text-muted" aria-live="polite">
            {errorCount > 0 ? `Corrija ${errorCount} ${errorCount === 1 ? 'campo' : 'campos'} antes de enviar.` : 'As respostas são salvas apenas neste navegador.'}
          </p>
          <div className="flex gap-2">
            <button type="button" className="btn-secondary" onClick={reset}>
              Limpar
            </button>
            <button type="submit" className="btn-primary" disabled={form.fields.length === 0}>
              <Send size={15} aria-hidden="true" /> Enviar resposta
            </button>
          </div>
        </div>
      </form>
    </div>
  )
}
