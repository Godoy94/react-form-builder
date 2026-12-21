import { describe, expect, it } from 'vitest'
import { isValidCNPJ, isValidCPF, isValidDocument, isValidEmail, isValidPhone } from './documents'
import { maskDocument, maskPhone, parseNumber } from './masks'

describe('validação de CPF', () => {
  it('aceita CPFs válidos com e sem máscara', () => {
    expect(isValidCPF('529.982.247-25')).toBe(true)
    expect(isValidCPF('52998224725')).toBe(true)
    expect(isValidCPF('111.444.777-35')).toBe(true)
  })

  it('rejeita CPF com dígito verificador incorreto', () => {
    expect(isValidCPF('529.982.247-26')).toBe(false)
    expect(isValidCPF('12345678900')).toBe(false)
  })

  it('rejeita CPF com todos os dígitos iguais ou tamanho errado', () => {
    expect(isValidCPF('111.111.111-11')).toBe(false)
    expect(isValidCPF('00000000000')).toBe(false)
    expect(isValidCPF('1234567890')).toBe(false)
    expect(isValidCPF('')).toBe(false)
  })
})

describe('validação de CNPJ', () => {
  it('aceita CNPJs válidos', () => {
    expect(isValidCNPJ('11.222.333/0001-81')).toBe(true)
    expect(isValidCNPJ('11222333000181')).toBe(true)
  })

  it('rejeita CNPJ inválido, repetido ou incompleto', () => {
    expect(isValidCNPJ('11.222.333/0001-82')).toBe(false)
    expect(isValidCNPJ('11.111.111/1111-11')).toBe(false)
    expect(isValidCNPJ('1122233300018')).toBe(false)
  })

  it('isValidDocument escolhe CPF ou CNPJ pelo tamanho', () => {
    expect(isValidDocument('529.982.247-25')).toBe(true)
    expect(isValidDocument('11.222.333/0001-81')).toBe(true)
    expect(isValidDocument('5299822472')).toBe(false)
    expect(isValidDocument('529.982.247-24')).toBe(false)
  })
})

describe('telefone e e-mail', () => {
  it('valida telefones com DDD', () => {
    expect(isValidPhone('(11) 98765-4321')).toBe(true)
    expect(isValidPhone('(11) 3456-7890')).toBe(true)
    expect(isValidPhone('(11) 88765-4321')).toBe(false)
    expect(isValidPhone('(01) 98765-4321')).toBe(false)
    expect(isValidPhone('98765-4321')).toBe(false)
  })

  it('valida e-mails', () => {
    expect(isValidEmail('ana@email.com.br')).toBe(true)
    expect(isValidEmail(' ana@empresa.com ')).toBe(true)
    expect(isValidEmail('ana@empresa')).toBe(false)
    expect(isValidEmail('ana empresa.com')).toBe(false)
  })
})

describe('máscaras', () => {
  it('aplica máscara de CPF progressivamente', () => {
    expect(maskDocument('529')).toBe('529')
    expect(maskDocument('5299')).toBe('529.9')
    expect(maskDocument('52998224725')).toBe('529.982.247-25')
  })

  it('aplica máscara de CNPJ a partir de 12 dígitos e limita a 14', () => {
    expect(maskDocument('112223330001')).toBe('11.222.333/0001')
    expect(maskDocument('11222333000181')).toBe('11.222.333/0001-81')
    expect(maskDocument('112223330001819999')).toBe('11.222.333/0001-81')
  })

  it('ignora caracteres não numéricos ao mascarar', () => {
    expect(maskDocument('529.982.247-25')).toBe('529.982.247-25')
    expect(maskDocument('abc')).toBe('')
  })

  it('aplica máscara de telefone fixo e celular', () => {
    expect(maskPhone('')).toBe('')
    expect(maskPhone('11')).toBe('(11')
    expect(maskPhone('1134567890')).toBe('(11) 3456-7890')
    expect(maskPhone('11987654321')).toBe('(11) 98765-4321')
    expect(maskPhone('119876543219999')).toBe('(11) 98765-4321')
  })

  it('converte números em formato brasileiro', () => {
    expect(parseNumber('1.234,56')).toBe(1234.56)
    expect(parseNumber('R$ 2.500,00')).toBe(2500)
    expect(parseNumber('42')).toBe(42)
    expect(parseNumber('')).toBeNull()
    expect(parseNumber(null)).toBeNull()
    expect(parseNumber('abc')).toBeNull()
  })
})
