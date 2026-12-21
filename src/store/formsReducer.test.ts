import { describe, expect, it } from 'vitest'
import { createInitialForms } from '../data/templates'
import { createHistory, getActiveForm, historyReducer, moveItem, type FormsAction, type HistoryState } from './formsReducer'

function initial(): HistoryState {
  const forms = createInitialForms()
  return createHistory({ forms, activeFormId: forms[0]!.id })
}

function run(state: HistoryState, ...actions: FormsAction[]): HistoryState {
  return actions.reduce(historyReducer, state)
}

const active = (s: HistoryState) => getActiveForm(s.present)!

describe('modelos iniciais', () => {
  it('carrega os 3 modelos brasileiros com o KYC ativo', () => {
    const s = initial()
    expect(s.present.forms.map((f) => f.title)).toEqual(['Cadastro KYC — Fintech', 'Pesquisa NPS — Varejo', 'Inscrição em Evento Tech'])
    expect(active(s).title).toBe('Cadastro KYC — Fintech')
  })
})

describe('campos', () => {
  it('adiciona campo com nome técnico único', () => {
    const s = run(initial(), { type: 'addField', fieldType: 'email' }, { type: 'addField', fieldType: 'email' })
    const names = active(s).fields.map((f) => f.name)
    expect(names).toContain('email_2')
    expect(new Set(names).size).toBe(names.length)
  })

  it('insere campo em um índice específico', () => {
    const s = run(initial(), { type: 'addField', fieldType: 'phone', index: 0 })
    expect(active(s).fields[0]!.type).toBe('phone')
  })

  it('atualiza propriedades do campo', () => {
    const s0 = initial()
    const id = active(s0).fields[0]!.id
    const s = run(s0, { type: 'updateField', fieldId: id, patch: { label: 'Nome', required: false, width: 'half' } })
    expect(active(s).fields[0]).toMatchObject({ label: 'Nome', required: false, width: 'half' })
  })

  it('renomeia o nome técnico e atualiza regras condicionais dependentes', () => {
    const s0 = initial()
    const tipo = active(s0).fields.find((f) => f.name === 'tipo_conta')!
    const s = run(s0, { type: 'updateField', fieldId: tipo.id, patch: { name: 'Tipo de Cliente' } })
    expect(active(s).fields.find((f) => f.id === tipo.id)!.name).toBe('tipo_de_cliente')
    expect(active(s).fields.find((f) => f.name === 'razao_social')!.condition?.field).toBe('tipo_de_cliente')
  })

  it('evita nomes técnicos duplicados ao renomear', () => {
    const s0 = initial()
    const email = active(s0).fields.find((f) => f.name === 'email')!
    const s = run(s0, { type: 'updateField', fieldId: email.id, patch: { name: 'celular' } })
    expect(active(s).fields.find((f) => f.id === email.id)!.name).toBe('celular_2')
  })

  it('duplica campo logo abaixo com novo nome técnico', () => {
    const s0 = initial()
    const first = active(s0).fields[0]!
    const s = run(s0, { type: 'duplicateField', fieldId: first.id })
    expect(active(s).fields).toHaveLength(active(s0).fields.length + 1)
    expect(active(s).fields[1]!.name).toBe('nome_completo_2')
    expect(active(s).fields[1]!.id).not.toBe(first.id)
  })

  it('remove campo e limpa condições que dependiam dele', () => {
    const s0 = initial()
    const tipo = active(s0).fields.find((f) => f.name === 'tipo_conta')!
    const s = run(s0, { type: 'removeField', fieldId: tipo.id })
    expect(active(s).fields.some((f) => f.name === 'tipo_conta')).toBe(false)
    expect(active(s).fields.find((f) => f.name === 'razao_social')!.condition).toBeNull()
  })

  it('move campos para cima e para baixo', () => {
    const s0 = initial()
    const second = active(s0).fields[1]!
    const up = run(s0, { type: 'moveField', fieldId: second.id, toIndex: 0 })
    expect(active(up).fields[0]!.id).toBe(second.id)
    const down = run(up, { type: 'moveField', fieldId: second.id, toIndex: 2 })
    expect(active(down).fields[2]!.id).toBe(second.id)
  })

  it('moveItem limita índices fora do intervalo', () => {
    expect(moveItem(['a', 'b', 'c'], 0, 99)).toEqual(['b', 'c', 'a'])
    expect(moveItem(['a', 'b', 'c'], 2, -5)).toEqual(['c', 'a', 'b'])
    expect(moveItem(['a', 'b'], 5, 0)).toEqual(['a', 'b'])
  })
})

