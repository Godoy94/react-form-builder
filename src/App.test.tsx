import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'
import App from './App'
import { STORAGE_KEYS } from './services/storage'

function setup() {
  const user = userEvent.setup()
  render(<App />)
  return user
}

const canvasFields = () => screen.getAllByTestId(/^canvas-field-/)

beforeEach(() => {
  localStorage.clear()
})

describe('Editor', () => {
  it('abre com o modelo KYC e os 3 painéis', () => {
    setup()
    expect(screen.getByRole('heading', { name: 'Campos' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Formulário' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Propriedades' })).toBeInTheDocument()
    expect(screen.getByLabelText('Título do formulário')).toHaveValue('Cadastro KYC — Fintech')
    expect(canvasFields()).toHaveLength(10)
    expect(screen.getAllByRole('button', { name: /^Adicionar campo:/ })).toHaveLength(12)
  })

  it('adiciona um campo ao clicar na paleta e o seleciona no inspetor', async () => {
    const user = setup()
    await user.click(screen.getByRole('button', { name: 'Adicionar campo: Telefone' }))
    expect(canvasFields()).toHaveLength(11)
    expect(screen.getByLabelText('Rótulo')).toHaveValue('Telefone')
  })

  it('edita o rótulo pelo inspetor', async () => {
    const user = setup()
    await user.click(within(screen.getByTestId('canvas-field-nome_completo')).getByRole('button', { pressed: false }))
    const label = screen.getByLabelText('Rótulo')
    await user.clear(label)
    await user.type(label, 'Seu nome')
    expect(screen.getByTestId('canvas-field-nome_completo')).toHaveTextContent('Seu nome')
  })

  it('alterna obrigatoriedade e largura pelo inspetor', async () => {
    const user = setup()
    await user.click(within(screen.getByTestId('canvas-field-ocupacao')).getByRole('button', { name: 'Ocupação' }))
    const toggle = screen.getByRole('switch', { name: 'Obrigatório' })
    expect(toggle).toHaveAttribute('aria-checked', 'false')
    await user.click(toggle)
    expect(toggle).toHaveAttribute('aria-checked', 'true')
    await user.click(screen.getByRole('radio', { name: 'Inteira (1/1)' }))
    expect(screen.getByRole('radio', { name: 'Inteira (1/1)' })).toHaveAttribute('aria-checked', 'true')
  })

  it('gerencia opções de um campo de seleção', async () => {
    const user = setup()
    await user.click(within(screen.getByTestId('canvas-field-ocupacao')).getByRole('button', { name: 'Ocupação' }))
    expect(screen.getAllByLabelText(/^Opção \d+$/)).toHaveLength(6)
    await user.click(screen.getByRole('button', { name: 'Adicionar opção' }))
    expect(screen.getAllByLabelText(/^Opção \d+$/)).toHaveLength(7)
    await user.click(screen.getByRole('button', { name: 'Remover opção 7' }))
    expect(screen.getAllByLabelText(/^Opção \d+$/)).toHaveLength(6)
    await user.click(screen.getByRole('button', { name: 'Mover opção 1 para baixo' }))
    expect(screen.getByLabelText('Opção 1')).toHaveValue('Autônomo(a)')
  })

  it('exibe e edita a regra condicional', async () => {
    const user = setup()
    const razao = screen.getByTestId('canvas-field-razao_social')
    expect(within(razao).getByText('Condicional')).toBeInTheDocument()
    await user.click(within(razao).getByRole('button', { pressed: false }))
    expect(screen.getByRole('switch', { name: 'Exibir condicionalmente' })).toHaveAttribute('aria-checked', 'true')
    expect(screen.getByLabelText('Campo controlador')).toHaveValue('tipo_conta')
    await user.selectOptions(screen.getByLabelText('Operador'), 'not_equals')
    expect(screen.getByTestId('canvas-field-razao_social')).toHaveTextContent('diferente de')
  })

  it('reordena campos com os botões acessíveis', async () => {
    const user = setup()
    expect(within(canvasFields()[0]!).getByRole('button', { name: /para cima/ })).toBeDisabled()
    await user.click(screen.getByRole('button', { name: 'Mover CPF/CNPJ para cima' }))
    expect(canvasFields()[0]).toHaveAttribute('data-testid', 'canvas-field-cpf_cnpj')
    await user.click(screen.getByRole('button', { name: 'Mover CPF/CNPJ para baixo' }))
    expect(canvasFields()[1]).toHaveAttribute('data-testid', 'canvas-field-cpf_cnpj')
  })

  it('duplica e exclui campos', async () => {
    const user = setup()
    await user.click(screen.getByRole('button', { name: 'Duplicar E-mail' }))
    expect(screen.getByTestId('canvas-field-email_2')).toBeInTheDocument()
    await user.click(within(screen.getByTestId('canvas-field-email')).getByRole('button', { name: 'Excluir E-mail' }))
    expect(screen.queryByTestId('canvas-field-email')).not.toBeInTheDocument()
    expect(canvasFields()).toHaveLength(10)
  })

  it('desfaz e refaz pela barra de ferramentas', async () => {
    const user = setup()
    expect(screen.getByRole('button', { name: 'Desfazer (Ctrl+Z)' })).toBeDisabled()
    await user.click(screen.getByRole('button', { name: 'Adicionar campo: Data' }))
    expect(canvasFields()).toHaveLength(11)
    await user.click(screen.getByRole('button', { name: 'Desfazer (Ctrl+Z)' }))
    expect(canvasFields()).toHaveLength(10)
    await user.click(screen.getByRole('button', { name: 'Refazer (Ctrl+Y)' }))
    expect(canvasFields()).toHaveLength(11)
  })

  it('desfaz com Ctrl+Z e refaz com Ctrl+Shift+Z e Ctrl+Y', async () => {
    const user = setup()
    await user.click(screen.getByRole('button', { name: 'Excluir Celular' }))
    expect(canvasFields()).toHaveLength(9)
    await user.keyboard('{Control>}z{/Control}')
    expect(canvasFields()).toHaveLength(10)
    await user.keyboard('{Control>}y{/Control}')
    expect(canvasFields()).toHaveLength(9)
    await user.keyboard('{Control>}z{/Control}')
    await user.keyboard('{Control>}{Shift>}z{/Shift}{/Control}')
    expect(canvasFields()).toHaveLength(9)
  })

  it('alterna o layout entre 1 e 2 colunas', async () => {
    const user = setup()
    await user.click(screen.getByRole('button', { name: '1 coluna' }))
    expect(screen.getByRole('button', { name: '1 coluna' })).toHaveAttribute('aria-pressed', 'true')
    await user.click(screen.getByRole('button', { name: '2 colunas' }))
    expect(screen.getByRole('button', { name: '2 colunas' })).toHaveAttribute('aria-pressed', 'true')
  })

  it('edita o título do formulário', async () => {
    const user = setup()
    const title = screen.getByLabelText('Título do formulário')
    await user.clear(title)
    await user.type(title, 'KYC 2027')
    expect(title).toHaveValue('KYC 2027')
  })
})

