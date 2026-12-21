import type { Answers, FormResponse } from '../types'

/** Gerador pseudoaleatório determinístico (mulberry32) para dados de exemplo estáveis. */
function mulberry32(seed: number): () => number {
  let a = seed
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function cpfCheckDigits(base9: string): string {
  const calc = (digits: string, length: number): number => {
    let sum = 0
    for (let i = 0; i < length; i += 1) sum += Number(digits[i]) * (length + 1 - i)
    const rest = (sum * 10) % 11
    return rest === 10 ? 0 : rest
  }
  const d1 = calc(base9, 9)
  const d2 = calc(base9 + d1, 10)
  return `${base9}${d1}${d2}`
}

function cnpjCheckDigits(base12: string): string {
  const calc = (digits: string): number => {
    const weights = digits.length === 12 ? [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2] : [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]
    let sum = 0
    for (let i = 0; i < digits.length; i += 1) sum += Number(digits[i]) * (weights[i] ?? 0)
    const rest = sum % 11
    return rest < 2 ? 0 : 11 - rest
  }
  const d1 = calc(base12)
  const d2 = calc(base12 + d1)
  return `${base12}${d1}${d2}`
}

function formatCpf(d: string): string {
  return `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6, 9)}-${d.slice(9)}`
}

function formatCnpj(d: string): string {
  return `${d.slice(0, 2)}.${d.slice(2, 5)}.${d.slice(5, 8)}/${d.slice(8, 12)}-${d.slice(12)}`
}

function formatPhone(n: number): string {
  const ddds = ['11', '21', '31', '41', '51', '61', '71', '81', '85', '92']
  const ddd = ddds[n % ddds.length]
  const suffix = String(10000000 + ((n * 7919) % 89999999)).slice(0, 8)
  return `(${ddd}) 9${suffix.slice(0, 4)}-${suffix.slice(4)}`
}

const FIRST = ['Ana', 'Bruno', 'Carla', 'Diego', 'Eduarda', 'Felipe', 'Gabriela', 'Henrique', 'Isabela', 'João', 'Larissa', 'Marcos', 'Natália', 'Otávio', 'Patrícia', 'Rafael', 'Sofia', 'Thiago', 'Vanessa', 'Yasmin']
const LAST = ['Silva', 'Santos', 'Oliveira', 'Souza', 'Lima', 'Pereira', 'Costa', 'Rodrigues', 'Almeida', 'Nascimento', 'Araújo', 'Melo', 'Barbosa', 'Ribeiro']
const COMPANIES = ['Nova Era Distribuição Ltda', 'Atacado Bom Preço S.A.', 'TechVale Soluções ME', 'Padaria Estrela do Sul Ltda', 'Logística Norte Brasil S.A.']

function personName(i: number): string {
  return `${FIRST[i % FIRST.length]} ${LAST[(i * 3) % LAST.length]}`
}

function emailFor(name: string, i: number): string {
  const slug = name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, '.')
  return `${slug}${i}@email.com.br`
}

function isoDaysAgo(days: number, hour: number): string {
  const d = new Date(Date.UTC(2026, 11, 20, hour + 3, (days * 17) % 60))
  d.setUTCDate(d.getUTCDate() - days)
  return d.toISOString()
}

function pick<T>(list: readonly T[], rnd: () => number): T {
  return list[Math.floor(rnd() * list.length)] as T
}

function pickSome<T>(list: readonly T[], rnd: () => number, max = 3): T[] {
  const count = 1 + Math.floor(rnd() * max)
  const shuffled = [...list].sort(() => rnd() - 0.5)
  return shuffled.slice(0, count)
}

