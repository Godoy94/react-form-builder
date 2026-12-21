import { useMemo, useRef, useState } from 'react'
import { Braces, Check, Copy, Download, FileCode2, FileJson, Upload } from 'lucide-react'
import { useClipboard } from '../hooks/useClipboard'
import { useStudio } from '../store/useStudio'
import { generateTsInterface, generateZodSchema, schemaToJson } from '../utils/codegen'
import { downloadTextFile } from '../utils/csv'
import { parseSchemaJson } from '../utils/schemaImport'
import { slugify } from '../utils/slug'

type ExportTab = 'json' | 'zod' | 'typescript'

const TABS: { id: ExportTab; label: string; icon: typeof Braces; file: string; mime: string }[] = [
  { id: 'json', label: 'Schema JSON', icon: FileJson, file: 'schema.json', mime: 'application/json' },
  { id: 'zod', label: 'Schema Zod (TypeScript)', icon: Braces, file: 'schema.ts', mime: 'text/plain' },
  { id: 'typescript', label: 'Interface TypeScript', icon: FileCode2, file: 'types.ts', mime: 'text/plain' },
]

export function ExportPanel({ onImported }: { onImported: () => void }) {
  const { activeForm, dispatch, notify } = useStudio()
  const [tab, setTab] = useState<ExportTab>('json')
  const [importText, setImportText] = useState('')
  const [importErrors, setImportErrors] = useState<string[]>([])
  const fileRef = useRef<HTMLInputElement>(null)
  const copy = useClipboard()

  const content = useMemo(() => {
    if (tab === 'json') return schemaToJson(activeForm)
    if (tab === 'zod') return generateZodSchema(activeForm)
    return generateTsInterface(activeForm)
  }, [tab, activeForm])


  const [copiedContent, setCopiedContent] = useState<string | null>(null)
  const copied = copiedContent === content

  const current = TABS.find((t) => t.id === tab) ?? TABS[0]!

  const handleCopy = async () => {
    const ok = await copy(content)
    setCopiedContent(ok ? content : null)
    notify(ok ? 'Código copiado para a área de transferência.' : 'Não foi possível copiar.', ok ? 'success' : 'error')
  }

  const handleDownload = () => {
    downloadTextFile(`${slugify(activeForm.title)}-${current.file}`, content, current.mime)
    notify('Arquivo baixado.')
  }

  const runImport = (source: string) => {
    const result = parseSchemaJson(source)
    if (!result.ok) {
      setImportErrors(result.errors)
      notify('O JSON importado contém erros.', 'error')
      return
    }
    setImportErrors([])
    dispatch({ type: 'importForm', form: result.form })
    notify(`Formulário "${result.form.title}" importado.`)
    onImported()
  }

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-lg font-bold tracking-tight">Exportar · {activeForm.title}</h2>
        <p className="text-sm text-muted">Gere o schema do formulário para integrar com sua aplicação ou importe um schema existente.</p>
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="panel overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-3 py-2">
            <div className="flex flex-wrap gap-1" role="tablist" aria-label="Formato de exportação">
              {TABS.map((t) => {
                const Icon = t.icon
                const active = t.id === tab
                return (
                  <button
                    key={t.id}
                    type="button"
                    role="tab"
                    id={`export-tab-${t.id}`}
                    aria-selected={active}
                    aria-controls="export-code"
                    onClick={() => setTab(t.id)}
                    className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition ${
                      active ? 'bg-brand-50 text-brand-800 dark:bg-brand-500/15 dark:text-brand-200' : 'text-muted hover:bg-raised hover:text-ink'
                    }`}
                  >
                    <Icon size={15} aria-hidden="true" /> {t.label}
                  </button>
                )
              })}
            </div>
            <div className="flex gap-1.5">
              <button type="button" className="btn-secondary" onClick={handleCopy}>
                {copied ? <Check size={15} aria-hidden="true" /> : <Copy size={15} aria-hidden="true" />} {copied ? 'Copiado' : 'Copiar'}
              </button>
              <button type="button" className="btn-primary" onClick={handleDownload}>
                <Download size={15} aria-hidden="true" /> Baixar
              </button>
            </div>
          </div>
          <pre
            id="export-code"
            role="tabpanel"
            aria-labelledby={`export-tab-${tab}`}
            tabIndex={0}
            data-testid="export-code"
            className="max-h-[620px] overflow-auto bg-slate-950 p-4 font-mono text-[12.5px] leading-relaxed text-slate-100"
          >
            <code>{content}</code>
          </pre>
        </div>

        <div className="panel flex flex-col p-4">
          <h3 className="flex items-center gap-2 text-sm font-semibold">
            <Upload size={16} aria-hidden="true" /> Importar schema JSON
          </h3>
          <p className="mt-1 text-xs text-muted">Cole um schema exportado ou carregue um arquivo .json. O conteúdo é validado antes de criar um novo formulário.</p>
          <label htmlFor="import-json" className="sr-only">
            JSON do schema
          </label>
          <textarea
            id="import-json"
            className="input mt-3 min-h-[220px] flex-1 font-mono text-xs"
            placeholder={'{\n  "title": "Meu formulário",\n  "fields": []\n}'}
            value={importText}
            onChange={(e) => setImportText(e.target.value)}
            spellCheck={false}
          />
          {importErrors.length > 0 && (
            <ul className="mt-2 space-y-1 rounded-lg border border-rose-200 bg-rose-50 p-2.5 text-xs text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300" role="alert">
              {importErrors.map((err) => (
                <li key={err}>• {err}</li>
              ))}
            </ul>
          )}
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            className="sr-only"
            aria-label="Arquivo JSON"
            onChange={async (e) => {
              const file = e.target.files?.[0]
              if (!file) return
              const text = await file.text()
              setImportText(text)
              runImport(text)
              e.target.value = ''
            }}
          />
          <div className="mt-3 flex gap-2">
            <button type="button" className="btn-secondary flex-1" onClick={() => fileRef.current?.click()}>
              Carregar arquivo
            </button>
            <button type="button" className="btn-primary flex-1" onClick={() => runImport(importText)} disabled={importText.trim() === ''}>
              Importar
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
