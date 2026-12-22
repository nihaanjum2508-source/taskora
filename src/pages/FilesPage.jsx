import { useEffect, useState } from 'react'
import { FolderOpen, Upload, Download, Trash2, FileText } from 'lucide-react'
import PageHeader from '../components/PageHeader'
import EmptyState from '../components/EmptyState'
import LoadingSkeleton from '../components/LoadingSkeleton'
import { useAuth } from '../context/AuthContext'
import { getProjects } from '../services/projectService'
import { getAttachments, uploadAttachment, downloadAttachment, deleteAttachment } from '../services/fileService'
import { isSupabaseConfigured } from '../lib/supabase'

export default function FilesPage() {
  const { user } = useAuth()
  const [projects, setProjects] = useState([])
  const [projectId, setProjectId] = useState('')
  const [attachments, setAttachments] = useState([])
  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState(false)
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
    if (!projectId || !isSupabaseConfigured) return
    getAttachments(projectId)
      .then(setAttachments)
      .catch(loadError => setError(loadError.message || 'Unable to load files.'))
  }, [projectId])

  const upload = async (event) => {
    const file = event.target.files?.[0]
    if (!file || !projectId) return
    setUploading(true)
    setError('')
    try {
      const attachment = await uploadAttachment(projectId, null, user.id, file)
      setAttachments(previous => [attachment, ...previous])
    } catch (uploadError) {
      setError(uploadError.message || 'Unable to upload the file.')
    } finally {
      setUploading(false)
      event.target.value = ''
    }
  }

  const download = async (attachment) => {
    setError('')
    try {
      await downloadAttachment(attachment)
    } catch (downloadError) {
      setError(downloadError.message || 'Unable to download the file.')
    }
  }

  const remove = async (attachment) => {
    if (!window.confirm(`Delete "${attachment.name}"?`)) return
    setError('')
    try {
      await deleteAttachment(attachment)
      setAttachments(previous => previous.filter(item => item.id !== attachment.id))
    } catch (deleteError) {
      setError(deleteError.message || 'Unable to delete the file.')
    }
  }

  if (loading) return <LoadingSkeleton cards={2} rows={4} />

  return (
    <>
      <PageHeader eyebrow="DOCUMENTS" title="File Management" subtitle="Upload and organize project files" />
      {error && <div className="page-error">{error}</div>}
      {!isSupabaseConfigured && (
        <div className="page-warning">Connect your Supabase project in `.env` before uploading files.</div>
      )}
      {projects.length === 0 ? (
        <section className="panel placeholder-panel">
          <EmptyState icon={FolderOpen} title="No project selected" description="Create a project before managing files." />
        </section>
      ) : (
        <>
          <div className="files-toolbar">
            <label>Project
              <select value={projectId} onChange={event => setProjectId(event.target.value)}>
                {projects.map(project => <option value={project.id} key={project.id}>{project.name}</option>)}
              </select>
            </label>
            {isSupabaseConfigured && (
              <label className="upload-button">
                <Upload size={17} />
                {uploading ? 'Uploading...' : 'Upload file'}
                <input type="file" onChange={upload} disabled={uploading} />
              </label>
            )}
          </div>
          <section className="panel files-panel">
            {attachments.length === 0 ? (
              <EmptyState icon={FolderOpen} title="No files uploaded" description={isSupabaseConfigured ? 'Upload the first project document.' : 'Configure Supabase to enable file uploads.'} />
            ) : attachments.map(attachment => (
              <div className="file-row" key={attachment.id}>
                <div className="file-icon"><FileText size={18} /></div>
                <div className="file-info">
                  <strong>{attachment.name}</strong>
                  <span>{attachment.uploader?.full_name || 'Project member'} · {Math.max(1, Math.round((attachment.file_size || 0) / 1024))} KB</span>
                </div>
                <button type="button" className="icon-button" onClick={() => download(attachment)} aria-label={`Download ${attachment.name}`}><Download size={16} /></button>
                <button type="button" className="icon-button delete" onClick={() => remove(attachment)} aria-label={`Delete ${attachment.name}`}><Trash2 size={16} /></button>
              </div>
            ))}
          </section>
        </>
      )}
    </>
  )
}
