import { useEffect, useState } from 'react'
import { Users, UserPlus, Trash2 } from 'lucide-react'
import PageHeader from '../components/PageHeader'
import EmptyState from '../components/EmptyState'
import LoadingSkeleton from '../components/LoadingSkeleton'
import { useAuth } from '../context/AuthContext'
import { getProjects } from '../services/projectService'
import { getProjectMembers, inviteProjectMember, updateMemberRole, removeMember } from '../services/teamService'

export default function TeamPage() {
  const { user } = useAuth()
  const [projects, setProjects] = useState([])
  const [projectId, setProjectId] = useState('')
  const [members, setMembers] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [inviteOpen, setInviteOpen] = useState(false)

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
    if (!projectId) {
      setMembers([])
      return
    }
    getProjectMembers(projectId)
      .then(setMembers)
      .catch(loadError => setError(loadError.message || 'Unable to load team members.'))
  }, [projectId])

  const invite = async (event) => {
    event.preventDefault()
    setError('')
    const data = new FormData(event.currentTarget)
    try {
      const member = await inviteProjectMember(
        projectId,
        data.get('email'),
        data.get('role'),
        user.id
      )
      setMembers(previous => [...previous, member])
      setInviteOpen(false)
    } catch (inviteError) {
      setError(inviteError.message || 'Unable to send the invitation.')
    }
  }

  const changeRole = async (member, role) => {
    try {
      const updated = await updateMemberRole(member.id, role, projectId)
      setMembers(previous => previous.map(item => item.id === member.id ? updated : item))
    } catch (roleError) {
      setError(roleError.message || 'Unable to update the member role.')
    }
  }

  const remove = async (member) => {
    if (!window.confirm(`Remove ${member.profiles?.full_name || member.profiles?.email || 'this member'} from the project?`)) return
    try {
      await removeMember(member.id, projectId)
      setMembers(previous => previous.filter(item => item.id !== member.id))
    } catch (removeError) {
      setError(removeError.message || 'Unable to remove the member.')
    }
  }

  if (loading) return <LoadingSkeleton cards={2} rows={3} />

  return (
    <>
      <PageHeader
        eyebrow="COLLABORATION"
        title="Team & Permissions"
        subtitle="Invite collaborators and control project access"
        actionLabel={projects.length ? 'Invite member' : undefined}
        onAction={() => setInviteOpen(true)}
      />
      {error && <div className="page-error">{error}</div>}
      {projects.length === 0 ? (
        <section className="panel placeholder-panel">
          <EmptyState icon={Users} title="No project selected" description="Create a project before adding team members." />
        </section>
      ) : (
        <>
          <div className="team-project-select">
            <label>Project<select value={projectId} onChange={event => setProjectId(event.target.value)}>{projects.map(project => <option value={project.id} key={project.id}>{project.name}</option>)}</select></label>
          </div>
          <section className="panel team-panel">
            {members.length === 0 ? (
              <EmptyState icon={UserPlus} title="No team members yet" description="Invite a registered Taskora user to collaborate." actionLabel="Invite member" onAction={() => setInviteOpen(true)} />
            ) : members.map(member => (
              <div className="member-row" key={member.id}>
                <div className="member-avatar">{(member.profiles?.full_name || member.profiles?.email || 'U').slice(0, 2).toUpperCase()}</div>
                <div className="member-info">
                  <strong>{member.profiles?.full_name || 'Project member'}</strong>
                  <span>{member.profiles?.email || 'Registered member'}</span>
                </div>
                <select className="role-select" value={member.role} onChange={event => changeRole(member, event.target.value)}>
                  <option value="admin">Admin</option>
                  <option value="manager">Manager</option>
                  <option value="member">Member</option>
                </select>
                <button type="button" className="icon-button delete" onClick={() => remove(member)} aria-label="Remove member"><Trash2 size={16} /></button>
              </div>
            ))}
          </section>
        </>
      )}
      {inviteOpen && (
        <div className="modal-backdrop" onMouseDown={event => event.target === event.currentTarget && setInviteOpen(false)}>
          <div className="modal">
            <div className="modal-head"><h2>Invite team member</h2><button type="button" onClick={() => setInviteOpen(false)}>×</button></div>
            <form className="modal-form" onSubmit={invite}>
              <label>Email address<input name="email" type="email" required placeholder="name@example.com" /></label>
              <label>Role<select name="role"><option value="member">Member</option><option value="manager">Manager</option><option value="admin">Admin</option></select></label>
              <button className="primary-button" type="submit">Send invitation</button>
            </form>
          </div>
        </div>
      )}
    </>
  )
}
