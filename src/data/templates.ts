import type { FormDefinition, FormField, FieldType } from '../types'
import { createField } from './fieldTypes'

interface FieldSeed extends Partial<FormField> {
  type: FieldType
  label: string
  name: string
}

function buildFields(seeds: FieldSeed[]): FormField[] {
  const names: string[] = []
  return seeds.map((seed, index) => {
    const { type, ...rest } = seed
    names.push(seed.name)
    return createField(type, [], { id: `tpl_${seed.name}_${index}`, ...rest })
  })
}

export interface FormTemplate {
  id: string
  title: string
  description: string
  category: string
  fields: FormField[]
}

export const TEMPLATES: readonly FormTemplate[] = [
  {
    id: 'tpl-kyc',
    title: 'Cadastro KYC — Fintech',
    description: 'Conheça seu cliente: identificação de pessoa física ou jurídica, contato e perfil financeiro.',
    category: 'Fintech',
    fields: buildFields([
      { type: 'text', label: 'Nome completo', name: 'nome_completo', placeholder: 'Como está no documento', required: true, width: 'full', validation: { minLength: 3, maxLength: 120 } },
      { type: 'document', label: 'CPF/CNPJ', name: 'cpf_cnpj', required: true, width: 'half', helperText: 'Somente números; a máscara é aplicada automaticamente.' },
      { type: 'radio', label: 'Tipo de conta', name: 'tipo_conta', required: true, width: 'half', options: ['Pessoa Física', 'Pessoa Jurídica'] },
      { type: 'text', label: 'Razão social', name: 'razao_social', required: true, width: 'full', placeholder: 'Nome empresarial registrado', condition: { field: 'tipo_conta', operator: 'equals', value: 'Pessoa Jurídica' } },
      { type: 'email', label: 'E-mail', name: 'email', required: true, width: 'half' },
      { type: 'phone', label: 'Celular', name: 'celular', required: true, width: 'half' },
      { type: 'date', label: 'Data de nascimento', name: 'data_nascimento', required: true, width: 'half', condition: { field: 'tipo_conta', operator: 'equals', value: 'Pessoa Física' } },
      { type: 'number', label: 'Renda mensal', name: 'renda_mensal', required: true, width: 'half', format: 'currency', placeholder: '0,00', validation: { min: 0 }, helperText: 'Valor aproximado em reais.' },
      { type: 'select', label: 'Ocupação', name: 'ocupacao', width: 'half', options: ['CLT', 'Autônomo(a)', 'Empresário(a)', 'Servidor(a) público(a)', 'Estudante', 'Aposentado(a)'] },
      { type: 'rating', label: 'Como você avalia a facilidade deste cadastro?', name: 'avaliacao_cadastro', width: 'full' },
    ]),
  },
  {
    id: 'tpl-nps',
    title: 'Pesquisa NPS — Varejo',
    description: 'Meça a lealdade dos clientes da rede e descubra os motivos por trás das notas.',
    category: 'Varejo',
    fields: buildFields([
      { type: 'nps', label: 'De 0 a 10, quanto você recomendaria nossa loja a um amigo?', name: 'nota_nps', required: true, helperText: '0 = jamais recomendaria · 10 = recomendaria com certeza' },
      { type: 'textarea', label: 'Qual o principal motivo da sua nota?', name: 'motivo_nota', required: true, placeholder: 'Conte o que aconteceu...', validation: { minLength: 5, maxLength: 500 }, condition: { field: 'nota_nps', operator: 'lte', value: '6' } },
      { type: 'radio', label: 'Onde você realizou sua última compra?', name: 'canal_compra', required: true, width: 'half', options: ['Loja física', 'Site', 'Aplicativo', 'WhatsApp'] },
      { type: 'checkbox', label: 'O que mais pesou na sua experiência?', name: 'fatores', width: 'half', options: ['Preço', 'Atendimento', 'Variedade', 'Entrega', 'Qualidade'] },
      { type: 'select', label: 'Com que frequência você compra conosco?', name: 'frequencia', width: 'half', options: ['Primeira vez', 'Mensalmente', 'Semanalmente', 'Raramente'] },
      { type: 'rating', label: 'Como você avalia o atendimento recebido?', name: 'avaliacao_atendimento', width: 'half' },
      { type: 'radio', label: 'Você voltaria a comprar conosco?', name: 'recomendacao', required: true, options: ['Sim, com certeza', 'Talvez', 'Não'] },
      { type: 'email', label: 'E-mail para retorno (opcional)', name: 'email_retorno', width: 'half' },
    ]),
  },
  {
    id: 'tpl-evento',
    title: 'Inscrição em Evento Tech',
    description: 'Inscrições para o meetup anual de tecnologia, com trilhas, nível de experiência e alimentação.',
    category: 'Eventos',
    fields: buildFields([
      { type: 'text', label: 'Nome completo', name: 'nome', required: true, width: 'half', validation: { minLength: 3 } },
      { type: 'email', label: 'E-mail', name: 'email', required: true, width: 'half' },
      { type: 'phone', label: 'WhatsApp', name: 'whatsapp', width: 'half' },
      { type: 'text', label: 'Empresa ou instituição', name: 'empresa', width: 'half' },
      { type: 'select', label: 'Trilha de interesse', name: 'trilha', required: true, width: 'half', options: ['Front-end', 'Back-end', 'Mobile', 'Dados & IA', 'Produto & Design'] },
      { type: 'radio', label: 'Nível de experiência', name: 'experiencia', required: true, width: 'half', options: ['Iniciante', 'Pleno', 'Sênior'] },
      { type: 'checkbox', label: 'Tecnologias que você usa no dia a dia', name: 'tecnologias', options: ['React', 'Angular', 'TypeScript', 'Node.js', 'React Native', 'Python'] },
      { type: 'radio', label: 'Possui restrição alimentar?', name: 'possui_restricao', required: true, width: 'half', options: ['Sim', 'Não'] },
      { type: 'textarea', label: 'Qual é a sua restrição alimentar?', name: 'restricao_alimentar', required: true, width: 'half', placeholder: 'Ex.: vegetariano, intolerância a lactose...', condition: { field: 'possui_restricao', operator: 'equals', value: 'Sim' } },
      { type: 'rating', label: 'Qual a sua expectativa para o evento?', name: 'expectativa', width: 'full' },
    ]),
  },
]

