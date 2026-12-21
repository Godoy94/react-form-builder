import type { ConditionOperator, FieldType, FormField } from '../types'
import { createId } from '../utils/id'
import { uniqueSlug } from '../utils/slug'

export interface FieldTypeMeta {
  type: FieldType
  label: string
  description: string
  hasOptions: boolean
  defaultLabel: string
  defaultName: string
}

export const FIELD_TYPES: readonly FieldTypeMeta[] = [
  { type: 'text', label: 'Texto curto', description: 'Uma linha de texto', hasOptions: false, defaultLabel: 'Texto curto', defaultName: 'texto_curto' },
  { type: 'textarea', label: 'Texto longo', description: 'Parágrafo com várias linhas', hasOptions: false, defaultLabel: 'Texto longo', defaultName: 'texto_longo' },
  { type: 'email', label: 'E-mail', description: 'Endereço de e-mail válido', hasOptions: false, defaultLabel: 'E-mail', defaultName: 'email' },
  { type: 'document', label: 'CPF/CNPJ', description: 'Documento com dígitos verificadores', hasOptions: false, defaultLabel: 'CPF/CNPJ', defaultName: 'cpf_cnpj' },
  { type: 'phone', label: 'Telefone', description: 'Telefone com DDD', hasOptions: false, defaultLabel: 'Telefone', defaultName: 'telefone' },
  { type: 'number', label: 'Número/Moeda', description: 'Valor numérico ou em reais', hasOptions: false, defaultLabel: 'Número', defaultName: 'numero' },
  { type: 'date', label: 'Data', description: 'Seleção de data', hasOptions: false, defaultLabel: 'Data', defaultName: 'data' },
  { type: 'select', label: 'Seleção/Dropdown', description: 'Lista suspensa de opções', hasOptions: true, defaultLabel: 'Seleção', defaultName: 'selecao' },
  { type: 'radio', label: 'Múltipla escolha', description: 'Uma opção entre várias', hasOptions: true, defaultLabel: 'Múltipla escolha', defaultName: 'multipla_escolha' },
  { type: 'checkbox', label: 'Caixas de seleção', description: 'Várias opções simultâneas', hasOptions: true, defaultLabel: 'Caixas de seleção', defaultName: 'caixas_selecao' },
  { type: 'rating', label: 'Avaliação 1–5 estrelas', description: 'Nota de satisfação', hasOptions: false, defaultLabel: 'Avaliação', defaultName: 'avaliacao' },
  { type: 'nps', label: 'Escala NPS 0–10', description: 'Net Promoter Score', hasOptions: false, defaultLabel: 'De 0 a 10, quanto você nos recomendaria?', defaultName: 'nps' },
]

export function getFieldMeta(type: FieldType): FieldTypeMeta {
  const meta = FIELD_TYPES.find((m) => m.type === type)
  if (!meta) throw new Error(`Tipo de campo desconhecido: ${type}`)
  return meta
}

export const OPERATORS: readonly { value: ConditionOperator; label: string }[] = [
  { value: 'equals', label: 'igual a' },
  { value: 'not_equals', label: 'diferente de' },
  { value: 'contains', label: 'contém' },
  { value: 'gte', label: 'maior ou igual a' },
  { value: 'lte', label: 'menor ou igual a' },
]

export function operatorLabel(operator: ConditionOperator): string {
  return OPERATORS.find((o) => o.value === operator)?.label ?? operator
}

/** Cria um campo novo com valores padrão para o tipo informado. */
export function createField(type: FieldType, existingNames: readonly string[] = [], overrides: Partial<FormField> = {}): FormField {
  const meta = getFieldMeta(type)
  const field: FormField = {
    id: createId('fld'),
    type,
    label: meta.defaultLabel,
    name: uniqueSlug(meta.defaultName, existingNames),
    placeholder: '',
    helperText: '',
    required: false,
    width: 'full',
    options: meta.hasOptions ? ['Opção 1', 'Opção 2', 'Opção 3'] : [],
    validation: {},
    condition: null,
    ...(type === 'number' ? { format: 'number' as const } : {}),
    ...(type === 'document' ? { placeholder: '000.000.000-00' } : {}),
    ...(type === 'phone' ? { placeholder: '(00) 00000-0000' } : {}),
    ...(type === 'email' ? { placeholder: 'nome@empresa.com.br' } : {}),
  }
  return { ...field, ...overrides }
}
