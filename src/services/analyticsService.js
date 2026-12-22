import { supabase } from '../lib/supabase'
import { getProjects } from './projectService'

export async function getWorkspaceAnalytics() {
  const projects = await getProjects()

  if (!supabase) {
    const tasks = []
    const memberIds = new Set()

    for (let index = 0; index < localStorage.length; index += 1) {
      const key = localStorage.key(index)
      if (key?.startsWith('projecthub-demo-tasks-')) {
        const projectId = key.replace('projecthub-demo-tasks-', '')
        const projectTasks = JSON.parse(localStorage.getItem(key) || '[]')
        projectTasks.forEach(task => {
          tasks.push({ ...task, project_id: task.project_id || projectId })
          if (task.assignee_id) memberIds.add(task.assignee_id)
        })
      }
    }

    return buildAnalytics(projects, tasks, memberIds.size)
  }

  let tasks = []
  let memberCount = 0
  const projectIds = projects.map(project => project.id)

  if (projectIds.length > 0) {
    const { data: taskData, error: taskError } = await supabase
      .from('tasks')
      .select('*, assignee:profiles!tasks_assignee_id_fkey(id, full_name, email)')
      .in('project_id', projectIds)
    if (taskError) throw taskError
    tasks = taskData || []

    const { data: memberData, error: memberError } = await supabase
      .from('project_members')
      .select('user_id')
      .in('project_id', projectIds)
    if (memberError) throw memberError
    memberCount = new Set((memberData || []).map(member => member.user_id)).size
  }

  return buildAnalytics(projects, tasks, memberCount)
}

function buildAnalytics(projects, tasks, memberCount) {
  const today = new Date()
  today.setHours(0, 0, 0, 0)

  const completedTasks = tasks.filter(task => task.status === 'completed')
  const inProgressTasks = tasks.filter(task => task.status === 'progress')
  const overdueTasks = tasks.filter(task =>
    task.status !== 'completed'
    && task.due_date
    && new Date(`${task.due_date}T00:00:00`) < today
  )
  const completionRate = tasks.length
    ? Math.round((completedTasks.length / tasks.length) * 100)
    : 0

  const upcomingDeadlines = tasks
    .filter(task => task.status !== 'completed' && task.due_date)
    .sort((a, b) => new Date(a.due_date) - new Date(b.due_date))
    .slice(0, 5)

  const weekly = []
  for (let offset = 6; offset >= 0; offset -= 1) {
    const date = new Date(today)
    date.setDate(today.getDate() - offset)
    const label = date.toLocaleDateString([], { weekday: 'short' })
    const count = completedTasks.filter(task => {
      const completedDate = new Date(task.updated_at || task.created_at)
      return completedDate.toDateString() === date.toDateString()
    }).length
    weekly.push({ day: label, completed: count })
  }

  const workloadMap = new Map()
  tasks.filter(task => task.status !== 'completed').forEach(task => {
    const key = task.assignee_id || 'unassigned'
    const name = task.assignee?.full_name || 'Unassigned'
    const current = workloadMap.get(key) || { name, tasks: 0 }
    current.tasks += 1
    workloadMap.set(key, current)
  })

  return {
    projects,
    tasks,
    completedCount: completedTasks.length,
    inProgressCount: inProgressTasks.length,
    overdueCount: overdueTasks.length,
    completionRate,
    memberCount,
    upcomingDeadlines,
    weekly,
    workload: Array.from(workloadMap.values()).sort((a, b) => b.tasks - a.tasks),
  }
}
