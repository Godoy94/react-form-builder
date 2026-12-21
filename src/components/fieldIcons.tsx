import {
  AlignLeft,
  Calendar,
  CheckSquare,
  ChevronDownSquare,
  CircleDot,
  CreditCard,
  Hash,
  Mail,
  Phone,
  Star,
  Type,
  Gauge,
  type LucideIcon,
} from 'lucide-react'
import type { FieldType } from '../types'

const FIELD_ICONS: Record<FieldType, LucideIcon> = {
  text: Type,
  textarea: AlignLeft,
  email: Mail,
  document: CreditCard,
  phone: Phone,
  number: Hash,
  date: Calendar,
  select: ChevronDownSquare,
  radio: CircleDot,
  checkbox: CheckSquare,
  rating: Star,
  nps: Gauge,
}

const FIELD_TONES: Record<FieldType, string> = {
  text: 'bg-sky-100 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300',
  textarea: 'bg-sky-100 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300',
  email: 'bg-violet-100 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300',
  document: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300',
  phone: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300',
  number: 'bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300',
  date: 'bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300',
  select: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300',
  radio: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300',
  checkbox: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300',
  rating: 'bg-rose-100 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300',
  nps: 'bg-rose-100 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300',
}

export function fieldTone(type: FieldType): string {
  return FIELD_TONES[type]
}

export function FieldIcon({ type, size = 16 }: { type: FieldType; size?: number }) {
  const Icon = FIELD_ICONS[type]
  return <Icon size={size} aria-hidden="true" />
}