describe('Formulários e modelos', () => {
  it('alterna para outro formulário pelo menu', async () => {
    const user = setup()
    await user.click(screen.getByRole('button', { name: /Cadastro KYC — Fintech/ }))
    await user.click(screen.getByRole('menuitemradio', { name: /Pesquisa NPS — Varejo/ }))
    expect(screen.getByLabelText('Título do formulário')).toHaveValue('Pesquisa NPS — Varejo')
    expect(screen.getByTestId('canvas-field-nota_nps')).toBeInTheDocument()
  })

  it('cria formulário em branco e mostra estado vazio', async () => {
    const user = setup()
    await user.click(screen.getByRole('button', { name: /Cadastro KYC — Fintech/ }))
    await user.click(screen.getByRole('menuitem', { name: /Formulário em branco/ }))
    expect(screen.getByText('Seu formulário está vazio')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Adicionar campo: Texto curto' }))
    expect(canvasFields()).toHaveLength(1)
  })

  it('carrega um modelo, duplica e exclui formulários', async () => {
    const user = setup()
    await user.click(screen.getByRole('button', { name: /Cadastro KYC — Fintech/ }))
    await user.click(screen.getByRole('menuitem', { name: 'Inscrição em Evento Tech' }))
    expect(screen.getByLabelText('Título do formulário')).toHaveValue('Inscrição em Evento Tech (2)')

    await user.click(screen.getByRole('button', { name: /Inscrição em Evento Tech \(2\)/ }))
    await user.click(screen.getByRole('menuitem', { name: 'Duplicar' }))
    expect(screen.getByLabelText('Título do formulário')).toHaveValue('Inscrição em Evento Tech (2) (cópia)')

    await user.click(screen.getByRole('button', { name: /Inscrição em Evento Tech \(2\) \(cópia\)/ }))
    await user.click(screen.getByRole('menuitem', { name: 'Excluir' }))
    await user.click(screen.getByRole('menuitem', { name: 'Confirmar exclusão' }))
    expect(screen.getByLabelText('Título do formulário')).toHaveValue('Inscrição em Evento Tech (2)')
  })

  it('persiste alterações no localStorage', async () => {
    const user = setup()
    await user.click(screen.getByRole('button', { name: 'Adicionar campo: Data' }))
    await waitFor(() => {
      const stored = JSON.parse(localStorage.getItem(STORAGE_KEYS.forms) ?? '[]') as { fields: unknown[] }[]
      expect(stored[0]!.fields).toHaveLength(11)
    })
  })
})

describe('Pré-visualização', () => {
  async function openPreview(user: ReturnType<typeof userEvent.setup>) {
    await user.click(screen.getByRole('button', { name: 'Pré-visualização' }))
  }

  it('aplica lógica condicional em tempo real', async () => {
    const user = setup()
    await openPreview(user)
    expect(screen.queryByTestId('preview-field-razao_social')).not.toBeInTheDocument()
    expect(screen.queryByTestId('preview-field-data_nascimento')).not.toBeInTheDocument()
    await user.click(screen.getByRole('radio', { name: 'Pessoa Física' }))
    expect(screen.getByTestId('preview-field-data_nascimento')).toBeInTheDocument()
    await user.click(screen.getByRole('radio', { name: 'Pessoa Jurídica' }))
    expect(screen.getByTestId('preview-field-razao_social')).toBeInTheDocument()
    expect(screen.queryByTestId('preview-field-data_nascimento')).not.toBeInTheDocument()
  })

  it('aplica máscaras de CPF/CNPJ e telefone', async () => {
    const user = setup()
    await openPreview(user)
    const doc = screen.getByLabelText(/CPF\/CNPJ/)
    await user.type(doc, '52998224725')
    expect(doc).toHaveValue('529.982.247-25')
    await user.clear(doc)
    await user.type(doc, '11222333000181')
    expect(doc).toHaveValue('11.222.333/0001-81')
    const phone = screen.getByLabelText(/Celular/)
    await user.type(phone, '11987654321')
    expect(phone).toHaveValue('(11) 98765-4321')
  })

  it('mostra erros de obrigatórios e de CPF inválido ao enviar', async () => {
    const user = setup()
    await openPreview(user)
    await user.click(screen.getByRole('radio', { name: 'Pessoa Física' }))
    await user.type(screen.getByLabelText(/CPF\/CNPJ/), '12345678900')
    await user.click(screen.getByRole('button', { name: 'Enviar resposta' }))
    expect(screen.getByText(/CPF\/CNPJ inválido/)).toBeInTheDocument()
    expect(screen.getAllByText('Este campo é obrigatório.').length).toBeGreaterThan(2)
    expect(screen.getByText(/Corrija \d+ campos antes de enviar/)).toBeInTheDocument()
  })

  it('atualiza a barra de progresso conforme o preenchimento', async () => {
    const user = setup()
    await openPreview(user)
    expect(screen.getByTestId('progress-percent')).toHaveTextContent('0%')
    await user.type(screen.getByLabelText(/Nome completo/), 'Maria Souza')
    expect(screen.getByTestId('progress-percent')).toHaveTextContent('17%')
  })

  it('envia uma resposta válida e a registra em Respostas', async () => {
    const user = setup()
    await openPreview(user)
    await user.click(screen.getByRole('radio', { name: 'Pessoa Física' }))
    await user.type(screen.getByLabelText(/Nome completo/), 'Maria Souza')
    await user.type(screen.getByLabelText(/CPF\/CNPJ/), '52998224725')
    await user.type(screen.getByLabelText(/^E-mail/), 'maria@email.com.br')
    await user.type(screen.getByLabelText(/Celular/), '11987654321')
    await user.type(screen.getByLabelText(/Data de nascimento/), '1994-03-10')
    await user.type(screen.getByLabelText(/Renda mensal/), '4500')
    await user.click(screen.getByRole('button', { name: 'Enviar resposta' }))
    expect(await screen.findByText('Resposta enviada com sucesso!')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /^Respostas/ }))
    expect(screen.getByText('Total de respostas').parentElement).toHaveTextContent('19')
    expect(screen.getByText('Maria Souza')).toBeInTheDocument()
  })

  it('mostra o campo de motivo no NPS apenas para notas até 6', async () => {
    const user = setup()
    await user.click(screen.getByRole('button', { name: /Cadastro KYC — Fintech/ }))
    await user.click(screen.getByRole('menuitemradio', { name: /Pesquisa NPS — Varejo/ }))
    await openPreview(user)
    expect(screen.queryByTestId('preview-field-motivo_nota')).not.toBeInTheDocument()
    await user.click(screen.getByRole('radio', { name: 'Nota 4' }))
    expect(screen.getByTestId('preview-field-motivo_nota')).toBeInTheDocument()
    await user.click(screen.getByRole('radio', { name: 'Nota 9' }))
    expect(screen.queryByTestId('preview-field-motivo_nota')).not.toBeInTheDocument()
  })
})

