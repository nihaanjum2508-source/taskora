import { Menu, Search, Bell } from 'lucide-react'
import { Link } from 'react-router-dom'

export default function Topbar({ onMenu, user }) {
  const name = user?.user_metadata?.full_name || user?.email?.split('@')[0] || 'Project User'
  const initials = name.split(/\s+/).map(part => part[0]).join('').slice(0, 2).toUpperCase()

  return (
    <header className="topbar">
      <button type="button" className="menu-button" onClick={onMenu} aria-label="Open navigation">
        <Menu size={21} />
      </button>
      <div className="search-box">
        <Search size={17} />
        <input type="search" placeholder="Search workspace..." aria-label="Search workspace" />
        <kbd>⌘ K</kbd>
      </div>
      <div className="top-actions">
        <Link className="icon-button" to="/notifications" aria-label="Notifications">
          <Bell size={19} />
        </Link>
        <Link className="top-avatar" to="/profile" aria-label="Open profile">
          {initials}
        </Link>
      </div>
    </header>
  )
}
