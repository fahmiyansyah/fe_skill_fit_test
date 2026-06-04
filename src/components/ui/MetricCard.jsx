export function MetricCard({ hint, label, value }) {
  return (
    <article className="metric-card">
      <span className="metric-card__label">{label}</span>
      <strong className="metric-card__value">{value}</strong>
      {hint ? <div className="metric-card__hint">{hint}</div> : null}
    </article>
  )
}
