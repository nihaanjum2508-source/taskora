import { supabase } from '../lib/supabase'

export async function getAttachments(projectId) {
  if (!supabase) throw new Error('Supabase is required to upload and manage project files.')

  const { data, error } = await supabase
    .from('attachments')
    .select('*, uploader:profiles(id, full_name, email)')
    .eq('project_id', projectId)
    .order('created_at', { ascending: false })
  if (error) throw error
  return data
}

export async function uploadAttachment(projectId, taskId, uploaderId, file) {
  if (!supabase) throw new Error('Supabase is required to upload project files.')

  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '-')
  const storagePath = `${projectId}/${crypto.randomUUID()}-${safeName}`

  const { error: uploadError } = await supabase.storage
    .from('project-files')
    .upload(storagePath, file, { upsert: false })
  if (uploadError) throw uploadError

  const { data, error } = await supabase
    .from('attachments')
    .insert({
      project_id: projectId,
      task_id: taskId || null,
      uploader_id: uploaderId,
      name: file.name,
      storage_path: storagePath,
      file_type: file.type || null,
      file_size: file.size,
    })
    .select('*, uploader:profiles(id, full_name, email)')
    .single()

  if (error) {
    await supabase.storage.from('project-files').remove([storagePath])
    throw error
  }
  return data
}

export async function downloadAttachment(attachment) {
  if (!supabase) throw new Error('Supabase is required to download project files.')

  const { data, error } = await supabase.storage
    .from('project-files')
    .createSignedUrl(attachment.storage_path, 60)
  if (error) throw error

  window.open(data.signedUrl, '_blank', 'noopener,noreferrer')
}

export async function deleteAttachment(attachment) {
  if (!supabase) throw new Error('Supabase is required to delete project files.')

  const { error: storageError } = await supabase.storage
    .from('project-files')
    .remove([attachment.storage_path])
  if (storageError) throw storageError

  const { error } = await supabase
    .from('attachments')
    .delete()
    .eq('id', attachment.id)
  if (error) throw error
}
