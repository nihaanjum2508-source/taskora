import { useEffect, useState } from 'react'
import { Columns3, CalendarDays, GripVertical } from 'lucide-react'
import PageHeader from '../components/PageHeader'
import EmptyState from '../components/EmptyState'
import LoadingSkeleton from '../components/LoadingSkeleton'
import { getProjects } from '../services/projectService'
import { getTasks, updateTask } from '../services/taskService'

const columns = [
  ['todo', 'To Do'],
  ['progress', 'In Progress'],
  ['completed', 'Completed'],
]

export default function KanbanPage() {
  const [projects, setProjects] = useState([])
  const [projectId, setProjectId] = useState('')
  const [tasks, setTasks] = useState([])
  const [draggedId, setDraggedId] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    getProjects()
      .then(data => {
        setProjects(data)
        if (data[0]) setProjectId(data[0].id)
      })
      .catch(loadError => setError(loadError.message || 'Unable to load projects.'))
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => {
    if (!projectId) return
    getTasks(projectId)
      .then(setTasks)
      .catch(loadError => setError(loadError.message || 'Unable to load tasks.'))
  }, [projectId])

  const moveTask = async (taskId, status) => {
    const task = tasks.find(item => item.id === taskId)
    if (!task || task.status === status) return
    setTasks(previous => previous.map(item => item.id === taskId ? { ...item, status } : item))
    try {
      await updateTask(taskId, projectId, { status })
    } catch (moveError) {
      setError(moveError.message || 'Unable to update the task status.')
      setTasks(previous => previous.map(item => item.id === taskId ? { ...item, status: task.status } : item))
    }
  }

  if (loading) return <LoadingSkeleton cards={3} rows={3} />

  return (
    <>
      <PageHeader eyebrow="BOARD" title="Kanban Board" subtitle="Drag tasks across columns to update progress" />
      {error && <div className="page-error">{error}</div>}
      {projects.length === 0 ? (
        <section className="panel placeholder-panel">
          <EmptyState icon={Columns3} title="No project selected" description="Create a project and tasks before using the Kanban board." />
        </section>
      ) : (
        <>
          <div className="kanban-project-select">
            <label>Project<select value={projectId} onChange={event => setProjectId(event.target.value)}>{projects.map(project => <option value={project.id} key={project.id}>{project.name}</option>)}</select></label>
          </div>
          <div className="kanban">
            {columns.map(([status, label]) => (
              <section
                className="kanban-column"
                key={status}
                onDragOver={event => event.preventDefault()}
                onDrop={event => {
                  event.preventDefault()
                  if (draggedId) moveTask(draggedId, status)
                  setDraggedId(null)
                }}
              >
                <div className="column-head">
                  <div><span className={`column-dot ${status}`} />{label}</div>
                  <b>{tasks.filter(task => task.status === status).length}</b>
                </div>
                <div className="task-stack">
                  {tasks.filter(task => task.status === status).map(task => (
                    <article
                      className="kanban-card"
                      draggable
                      onDragStart={() => setDraggedId(task.id)}
                      onDragEnd={() => setDraggedId(null)}
                      key={task.id}
                    >
                      <div className="kanban-card-top">
                        <span className={`badge ${task.priority}`}>{task.priority}</span>
                        <GripVertical size={16} />
                      </div>
                      <h3>{task.title}</h3>
                      {task.description && <p>{task.description}</p>}
                      <div className="kanban-card-foot">
                        <span>{task.due_date ? <><CalendarDays size={14} /> {task.due_date}</> : 'No deadline'}</span>
                        <div className="tiny-avatar">{(task.assignee?.full_name || 'U').slice(0, 2).toUpperCase()}</div>
                      </div>
                    </article>
                  ))}
                  {tasks.filter(task => task.status === status).length === 0 && (
                    <div className="empty-drop">Drop task here</div>
                  )}
                </div>
              </section>
            ))}
          </div>
        </>
      )}
    </>
  )
}
