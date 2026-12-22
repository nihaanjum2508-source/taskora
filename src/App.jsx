import { useEffect } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import AppLayout from './layouts/AppLayout'
import ProtectedRoute from './components/ProtectedRoute'
import DashboardPage from './pages/DashboardPage'
import AuthenticationPage from './pages/AuthenticationPage'
import ProfilePage from './pages/ProfilePage'
import ProjectsPage from './pages/ProjectsPage'
import ProjectDetailsPage from './pages/ProjectDetailsPage'
import TeamPage from './pages/TeamPage'
import TasksPage from './pages/TasksPage'
import KanbanPage from './pages/KanbanPage'
import ChatPage from './pages/ChatPage'
import NotificationsPage from './pages/NotificationsPage'
import FilesPage from './pages/FilesPage'
import AnalyticsPage from './pages/AnalyticsPage'
import SettingsPage from './pages/SettingsPage'
import { useAuth } from './context/AuthContext'
import { applyPreferences, getPreferences } from './lib/preferences'
import './App.css'

function HomeRoute() {
  const { startPage } = getPreferences()

  if (startPage !== 'dashboard') {
    return <Navigate to={`/${startPage}`} replace />
  }

  return <DashboardPage />
}

function App() {
  const { user, signOut } = useAuth()

  useEffect(() => {
    const colorScheme = window.matchMedia('(prefers-color-scheme: dark)')
    const syncPreferences = () => applyPreferences(getPreferences())
    syncPreferences()
    colorScheme.addEventListener('change', syncPreferences)
    return () => colorScheme.removeEventListener('change', syncPreferences)
  }, [])

  return (
    <Routes>
      <Route path="/login" element={<AuthenticationPage />} />
      <Route path="/register" element={<AuthenticationPage />} />
      <Route
        element={
          <ProtectedRoute>
            <AppLayout user={user} onSignOut={signOut} />
          </ProtectedRoute>
        }
      >
        <Route index element={<HomeRoute />} />
        <Route path="projects" element={<ProjectsPage />} />
        <Route path="projects/:projectId" element={<ProjectDetailsPage />} />
        <Route path="team" element={<TeamPage />} />
        <Route path="tasks" element={<TasksPage />} />
        <Route path="kanban" element={<KanbanPage />} />
        <Route path="chat" element={<ChatPage />} />
        <Route path="notifications" element={<NotificationsPage />} />
        <Route path="files" element={<FilesPage />} />
        <Route path="analytics" element={<AnalyticsPage />} />
        <Route path="profile" element={<ProfilePage />} />
        <Route path="settings" element={<SettingsPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  )
}

export default App