describe('Respostas', () => {
  it('mostra KPIs, gráficos e tabela com respostas de exemplo', async () => {
    const user = setup()
    await user.click(screen.getByRole('button', { name: /^Respostas/ }))
    expect(screen.getByText('Total de respostas')).toBeInTheDocument()
    expect(screen.getByText('Total de respostas').parentElement).toHaveTextContent('18')
    expect(screen.getByText('4,2 / 5')).toBeInTheDocument()
    expect(screen.getAllByRole('img', { name: /^Distribuição:/ }).length).toBeGreaterThan(1)
    expect(screen.getByRole('heading', { name: /Respostas individuais/ })).toHaveTextContent('Respostas individuais (18)')
  })

  it('busca respostas na tabela', async () => {
    const user = setup()
    await user.click(screen.getByRole('button', { name: /^Respostas/ }))
    await user.type(screen.getByLabelText('Buscar respostas'), 'Bruno')
    expect(screen.getByRole('heading', { name: /Respostas individuais/ })).toHaveTextContent('Respostas individuais (1)')
    await user.clear(screen.getByLabelText('Buscar respostas'))
    await user.type(screen.getByLabelText('Buscar respostas'), 'zzzzzz')
    expect(screen.getByText('Nenhuma resposta corresponde à busca.')).toBeInTheDocument()
  })

  it('exclui uma resposta', async () => {
    const user = setup()
    await user.click(screen.getByRole('button', { name: /^Respostas/ }))
    await user.click(screen.getAllByRole('button', { name: /^Excluir resposta de/ })[0]!)
    expect(screen.getByRole('heading', { name: /Respostas individuais/ })).toHaveTextContent('Respostas individuais (17)')
  })

  it('mostra o NPS no formulário de pesquisa', async () => {
    const user = setup()
    await user.click(screen.getByRole('button', { name: /Cadastro KYC — Fintech/ }))
    await user.click(screen.getByRole('menuitemradio', { name: /Pesquisa NPS — Varejo/ }))
    await user.click(screen.getByRole('button', { name: /^Respostas/ }))
    expect(screen.getByText('NPS')).toBeInTheDocument()
    expect(screen.getByText(/promotores/)).toBeInTheDocument()
  })
})

