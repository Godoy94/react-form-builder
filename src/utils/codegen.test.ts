import { describe, expect, it } from 'vitest'
import { createInitialForms } from '../data/templates'
import { exportSchema, generateTsInterface, generateZodSchema, schemaToJson } from './codegen'
import { escapeCsv, responsesToCsv } from './csv'
import { parseSchemaJson } from './schemaImport'
import { createSampleResponses } from '../data/sampleResponses'
import { isValidDocument } from './documents'
import { computeStats, distributionForField, filterResponses, responsesForForm } from './analytics'

const [kyc, nps] = createInitialForms()

describe('exportação de schema', () => {
  it('gera JSON sem ids internos', () => {
    const schema = exportSchema(kyc!)
    expect(schema.title).toBe('Cadastro KYC — Fintech')
    expect(schema.fields).toHaveLength(kyc!.fields.length)
    expect('id' in schema.fields[0]!).toBe(false)
    expect(JSON.parse(schemaToJson(kyc!)).fields[3].condition).toEqual({ field: 'tipo_conta', operator: 'equals', value: 'Pessoa Jurídica' })
  })

  it('gera schema Zod com validações e opcionais', () => {
    const code = generateZodSchema(kyc!)
    expect(code).toContain("import { z } from 'zod'")
    expect(code).toContain('export const cadastroKycFintechSchema = z.object({')
    expect(code).toContain('cpf_cnpj: z.string().refine(isValidDocument')
    expect(code).toContain('.email("E-mail inválido")')
    expect(code).toContain('razao_social: z.string()')
    expect(code).toContain('renda_mensal: z.coerce.number().min(0)')
  })

  it('gera Zod com enums para opções e NPS', () => {
    const code = generateZodSchema(nps!)
    expect(code).toContain('nota_nps: z.coerce.number().int().min(0).max(10)')
    expect(code).toContain('canal_compra: z.enum(["Loja física", "Site", "Aplicativo", "WhatsApp"])')
    expect(code).toContain('fatores: z.array(z.enum(')
  })

  it('gera interface TypeScript com campos opcionais', () => {
    const code = generateTsInterface(kyc!)
    expect(code).toContain('export interface CadastroKycFintechResponse {')
    expect(code).toContain('nome_completo: string')
    expect(code).toContain('razao_social?: string')
    expect(code).toContain('tipo_conta: "Pessoa Física" | "Pessoa Jurídica"')
    expect(code).toContain('renda_mensal: number')
  })
})

describe('importação de schema', () => {
  it('importa um schema exportado (ida e volta)', () => {
    const result = parseSchemaJson(schemaToJson(kyc!))
    expect(result.ok).toBe(true)
    if (result.ok) {
      expect(result.form.title).toBe(kyc!.title)
      expect(result.form.fields.map((f) => f.name)).toEqual(kyc!.fields.map((f) => f.name))
      expect(result.form.fields[3]!.condition?.field).toBe('tipo_conta')
    }
  })

  it('rejeita JSON malformado', () => {
    const result = parseSchemaJson('{ nope')
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.errors[0]).toMatch(/JSON inválido/)
  })

  it('rejeita schema sem título ou sem lista de campos', () => {
    const result = parseSchemaJson('{"fields": "x"}')
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.errors).toHaveLength(2)
    expect(parseSchemaJson('[]').ok).toBe(false)
  })

  it('rejeita tipos desconhecidos e campos sem rótulo', () => {
    const result = parseSchemaJson(JSON.stringify({ title: 'X', fields: [{ type: 'assinatura', label: 'A' }, { type: 'text' }] }))
    expect(result.ok).toBe(false)
    if (!result.ok) {
      expect(result.errors[0]).toMatch(/não é suportado/)
      expect(result.errors[1]).toMatch(/label/)
    }
  })

  it('rejeita condição que aponta para campo inexistente', () => {
    const result = parseSchemaJson(JSON.stringify({ title: 'X', fields: [{ type: 'text', label: 'A', name: 'a', condition: { field: 'zzz', operator: 'equals', value: '1' } }] }))
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.errors[0]).toMatch(/não existe/)
  })

  it('normaliza nomes técnicos duplicados', () => {
    const result = parseSchemaJson(JSON.stringify({ title: 'X', fields: [{ type: 'text', label: 'Nome' }, { type: 'text', label: 'Nome' }] }))
    expect(result.ok).toBe(true)
    if (result.ok) expect(result.form.fields.map((f) => f.name)).toEqual(['nome', 'nome_2'])
  })
})

