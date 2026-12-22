import { useEffect, useState } from 'react'
import { CheckCircle2, Clock3, AlertTriangle, BarChart3, Users } from 'lucide-react'
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts'
import PageHeader from '../components/PageHeader'
import MetricCard from '../components/MetricCard'
import LoadingSkeleton from '../components/LoadingSkeleton'
import EmptyState from '../components/EmptyState'
import { getWorkspaceAnalytics } from '../services/analyticsService'

export default function AnalyticsPage() {
  const [analytics, setAnalytics] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    getWorkspaceAnalytics()
      .then(data => active && setAnalytics(data))
      .catch(loadError => active && setError(loadError.message || 'Unable to load analytics.'))
      .finally(() => active && setLoading(false))
    return () => { active = false }
  }, [])

  if (loading) return <LoadingSkeleton />
  if (error) return <div className="page-error">{error}</div>

  return (
    <>
      <PageHeader eyebrow="INSIGHTS" title="Project Analytics" subtitle="Monitor workload, completion trends and delivery progress" />
      <div className="metric-grid analytics-metrics">
        <MetricCard icon={CheckCircle2} label="Tasks Completed" value={analytics.completedCount} color="green" />
        <MetricCard icon={Clock3} label="In Progress" value={analytics.inProgressCount} color="indigo" />
        <MetricCard icon={AlertTriangle} label="Overdue" value={analytics.overdueCount} color="orange" />
        <MetricCard icon={BarChart3} label="Completion Rate" value={`${analytics.completionRate}%`} color="violet" />
      </div>
      {analytics.tasks.length === 0 ? (
        <section className="panel placeholder-panel">
          <EmptyState icon={BarChart3} title="No analytics yet" description="Create projects and tasks to generate workload and completion reports." />
        </section>
      ) : (
        <div className="analytics-grid">
          <section className="panel chart-panel">
            <div className="panel-head"><div><h2>Weekly Task Completion</h2><p>Completed tasks over the last seven days</p></div></div>
            <div className="chart">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={analytics.weekly}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#edf0f5" />
                  <XAxis dataKey="day" axisLine={false} tickLine={false} />
                  <YAxis allowDecimals={false} axisLine={false} tickLine={false} />
                  <Tooltip />
                  <Line type="monotone" dataKey="completed" stroke="#526bd4" strokeWidth={3} dot={{ r: 4, fill: '#526bd4' }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </section>
          <section className="panel workload">
            <div className="panel-head"><div><h2>Team Workload</h2><p>Active tasks by assignee</p></div></div>
            {analytics.workload.length === 0 ? (
              <EmptyState icon={Users} title="No assigned work" description="Assign tasks to team members to see workload." />
            ) : analytics.workload.map(item => (
              <div className="workload-row" key={item.name}>
                <span>{item.name}</span>
                <div><i style={{ width: `${Math.min(100, item.tasks * 12)}%` }} /></div>
                <b>{item.tasks}</b>
              </div>
            ))}
          </section>
        </div>
      )}
    </>
  )
}
