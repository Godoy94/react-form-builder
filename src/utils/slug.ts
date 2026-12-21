/** Converte um texto livre em um slug snake_case sem acentos. */
export function slugify(input: string): string {
  const slug = input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
  if (!slug) return 'campo'
  return /^[0-9]/.test(slug) ? `campo_${slug}` : slug
}

/** Garante que o slug seja único dentro da lista de nomes existentes. */
export function uniqueSlug(base: string, existing: readonly string[]): string {
  const root = slugify(base)
  if (!existing.includes(root)) return root
  let i = 2
  while (existing.includes(`${root}_${i}`)) i += 1
  return `${root}_${i}`
}

/** Converte snake_case em PascalCase (para nomes de tipos TypeScript). */
export function toPascalCase(input: string): string {
  const parts = slugify(input).split('_').filter(Boolean)
  const name = parts.map((p) => p.charAt(0).toUpperCase() + p.slice(1)).join('')
  return name || 'Formulario'
}

/** Converte snake_case em camelCase. */
export function toCamelCase(input: string): string {
  const pascal = toPascalCase(input)
  return pascal.charAt(0).toLowerCase() + pascal.slice(1)
}
