import { useContext } from 'react'
import { StudioContext, type StudioContextValue } from './StudioContext'

export function useStudio(): StudioContextValue {
  const ctx = useContext(StudioContext)
  if (!ctx) throw new Error('useStudio deve ser usado dentro de <StudioProvider>')
  return ctx
}
