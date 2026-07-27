interface Props {
  n: number
  label: string
  tone?: 'accent' | 'positive'
  size?: number
}

/** Ячейка числовой статистики (используется в полосках на Home/TopicDetail/Stats). */
export function StatCell({ n, label, tone, size = 26 }: Props) {
  const color =
    tone === 'accent'
      ? 'var(--accent)'
      : tone === 'positive'
        ? 'var(--positive)'
        : 'var(--text-primary)'
  return (
    <div className="stat-cell">
      <div className="num" style={{ fontSize: size, fontWeight: 600, color }}>
        {n}
      </div>
      <div className="muted" style={{ fontSize: 12 }}>
        {label}
      </div>
    </div>
  )
}
