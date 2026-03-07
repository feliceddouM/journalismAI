export default function MetricCard({ label, value, format = 'number' }) {
  const display = format === 'decimal'
    ? Number(value).toLocaleString(undefined, { maximumFractionDigits: 1 })
    : Number(value).toLocaleString()

  return (
    <div className="card metric-card">
      <div className="value">{display}</div>
      <div className="label">{label}</div>
    </div>
  )
}
