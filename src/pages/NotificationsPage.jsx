import { useEffect, useState } from 'react'
import { Bell, CheckCheck, Clock3, Users, ListChecks } from 'lucide-react'
import PageHeader from '../components/PageHeader'
import EmptyState from '../components/EmptyState'
import LoadingSkeleton from '../components/LoadingSkeleton'
import { useAuth } from '../context/AuthContext'
import {
  getNotifications,
  markNotificationRead,
  markAllNotificationsRead,
  subscribeToNotifications,
  unsubscribeFromNotifications,
} from '../services/notificationService'

export default function NotificationsPage() {
  const { user } = useAuth()
  const [notifications, setNotifications] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const loadNotifications = async () => {
    if (!user) return
    try {
      setNotifications(await getNotifications(user.id))
    } catch (loadError) {
      setError(loadError.message || 'Unable to load notifications.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadNotifications()
    const channel = subscribeToNotifications(user.id, loadNotifications)
    return () => unsubscribeFromNotifications(channel)
  }, [user.id])

  const markRead = async (notification) => {
    if (notification.is_read) return
    try {
      await markNotificationRead(notification.id)
      setNotifications(previous =>
        previous.map(item =>
          item.id === notification.id ? { ...item, is_read: true } : item
        )
      )
    } catch (readError) {
      setError(readError.message || 'Unable to update the notification.')
    }
  }

  const markAll = async () => {
    try {
      await markAllNotificationsRead(user.id)
      setNotifications(previous => previous.map(item => ({ ...item, is_read: true })))
    } catch (readError) {
      setError(readError.message || 'Unable to update notifications.')
    }
  }

  if (loading) return <LoadingSkeleton cards={2} rows={4} />

  const unreadCount = notifications.filter(notification => !notification.is_read).length

  return (
    <>
      <PageHeader
        eyebrow="ACTIVITY"
        title="Notifications"
        subtitle={`${unreadCount} unread notification${unreadCount === 1 ? '' : 's'}`}
      />
      {error && <div className="page-error">{error}</div>}
      {notifications.length === 0 ? (
        <section className="panel placeholder-panel">
          <EmptyState icon={Bell} title="You’re all caught up" description="Assignments and project activity will appear here." />
        </section>
      ) : (
        <section className="panel notification-panel">
          <div className="notification-toolbar">
            <strong>{notifications.length} updates</strong>
            {unreadCount > 0 && (
              <button type="button" onClick={markAll}><CheckCheck size={16} /> Mark all read</button>
            )}
          </div>
          {notifications.map(notification => (
            <button
              type="button"
              className={`notification-row ${notification.is_read ? '' : 'unread'}`}
              key={notification.id}
              onClick={() => markRead(notification)}
            >
              <div className="notification-icon">
                {notification.type === 'team_invitation'
                  ? <Users size={17} />
                  : notification.type === 'deadline'
                    ? <Clock3 size={17} />
                    : <ListChecks size={17} />}
              </div>
              <div>
                <strong>{notification.title}</strong>
                <p>{notification.message || 'Project activity update'}</p>
              </div>
              <span>{new Date(notification.created_at).toLocaleString()}</span>
              <i>{notification.is_read ? 'Read' : 'Unread'}</i>
            </button>
          ))}
        </section>
      )}
    </>
  )
}
