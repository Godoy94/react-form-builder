import { describe, expect, it } from 'vitest'
import { createField } from '../data/fieldTypes'
import { computeProgress, stripHiddenAnswers, validateField, validateForm } from './validation'

describe('validateField', () => {
  it('exige campos obrigatórios vazios', () => {
    const f = createField('text', [], { required: true })
    expect(validateField(f, '')).toBe('Este campo é obrigatório.')
    expect(validateField(f, undefined)).toBe('Este campo é obrigatório.')
    expect(validateField(createField('text'), '')).toBeNull()
  })

  it('valida e-mail', () => {
    const f = createField('email')
    expect(validateField(f, 'invalido')).toMatch(/e-mail válido/)
    expect(validateField(f, 'ok@empresa.com.br')).toBeNull()
  })

  it('valida dígitos verificadores de CPF/CNPJ', () => {
    const f = createField('document')
    expect(validateField(f, '529.982.247-25')).toBeNull()
    expect(validateField(f, '11.222.333/0001-81')).toBeNull()
    expect(validateField(f, '529.982.247-20')).toMatch(/inválido/)
  })

  it('valida telefone', () => {
    const f = createField('phone')
    expect(validateField(f, '(21) 99876-5432')).toBeNull()
    expect(validateField(f, '(21) 9987')).toMatch(/telefone válido/)
  })

  it('aplica limites de caracteres em textos', () => {
    const f = createField('text', [], { validation: { minLength: 3, maxLength: 5 } })
    expect(validateField(f, 'ab')).toMatch(/pelo menos 3/)
    expect(validateField(f, 'abcdef')).toMatch(/no máximo 5/)
    expect(validateField(f, 'abcd')).toBeNull()
  })

  it('aplica limites de valor em números e aceita formato de moeda', () => {
    const f = createField('number', [], { format: 'currency', validation: { min: 100, max: 1000 } })
    expect(validateField(f, '50')).toBe('O valor mínimo é 100.')
    expect(validateField(f, '1.500,00')).toBe('O valor máximo é 1000.')
    expect(validateField(f, '250,50')).toBeNull()
    expect(validateField(f, 'xyz')).toBe('Informe um número válido.')
  })

  it('limita avaliação entre 1 e 5 e NPS entre 0 e 10', () => {
    expect(validateField(createField('rating'), 6)).toBe('O valor máximo é 5.')
    expect(validateField(createField('rating'), 0)).toBe('O valor mínimo é 1.')
    expect(validateField(createField('nps'), 0)).toBeNull()
    expect(validateField(createField('nps'), 11)).toBe('O valor máximo é 10.')
  })

  it('valida opções de seleção e checkbox', () => {
    const sel = createField('select', [], { options: ['A', 'B'] })
    expect(validateField(sel, 'C')).toBe('Selecione uma opção válida.')
    expect(validateField(sel, 'B')).toBeNull()
    const chk = createField('checkbox', [], { options: ['A', 'B'] })
    expect(validateField(chk, ['A', 'Z'])).toBe('Selecione apenas opções válidas.')
    expect(validateField(chk, ['A'])).toBeNull()
  })

  it('valida datas', () => {
    const f = createField('date')
    expect(validateField(f, '2026-02-30')).toBeNull()
    expect(validateField(f, '2026-05-10')).toBeNull()
    expect(validateField(f, '10/05/2026')).toBe('Informe uma data válida.')
  })
})

describe('validateForm', () => {
  const tipo = createField('radio', [], { name: 'tipo', options: ['PF', 'PJ'] })
  const razao = createField('text', [], { name: 'razao', required: true, condition: { field: 'tipo', operator: 'equals', value: 'PJ' } })

  it('não valida campos ocultos por condição', () => {
    expect(validateForm([tipo, razao], { tipo: 'PF' })).toEqual({})
  })

  it('valida campos condicionais quando visíveis', () => {
    expect(validateForm([tipo, razao], { tipo: 'PJ' })).toEqual({ razao: 'Este campo é obrigatório.' })
  })
})

describe('computeProgress e stripHiddenAnswers', () => {
  const nome = createField('text', [], { name: 'nome', required: true })
  const tipo = createField('radio', [], { name: 'tipo', required: true, options: ['PF', 'PJ'] })
  const razao = createField('text', [], { name: 'razao', required: true, condition: { field: 'tipo', operator: 'equals', value: 'PJ' } })
  const obs = createField('textarea', [], { name: 'obs' })

  it('calcula progresso sobre campos obrigatórios visíveis', () => {
    expect(computeProgress([nome, tipo, razao, obs], {})).toEqual({ filled: 0, total: 2, percent: 0 })
    expect(computeProgress([nome, tipo, razao, obs], { nome: 'Ana', tipo: 'PF' })).toEqual({ filled: 2, total: 2, percent: 100 })
    expect(computeProgress([nome, tipo, razao, obs], { nome: 'Ana', tipo: 'PJ' })).toEqual({ filled: 2, total: 3, percent: 67 })
  })

  it('usa todos os campos visíveis quando não há obrigatórios', () => {
    expect(computeProgress([obs, createField('text', [], { name: 'x' })], { obs: 'oi' }).percent).toBe(50)
    expect(computeProgress([], {}).percent).toBe(0)
  })

  it('remove respostas de campos ocultos antes de salvar', () => {
    const result = stripHiddenAnswers([nome, tipo, razao], { nome: 'Ana', tipo: 'PF', razao: 'Antiga Ltda' })
    expect(result).toEqual({ nome: 'Ana', tipo: 'PF' })
  })
})