describe('Exportar', () => {
  it('alterna entre JSON, Zod e interface TypeScript', async () => {
    const user = setup()
    await user.click(screen.getByRole('button', { name: 'Exportar' }))
    expect(screen.getByTestId('export-code')).toHaveTextContent('"schemaVersion": 1')
    await user.click(screen.getByRole('tab', { name: 'Schema Zod (TypeScript)' }))
    expect(screen.getByTestId('export-code')).toHaveTextContent('cadastroKycFintechSchema')
    await user.click(screen.getByRole('tab', { name: 'Interface TypeScript' }))
    expect(screen.getByTestId('export-code')).toHaveTextContent('interface CadastroKycFintechResponse')
  })

  it('importa um schema JSON válido como novo formulário', async () => {
    const user = setup()
    await user.click(screen.getByRole('button', { name: 'Exportar' }))
    const json = JSON.stringify({ title: 'Importado', fields: [{ type: 'text', label: 'Apelido', required: true }] })
    await user.click(screen.getByLabelText('JSON do schema'))
    await user.paste(json)
    await user.click(screen.getByRole('button', { name: 'Importar' }))
    expect(screen.getByLabelText('Título do formulário')).toHaveValue('Importado')
    expect(screen.getByTestId('canvas-field-apelido')).toBeInTheDocument()
  })

  it('mostra erros ao importar JSON inválido', async () => {
    const user = setup()
    await user.click(screen.getByRole('button', { name: 'Exportar' }))
    await user.click(screen.getByLabelText('JSON do schema'))
    await user.paste('{ "title": ')
    await user.click(screen.getByRole('button', { name: 'Importar' }))
    expect(screen.getByRole('alert')).toHaveTextContent('JSON inválido')
  })
})

describe('Tema', () => {
  it('alterna entre tema claro e escuro e persiste a escolha', async () => {
    const user = setup()
    expect(document.documentElement.classList.contains('dark')).toBe(false)
    await user.click(screen.getByRole('button', { name: 'Ativar tema escuro' }))
    expect(document.documentElement.classList.contains('dark')).toBe(true)
    expect(localStorage.getItem(STORAGE_KEYS.theme)).toBe('"dark"')
    await user.click(screen.getByRole('button', { name: 'Ativar tema claro' }))
    expect(document.documentElement.classList.contains('dark')).toBe(false)
  })
})
