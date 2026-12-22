import { useState } from 'react'
import { LogOut, Monitor, Moon, Palette, PanelsTopLeft, Sun, Wind } from 'lucide-react'
import PageHeader from '../components/PageHeader'
import { useAuth } from '../context/AuthContext'
import { getPreferences, savePreferences } from '../lib/preferences'

const themes = [
  { value: 'light', label: 'Light', icon: Sun },
  { value: 'dark', label: 'Dark', icon: Moon },
  { value: 'system', label: 'System', icon: Monitor },
]

const accents = [
  { value: 'blue', label: 'Blue', color: '#3B82F6' },
  { value: 'violet', label: 'Violet', color: '#8B5CF6' },
  { value: 'teal', label: 'Teal', color: '#0D9488' },
]

function SettingCard({ icon: Icon, title, description, children }) {
  return (
    <section className="panel settings-card">
      <div className="settings-card-heading">
        <span className="settings-icon"><Icon size={18} /></span>
        <div>
          <h2>{title}</h2>
          <p>{description}</p>
        </div>
      </div>
      {children}
    </section>
  )
}

export default function SettingsPage() {
  const { signOut } = useAuth()
  const [preferences, setPreferences] = useState(getPreferences)
  const [signOutError, setSignOutError] = useState('')

  const updatePreference = (key, value) => {
    const nextPreferences = { ...preferences, [key]: value }
    savePreferences(nextPreferences)
    setPreferences(nextPreferences)
  }

  const handleSignOut = async () => {
    setSignOutError('')
    try {
      await signOut()
    } catch (error) {
      setSignOutError(error.message || 'Unable to sign out. Please try again.')
    }
  }

  return (
    <>
      <PageHeader
        eyebrow="WORKSPACE"
        title="Settings"
        subtitle="Personalize how Taskora looks and feels"
      />
      {signOutError && <div className="page-error" role="alert">{signOutError}</div>}
      <div className="settings-grid">
        <SettingCard icon={Sun} title="Color theme" description="Choose light, dark, or follow your device.">
          <div className="settings-choice-row">
            {themes.map(({ value, label, icon: Icon }) => (
              <button
                className={`settings-choice ${preferences.theme === value ? 'selected' : ''}`}
                type="button"
                key={value}
                aria-pressed={preferences.theme === value}
                onClick={() => updatePreference('theme', value)}
              >
                <Icon size={16} />
                {label}
              </button>
            ))}
          </div>
        </SettingCard>

        <SettingCard icon={Palette} title="Accent color" description="Change highlights and active controls.">
          <div className="settings-choice-row">
            {accents.map(({ value, label, color }) => (
              <button
                className={`settings-choice ${preferences.accent === value ? 'selected' : ''}`}
                type="button"
                key={value}
                aria-pressed={preferences.accent === value}
                onClick={() => updatePreference('accent', value)}
              >
                <span className="settings-swatch" style={{ '--swatch-color': color }} />
                {label}
              </button>
            ))}
          </div>
        </SettingCard>

        <SettingCard icon={PanelsTopLeft} title="Layout density" description="Choose the amount of space in lists and panels.">
          <div className="settings-choice-row">
            {[
              ['comfortable', 'Comfortable'],
              ['compact', 'Compact'],
            ].map(([value, label]) => (
              <button
                className={`settings-choice ${preferences.density === value ? 'selected' : ''}`}
                type="button"
                key={value}
                aria-pressed={preferences.density === value}
                onClick={() => updatePreference('density', value)}
              >
                {label}
              </button>
            ))}
          </div>
        </SettingCard>

        <SettingCard icon={Wind} title="Reduce motion" description="Limit animations and transitions throughout the app.">
          <label className="settings-toggle">
            <span>{preferences.reduceMotion ? 'On' : 'Off'}</span>
            <input
              type="checkbox"
              checked={preferences.reduceMotion}
              onChange={event => updatePreference('reduceMotion', event.target.checked)}
            />
            <span className="settings-switch" aria-hidden="true" />
          </label>
        </SettingCard>

        <SettingCard icon={Monitor} title="Start page" description="Choose which page opens from the Dashboard link.">
          <select
            className="settings-select"
            value={preferences.startPage}
            onChange={event => updatePreference('startPage', event.target.value)}
            aria-label="Start page"
          >
            <option value="dashboard">Dashboard</option>
            <option value="projects">Projects</option>
            <option value="tasks">Tasks</option>
          </select>
        </SettingCard>

        <SettingCard icon={LogOut} title="Account" description="Sign out of your Taskora account on this device.">
          <button className="settings-signout" type="button" onClick={handleSignOut}>
            <LogOut size={16} />
            Sign out
          </button>
        </SettingCard>
      </div>
    </>
  )
}
