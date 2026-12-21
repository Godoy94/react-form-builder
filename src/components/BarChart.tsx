import type { DistributionItem } from '../utils/analytics'

interface BarChartProps {
  title: string
  items: DistributionItem[]
}

/** Gráfico de barras horizontais em SVG puro. */
export function BarChart({ title, items }: BarChartProps) {
  const rowHeight = 30
  const labelWidth = 132
  const valueWidth = 64
  const width = 520
  const chartWidth = width - labelWidth - valueWidth
  const height = Math.max(items.length, 1) * rowHeight
  const max = Math.max(...items.map((i) => i.count), 1)

  return (
    <figure className="panel p-4">
      <figcaption className="mb-3 truncate text-sm font-semibold" title={title}>
        {title}
      </figcaption>
      {items.length === 0 ? (
        <p className="text-sm text-muted">Sem dados para exibir.</p>
      ) : (
        <svg viewBox={`0 0 ${width} ${height}`} className="h-auto w-full" role="img" aria-label={`Distribuição: ${title}`}>
          {items.map((item, i) => {
            const y = i * rowHeight
            const barW = Math.max((item.count / max) * chartWidth, item.count > 0 ? 4 : 0)
            const label = item.label.length > 18 ? `${item.label.slice(0, 17)}…` : item.label
            return (
              <g key={item.label}>
                <title>{`${item.label}: ${item.count} (${item.percent}%)`}</title>
                <text x={labelWidth - 10} y={y + rowHeight / 2} textAnchor="end" dominantBaseline="central" className="fill-muted text-[12px]">
                  {label}
                </text>
                <rect x={labelWidth} y={y + 7} width={chartWidth} height={rowHeight - 14} rx={6} className="fill-line/60" />
                <rect x={labelWidth} y={y + 7} width={barW} height={rowHeight - 14} rx={6} fill="url(#ff-bar)" />
                <text x={width - 4} y={y + rowHeight / 2} textAnchor="end" dominantBaseline="central" className="fill-ink text-[12px] font-semibold">
                  {item.count} · {item.percent}%
                </text>
              </g>
            )
          })}
          <defs>
            <linearGradient id="ff-bar" x1="0" x2="1">
              <stop offset="0" stopColor="#6366f1" />
              <stop offset="1" stopColor="#a855f7" />
            </linearGradient>
          </defs>
        </svg>
      )}
    </figure>
  )
}
