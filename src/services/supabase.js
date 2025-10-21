import { createClient } from '@supabase/supabase-js'

// ⚠️ IMPORTANT: Replace with your actual Supabase credentials
const SUPABASE_URL = 'https://uwnsxujywwnekvfdrpdn.supabase.co'
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InV3bnN4dWp5d3duZWt2ZmRycGRuIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjA0NTYzMzYsImV4cCI6MjA3NjAzMjMzNn0.SMGhS6hIpdD22q2mys3n0h9PonhkRmzctnNkNlzuws4'

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY)

// Auth functions
export const signUp = async (email, password) => {
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
  })
  return { data, error }
}

export const signIn = async (email, password) => {
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  })
  return { data, error }
}

export const signOut = async () => {
  const { error } = await supabase.auth.signOut()
  return { error }
}

export const getCurrentUser = async () => {
  const { data: { session } } = await supabase.auth.getSession()
  return session?.user || null
}

// Watchlist database functions
export const saveWatchlist = async (userId, items) => {
  const { error } = await supabase
    .from('watchlists')
    .upsert({
      user_id: userId,
      data: items
    })
  return { error }
}

export const loadWatchlist = async (userId) => {
  const { data, error } = await supabase
    .from('watchlists')
    .select('data')
    .eq('user_id', userId)
    .maybeSingle()
  
  return { data: data?.data || {}, error }
}