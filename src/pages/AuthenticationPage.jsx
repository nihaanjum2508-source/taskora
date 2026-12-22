import { useEffect, useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { FolderKanban, Mail, LockKeyhole, User, Eye, EyeOff, CheckCircle2 } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { isSupabaseConfigured } from '../lib/supabase'

export default function AuthenticationPage() {
  const location = useLocation()
  const navigate = useNavigate()
  const { user, signIn, signUp, resendSignupConfirmation } = useAuth()
  const [mode, setMode] = useState(location.pathname === '/register' ? 'signup' : 'signin')
  const [showPassword, setShowPassword] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [confirmationEmail, setConfirmationEmail] = useState('')
  const [resending, setResending] = useState(false)

  useEffect(() => {
    setMode(location.pathname === '/register' ? 'signup' : 'signin')
  }, [location.pathname])

  if (user) return <Navigate to="/" replace />

  const submit = async (event) => {
    event.preventDefault()
    setError('')
    setMessage('')
    setConfirmationEmail('')
    setSubmitting(true)
    const data = new FormData(event.currentTarget)
    const email = String(data.get('email') || '').trim().toLowerCase()
    const password = String(data.get('password') || '')
    const fullName = String(data.get('fullName') || '').trim()

    try {
      if (mode === 'signup') {
        const result = await signUp({ email, password, fullName })
        if (!isSupabaseConfigured) {
          navigate('/', { replace: true })
        } else if (result?.session) {
          navigate('/', { replace: true })
        } else {
          setConfirmationEmail(email)
          setMessage('Account created successfully! Please check your email to verify your account.')
        }
      } else {
        await signIn({ email, password })
        navigate('/', { replace: true })
      }
    } catch (authError) {
      setError(authError.message || 'Unable to authenticate. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  const resendConfirmation = async () => {
    setError('')
    setMessage('')
    setResending(true)
    try {
      await resendSignupConfirmation(confirmationEmail)
      setMessage(`If ${confirmationEmail} can receive project emails, a new confirmation link has been requested. Check your inbox and spam folder.`)
    } catch (resendError) {
      setError(resendError.message || 'Unable to resend the confirmation email.')
    } finally {
      setResending(false)
    }
  }

  return (
    <div className="auth-page">
      <section className="auth-showcase">
        <div className="auth-brand">
          <div className="brand-mark"><FolderKanban size={20} /></div>
          <span>Taskora</span>
        </div>
        <div className="showcase-copy">
          <span className="showcase-label">TEAM COLLABORATION</span>
          <h2>Turn big ideas into<br />successful projects.</h2>
          <p>Plan tasks, align your team and keep every project moving forward.</p>
        </div>
        <div className="showcase-board" aria-hidden="true">
          <div className="showcase-board-head"><span /><span /><span /></div>
          <div className="showcase-columns">
            {['To Do', 'In Progress', 'Completed'].map((title, columnIndex) => (
              <div className="showcase-column" key={title}>
                <b>{title}</b>
                {[0, 1].map((item) => (
                  <div className="showcase-task" key={item}>
                    <i />
                    <strong>{['Website review', 'API integration', 'User testing'][columnIndex + item]}</strong>
                    <span />
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>
      </section>

      <main className="auth-main">
        <div className="auth-card">
          <p className="auth-kicker">{mode === 'signin' ? 'WELCOME BACK' : 'GET STARTED'}</p>
          <h1>{mode === 'signin' ? 'Sign in to your account' : 'Create your account'}</h1>
          <p className="auth-subtitle">
            {mode === 'signin'
              ? 'Enter your details to continue to your workspace.'
              : 'Create a workspace for you and your team.'}
          </p>
          {error && <div className="auth-message error">{error}</div>}
          {message && <div className="auth-message success"><CheckCircle2 size={17} />{message}</div>}
          {mode === 'signup' && confirmationEmail && (
            <button className="resend-confirmation" type="button" onClick={resendConfirmation} disabled={resending}>
              {resending ? 'Sending...' : 'Resend confirmation email'}
            </button>
          )}
          <form className="auth-form" onSubmit={submit}>
            {mode === 'signup' && (
              <label>
                <span>Full name</span>
                <div className="auth-input"><User size={17} /><input name="fullName" type="text" placeholder="Meera Singh" required /></div>
              </label>
            )}
            <label>
              <span>Email address</span>
              <div className="auth-input"><Mail size={17} /><input name="email" type="email" placeholder="name@example.com" required /></div>
            </label>
            <label>
              <span>Password</span>
              <div className="auth-input">
                <LockKeyhole size={17} />
                <input name="password" type={showPassword ? 'text' : 'password'} placeholder="Enter your password" minLength={6} required />
                <button type="button" onClick={() => setShowPassword(value => !value)}>
                  {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
            </label>
            {mode === 'signin' && (
              <div className="auth-options">
                <label><input type="checkbox" /> Remember me</label>
                <button type="button">Forgot password?</button>
              </div>
            )}
            <button className="auth-submit" type="submit" disabled={submitting}>
              {submitting ? 'Please wait...' : mode === 'signin' ? 'Sign in' : 'Create account'}
            </button>
          </form>
          <p className="auth-switch">
            {mode === 'signin' ? 'Don’t have an account?' : 'Already have an account?'}
            <Link to={mode === 'signin' ? '/register' : '/login'}>
              {mode === 'signin' ? 'Create account' : 'Sign in'}
            </Link>
          </p>
        </div>
      </main>
    </div>
  )
}
