import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { FolderKanban, CalendarDays, Users, ArrowUpRight, Pencil, Trash2, X } from 'lucide-react'
import PageHeader from '../components/PageHeader'
import EmptyState from '../components/EmptyState'
import LoadingSkeleton from '../components/LoadingSkeleton'
import { useAuth } from '../context/AuthContext'
import { getProjects, createProject, updateProject, deleteProject } from '../services/projectService'

export default function ProjectsPage() {
  const { user } = useAuth()
  const [projects, setProjects] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [modal, setModal] = useState(null)
  const [editing, setEditing] = useState(null)

  const loadProjects = async () => {
    setLoading(true)
    setError('')
    try {
      setProjects(await getProjects())
    } catch (loadError) {
      setError(loadError.message || 'Unable to load projects.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { loadProjects() }, [])

  const openCreate = () => {
    setEditing(null)
    setModal('create')
  }

  const openEdit = (project) => {
    setEditing(project)
    setModal('edit')
  }

  const submitProject = async (event) => {
    event.preventDefault()
    setError('')
    const data = new FormData(event.currentTarget)
    const project = {
      name: String(data.get('name') || '').trim(),
      description: String(data.get('description') || '').trim(),
      start_date: data.get('start_date') || null,
      end_date: data.get('end_date') || null,
    }
    if (!project.name) return

    try {
      if (editing) {
        await updateProject(editing.id, project)
      } else {
        await createProject(project, user.id)
      }
      setModal(null)
      setEditing(null)
      await loadProjects()
    } catch (saveError) {
      setError(saveError.message || 'Unable to save the project.')
    }
  }

  const removeProject = async (project) => {
    if (!window.confirm(`Delete "${project.name}"? This will also remove its tasks and discussions.`)) return
    try {
      await deleteProject(project.id)
      await loadProjects()
    } catch (deleteError) {
      setError(deleteError.message || 'Unable to delete the project.')
    }
  }

  const visibleProjects = projects.filter(project =>
    `${project.name} ${project.description || ''}`.toLowerCase().includes(search.toLowerCase())
  )

  return (
    <>
      <PageHeader
        eyebrow="WORKSPACE"
        title="Projects"
        subtitle="Create, organize and manage team projects"
        actionLabel="New project"
        onAction={openCreate}
      />
      {error && <div className="page-error">{error}</div>}
      {loading ? (
        <LoadingSkeleton cards={3} rows={2} />
      ) : visibleProjects.length === 0 ? (
        <section className="panel placeholder-panel">
          <EmptyState
            icon={FolderKanban}
            title={search ? 'No matching projects' : 'No projects yet'}
            description={search ? 'Try a different project name or description.' : 'Create your first project to start adding tasks and team members.'}
            actionLabel={!search ? 'Create project' : undefined}
            onAction={!search ? openCreate : undefined}
          />
        </section>
      ) : (
        <div className="project-toolbar">
          <input
            type="search"
            value={search}
            onChange={event => setSearch(event.target.value)}
            placeholder="Search projects..."
            aria-label="Search projects"
          />
          <div className="project-grid">
            {visibleProjects.map(project => (
              <article className="project-card" key={project.id}>
                <div className="project-card-head">
                  <div className="project-icon"><FolderKanban size={20} /></div>
                  <div className="project-actions">
                    <button type="button" onClick={() => openEdit(project)} aria-label={`Edit ${project.name}`}><Pencil size={15} /></button>
                    <button type="button" onClick={() => removeProject(project)} aria-label={`Delete ${project.name}`}><Trash2 size={15} /></button>
                  </div>
                </div>
                <h3>{project.name}</h3>
                <p className="project-description">{project.description || 'No description provided.'}</p>
                <div className="project-meta">
                  {project.start_date && <span><CalendarDays size={14} /> {project.start_date}</span>}
                  {project.end_date && <span>Due {project.end_date}</span>}
                  {!project.start_date && !project.end_date && <span><Users size={14} /> Project workspace</span>}
                </div>
                <Link className="card-action" to={`/projects/${project.id}`}>
                  Open project <ArrowUpRight size={15} />
                </Link>
              </article>
            ))}
          </div>
        </div>
      )}

      {modal && (
        <div className="modal-backdrop" onMouseDown={event => event.target === event.currentTarget && setModal(null)}>
          <div className="modal">
            <div className="modal-head">
              <h2>{editing ? 'Edit project' : 'Create project'}</h2>
              <button type="button" onClick={() => setModal(null)} aria-label="Close"><X size={18} /></button>
            </div>
            <form className="modal-form" onSubmit={submitProject}>
              <label>Project name<input name="name" defaultValue={editing?.name || ''} required /></label>
              <label>Description<textarea name="description" defaultValue={editing?.description || ''} rows="4" /></label>
              <div className="form-grid">
                <label>Start date<input name="start_date" type="date" defaultValue={editing?.start_date || ''} /></label>
                <label>End date<input name="end_date" type="date" defaultValue={editing?.end_date || ''} /></label>
              </div>
              <button className="primary-button" type="submit">{editing ? 'Save changes' : 'Create project'}</button>
            </form>
          </div>
        </div>
      )}
    </>
  )
}
