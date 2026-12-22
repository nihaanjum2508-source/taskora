import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { ListChecks, Pencil, Trash2, X, CalendarDays } from 'lucide-react'
import PageHeader from '../components/PageHeader'
import EmptyState from '../components/EmptyState'
import LoadingSkeleton from '../components/LoadingSkeleton'
import { useAuth } from '../context/AuthContext'
import { getProjects } from '../services/projectService'
import { getProjectMembers } from '../services/teamService'
import { getTasks, createTask, updateTask, deleteTask } from '../services/taskService'

const statuses = [
  ['todo', 'To Do'],
  ['progress', 'In Progress'],
  ['completed', 'Completed'],
]

export default function TasksPage() {
  const { user } = useAuth()
  const [searchParams] = useSearchParams()
  const requestedProjectId = searchParams.get('projectId')
  const openCreateTask = searchParams.get('addTask') === '1'
  const [projects, setProjects] = useState([])
  const [projectId, setProjectId] = useState('')
  const [members, setMembers] = useState([])
  const [tasks, setTasks] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [modal, setModal] = useState(null)
  const [editing, setEditing] = useState(null)
  const [priorityFilter, setPriorityFilter] = useState('all')
  const [search, setSearch] = useState('')

  useEffect(() => {
    getProjects()
      .then(data => {
        setProjects(data)
        const requestedProject = data.find(project => project.id === requestedProjectId)
        if (requestedProject) {
          setProjectId(requestedProject.id)
          if (openCreateTask) setModal('task')
        } else if (data[0]) {
          setProjectId(data[0].id)
        }
      })
      .catch(loadError => setError(loadError.message || 'Unable to load projects.'))
      .finally(() => setLoading(false))
  }, [requestedProjectId, openCreateTask])

  const loadTasks = async (selectedProjectId) => {
    if (!selectedProjectId) return
    try {
      setTasks(await getTasks(selectedProjectId))
    } catch (loadError) {
      setError(loadError.message || 'Unable to load tasks.')
    }
  }

  useEffect(() => {
    if (!projectId) return
    loadTasks(projectId)
    getProjectMembers(projectId)
      .then(setMembers)
      .catch(() => setMembers([]))
  }, [projectId])

  const submitTask = async (event) => {
    event.preventDefault()
    setError('')
    const data = new FormData(event.currentTarget)
    const assigneeId = data.get('assignee_id') || null
    const member = members.find(item => item.user_id === assigneeId)
    const values = {
      project_id: projectId,
      title: String(data.get('title') || '').trim(),
      description: String(data.get('description') || '').trim(),
      assignee_id: assigneeId,
      assignee_name: member?.profiles?.full_name || '',
      priority: data.get('priority'),
      status: data.get('status'),
      due_date: data.get('due_date') || null,
      created_by: user.id,
    }
    if (!values.title) return

    try {
      if (editing) {
        await updateTask(editing.id, projectId, values)
      } else {
        await createTask(values)
      }
      setModal(null)
      setEditing(null)
      await loadTasks(projectId)
    } catch (saveError) {
      setError(saveError.message || 'Unable to save the task.')
    }
  }

  const removeTask = async (task) => {
    if (!window.confirm(`Delete "${task.title}"?`)) return
    try {
      await deleteTask(task.id, projectId)
      await loadTasks(projectId)
    } catch (deleteError) {
      setError(deleteError.message || 'Unable to delete the task.')
    }
  }

  const filteredTasks = tasks.filter(task =>
    (priorityFilter === 'all' || task.priority === priorityFilter) &&
    `${task.title} ${task.description || ''}`.toLowerCase().includes(search.toLowerCase())
  )

  if (loading) return <LoadingSkeleton cards={3} rows={4} />

  return (
    <>
      <PageHeader
        eyebrow="WORKFLOW"
        title="Task Management"
        subtitle="Create tasks, assign owners and track deadlines"
        actionLabel={projects.length ? 'Create task' : undefined}
        onAction={() => { setEditing(null); setModal('task') }}
      />
      {error && <div className="page-error">{error}</div>}
      {projects.length === 0 ? (
        <section className="panel placeholder-panel">
          <EmptyState icon={ListChecks} title="No project selected" description="Create a project before adding tasks." />
        </section>
      ) : (
        <>
          <div className="task-toolbar">
            <label>Project
              <select value={projectId} onChange={event => setProjectId(event.target.value)}>
                {projects.map(project => <option value={project.id} key={project.id}>{project.name}</option>)}
              </select>
            </label>
            <input type="search" value={search} onChange={event => setSearch(event.target.value)} placeholder="Search tasks..." />
            <div className="filter-tabs">
              {['all', 'high', 'medium', 'low'].map(priority =>
                <button type="button" key={priority} className={priorityFilter === priority ? 'active' : ''} onClick={() => setPriorityFilter(priority)}>
                  {priority === 'all' ? 'All' : priority[0].toUpperCase() + priority.slice(1)}
                </button>
              )}
            </div>
          </div>
          <section className="panel">
            {filteredTasks.length === 0 ? (
              <EmptyState icon={ListChecks} title="No tasks found" description="Create a task or change the current filters." actionLabel="Create task" onAction={() => { setEditing(null); setModal('task') }} />
            ) : (
              <div className="table-wrap">
                <table>
                  <thead><tr><th>Task</th><th>Assignee</th><th>Priority</th><th>Due date</th><th>Status</th><th /></tr></thead>
                  <tbody>
                    {filteredTasks.map(task => (
                      <tr key={task.id}>
                        <td><strong>{task.title}</strong><small>{task.description || 'No description'}</small></td>
                        <td>{task.assignee?.full_name || 'Unassigned'}</td>
                        <td><span className={`badge ${task.priority}`}>{task.priority}</span></td>
                        <td>{task.due_date ? <span className="due-date"><CalendarDays size={14} /> {task.due_date}</span> : 'No deadline'}</td>
                        <td>{statuses.find(item => item[0] === task.status)?.[1]}</td>
                        <td>
                          <div className="table-actions">
                            <button type="button" onClick={() => { setEditing(task); setModal('task') }}><Pencil size={15} /></button>
                            <button type="button" onClick={() => removeTask(task)}><Trash2 size={15} /></button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}

      {modal && (
        <div className="modal-backdrop" onMouseDown={event => event.target === event.currentTarget && setModal(null)}>
          <div className="modal">
            <div className="modal-head"><h2>{editing ? 'Edit task' : 'Create task'}</h2><button type="button" onClick={() => setModal(null)}><X size={18} /></button></div>
            <form className="modal-form" onSubmit={submitTask}>
              <label>Task title<input name="title" defaultValue={editing?.title || ''} required /></label>
              <label>Description<textarea name="description" defaultValue={editing?.description || ''} rows="3" /></label>
              <div className="form-grid">
                <label>Assignee
                  <select name="assignee_id" defaultValue={editing?.assignee_id || ''}>
                    <option value="">Unassigned</option>
                    {members.map(member => <option value={member.user_id} key={member.id}>{member.profiles?.full_name || member.profiles?.email}</option>)}
                  </select>
                </label>
                <label>Priority<select name="priority" defaultValue={editing?.priority || 'medium'}><option value="high">High</option><option value="medium">Medium</option><option value="low">Low</option></select></label>
              </div>
              <div className="form-grid">
                <label>Status<select name="status" defaultValue={editing?.status || 'todo'}>{statuses.map(([value,label]) => <option value={value} key={value}>{label}</option>)}</select></label>
                <label>Due date<input name="due_date" type="date" defaultValue={editing?.due_date || ''} /></label>
              </div>
              <button className="primary-button" type="submit">{editing ? 'Save changes' : 'Create task'}</button>
            </form>
          </div>
        </div>
      )}
    </>
  )
}
