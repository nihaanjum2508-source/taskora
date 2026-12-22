import { supabase } from '../lib/supabase'

export async function getProjectMembers(projectId) {
  if (!supabase) return JSON.parse(localStorage.getItem(`projecthub-demo-members-${projectId}`) || '[]')

  const { data, error } = await supabase
    .from('project_members')
    .select('id, role, user_id, profiles!project_members_user_id_fkey(id, full_name, email, avatar_url)')
    .eq('project_id', projectId)
  if (error) throw error
  return data
}

export async function inviteProjectMember(projectId, email, role, invitedBy) {
  if (!supabase) {
    const key = `projecthub-demo-members-${projectId}`
    const members = JSON.parse(localStorage.getItem(key) || '[]')
    const member = {
      id: crypto.randomUUID(),
      role,
      user_id: crypto.randomUUID(),
      profiles: { id: crypto.randomUUID(), full_name: email.split('@')[0], email, avatar_url: null },
    }
    localStorage.setItem(key, JSON.stringify([...members, member]))
    return member
  }

  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('id')
    .eq('email', email.trim().toLowerCase())
    .maybeSingle()
  if (profileError) throw profileError
  if (!profile) throw new Error('No registered Taskora account uses this email.')

  const { data, error } = await supabase
    .from('project_members')
    .insert({
      project_id: projectId,
      user_id: profile.id,
      role,
      invited_by: invitedBy,
    })
    .select('id, role, user_id, profiles!project_members_user_id_fkey(id, full_name, email, avatar_url)')
    .single()
  if (error) throw error
  return data
}

export async function updateMemberRole(memberId, role, projectId) {
  if (!supabase) {
    const key = `projecthub-demo-members-${projectId}`
    const members = JSON.parse(localStorage.getItem(key) || '[]')
    const nextMembers = members.map(member =>
      member.id === memberId ? { ...member, role } : member
    )
    localStorage.setItem(key, JSON.stringify(nextMembers))
    return nextMembers.find(member => member.id === memberId)
  }

  const { data, error } = await supabase
    .from('project_members')
    .update({ role })
    .eq('id', memberId)
    .select('id, role, user_id, profiles!project_members_user_id_fkey(id, full_name, email, avatar_url)')
    .single()
  if (error) throw error
  return data
}

export async function removeMember(memberId, projectId) {
  if (!supabase) {
    const key = `projecthub-demo-members-${projectId}`
    const members = JSON.parse(localStorage.getItem(key) || '[]')
    localStorage.setItem(key, JSON.stringify(members.filter(member => member.id !== memberId)))
    return
  }

  const { error } = await supabase
    .from('project_members')
    .delete()
    .eq('id', memberId)
  if (error) throw error
}
