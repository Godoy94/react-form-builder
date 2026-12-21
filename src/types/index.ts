export type FieldType =
  | 'text'
  | 'textarea'
  | 'email'
  | 'document'
  | 'phone'
  | 'number'
  | 'date'
  | 'select'
  | 'radio'
  | 'checkbox'
  | 'rating'
  | 'nps'

export type FieldWidth = 'full' | 'half'

export type NumberFormat = 'number' | 'currency'

export type ConditionOperator = 'equals' | 'not_equals' | 'contains' | 'gte' | 'lte'

export interface Condition {
  /** Nome técnico (slug) do campo controlador. */
  field: string
  operator: ConditionOperator
  value: string
}

export interface FieldValidation {
  minLength?: number
  maxLength?: number
  min?: number
  max?: number
}

export interface FormField {
  id: string
  type: FieldType
  label: string
  /** Nome técnico usado como chave nas respostas e no schema. */
  name: string
  placeholder: string
  helperText: string
  required: boolean
  width: FieldWidth
  options: string[]
  validation: FieldValidation
  format?: NumberFormat
  condition: Condition | null
}

export interface FormDefinition {
  id: string
  title: string
  description: string
  fields: FormField[]
  createdAt: string
  updatedAt: string
}

export type AnswerValue = string | number | string[] | null

export type Answers = Record<string, AnswerValue>

export interface FormResponse {
  id: string
  formId: string
  submittedAt: string
  answers: Answers
}

export type Theme = 'light' | 'dark'

export type AppView = 'editor' | 'preview' | 'responses' | 'export'
