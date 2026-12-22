export default function MetricCard({ icon: Icon, label, value, color = 'indigo' }) {
  return (
    <article className="metric-card">
      <div className={`metric-icon ${color}`}>
        {Icon && <Icon size={20} strokeWidth={1.8} />}
      </div>
      <div>
        <p>{label}</p>
        <strong>{value}</strong>
      </div>
    </article>
  )
}
