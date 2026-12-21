import { useMemo, useState } from 'react'
import { Download, Inbox, MessageSquare, Percent, Search, Star, Trash2, TrendingUp } from 'lucide-react'
import { useStudio } from '../store/useStudio'
import { computeStats, distributionForField, filterResponses, formatAnswer, responsesForForm } from '../utils/analytics'
import { downloadTextFile, responsesToCsv } from '../utils/csv'
import { formatDateBR } from '../utils/masks'
import { slugify } from '../utils/slug'
import { BarChart } from './BarChart'

function Kpi({ icon, label, value, hint, tone }: { icon: React.ReactNode; label: string; value: string; hint?: string; tone: string }) {
  return (
    <div className="panel flex items-center gap-3 p-4">
      <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${tone}`}>{icon}</span>
      <div className="min-w-0">
        <p className="text-xs font-medium text-muted">{label}</p>
        <p className="truncate text-xl font-bold tracking-tight">{value}</p>
        {hint && <p className="truncate text-[11px] text-muted">{hint}</p>}
      </div>
    </div>
  )
}

export function ResponsesPanel() {
  const { activeForm, responses, deleteResponse, notify } = useStudio()
  const [query, setQuery] = useState('')

  const formResponses = useMemo(() => responsesForForm(responses, activeForm.id), [responses, activeForm.id])
  const filtered = useMemo(() => filterResponses(formResponses, query), [formResponses, query])
  const stats = useMemo(() => computeStats(activeForm, formResponses), [activeForm, formResponses])

  const chartFields = useMemo(() => {
    const preferred = activeForm.fields.filter((f) => ['nps', 'rating', 'select', 'radio', 'checkbox'].includes(f.type))
    return (preferred.length > 0 ? preferred : activeForm.fields).slice(0, 4)
  }, [activeForm.fields])

  const exportCsv = () => {
    if (filtered.length === 0) {
      notify('Não há respostas para exportar.', 'info')
      return
    }
    downloadTextFile(`${slugify(activeForm.title)}-respostas.csv`, `\uFEFF${responsesToCsv(activeForm, filtered)}`, 'text/csv;charset=utf-8')
    notify(`CSV exportado com ${filtered.length} respostas.`)
  }

  const npsHint = stats.npsBreakdown
    ? `${stats.npsBreakdown.promoters} promotores · ${stats.npsBreakdown.passives} neutros · ${stats.npsBreakdown.detractors} detratores`
    : undefined

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold tracking-tight">Respostas · {activeForm.title}</h2>
          <p className="text-sm text-muted">Indicadores, distribuição e respostas individuais salvas neste navegador.</p>
        </div>
        <button type="button" className="btn-primary" onClick={exportCsv}>
          <Download size={15} aria-hidden="true" /> Exportar CSV
        </button>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi
          icon={<MessageSquare size={18} aria-hidden="true" />}
          label="Total de respostas"
          value={String(stats.total)}
          hint={stats.lastSubmittedAt ? `Última em ${formatDateBR(stats.lastSubmittedAt)}` : 'Nenhuma resposta ainda'}
          tone="bg-indigo-100 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300"
        />
        {stats.npsScore !== null || activeForm.fields.some((f) => f.type === 'nps') ? (
          <Kpi
            icon={<TrendingUp size={18} aria-hidden="true" />}
            label="NPS"
            value={stats.npsScore === null ? '—' : `${stats.npsScore > 0 ? '+' : ''}${stats.npsScore}`}
            hint={npsHint}
            tone="bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300"
          />
        ) : (
          <Kpi
            icon={<Star size={18} aria-hidden="true" />}
            label="Avaliação média"
            value={stats.averageRating === null ? '—' : `${stats.averageRating.toLocaleString('pt-BR')} / 5`}
            tone="bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300"
          />
        )}
        <Kpi
          icon={<Star size={18} aria-hidden="true" />}
          label={stats.npsScore !== null || activeForm.fields.some((f) => f.type === 'nps') ? 'Avaliação média' : 'Campos no formulário'}
          value={
            stats.npsScore !== null || activeForm.fields.some((f) => f.type === 'nps')
              ? stats.averageRating === null
                ? '—'
                : `${stats.averageRating.toLocaleString('pt-BR')} / 5`
              : String(activeForm.fields.length)
          }
          tone="bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300"
        />
        <Kpi
          icon={<Percent size={18} aria-hidden="true" />}
          label="Taxa de preenchimento"
          value={`${stats.completionRate}%`}
          hint="Campos respondidos sobre o total"
          tone="bg-fuchsia-100 text-fuchsia-700 dark:bg-fuchsia-500/15 dark:text-fuchsia-300"
        />
      </div>

      {chartFields.length > 0 && formResponses.length > 0 && (
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
          {chartFields.map((field) => (
            <BarChart key={field.id} title={field.label} items={distributionForField(field, formResponses)} />
          ))}
        </div>
      )}

      <div className="panel overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-3">
          <h3 className="text-sm font-semibold">
            Respostas individuais <span className="font-normal text-muted">({filtered.length})</span>
          </h3>
          <div className="relative w-full sm:w-72">
            <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" aria-hidden="true" />
            <label htmlFor="responses-search" className="sr-only">
              Buscar respostas
            </label>
            <input id="responses-search" className="input pl-9" placeholder="Buscar por nome, e-mail, opção..." value={query} onChange={(e) => setQuery(e.target.value)} />
          </div>
        </div>
        {filtered.length === 0 ? (
          <div className="flex flex-col items-center px-6 py-12 text-center">
            <Inbox className="mb-3 text-muted/60" size={30} aria-hidden="true" />
            <p className="text-sm text-muted">{formResponses.length === 0 ? 'Ainda não há respostas para este formulário.' : 'Nenhuma resposta corresponde à busca.'}</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead className="bg-raised text-xs uppercase tracking-wide text-muted">
                <tr>
                  <th scope="col" className="whitespace-nowrap px-4 py-2.5 font-semibold">
                    Enviado em
                  </th>
                  {activeForm.fields.map((f) => (
                    <th key={f.id} scope="col" className="whitespace-nowrap px-4 py-2.5 font-semibold">
                      {f.label}
                    </th>
                  ))}
                  <th scope="col" className="px-4 py-2.5">
                    <span className="sr-only">Ações</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {filtered.map((r) => (
                  <tr key={r.id} className="hover:bg-raised/70">
                    <td className="whitespace-nowrap px-4 py-2.5 text-muted">{formatDateBR(r.submittedAt)}</td>
                    {activeForm.fields.map((f) => (
                      <td key={f.id} className="max-w-[240px] truncate px-4 py-2.5" title={formatAnswer(r.answers[f.name])}>
                        {formatAnswer(r.answers[f.name])}
                      </td>
                    ))}
                    <td className="px-2 py-2.5">
                      <button type="button" className="icon-btn h-7 w-7 hover:text-rose-600" onClick={() => deleteResponse(r.id)} aria-label={`Excluir resposta de ${formatDateBR(r.submittedAt)}`}>
                        <Trash2 size={14} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
