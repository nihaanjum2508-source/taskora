import { useEffect, useRef, useState } from 'react'
import { MessageSquare, Send, FolderKanban } from 'lucide-react'
import PageHeader from '../components/PageHeader'
import EmptyState from '../components/EmptyState'
import LoadingSkeleton from '../components/LoadingSkeleton'
import { useAuth } from '../context/AuthContext'
import { getProjects } from '../services/projectService'
import {
  getMessages,
  sendMessage,
  subscribeToMessages,
  unsubscribeFromMessages,
} from '../services/chatService'

export default function ChatPage() {
  const { user } = useAuth()
  const [projects, setProjects] = useState([])
  const [projectId, setProjectId] = useState('')
  const [messages, setMessages] = useState([])
  const [text, setText] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [sending, setSending] = useState(false)
  const messagesEnd = useRef(null)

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
    if (!projectId) return
    let channel = null
    let active = true

    getMessages(projectId)
      .then(data => active && setMessages(data))
      .catch(loadError => active && setError(loadError.message || 'Unable to load messages.'))

    channel = subscribeToMessages(projectId, async () => {
      try {
        const latestMessages = await getMessages(projectId)
        if (active) setMessages(latestMessages)
      } catch (loadError) {
        if (active) setError(loadError.message || 'Unable to refresh chat.')
      }
    })

    return () => {
      active = false
      unsubscribeFromMessages(channel)
    }
  }, [projectId])

  useEffect(() => {
    messagesEnd.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const submitMessage = async (event) => {
    event.preventDefault()
    const content = text.trim()
    if (!content || !projectId) return

    setSending(true)
    setError('')
    try {
      const savedMessage = await sendMessage(projectId, user.id, content)
      setMessages(previous => {
        if (previous.some(message => message.id === savedMessage.id)) return previous
        return [...previous, savedMessage]
      })
      setText('')
    } catch (sendError) {
      setError(sendError.message || 'Unable to send the message.')
    } finally {
      setSending(false)
    }
  }

  if (loading) return <LoadingSkeleton cards={2} rows={4} />

  return (
    <>
      <PageHeader eyebrow="COLLABORATION" title="Team Chat" subtitle="Discuss tasks and project updates" />
      {error && <div className="page-error">{error}</div>}
      {projects.length === 0 ? (
        <section className="panel placeholder-panel">
          <EmptyState icon={MessageSquare} title="No project selected" description="Create a project before starting a team discussion." />
        </section>
      ) : (
        <>
          <div className="chat-project-select">
            <label>Project
              <select value={projectId} onChange={event => setProjectId(event.target.value)}>
                {projects.map(project => <option value={project.id} key={project.id}>{project.name}</option>)}
              </select>
            </label>
          </div>
          <section className="chat-panel">
            <div className="chat-top">
              <div className="chat-avatar"><FolderKanban size={18} /></div>
              <div>
                <strong>{projects.find(project => project.id === projectId)?.name || 'Project chat'}</strong>
                <span>Project discussion</span>
              </div>
            </div>
            <div className="messages">
              {messages.length === 0 ? (
                <EmptyState
                  icon={MessageSquare}
                  title="Start the conversation"
                  description="Send the first message to your project team."
                />
              ) : messages.map(message => {
                const mine = message.sender_id === user.id
                const senderName = message.sender?.full_name || message.sender?.email || 'Project member'
                const time = message.created_at
                  ? new Intl.DateTimeFormat([], { hour: '2-digit', minute: '2-digit' }).format(new Date(message.created_at))
                  : ''
                return (
                  <div className={`message ${mine ? 'mine' : ''}`} key={message.id}>
                    {!mine && <div className="message-avatar">{senderName.slice(0, 1).toUpperCase()}</div>}
                    <div>
                      <small>{senderName}{time ? ` · ${time}` : ''}</small>
                      <p>{message.content}</p>
                    </div>
                  </div>
                )
              })}
              <div ref={messagesEnd} />
            </div>
            <form className="chat-input" onSubmit={submitMessage}>
              <input
                value={text}
                onChange={event => setText(event.target.value)}
                placeholder="Write a message..."
                maxLength={2000}
              />
              <button type="submit" className="send-button" disabled={sending} aria-label="Send message">
                <Send size={17} />
              </button>
            </form>
          </section>
        </>
      )}
    </>
  )
}
