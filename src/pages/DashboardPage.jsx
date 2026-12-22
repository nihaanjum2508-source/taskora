import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { FolderKanban, ListChecks, Users, CheckCircle2, Clock3, Activity } from 'lucide-react'
import MetricCard from '../components/MetricCard'
import PageHeader from '../components/PageHeader'
import EmptyState from '../components/EmptyState'
import LoadingSkeleton from '../components/LoadingSkeleton'
import { getWorkspaceAnalytics } from '../services/analyticsService'

export default function DashboardPage() {
  const navigate = useNavigate()
  const [analytics, setAnalytics] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    getWorkspaceAnalytics()
      .then(data => active && setAnalytics(data))
      .catch(loadError => active && setError(loadError.message || 'Unable to load workspace data.'))
      .finally(() => active && setLoading(false))
    return () => { active = false }
  }, [])

  if (loading) return <LoadingSkeleton />
  if (error) return <div className="page-error">{error}</div>

  return (
    <>
      <PageHeader
        eyebrow="OVERVIEW"
        title="Workspace Dashboard"
        subtitle="A clear view of your projects and upcoming work"
      />

      <div className="metric-grid">
        <MetricCard icon={FolderKanban} label="Total Projects" value={analytics.projects.length} color="indigo" />
        <MetricCard icon={ListChecks} label="Active Tasks" value={analytics.inProgressCount} color="violet" />
        <MetricCard icon={Users} label="Team Members" value={analytics.memberCount} color="green" />
        <MetricCard icon={CheckCircle2} label="Completed Tasks" value={analytics.completedCount} color="orange" />
      </div>

      <div className="dashboard-grid">
        <section className="panel dashboard-wide">
          <div className="panel-head">
            <div><h2>Recent Projects</h2><p>Projects from your workspace</p></div>
            <Link className="text-link" to="/projects">View all</Link>
          </div>
          {analytics.projects.length === 0 ? (
            <EmptyState
              icon={FolderKanban}
              title="No projects yet"
              description="Create your first project to start organizing tasks and collaborating with your team."
              actionLabel="Create project"
              onAction={() => navigate('/projects')}
            />
          ) : (
            <div className="recent-project-list">
              {analytics.projects.slice(0, 5).map(project => (
                <Link to={`/projects/${project.id}`} className="recent-project" key={project.id}>
                  <div className="recent-project-icon"><FolderKanban size={16} /></div>
                  <div><strong>{project.name}</strong><span>{project.description || 'No description'}</span></div>
                  {project.end_date && <small>Due {project.end_date}</small>}
                </Link>
              ))}
            </div>
          )}
        </section>

        <section className="panel">
          <div className="panel-head"><div><h2>Upcoming Deadlines</h2><p>Work due soon</p></div></div>
          {analytics.upcomingDeadlines.length === 0 ? (
            <EmptyState icon={Clock3} title="Nothing upcoming" description="Task deadlines will appear here." />
          ) : (
            <div className="deadline-list">
              {analytics.upcomingDeadlines.map(task => (
                <div className="deadline-row" key={task.id}>
                  <div><strong>{task.title}</strong><span>{task.due_date}</span></div>
                  <i className={`badge ${task.priority}`}>{task.priority}</i>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="panel">
          <div className="panel-head"><div><h2>Task Progress</h2><p>Completion across all tasks</p></div></div>
          <div className="progress-summary">
            <div className="progress-ring" style={{ '--progress': `${analytics.completionRate * 3.6}deg` }}>
              <div><strong>{analytics.completionRate}%</strong><span>complete</span></div>
            </div>
            <div className="progress-legend">
              <span><i className="completed" /> Completed <b>{analytics.completedCount}</b></span>
              <span><i className="progress" /> In progress <b>{analytics.inProgressCount}</b></span>
              <span><i className="overdue" /> Overdue <b>{analytics.overdueCount}</b></span>
            </div>
          </div>
        </section>

        <section className="panel dashboard-wide">
          <div className="panel-head"><div><h2>Recent Activity</h2><p>Latest project summary</p></div></div>
          {analytics.projects.length === 0 && analytics.tasks.length === 0 ? (
            <EmptyState icon={Activity} title="No activity yet" description="Project and task updates will appear here." />
          ) : (
            <div className="activity-list">
              {analytics.tasks.slice(0, 5).map(task => (
                <div className="activity-row" key={task.id}>
                  <div className="activity-icon"><CheckCircle2 size={15} /></div>
                  <div><strong>{task.title}</strong><span>{task.status === 'completed' ? 'Completed task' : 'Task updated'} · {task.priority} priority</span></div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </>
  )
}
