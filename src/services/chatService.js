import { supabase } from '../lib/supabase'

function demoKey(projectId) {
  return `projecthub-demo-messages-${projectId}`
}

export async function getMessages(projectId) {
  if (!supabase) {
    return JSON.parse(localStorage.getItem(demoKey(projectId)) || '[]')
  }

  const { data, error } = await supabase
    .from('messages')
    .select('*, sender:profiles(id, full_name, email, avatar_url)')
    .eq('project_id', projectId)
    .order('created_at', { ascending: true })
  if (error) throw error
  return data
}

export async function sendMessage(projectId, senderId, content) {
  if (!supabase) {
    const messages = JSON.parse(localStorage.getItem(demoKey(projectId)) || '[]')
    const savedUser = JSON.parse(localStorage.getItem('projecthub-demo-user') || '{}')
    const message = {
      id: crypto.randomUUID(),
      project_id: projectId,
      sender_id: senderId,
      content,
      created_at: new Date().toISOString(),
      sender: {
        id: senderId,
        full_name: savedUser.user_metadata?.full_name || 'Project User',
        email: savedUser.email,
        avatar_url: null,
      },
    }
    localStorage.setItem(demoKey(projectId), JSON.stringify([...messages, message]))
    return message
  }

  const { data, error } = await supabase
    .from('messages')
    .insert({
      project_id: projectId,
      sender_id: senderId,
      content,
    })
    .select('*, sender:profiles(id, full_name, email, avatar_url)')
    .single()
  if (error) throw error
  return data
}

export function subscribeToMessages(projectId, onChange) {
  if (!supabase) return null

  const channel = supabase
    .channel(`project-chat-${projectId}`)
    .on(
      'postgres_changes',
      {
        event: 'INSERT',
        schema: 'public',
        table: 'messages',
        filter: `project_id=eq.${projectId}`,
      },
      onChange
    )
    .subscribe()

  return channel
}

export async function unsubscribeFromMessages(channel) {
  if (channel) await supabase.removeChannel(channel)
}
