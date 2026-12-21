import { describe, expect, it } from 'vitest'
import { slugify, toCamelCase, toPascalCase, uniqueSlug } from './slug'

describe('slugify', () => {
  it('remove acentos e normaliza para snake_case', () => {
    expect(slugify('Razão Social')).toBe('razao_social')
    expect(slugify('CPF/CNPJ')).toBe('cpf_cnpj')
    expect(slugify('  Olá,   Mundo!  ')).toBe('ola_mundo')
  })

  it('usa fallback e evita começar com número', () => {
    expect(slugify('***')).toBe('campo')
    expect(slugify('2 via')).toBe('campo_2_via')
  })
})

describe('uniqueSlug', () => {
  it('mantém o slug quando é único', () => {
    expect(uniqueSlug('Email', ['nome'])).toBe('email')
  })

  it('adiciona sufixo incremental quando há colisão', () => {
    expect(uniqueSlug('email', ['email'])).toBe('email_2')
    expect(uniqueSlug('email', ['email', 'email_2', 'email_3'])).toBe('email_4')
  })
})

describe('conversão de nomes', () => {
  it('gera PascalCase e camelCase', () => {
    expect(toPascalCase('Cadastro KYC — Fintech')).toBe('CadastroKycFintech')
    expect(toCamelCase('Cadastro KYC — Fintech')).toBe('cadastroKycFintech')
    expect(toPascalCase('')).toBe('Campo')
  })
})
