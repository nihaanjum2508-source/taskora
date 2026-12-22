import { createContext, useContext, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'

const AuthContext = createContext(null)
const DEMO_USER_KEY = 'projecthub-demo-user'
const DEMO_ACCOUNTS_KEY = 'projecthub-demo-accounts'

function readDemoAccounts() {
  return JSON.parse(localStorage.getItem(DEMO_ACCOUNTS_KEY) || '{}')
}

function saveDemoAccount(account) {
  const accounts = readDemoAccounts()
  accounts[account.email.toLowerCase()] = account
  localStorage.setItem(DEMO_ACCOUNTS_KEY, JSON.stringify(accounts))
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(true)

  const loadProfile = async (authUser) => {
    if (!authUser || !supabase) {
      setProfile(authUser ? {
        id: authUser.id,
        full_name: authUser.user_metadata?.full_name || authUser.email?.split('@')[0],
        role: 'member',
      } : null)
      return
    }

    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', authUser.id)
      .maybeSingle()

    if (error) {
      setProfile(null)
      return
    }
    setProfile(data)
  }

  useEffect(() => {
    let subscription

    const restoreSession = async () => {
      if (supabase) {
        const { data } = await supabase.auth.getSession()
        const sessionUser = data.session?.user || null
        setUser(sessionUser)
        await loadProfile(sessionUser)

        const authListener = supabase.auth.onAuthStateChange(async (_event, session) => {
          const nextUser = session?.user || null
          setUser(nextUser)
          await loadProfile(nextUser)
        })
        subscription = authListener.data.subscription
      } else {
        const savedUser = localStorage.getItem(DEMO_USER_KEY)
        const demoUser = savedUser ? JSON.parse(savedUser) : null
        setUser(demoUser)
        await loadProfile(demoUser)
      }
      setLoading(false)
    }

    restoreSession()
    return () => subscription?.unsubscribe()
  }, [])

  const signUp = async ({ email, password, fullName }) => {
    if (!supabase) {
      const normalizedEmail = email.trim().toLowerCase()
      const account = {
        id: 'demo-' + Date.now(),
        email: normalizedEmail,
        user_metadata: { full_name: fullName || normalizedEmail.split('@')[0] },
      }
      saveDemoAccount(account)
      localStorage.setItem(DEMO_USER_KEY, JSON.stringify(account))
      localStorage.setItem(`projecthub-demo-password-${normalizedEmail}`, password)
      setUser(account)
      await loadProfile(account)
      return { user: account }
    }

    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { full_name: fullName },
        emailRedirectTo: `${window.location.origin}/register`,
      },
    })
    if (error) throw error
    return data
  }

  const resendSignupConfirmation = async (email) => {
    if (!supabase) throw new Error('Email confirmation is unavailable in demo mode.')

    const { error } = await supabase.auth.resend({
      type: 'signup',
      email: email.trim().toLowerCase(),
      options: { emailRedirectTo: `${window.location.origin}/register` },
    })
    if (error) throw error
  }

  const signIn = async ({ email, password }) => {
    if (!supabase) {
      const normalizedEmail = email.trim().toLowerCase()
      const savedPassword = localStorage.getItem(`projecthub-demo-password-${normalizedEmail}`)
      const accounts = readDemoAccounts()
      const currentUser = JSON.parse(localStorage.getItem(DEMO_USER_KEY) || 'null')
      const savedUser = accounts[normalizedEmail]
        || (currentUser?.email === normalizedEmail ? currentUser : null)
      if (!savedPassword) throw new Error('No account found. Create an account first.')
      if (savedPassword !== password) throw new Error('Incorrect email or password.')
      if (!savedUser) throw new Error('Account details could not be verified.')
      setUser(savedUser)
      localStorage.setItem(DEMO_USER_KEY, JSON.stringify(savedUser))
      await loadProfile(savedUser)
      return { user: savedUser }
    }

    const { data, error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) throw error
    setUser(data.user)
    await loadProfile(data.user)
    return data
  }

  const signOut = async () => {
    if (supabase) {
      const { error } = await supabase.auth.signOut()
      if (error) throw error
    } else {
      if (user?.email) saveDemoAccount(user)
      localStorage.removeItem(DEMO_USER_KEY)
    }
    setUser(null)
    setProfile(null)
  }

  const updateProfile = async (updates) => {
    if (!user) throw new Error('You must be signed in.')

    if (!supabase) {
      const nextProfile = { ...profile, ...updates }
      const nextUser = {
        ...user,
        user_metadata: {
          ...user.user_metadata,
          full_name: updates.full_name,
        },
      }
      setProfile(nextProfile)
      setUser(nextUser)
      saveDemoAccount(nextUser)
      localStorage.setItem(DEMO_USER_KEY, JSON.stringify(nextUser))
      return nextProfile
    }

    const { data, error } = await supabase
      .from('profiles')
      .update(updates)
      .eq('id', user.id)
      .select('*')
      .single()
    if (error) throw error
    setProfile(data)
    return data
  }

  const value = {
    user,
    profile,
    loading,
    signUp,
    signIn,
    resendSignupConfirmation,
    signOut,
    updateProfile,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used inside AuthProvider')
  return context
}
