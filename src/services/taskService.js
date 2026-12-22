import { supabase } from '../lib/supabase'

function demoKey(projectId) {
  return `projecthub-demo-tasks-${projectId}`
}

export async function getTasks(projectId) {
  if (!supabase) {
    return JSON.parse(localStorage.getItem(demoKey(projectId)) || '[]')
  }

  const { data, error } = await supabase
    .from('tasks')
    .select('*, assignee:profiles!tasks_assignee_id_fkey(id, full_name, email, avatar_url)')
    .eq('project_id', projectId)
    .order('created_at', { ascending: false })
  if (error) throw error
  return data
}

export async function createTask(task) {
  if (!supabase) {
    const tasks = JSON.parse(localStorage.getItem(demoKey(task.project_id)) || '[]')
    const created = {
      ...task,
      id: crypto.randomUUID(),
      assignee_id: task.assignee_id || null,
      assignee: task.assignee_id ? { id: task.assignee_id, full_name: task.assignee_name } : null,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    }
    delete created.assignee_name
    localStorage.setItem(demoKey(task.project_id), JSON.stringify([created, ...tasks]))
    return created
  }

  const payload = { ...task }
  delete payload.assignee_name
  const { data, error } = await supabase
    .from('tasks')
    .insert(payload)
    .select('*, assignee:profiles!tasks_assignee_id_fkey(id, full_name, email, avatar_url)')
    .single()
  if (error) throw error
  return data
}

export async function updateTask(taskId, projectId, updates) {
  if (!supabase) {
    const tasks = JSON.parse(localStorage.getItem(demoKey(projectId)) || '[]')
    const nextTasks = tasks.map(task =>
      task.id === taskId
        ? { ...task, ...updates, updated_at: new Date().toISOString() }
        : task
    )
    localStorage.setItem(demoKey(projectId), JSON.stringify(nextTasks))
    return nextTasks.find(task => task.id === taskId)
  }

  const payload = { ...updates }
  delete payload.assignee_name
  const { data, error } = await supabase
    .from('tasks')
    .update(payload)
    .eq('id', taskId)
    .select('*, assignee:profiles!tasks_assignee_id_fkey(id, full_name, email, avatar_url)')
    .single()
  if (error) throw error
  return data
}

export async function deleteTask(taskId, projectId) {
  if (!supabase) {
    const tasks = JSON.parse(localStorage.getItem(demoKey(projectId)) || '[]')
    localStorage.setItem(demoKey(projectId), JSON.stringify(tasks.filter(task => task.id !== taskId)))
    return
  }

  const { error } = await supabase
    .from('tasks')
    .delete()
    .eq('id', taskId)
  if (error) throw error
}
