import { supabase } from '../lib/supabase'

const DEMO_KEY = 'projecthub-demo-projects'

function readDemoProjects() {
  return JSON.parse(localStorage.getItem(DEMO_KEY) || '[]')
}

function writeDemoProjects(projects) {
  localStorage.setItem(DEMO_KEY, JSON.stringify(projects))
}

export async function getProjects() {
  if (!supabase) return readDemoProjects()

  const { data, error } = await supabase
    .from('projects')
    .select('*')
    .order('created_at', { ascending: false })
  if (error) throw error
  return data
}

export async function getProject(projectId) {
  if (!supabase) {
    return readDemoProjects().find(project => project.id === projectId) || null
  }

  const { data, error } = await supabase
    .from('projects')
    .select('*')
    .eq('id', projectId)
    .single()
  if (error) throw error
  return data
}

export async function createProject(project, ownerId) {
  if (!supabase) {
    const projects = readDemoProjects()
    const newProject = {
      ...project,
      id: crypto.randomUUID(),
      owner_id: ownerId,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    }
    writeDemoProjects([newProject, ...projects])
    return newProject
  }

  const { data: authData, error: authError } = await supabase.auth.getUser()
  if (authError) throw authError
  if (!authData.user) {
    throw new Error('Your sign-in session has expired. Sign in again before creating a project.')
  }
  if (ownerId && ownerId !== authData.user.id) {
    throw new Error('Your sign-in session changed. Refresh the page and try again.')
  }

  const { data, error } = await supabase
    .from('projects')
    .insert(project)
    .select('*')
    .single()
  if (error) throw error
  return data
}

export async function updateProject(projectId, updates) {
  if (!supabase) {
    const projects = readDemoProjects()
    const nextProjects = projects.map(project =>
      project.id === projectId
        ? { ...project, ...updates, updated_at: new Date().toISOString() }
        : project
    )
    writeDemoProjects(nextProjects)
    return nextProjects.find(project => project.id === projectId)
  }

  const { data, error } = await supabase
    .from('projects')
    .update(updates)
    .eq('id', projectId)
    .select('*')
    .single()
  if (error) throw error
  return data
}

export async function deleteProject(projectId) {
  if (!supabase) {
    writeDemoProjects(readDemoProjects().filter(project => project.id !== projectId))
    return
  }

  const { error } = await supabase
    .from('projects')
    .delete()
    .eq('id', projectId)
  if (error) throw error
}