function kycResponses(): FormResponse[] {
  const rnd = mulberry32(101)
  const occupations = ['CLT', 'Autônomo(a)', 'Empresário(a)', 'Servidor(a) público(a)', 'Estudante', 'Aposentado(a)']
  return Array.from({ length: 18 }, (_, i) => {
    const pj = i % 4 === 1
    const name = personName(i)
    const answers: Answers = {
      nome_completo: name,
      cpf_cnpj: pj
        ? formatCnpj(cnpjCheckDigits(String(10000000 + i * 123457).slice(0, 8) + '0001'))
        : formatCpf(cpfCheckDigits(String(100000000 + i * 7654321).slice(0, 9))),
      tipo_conta: pj ? 'Pessoa Jurídica' : 'Pessoa Física',
      email: emailFor(name, i),
      celular: formatPhone(i + 3),
      renda_mensal: pj ? 25000 + Math.floor(rnd() * 120000) : 1800 + Math.floor(rnd() * 9000),
      ocupacao: pj ? 'Empresário(a)' : pick(occupations, rnd),
      avaliacao_cadastro: pick([5, 5, 4, 4, 4, 3, 5, 2], rnd),
    }
    if (pj) answers.razao_social = COMPANIES[i % COMPANIES.length] ?? COMPANIES[0] ?? ''
    else answers.data_nascimento = `${1970 + (i % 30)}-${String(1 + (i % 12)).padStart(2, '0')}-${String(1 + ((i * 5) % 27)).padStart(2, '0')}`
    return { id: `resp_kyc_${i}`, formId: 'form_tpl-kyc', submittedAt: isoDaysAgo(i, 9 + (i % 8)), answers }
  })
}

function npsResponses(): FormResponse[] {
  const rnd = mulberry32(202)
  const scores = [10, 9, 8, 9, 7, 10, 6, 9, 5, 8, 10, 3, 9, 7, 8, 10, 6, 9, 4, 8, 9, 10, 7, 2, 8]
  const reasons = ['Demora no caixa', 'Produto sem estoque', 'Atendimento pouco cordial', 'Preço acima do anunciado', 'Entrega atrasada']
  return scores.map((score, i) => {
    const name = personName(i + 5)
    const answers: Answers = {
      nota_nps: score,
      canal_compra: pick(['Loja física', 'Loja física', 'Site', 'Aplicativo', 'WhatsApp'], rnd),
      fatores: pickSome(['Preço', 'Atendimento', 'Variedade', 'Entrega', 'Qualidade'], rnd),
      frequencia: pick(['Primeira vez', 'Mensalmente', 'Semanalmente', 'Raramente'], rnd),
      avaliacao_atendimento: score >= 9 ? pick([5, 5, 4], rnd) : score >= 7 ? pick([4, 3], rnd) : pick([3, 2, 1], rnd),
      recomendacao: score >= 9 ? 'Sim, com certeza' : score >= 7 ? pick(['Sim, com certeza', 'Talvez'], rnd) : pick(['Talvez', 'Não'], rnd),
    }
    if (score <= 6) answers.motivo_nota = pick(reasons, rnd)
    if (i % 3 === 0) answers.email_retorno = emailFor(name, i)
    return { id: `resp_nps_${i}`, formId: 'form_tpl-nps', submittedAt: isoDaysAgo(Math.floor(i / 2), 10 + (i % 7)), answers }
  })
}

function eventResponses(): FormResponse[] {
  const rnd = mulberry32(303)
  const restrictions = ['Vegetariano', 'Vegano', 'Intolerância a lactose', 'Sem glúten']
  return Array.from({ length: 21 }, (_, i) => {
    const name = personName(i + 11)
    const restricted = i % 5 === 2
    const answers: Answers = {
      nome: name,
      email: emailFor(name, i),
      whatsapp: formatPhone(i + 1),
      empresa: pick(['Opah IT Consulting', 'Grupo Nova Era', 'Freelancer', 'Universidade Federal', 'Startup Hub'], rnd),
      trilha: pick(['Front-end', 'Front-end', 'Back-end', 'Mobile', 'Dados & IA', 'Produto & Design'], rnd),
      experiencia: pick(['Iniciante', 'Pleno', 'Pleno', 'Sênior'], rnd),
      tecnologias: pickSome(['React', 'Angular', 'TypeScript', 'Node.js', 'React Native', 'Python'], rnd, 3),
      possui_restricao: restricted ? 'Sim' : 'Não',
      expectativa: pick([5, 5, 4, 4, 3, 5], rnd),
    }
    if (restricted) answers.restricao_alimentar = pick(restrictions, rnd)
    return { id: `resp_evt_${i}`, formId: 'form_tpl-evento', submittedAt: isoDaysAgo(Math.floor(i / 3), 8 + (i % 9)), answers }
  })
}

export function createSampleResponses(): FormResponse[] {
  return [...kycResponses(), ...npsResponses(), ...eventResponses()]
}
