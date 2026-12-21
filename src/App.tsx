import { useCallback, useState } from 'react'
import { EditorView } from './components/EditorView'
import { ExportPanel } from './components/ExportPanel'
import { Header } from './components/Header'
import { PreviewForm } from './components/PreviewForm'
import { ResponsesPanel } from './components/ResponsesPanel'
import { Toasts } from './components/Toasts'
import { useHistoryShortcuts } from './hooks/useHistoryShortcuts'
import { StudioProvider } from './store/StudioContext'
import { useStudio } from './store/useStudio'
import type { AppView } from './types'

function Studio() {
  const { dispatch, activeForm, addResponse, responses, notify } = useStudio()
  const [view, setView] = useState<AppView>('editor')

  const undo = useCallback(() => dispatch({ type: 'undo' }), [dispatch])
  const redo = useCallback(() => dispatch({ type: 'redo' }), [dispatch])
  useHistoryShortcuts({ undo, redo })

  const responseCount = responses.filter((r) => r.formId === activeForm.id).length

  return (
    <div className="flex min-h-screen flex-col">
      <a href="#conteudo" className="sr-only focus:not-sr-only focus:absolute focus:left-3 focus:top-3 focus:z-50 focus:rounded-lg focus:bg-surface focus:px-3 focus:py-2">
        Pular para o conteúdo
      </a>
      <Header view={view} onViewChange={setView} responseCount={responseCount} />
      <main id="conteudo" className="mx-auto w-full max-w-[1600px] flex-1 px-3 py-4 sm:px-5">
        {view === 'editor' && <EditorView />}
        {view === 'preview' && (
          <PreviewForm
            key={activeForm.id}
            form={activeForm}
            onSubmit={(response) => {
              addResponse(response)
              notify('Resposta salva com sucesso!')
            }}
          />
        )}
        {view === 'responses' && <ResponsesPanel />}
        {view === 'export' && <ExportPanel onImported={() => setView('editor')} />}
      </main>
      <footer className="border-t border-line px-5 py-3 text-center text-xs text-muted">
        FormaFlow · dados salvos localmente no navegador · Ctrl+Z desfaz, Ctrl+Y refaz
      </footer>
      <Toasts />
    </div>
  )
}

export default function App() {
  return (
    <StudioProvider>
      <Studio />
    </StudioProvider>
  )
}
