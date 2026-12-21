import { describe, expect, it } from 'vitest'
import { createField } from '../data/fieldTypes'
import { evaluateCondition, getVisibleFields, isEmptyValue } from './conditions'

describe('evaluateCondition', () => {
  it('compara igualdade ignorando caixa e espaços', () => {
    expect(evaluateCondition({ field: 'tipo', operator: 'equals', value: 'Pessoa Jurídica' }, { tipo: 'pessoa jurídica ' })).toBe(true)
    expect(evaluateCondition({ field: 'tipo', operator: 'equals', value: 'PJ' }, { tipo: 'PF' })).toBe(false)
  })

  it('avalia diferente de', () => {
    expect(evaluateCondition({ field: 'tipo', operator: 'not_equals', value: 'PF' }, { tipo: 'PJ' })).toBe(true)
    expect(evaluateCondition({ field: 'tipo', operator: 'not_equals', value: 'PF' }, { tipo: 'PF' })).toBe(false)
  })

  it('avalia contém em texto e em listas de checkbox', () => {
    expect(evaluateCondition({ field: 'obs', operator: 'contains', value: 'atraso' }, { obs: 'Houve ATRASO na entrega' })).toBe(true)
    expect(evaluateCondition({ field: 'fatores', operator: 'contains', value: 'Preço' }, { fatores: ['Preço', 'Entrega'] })).toBe(true)
    expect(evaluateCondition({ field: 'fatores', operator: 'equals', value: 'Entrega' }, { fatores: ['Preço', 'Entrega'] })).toBe(true)
    expect(evaluateCondition({ field: 'fatores', operator: 'not_equals', value: 'Entrega' }, { fatores: ['Preço'] })).toBe(true)
  })

  it('avalia maior ou igual e menor ou igual numericamente', () => {
    expect(evaluateCondition({ field: 'nps', operator: 'lte', value: '6' }, { nps: 6 })).toBe(true)
    expect(evaluateCondition({ field: 'nps', operator: 'lte', value: '6' }, { nps: 7 })).toBe(false)
    expect(evaluateCondition({ field: 'renda', operator: 'gte', value: '5000' }, { renda: '6000' })).toBe(true)
    expect(evaluateCondition({ field: 'renda', operator: 'gte', value: '5000' }, { renda: '4,5' })).toBe(false)
  })

  it('retorna falso para comparações numéricas sem valor', () => {
    expect(evaluateCondition({ field: 'nps', operator: 'lte', value: '6' }, {})).toBe(false)
    expect(evaluateCondition({ field: 'nps', operator: 'gte', value: '6' }, { nps: null })).toBe(false)
  })
})

describe('getVisibleFields', () => {
  const tipo = createField('radio', [], { name: 'tipo', options: ['PF', 'PJ'] })
  const razao = createField('text', [], { name: 'razao', condition: { field: 'tipo', operator: 'equals', value: 'PJ' } })
  const detalhe = createField('text', [], { name: 'detalhe', condition: { field: 'razao', operator: 'contains', value: 'ltda' } })

  it('mostra campos sem condição sempre', () => {
    expect(getVisibleFields([tipo], {}).map((f) => f.name)).toEqual(['tipo'])
  })

  it('oculta campo condicional quando a regra não é satisfeita', () => {
    expect(getVisibleFields([tipo, razao], { tipo: 'PF' }).map((f) => f.name)).toEqual(['tipo'])
    expect(getVisibleFields([tipo, razao], { tipo: 'PJ' }).map((f) => f.name)).toEqual(['tipo', 'razao'])
  })

  it('oculta dependentes de campos ocultos', () => {
    expect(getVisibleFields([tipo, razao, detalhe], { tipo: 'PF', razao: 'X Ltda' }).map((f) => f.name)).toEqual(['tipo'])
    expect(getVisibleFields([tipo, razao, detalhe], { tipo: 'PJ', razao: 'X Ltda' }).map((f) => f.name)).toEqual(['tipo', 'razao', 'detalhe'])
  })

  it('não entra em loop com condições circulares', () => {
    const a = createField('text', [], { name: 'a', condition: { field: 'b', operator: 'equals', value: 'x' } })
    const b = createField('text', [], { name: 'b', condition: { field: 'a', operator: 'equals', value: 'x' } })
    expect(getVisibleFields([a, b], { a: 'x', b: 'x' })).toEqual([])
  })
})

describe('isEmptyValue', () => {
  it('identifica valores vazios', () => {
    expect(isEmptyValue(null)).toBe(true)
    expect(isEmptyValue(undefined)).toBe(true)
    expect(isEmptyValue('   ')).toBe(true)
    expect(isEmptyValue([])).toBe(true)
    expect(isEmptyValue(0)).toBe(false)
    expect(isEmptyValue(['a'])).toBe(false)
  })
})
