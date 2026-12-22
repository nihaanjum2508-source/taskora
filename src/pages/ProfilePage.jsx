import { useEffect, useState } from 'react'
import { User, Mail } from 'lucide-react'
import PageHeader from '../components/PageHeader'
import { useAuth } from '../context/AuthContext'

export default function ProfilePage() {
  const { user, profile, updateProfile } = useAuth()
  const [fullName, setFullName] = useState('')
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    setFullName(profile?.full_name || user?.user_metadata?.full_name || '')
  }, [profile, user])

  const submit = async (event) => {
    event.preventDefault()
    setSaving(true)
    setError('')
    setMessage('')
    try {
      await updateProfile({ full_name: fullName.trim() })
      setMessage('Profile updated successfully.')
    } catch (updateError) {
      setError(updateError.message || 'Unable to update your profile.')
    } finally {
      setSaving(false)
    }
  }

  const initials = fullName
    .split(/\s+/)
    .map(part => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()

  return (
    <>
      <PageHeader eyebrow="ACCOUNT" title="User Profile" subtitle="Manage your personal workspace information" />
      <section className="panel profile-panel">
        <div className="profile-summary">
          <div className="profile-avatar">{initials || 'PU'}</div>
          <div>
            <h2>{fullName || 'Project User'}</h2>
            <p>{user?.email}</p>
            <span>{profile?.role || 'member'}</span>
          </div>
        </div>
        {error && <div className="auth-message error">{error}</div>}
        {message && <div className="auth-message success">{message}</div>}
        <form className="profile-form" onSubmit={submit}>
          <label>
            <span><User size={15} /> Full name</span>
            <input value={fullName} onChange={event => setFullName(event.target.value)} required />
          </label>
          <label>
            <span><Mail size={15} /> Email address</span>
            <input value={user?.email || ''} disabled />
          </label>
          <button className="primary-button" type="submit" disabled={saving}>
            {saving ? 'Saving...' : 'Save changes'}
          </button>
        </form>
      </section>
    </>
  )
}