export function createFormFromTemplate(template: FormTemplate, now = new Date()): FormDefinition {
  const iso = now.toISOString()
  return {
    id: `form_${template.id}_${now.getTime().toString(36)}`,
    title: template.title,
    description: template.description,
    fields: template.fields.map((f, i) => ({ ...f, id: `${f.id}_${now.getTime().toString(36)}_${i}`, options: [...f.options], validation: { ...f.validation }, condition: f.condition ? { ...f.condition } : null })),
    createdAt: iso,
    updatedAt: iso,
  }
}

export function createBlankForm(now = new Date()): FormDefinition {
  const iso = now.toISOString()
  return {
    id: `form_blank_${now.getTime().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    title: 'Novo formulário',
    description: 'Descreva o objetivo deste formulário.',
    fields: [],
    createdAt: iso,
    updatedAt: iso,
  }
}

/** Formulários iniciais: os 3 modelos brasileiros, com ids estáveis. */
export function createInitialForms(): FormDefinition[] {
  const base = new Date('2026-12-01T12:00:00.000Z')
  return TEMPLATES.map((template, index) => {
    const form = createFormFromTemplate(template, new Date(base.getTime() + index * 1000))
    return {
      ...form,
      id: `form_${template.id}`,
      fields: template.fields.map((f) => ({ ...f, options: [...f.options], validation: { ...f.validation }, condition: f.condition ? { ...f.condition } : null })),
    }
  })
}
