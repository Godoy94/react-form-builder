let counter = 0

/** Gera um identificador único e curto. */
export function createId(prefix = 'id'): string {
  counter = (counter + 1) % 1_000_000
  const random = Math.random().toString(36).slice(2, 8)
  return `${prefix}_${Date.now().toString(36)}${counter.toString(36)}${random}`
}
