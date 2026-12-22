import { useState } from 'react'
import { NavLink } from 'react-router-dom'
import {
  LayoutDashboard, FolderKanban, Users, ListChecks, Columns3,
  MessageSquare, Bell, FolderOpen, BarChart3, Settings, UserCircle, X, LogOut,
} from 'lucide-react'

const navigation = [
  { label: 'Dashboard', to: '/', icon: LayoutDashboard },
  { label: 'Projects', to: '/projects', icon: FolderKanban },
  { label: 'Team', to: '/team', icon: Users },
  { label: 'Tasks', to: '/tasks', icon: ListChecks },
  { label: 'Kanban Board', to: '/kanban', icon: Columns3 },
  { label: 'Team Chat', to: '/chat', icon: MessageSquare },
  { label: 'Notifications', to: '/notifications', icon: Bell },
  { label: 'Files', to: '/files', icon: FolderOpen },
  { label: 'Analytics', to: '/analytics', icon: BarChart3 },
]

export default function Sidebar({ open, onClose, user, onSignOut }) {
  const [signOutError, setSignOutError] = useState('')
  const name = user?.user_metadata?.full_name || user?.email?.split('@')[0] || 'Project User'
  const initials = name
    .split(/\s+/)
    .map(part => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()

  const handleSignOut = async () => {
    setSignOutError('')
    try {
      await onSignOut()
    } catch (error) {
      setSignOutError(error.message || 'Unable to sign out. Please try again.')
    }
  }

  return (
    <aside className={`sidebar ${open ? 'open' : ''}`}>
      <div className="brand">
        <div className="brand-mark"><FolderKanban size={19} /></div>
        <span>Taskora</span>
      </div>
      <button type="button" className="sidebar-close" onClick={onClose} aria-label="Close navigation">
        <X size={18} />
      </button>

      <nav className="sidebar-nav" aria-label="Main navigation">
        {navigation.map(({ label, to, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
            onClick={onClose}
          >
            <Icon size={18} strokeWidth={1.8} />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>

      <div className="sidebar-footer">
        <NavLink to="/profile" className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`} onClick={onClose}>
          <UserCircle size={18} />
          <span>Profile</span>
        </NavLink>
        <NavLink to="/settings" className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`} onClick={onClose}>
          <Settings size={18} />
          <span>Settings</span>
        </NavLink>
        <button type="button" className="sidebar-signout" onClick={handleSignOut}>
          <LogOut size={18} />
          <span>Sign out</span>
        </button>
        {signOutError && <p className="sidebar-error" role="alert">{signOutError}</p>}
        <div className="sidebar-user">
          <div className="avatar">{initials}</div>
          <div className="sidebar-user-copy">
            <strong>{name}</strong>
            <small>{user?.email}</small>
          </div>
        </div>
      </div>
    </aside>
  )
}
