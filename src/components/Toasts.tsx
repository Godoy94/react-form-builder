import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react'
import { useStudio } from '../store/useStudio'

export function Toasts() {
  const { toasts, dismissToast } = useStudio()
  return (
    <div className="pointer-events-none fixed bottom-4 right-4 z-50 flex w-[min(92vw,360px)] flex-col gap-2" aria-live="polite" aria-atomic="false">
      {toasts.map((t) => {
        const Icon = t.tone === 'error' ? AlertCircle : t.tone === 'info' ? Info : CheckCircle2
        const tone = t.tone === 'error' ? 'text-rose-500' : t.tone === 'info' ? 'text-sky-500' : 'text-emerald-500'
        return (
          <div key={t.id} role="status" className="pointer-events-auto flex items-center gap-2.5 rounded-xl border border-line bg-surface px-3.5 py-2.5 text-sm shadow-soft">
            <Icon size={17} className={tone} aria-hidden="true" />
            <span className="flex-1">{t.message}</span>
            <button type="button" className="icon-btn h-6 w-6" onClick={() => dismissToast(t.id)} aria-label="Fechar notificação">
              <X size={14} />
            </button>
          </div>
        )
      })}
    </div>
  )
}
