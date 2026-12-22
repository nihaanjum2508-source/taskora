import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { CalendarDays, Users, FolderKanban, Pencil } from 'lucide-react'
import PageHeader from '../components/PageHeader'
import LoadingSkeleton from '../components/LoadingSkeleton'
import EmptyState from '../components/EmptyState'
import { getProject } from '../services/projectService'

export default function ProjectDetailsPage() {
  const { projectId } = useParams()
  const navigate = useNavigate()
  const [project, setProject] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    getProject(projectId)
      .then(data => active && setProject(data))
      .catch(loadError => active && setError(loadError.message || 'Unable to load this project.'))
      .finally(() => active && setLoading(false))
    return () => { active = false }
  }, [projectId])

  if (loading) return <LoadingSkeleton cards={3} rows={3} />
  if (error) return <div className="page-error">{error}</div>
  if (!project) return <section className="panel placeholder-panel"><EmptyState icon={FolderKanban} title="Project not found" description="This project may have been removed or you may not have access." /></section>

  return (
    <>
      <PageHeader
        eyebrow="PROJECT"
        title={project.name}
        subtitle={project.description || 'No description provided'}
        actionLabel="Add task"
        onAction={() => navigate(`/tasks?projectId=${encodeURIComponent(project.id)}&addTask=1`)}
      />
      <div className="project-detail-grid">
        <section className="panel project-detail-main">
          <div className="panel-head"><div><h2>Project overview</h2><p>Dates and current setup</p></div><Link className="icon-button" to="/projects" aria-label="Back to projects"><Pencil size={16} /></Link></div>
          <div className="detail-list">
            <div><CalendarDays size={17} /><span><small>Start date</small><strong>{project.start_date || 'Not set'}</strong></span></div>
            <div><CalendarDays size={17} /><span><small>End date</small><strong>{project.end_date || 'Not set'}</strong></span></div>
            <div><Users size={17} /><span><small>Team members</small><strong>Manage in Team page</strong></span></div>
          </div>
        </section>
        <section className="panel">
          <div className="panel-head"><div><h2>Project workspace</h2><p>Available features</p></div></div>
          <div className="detail-actions">
            <Link to="/tasks">View tasks</Link>
            <Link to="/kanban">Open Kanban board</Link>
            <Link to="/chat">Open team chat</Link>
            <Link to="/files">Manage files</Link>
          </div>
        </section>
      </div>
    </>
  )
}
