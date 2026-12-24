# FormaFlow — Construtor Visual de Formulários

Construtor visual de formulários em React: monte formulários arrastando campos, defina validações e regras de visibilidade condicional, teste o formulário em uma pré-visualização interativa, analise as respostas e exporte o schema em JSON, Zod ou TypeScript.

![FormaFlow](docs/screenshot.png)

## Funcionalidades

### Editor visual em 3 painéis
- **Paleta de campos (esquerda)** com 12 tipos: Texto curto, Texto longo, E-mail, CPF/CNPJ, Telefone, Número/Moeda, Data, Seleção/Dropdown, Múltipla escolha (radio), Caixas de seleção (checkbox), Avaliação 1–5 estrelas e Escala NPS 0–10. Clique ou arraste para adicionar.
- **Canvas interativo (centro)**: reordene campos com drag-and-drop HTML5 ou pelos botões acessíveis de subir/descer, duplique, exclua e selecione o campo ativo. Pré-visualização em 1 ou 2 colunas e selo **Condicional** nos campos com regra de visibilidade.
- **Inspetor de propriedades (direita)**: rótulo, nome técnico (slug), placeholder, texto de ajuda, obrigatoriedade, largura (inteira/metade), formato número/moeda, validações específicas (mín./máx. de caracteres, valor mínimo/máximo, lista de opções com adicionar/remover/reordenar) e **regra de visibilidade condicional**: “Mostrar quando [campo] [igual a / diferente de / contém / maior ou igual a / menor ou igual a] [valor]”.

### Desfazer / Refazer
- Histórico completo de alterações com botões na barra superior e atalhos de teclado `Ctrl+Z`, `Ctrl+Y` e `Ctrl+Shift+Z`.

### Múltiplos formulários e modelos
- Já vem com 3 modelos brasileiros (o KYC abre ativo):
  1. **Cadastro KYC — Fintech**: nome, CPF/CNPJ, tipo de conta PF/PJ, razão social condicional para PJ, e-mail, renda mensal, avaliação.
  2. **Pesquisa NPS — Varejo**: nota NPS 0–10, motivo condicional para nota ≤ 6, canal de compra, recomendação.
  3. **Inscrição em Evento Tech**: dados pessoais, trilha, experiência e restrição alimentar condicional.
- Alterne entre formulários, crie um formulário em branco, carregue um modelo, duplique e exclua.

### Pré-visualização interativa
- Formulário renderizado com avaliação das condições em tempo real, máscaras de CPF/CNPJ e telefone e validação completa, incluindo **dígitos verificadores de CPF e CNPJ**.
- Barra de progresso de preenchimento e envio que salva as respostas localmente.

### Respostas e análises
- Respostas de exemplo pré-carregadas para os modelos.
- KPIs (total de respostas, NPS, avaliação média, taxa de preenchimento), gráficos de distribuição em SVG, tabela com busca e exportação CSV.

### Exportar código e JSON
- **Schema JSON** com copiar, baixar e **importação validada** (mensagens de erro para JSON inválido, tipos desconhecidos ou condições quebradas).
- **Schema Zod (TypeScript)** gerado automaticamente a partir dos campos e validações.
- **Interface TypeScript** das respostas.

### Experiência
- Tema claro/escuro, layout responsivo, rótulos ARIA, navegação por teclado e persistência em `localStorage`. Nenhum backend ou chave de API é necessário.

## Stack

- [React 19](https://react.dev/) + [TypeScript](https://www.typescriptlang.org/) (strict)
- [Vite](https://vite.dev/)
- [Tailwind CSS 3](https://tailwindcss.com/) com design tokens para temas claro e escuro
- [lucide-react](https://lucide.dev/) para ícones
- [Vitest](https://vitest.dev/) + [Testing Library](https://testing-library.com/) para testes
- ESLint
- GitHub Actions (lint, testes e build no Node 22)

## Estrutura de pastas

```
react-form-builder/
├── .github/workflows/ci.yml   # Pipeline de CI
├── docs/screenshot.png        # Captura de tela
├── public/                    # Favicon
├── src/
│   ├── components/            # Paleta, canvas, inspetor, pré-visualização, respostas, exportação
│   ├── data/                  # Tipos de campo, modelos e respostas de exemplo
│   ├── hooks/                 # Atalhos de histórico e área de transferência
│   ├── services/              # Persistência em localStorage
│   ├── store/                 # Reducer com histórico (undo/redo) e contexto
│   ├── test/                  # Setup do Vitest
│   ├── types/                 # Tipos do domínio
│   ├── utils/                 # Máscaras, CPF/CNPJ, condições, validação, codegen, CSV, analytics
│   ├── App.tsx
│   └── main.tsx
├── index.html
├── tailwind.config.js
└── vite.config.ts
```

## Como rodar

```bash
npm install
npm run dev      # ambiente de desenvolvimento
npm test         # testes unitários e de componentes (Vitest)
npm run lint     # ESLint
npm run build    # build de produção
npm run preview  # serve o build de produção
```

## Licença

MIT
