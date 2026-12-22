import EmptyState from '../components/EmptyState'
import PageHeader from '../components/PageHeader'

export default function PlaceholderPage({ title, subtitle, eyebrow, icon, description, actionLabel }) {
  return (
    <>
      <PageHeader eyebrow={eyebrow} title={title} subtitle={subtitle} actionLabel={actionLabel} />
      <section className="panel placeholder-panel">
        <EmptyState
          icon={icon}
          title={title}
          description={description}
          actionLabel={actionLabel ? `Create ${actionLabel.toLowerCase()}` : undefined}
        />
      </section>
    </>
  )
}
