import { useState } from 'react'
import { signUp, signIn } from '../services/supabase'

function AuthModal({ onClose, onSuccess }) {
  const [tab, setTab] = useState('signin')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [message, setMessage] = useState('')
  const [messageType, setMessageType] = useState('')
  const [loading, setLoading] = useState(false)

  const showMessage = (msg, type) => {
    setMessage(msg)
    setMessageType(type)
  }

  const handleSignUp = async () => {
    if (!email || !password) {
      showMessage('Email and password required', 'error')
      return
    }
    
    if (password.length < 6) {
      showMessage('Password must be at least 6 characters', 'error')
      return
    }

    setLoading(true)
    try {
      const { error } = await signUp(email, password)
      
      if (error) {
        showMessage(error.message, 'error')
      } else {
        showMessage('✓ Check your email for verification link', 'success')
        setEmail('')
        setPassword('')
      }
    } catch (error) {
      showMessage(error.message, 'error')
    } finally {
      setLoading(false)
    }
  }

  const handleSignIn = async () => {
    if (!email || !password) {
      showMessage('Email and password required', 'error')
      return
    }

    setLoading(true)
    try {
      const { data, error } = await signIn(email, password)
      
      if (error) {
        showMessage(error.message, 'error')
      } else if (!data.user?.email_confirmed_at) {
        showMessage('Please verify your email first', 'error')
      } else {
        showMessage('✓ Signed in successfully!', 'success')
        setTimeout(() => {
          onSuccess()
        }, 500)
      }
    } catch (error) {
      showMessage(error.message, 'error')
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    if (tab === 'signup') {
      handleSignUp()
    } else {
      handleSignIn()
    }
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <button className="modal-close" onClick={onClose}>✕</button>
        
        <h2>Account</h2>

        <div className="modal-tabs">
          <button
            className={tab === 'signin' ? 'active' : ''}
            onClick={() => {
              setTab('signin')
              setMessage('')
            }}
          >
            Sign In
          </button>
          <button
            className={tab === 'signup' ? 'active' : ''}
            onClick={() => {
              setTab('signup')
              setMessage('')
            }}
          >
            Sign Up
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <input
              type="email"
              placeholder="Email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={loading}
            />
          </div>

          <div className="form-group">
            <input
              type="password"
              placeholder={tab === 'signup' ? 'Password (min 6 chars)' : 'Password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={loading}
            />
          </div>

          <button
            type="submit"
            className="primary"
            style={{ width: '100%', marginTop: '8px' }}
            disabled={loading}
          >
            {loading ? 'Loading...' : tab === 'signup' ? 'Sign Up' : 'Sign In'}
          </button>

          {message && (
            <div className={`message ${messageType}`}>
              {message}
            </div>
          )}
        </form>
      </div>
    </div>
  )
}

export default AuthModal