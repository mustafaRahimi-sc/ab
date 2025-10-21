import { useState } from 'react'
import { signOut } from '../services/supabase'

function Header({ user, onAuthClick }) {
  const [showDropdown, setShowDropdown] = useState(false)

  const handleSignOut = async () => {
    await signOut()
    setShowDropdown(false)
  }

  const userName = user?.email?.split('@')[0] || ''

  return (
    <header className="header">
      <div className="logo" onClick={() => window.location.reload()}>
        🎬
      </div>
      <div className="header-title">
        <h1>animeSearch</h1>
        <div className="header-subtitle">Track anime episodes and sync across devices</div>
      </div>
      <div className="header-controls">
        <div className="user-menu">
          <button 
            className="primary" 
            onClick={() => user ? setShowDropdown(!showDropdown) : onAuthClick()}
          >
            {user ? `Hi, ${userName}` : 'Login'}
          </button>
          
          {showDropdown && user && (
            <div className="user-dropdown">
              <div className="user-info">
                <div className="user-name">{userName}</div>
                <div className="user-email">{user.email}</div>
              </div>
              <button onClick={handleSignOut}>Sign Out</button>
            </div>
          )}
        </div>
      </div>
    </header>
  )
}

export default Header