describe('CSV', () => {
  it('escapa valores com separador, aspas e quebras de linha', () => {
    expect(escapeCsv('simples')).toBe('simples')
    expect(escapeCsv('a;b')).toBe('"a;b"')
    expect(escapeCsv('diz "oi"')).toBe('"diz ""oi"""')
    expect(escapeCsv(['a', 'b'])).toBe('a, b')
    expect(escapeCsv(null)).toBe('')
  })

  it('gera cabeçalho e linhas das respostas', () => {
    const responses = responsesForForm(createSampleResponses(), kyc!.id)
    const csv = responsesToCsv(kyc!, responses)
    const lines = csv.split('\n')
    expect(lines[0]).toMatch(/^Enviado em;Nome completo;CPF\/CNPJ/)
    expect(lines).toHaveLength(responses.length + 1)
  })
})

describe('dados de exemplo e analytics', () => {
  const all = createSampleResponses()

  it('gera respostas de exemplo com documentos válidos', () => {
    const kycResponses = responsesForForm(all, kyc!.id)
    expect(kycResponses.length).toBeGreaterThanOrEqual(15)
    for (const r of kycResponses) expect(isValidDocument(String(r.answers.cpf_cnpj))).toBe(true)
  })

  it('ordena respostas da mais recente para a mais antiga', () => {
    const list = responsesForForm(all, nps!.id)
    for (let i = 1; i < list.length; i += 1) expect(list[i - 1]!.submittedAt >= list[i]!.submittedAt).toBe(true)
  })

  it('calcula NPS e média de avaliação', () => {
    const list = responsesForForm(all, nps!.id)
    const stats = computeStats(nps!, list)
    expect(stats.total).toBe(list.length)
    expect(stats.npsScore).not.toBeNull()
    expect(stats.npsBreakdown!.promoters + stats.npsBreakdown!.passives + stats.npsBreakdown!.detractors).toBe(list.length)
    expect(stats.averageRating).toBeGreaterThan(0)
  })

  it('calcula estatísticas do KYC sem NPS', () => {
    const stats = computeStats(kyc!, responsesForForm(all, kyc!.id))
    expect(stats.npsScore).toBeNull()
    expect(stats.averageRating).toBe(4.2)
    expect(stats.completionRate).toBeGreaterThan(50)
  })

  it('monta distribuições por opções, notas e NPS', () => {
    const tipo = kyc!.fields.find((f) => f.name === 'tipo_conta')!
    const dist = distributionForField(tipo, responsesForForm(all, kyc!.id))
    expect(dist.map((d) => d.label)).toEqual(['Pessoa Física', 'Pessoa Jurídica'])
    expect(dist.reduce((a, d) => a + d.count, 0)).toBe(18)

    const npsField = nps!.fields.find((f) => f.type === 'nps')!
    expect(distributionForField(npsField, responsesForForm(all, nps!.id))).toHaveLength(11)

    const rating = kyc!.fields.find((f) => f.type === 'rating')!
    expect(distributionForField(rating, responsesForForm(all, kyc!.id))).toHaveLength(5)

    const renda = kyc!.fields.find((f) => f.name === 'renda_mensal')!
    expect(distributionForField(renda, responsesForForm(all, kyc!.id)).length).toBeGreaterThan(0)
  })

  it('filtra respostas por texto', () => {
    const list = responsesForForm(all, kyc!.id)
    expect(filterResponses(list, 'ana silva')).toHaveLength(1)
    expect(filterResponses(list, 'pessoa jurídica').length).toBe(5)
    expect(filterResponses(list, '')).toHaveLength(list.length)
  })
})
