const STORAGE_KEY = 'taskora-preferences'

const defaults = {
  theme: 'system',
  accent: 'blue',
  density: 'comfortable',
  reduceMotion: false,
  startPage: 'dashboard',
}

export function getPreferences() {
  const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}')

  return {
    theme: ['light', 'dark', 'system'].includes(stored.theme) ? stored.theme : defaults.theme,
    accent: ['blue', 'violet', 'teal'].includes(stored.accent) ? stored.accent : defaults.accent,
    density: ['comfortable', 'compact'].includes(stored.density) ? stored.density : defaults.density,
    reduceMotion: typeof stored.reduceMotion === 'boolean' ? stored.reduceMotion : defaults.reduceMotion,
    startPage: ['dashboard', 'projects', 'tasks'].includes(stored.startPage) ? stored.startPage : defaults.startPage,
  }
}

export function applyPreferences(preferences) {
  const systemPrefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches
  const theme = preferences.theme === 'system'
    ? (systemPrefersDark ? 'dark' : 'light')
    : preferences.theme

  document.documentElement.dataset.theme = theme
  document.documentElement.dataset.accent = preferences.accent
  document.documentElement.dataset.density = preferences.density
  document.documentElement.dataset.motion = preferences.reduceMotion ? 'reduced' : 'full'
}

export function savePreferences(preferences) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(preferences))
  applyPreferences(preferences)
}
