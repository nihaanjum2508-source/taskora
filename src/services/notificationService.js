import { supabase } from '../lib/supabase'

const DEMO_KEY = 'projecthub-demo-notifications'

export async function getNotifications(userId) {
  if (!supabase) {
    return JSON.parse(localStorage.getItem(DEMO_KEY) || '[]')
      .filter(notification => notification.user_id === userId)
  }

  const { data, error } = await supabase
    .from('notifications')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
  if (error) throw error
  return data
}

export async function markNotificationRead(notificationId) {
  if (!supabase) {
    const notifications = JSON.parse(localStorage.getItem(DEMO_KEY) || '[]')
    localStorage.setItem(DEMO_KEY, JSON.stringify(
      notifications.map(notification =>
        notification.id === notificationId
          ? { ...notification, is_read: true }
          : notification
      )
    ))
    return
  }

  const { error } = await supabase
    .from('notifications')
    .update({ is_read: true })
    .eq('id', notificationId)
  if (error) throw error
}

export async function markAllNotificationsRead(userId) {
  if (!supabase) {
    const notifications = JSON.parse(localStorage.getItem(DEMO_KEY) || '[]')
    localStorage.setItem(DEMO_KEY, JSON.stringify(
      notifications.map(notification =>
        notification.user_id === userId
          ? { ...notification, is_read: true }
          : notification
      )
    ))
    return
  }

  const { error } = await supabase
    .from('notifications')
    .update({ is_read: true })
    .eq('user_id', userId)
    .eq('is_read', false)
  if (error) throw error
}

export function subscribeToNotifications(userId, onChange) {
  if (!supabase) return null
  return supabase
    .channel(`notifications-${userId}`)
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'notifications',
        filter: `user_id=eq.${userId}`,
      },
      onChange
    )
    .subscribe()
}

export async function unsubscribeFromNotifications(channel) {
  if (channel) await supabase.removeChannel(channel)
}
