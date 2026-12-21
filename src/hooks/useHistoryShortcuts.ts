import { useEffect } from 'react'

interface Options {
  undo: () => void
  redo: () => void
  enabled?: boolean
}

/** Atalhos globais: Ctrl/Cmd+Z desfaz, Ctrl/Cmd+Y ou Ctrl/Cmd+Shift+Z refaz. */
export function useHistoryShortcuts({ undo, redo, enabled = true }: Options): void {
  useEffect(() => {
    if (!enabled) return
    const handler = (event: KeyboardEvent) => {
      const mod = event.ctrlKey || event.metaKey
      if (!mod || event.altKey) return
      const key = event.key.toLowerCase()
      if (key === 'z' && !event.shiftKey) {
        event.preventDefault()
        undo()
      } else if (key === 'y' || (key === 'z' && event.shiftKey)) {
        event.preventDefault()
        redo()
      }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [undo, redo, enabled])
}
