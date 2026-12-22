import { Plus } from 'lucide-react'

export default function PageHeader({ eyebrow, title, subtitle, actionLabel, onAction }) {
  return (
    <header className="page-header">
      <div>
        {eyebrow && <p className="eyebrow">{eyebrow}</p>}
        <h1>{title}</h1>
        {subtitle && <p className="subtitle">{subtitle}</p>}
      </div>
      {actionLabel && (
        <button type="button" className="primary-button" onClick={onAction}>
          <Plus size={17} />
          {actionLabel}
        </button>
      )}
    </header>
  )
}