describe('formulários', () => {
  it('alterna entre formulários', () => {
    const s0 = initial()
    const s = run(s0, { type: 'selectForm', formId: s0.present.forms[1]!.id })
    expect(active(s).title).toBe('Pesquisa NPS — Varejo')
  })

  it('cria formulário em branco', () => {
    const s = run(initial(), { type: 'createBlank' })
    expect(s.present.forms).toHaveLength(4)
    expect(active(s).fields).toHaveLength(0)
  })

  it('carrega modelo com título único', () => {
    const s = run(initial(), { type: 'createFromTemplate', templateId: 'tpl-nps' })
    expect(active(s).title).toBe('Pesquisa NPS — Varejo (2)')
    expect(active(s).id).not.toBe('form_tpl-nps')
  })

  it('duplica formulário ao lado do original', () => {
    const s = run(initial(), { type: 'duplicateForm', formId: 'form_tpl-kyc' })
    expect(s.present.forms[1]!.title).toBe('Cadastro KYC — Fintech (cópia)')
    expect(active(s).title).toBe('Cadastro KYC — Fintech (cópia)')
  })

  it('exclui formulário e seleciona o vizinho, sem excluir o último', () => {
    const s = run(initial(), { type: 'deleteForm', formId: 'form_tpl-kyc' })
    expect(s.present.forms).toHaveLength(2)
    expect(active(s).title).toBe('Pesquisa NPS — Varejo')
    const last = run(s, { type: 'deleteForm', formId: s.present.forms[0]!.id }, { type: 'deleteForm', formId: s.present.forms[1]!.id })
    expect(last.present.forms).toHaveLength(1)
  })

  it('atualiza título e descrição do formulário ativo', () => {
    const s = run(initial(), { type: 'updateFormMeta', patch: { title: 'Novo título' } })
    expect(active(s).title).toBe('Novo título')
    expect(s.present.forms[1]!.title).toBe('Pesquisa NPS — Varejo')
  })
})

describe('desfazer / refazer', () => {
  it('desfaz e refaz alterações', () => {
    const s1 = run(initial(), { type: 'addField', fieldType: 'date' })
    const count = active(s1).fields.length
    const undone = run(s1, { type: 'undo' })
    expect(active(undone).fields).toHaveLength(count - 1)
    const redone = run(undone, { type: 'redo' })
    expect(active(redone).fields).toHaveLength(count)
  })

  it('não faz nada ao desfazer sem histórico ou refazer sem futuro', () => {
    const s0 = initial()
    expect(historyReducer(s0, { type: 'undo' })).toBe(s0)
    expect(historyReducer(s0, { type: 'redo' })).toBe(s0)
  })

  it('descarta o futuro quando uma nova alteração é feita após desfazer', () => {
    const s = run(initial(), { type: 'addField', fieldType: 'date' }, { type: 'undo' }, { type: 'addField', fieldType: 'nps' })
    expect(s.future).toHaveLength(0)
    expect(active(s).fields.at(-1)!.type).toBe('nps')
  })

  it('trocar de formulário não entra no histórico', () => {
    const s0 = initial()
    const s = run(s0, { type: 'selectForm', formId: s0.present.forms[2]!.id })
    expect(s.past).toHaveLength(0)
  })

  it('desfazer restaura formulário excluído', () => {
    const s = run(initial(), { type: 'deleteForm', formId: 'form_tpl-kyc' }, { type: 'undo' })
    expect(s.present.forms).toHaveLength(3)
    expect(s.present.activeFormId).toBe('form_tpl-kyc')
  })
})
