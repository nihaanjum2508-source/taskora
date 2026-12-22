export default function LoadingSkeleton() {
  return (
    <div className="loading-shell">
      <div className="loading-state" role="status" aria-label="Loading page content">
        <span className="loading-spinner" aria-hidden="true" />
        <span>Loading your workspace...</span>
      </div>
    </div>
  )
}
