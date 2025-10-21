import { useState, useEffect } from 'react'
import { supabase } from './services/supabase'
import './App.css'

const LOCAL_KEY = 'anime_v1'

function App() {
  const [user, setUser] = useState(null)
  const [items, setItems] = useState({})
  const [order, setOrder] = useState([])
  const [searchResults, setSearchResults] = useState([])
  const [selectedId, setSelectedId] = useState(null)
  const [showAuth, setShowAuth] = useState(false)
  const [showMenu, setShowMenu] = useState(false)
  const [loading, setLoading] = useState(false)
  const [query, setQuery] = useState('')
  const [authTab, setAuthTab] = useState('signin')
  const [authEmail, setAuthEmail] = useState('')
  const [authPass, setAuthPass] = useState('')
  const [authMsg, setAuthMsg] = useState('')
  const [toast, setToast] = useState(null)

  useEffect(() => {
    try {
      const saved = localStorage.getItem(LOCAL_KEY)
      if (saved) {
        const data = JSON.parse(saved)
        setItems(data.items || {})
        setOrder(data.order || [])
      }
    } catch (e) {}
  }, [])

  useEffect(() => {
    localStorage.setItem(LOCAL_KEY, JSON.stringify({ items, order }))
  }, [items, order])

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session?.user?.email_confirmed_at) {
        setUser(session.user)
        loadDB(session.user.id)
      }
    })

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_OUT') {
        setUser(null)
        showToast('Signed out')
      } else if (session?.user?.email_confirmed_at) {
        setUser(session.user)
        loadDB(session.user.id)
      }
    })

    return () => subscription.unsubscribe()
  }, [])

  useEffect(() => {
    if (!user) return
    const timer = setTimeout(() => {
      supabase.from('watchlists').upsert({ user_id: user.id, data: items })
    }, 2000)
    return () => clearTimeout(timer)
  }, [items, user])

  const showToast = (msg) => {
    setToast(msg)
    setTimeout(() => setToast(null), 2000)
  }

  const loadDB = async (userId) => {
    const { data } = await supabase.from('watchlists').select('data').eq('user_id', userId).maybeSingle()
    if (data?.data) {
      setItems(data.data)
      setOrder(Object.keys(data.data))
    }
  }

  // Real-time search
  useEffect(() => {
    if (!query.trim() || query.length < 2) {
      setSearchResults([])
      return
    }

    const timer = setTimeout(() => {
      search()
    }, 500)

    return () => clearTimeout(timer)
  }, [query])

  const search = async () => {
    setLoading(true)
    try {
      const res = await fetch(`https://api.jikan.moe/v4/anime?q=${encodeURIComponent(query)}&limit=10`)
      const json = await res.json()
      setSearchResults(json.data || [])
    } catch (e) {
      setSearchResults([])
    }
    setLoading(false)
  }

  const viewAnime = async (anime) => {
    const id = String(anime.mal_id)
    
    // If already in watchlist, just view it
    if (items[id]) {
      setSelectedId(id)
      return
    }

    // If not in watchlist, fetch full details and add it
    try {
      const res = await fetch(`https://api.jikan.moe/v4/anime/${anime.mal_id}`)
      const json = await res.json()
      const full = json.data

      setItems(prev => ({
        ...prev,
        [id]: {
          id,
          title: full.title,
          cover: full.images?.jpg?.large_image_url || full.images?.jpg?.image_url || '',
          score: full.score,
          type: full.type,
          status: full.status,
          year: full.year,
          synopsis: full.synopsis,
          totalEps: full.episodes || 0,
          genres: (full.genres || []).map(g => g.name).join(', '),
          list: null,
          watched: {},
          watchedUpTo: 0
        }
      }))
      setOrder(prev => [id, ...prev])
      setSelectedId(id)
      showToast('Added to watchlist!')
    } catch (e) {
      showToast('Failed to load anime')
    }
  }

  const remove = (id) => {
    setItems(prev => {
      const n = { ...prev }
      delete n[id]
      return n
    })
    setOrder(prev => prev.filter(x => x !== id))
    setSelectedId(null)
    showToast('Removed')
  }

  const update = (id, updates) => {
    setItems(prev => ({ ...prev, [id]: { ...prev[id], ...updates } }))
  }

  const markWatchedUpTo = (id, episode) => {
    const anime = items[id]
    const newWatched = { ...anime.watched }
    
    // Mark all episodes up to this one as watched
    for (let i = 1; i <= episode; i++) {
      newWatched['e' + i] = true
    }
    
    update(id, { watched: newWatched, watchedUpTo: episode })
    showToast(`Marked up to episode ${episode}`)
  }

  const handleAuth = async () => {
    setAuthMsg('')
    if (!authEmail || !authPass) {
      setAuthMsg('Email and password required')
      return
    }
    
    try {
      if (authTab === 'signup') {
        const { error } = await supabase.auth.signUp({ email: authEmail, password: authPass })
        if (error) throw error
        setAuthMsg('✓ Check email for verification')
      } else {
        const { data, error } = await supabase.auth.signInWithPassword({ email: authEmail, password: authPass })
        if (error) throw error
        if (!data.user?.email_confirmed_at) {
          await supabase.auth.signOut()
          setAuthMsg('Please verify email first')
        } else {
          setShowAuth(false)
          setAuthEmail('')
          setAuthPass('')
          showToast('Signed in!')
        }
      }
    } catch (e) {
      setAuthMsg(e.message)
    }
  }

  const getWatchProgress = (anime) => {
    if (!anime.list) return null
    const watched = Object.keys(anime.watched).filter(k => k.startsWith('e')).length
    const total = anime.list.length
    if (total === 0) return null
    return { watched, total, percent: Math.round((watched / total) * 100) }
  }

  const selected = selectedId ? items[selectedId] : null

  return (
    <div className="app">
      {toast && <div className="toast">{toast}</div>}

      <header className="header">
        <div className="logo" onClick={() => location.reload()}>🎬</div>
        <div className="header-title">
          <h1>animeSearch</h1>
          <div className="subtitle">Track your anime journey</div>
        </div>
        
        <button className="hamburger" onClick={() => setShowMenu(!showMenu)}>
          {showMenu ? '✕' : '☰'}
        </button>

        <div className="desktop-menu">
          {user ? (
            <>
              <span className="user-name">Hi, {user.email.split('@')[0]}</span>
              <button className="btn-signout" onClick={() => supabase.auth.signOut()}>
                Sign Out
              </button>
            </>
          ) : (
            <button className="btn-primary" onClick={() => setShowAuth(true)}>
              Login
            </button>
          )}
        </div>

        {showMenu && (
          <div className="mobile-menu">
            {user ? (
              <>
                <div className="menu-item">{user.email}</div>
                <button className="menu-button" onClick={() => { supabase.auth.signOut(); setShowMenu(false); }}>
                  🚪 Sign Out
                </button>
              </>
            ) : (
              <button className="menu-button" onClick={() => { setShowAuth(true); setShowMenu(false); }}>
                🔐 Login / Sign Up
              </button>
            )}
            <button className="menu-button" onClick={() => setShowMenu(false)}>
              ✕ Close
            </button>
          </div>
        )}
      </header>

      <div className="main-layout">
        <aside className="sidebar">
          <div className="panel">
            <h3>Search</h3>
            <input
              type="text"
              value={query}
              onChange={e => setQuery(e.target.value)}
              placeholder="Type anime name or 'anime ep 100'..."
              className="input"
            />
            
            {loading && <div className="loading-text">🔍 Searching...</div>}
            
            {query && !loading && searchResults.length === 0 && (
              <div className="empty-text">No results found</div>
            )}

            <div className="scroll-area">
              {searchResults.map(a => (
                <div 
                  key={a.mal_id} 
                  className="anime-card clickable" 
                  onClick={() => viewAnime(a)}
                >
                  <img src={a.images?.jpg?.image_url} alt={a.title} />
                  <div className="anime-info">
                    <div className="anime-title">{a.title}</div>
                    <div className="anime-meta">{a.type} · {a.episodes || '?'} eps</div>
                    {a.score && <div className="anime-score">★ {a.score}</div>}
                  </div>
                  <div className="click-hint">👆 Click to view</div>
                </div>
              ))}
            </div>
          </div>

          <div className="panel">
            <h3>Watchlist ({order.length})</h3>
            <div className="scroll-area">
              {order.length === 0 && <div className="empty-text">No anime yet</div>}
              {order.map(id => {
                const a = items[id]
                const progress = getWatchProgress(a)
                return (
                  <div
                    key={id}
                    onClick={() => setSelectedId(id)}
                    className={`anime-card clickable ${selectedId === id ? 'active' : ''}`}
                  >
                    <img src={a.cover} alt={a.title} />
                    <div className="anime-info">
                      <div className="anime-title">{a.title}</div>
                      {a.score && <div className="anime-score">★ {a.score}</div>}
                      {progress && (
                        <div className="progress-text">
                          📺 {progress.watched}/{progress.total} eps ({progress.percent}%)
                        </div>
                      )}
                      {a.watchedUpTo > 0 && (
                        <div className="watched-badge">Watched to Ep {a.watchedUpTo}</div>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </aside>

        <section className="details-section">
          <div className="panel">
            {!selected ? (
              <div className="welcome">
                <h2>Welcome! 🎬</h2>
                <p>Search for anime and start tracking your progress</p>
                <div className="features">
                  <div className="feature">✨ Search by name or episode number</div>
                  <div className="feature">📝 Track episodes individually</div>
                  <div className="feature">⚡ Quick mark: "Watched up to episode X"</div>
                  <div className="feature">☁️ Sync across all devices</div>
                </div>
              </div>
            ) : (
              <AnimeDetails 
                anime={selected} 
                onUpdate={u => update(selected.id, u)} 
                onRemove={() => remove(selected.id)}
                onMarkUpTo={(ep) => markWatchedUpTo(selected.id, ep)}
                showToast={showToast}
              />
            )}
          </div>
        </section>
      </div>

      {showAuth && (
        <div className="modal" onClick={() => setShowAuth(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()}>
            <button className="close-btn" onClick={() => setShowAuth(false)}>✕</button>
            <h2>Account</h2>
            <div className="tabs">
              <button onClick={() => setAuthTab('signin')} className={authTab === 'signin' ? 'active' : ''}>
                Sign In
              </button>
              <button onClick={() => setAuthTab('signup')} className={authTab === 'signup' ? 'active' : ''}>
                Sign Up
              </button>
            </div>
            <input
              type="email"
              placeholder="Email"
              value={authEmail}
              onChange={e => setAuthEmail(e.target.value)}
              className="input"
            />
            <input
              type="password"
              placeholder="Password (min 6 chars)"
              value={authPass}
              onChange={e => setAuthPass(e.target.value)}
              onKeyPress={e => e.key === 'Enter' && handleAuth()}
              className="input"
            />
            <button onClick={handleAuth} className="btn-primary full-width">
              {authTab === 'signup' ? 'Sign Up' : 'Sign In'}
            </button>
            {authMsg && <div className="auth-msg">{authMsg}</div>}
          </div>
        </div>
      )}
    </div>
  )
}

function AnimeDetails({ anime, onUpdate, onRemove, onMarkUpTo, showToast }) {
  const [loading, setLoading] = useState(false)
  const [page, setPage] = useState(1)
  const [hasMore, setHasMore] = useState(true)
  const [quickEp, setQuickEp] = useState('')

  useEffect(() => {
    if (!anime.list) {
      loadEpisodes(1)
    }
  }, [anime.id])

  const loadEpisodes = async (pageNum) => {
    setLoading(true)
    try {
      const res = await fetch(`https://api.jikan.moe/v4/anime/${anime.id}/episodes?page=${pageNum}`)
      const json = await res.json()
      
      const newEps = (json.data || []).map(ep => ({
        ep: ep.mal_id || ep.episode,
        title: ep.title || '',
        score: ep.score,
        aired: ep.aired?.string || ''
      }))

      if (pageNum === 1) {
        onUpdate({ list: newEps })
      } else {
        onUpdate({ list: [...(anime.list || []), ...newEps] })
      }

      setHasMore(json.pagination?.has_next_page || false)
      setPage(pageNum)
    } catch (e) {
      setHasMore(false)
    }
    setLoading(false)
  }

  const loadMore = () => {
    if (!loading && hasMore) {
      loadEpisodes(page + 1)
    }
  }

  const toggleMain = () => {
    const w = { ...anime.watched }
    w.main = !w.main
    if (!w.main) delete w.main
    onUpdate({ watched: w })
    showToast(w.main ? 'Marked as watched' : 'Unmarked')
  }

  const toggleEp = (ep) => {
    const w = { ...anime.watched }
    const k = 'e' + ep
    w[k] = !w[k]
    if (!w[k]) delete w[k]
    onUpdate({ watched: w })
  }

  const handleQuickMark = () => {
    const epNum = parseInt(quickEp)
    if (isNaN(epNum) || epNum < 1) {
      showToast('Enter valid episode number')
      return
    }
    onMarkUpTo(epNum)
    setQuickEp('')
  }

  return (
    <div className="details">
      <div className="details-header">
        <img src={anime.cover} alt={anime.title} className="cover" />
        <div className="info">
          <h2>{anime.title}</h2>
          {anime.score && <div className="score">★ {anime.score}/10</div>}
          <div className="meta">
            {anime.type} · {anime.status} · {anime.year} · {anime.totalEps || '?'} episodes
          </div>
          {anime.genres && <div className="genres">🏷️ {anime.genres}</div>}
          {anime.synopsis && (
            <div className="synopsis">{anime.synopsis.slice(0, 250)}...</div>
          )}
          <div className="actions">
            <button onClick={toggleMain} className="btn-primary">
              {anime.watched?.main ? '✓ Watched' : 'Mark Watched'}
            </button>
            <button onClick={onRemove} className="btn-remove">
              🗑️ Remove
            </button>
          </div>
        </div>
      </div>

      {/* Quick Mark Section */}
      <div className="quick-mark">
        <h3>⚡ Quick Mark</h3>
        <div className="quick-mark-input">
          <input
            type="number"
            placeholder="Episode number"
            value={quickEp}
            onChange={e => setQuickEp(e.target.value)}
            className="input-small"
            min="1"
          />
          <button onClick={handleQuickMark} className="btn-quick">
            Mark Watched Up To This Episode
          </button>
        </div>
        {anime.watchedUpTo > 0 && (
          <div className="quick-mark-status">
            Currently watched up to episode {anime.watchedUpTo}
          </div>
        )}
      </div>

      <div className="episodes">
        <h3>📺 Episodes</h3>
        {!anime.list && loading && <div className="loading-text">Loading episodes...</div>}
        {anime.list && anime.list.length === 0 && !loading && <div className="empty-text">No episodes available</div>}
        
        {anime.list && anime.list.map(ep => (
          <div key={ep.ep} className="episode">
            <div className="episode-info">
              <div className="episode-title">
                Episode {ep.ep} {ep.title && `· ${ep.title}`}
              </div>
              <div className="episode-meta">
                {ep.aired} {ep.score && `· ★ ${ep.score}`}
              </div>
            </div>
            <input
              type="checkbox"
              checked={!!anime.watched['e' + ep.ep]}
              onChange={() => toggleEp(ep.ep)}
              className="checkbox"
            />
          </div>
        ))}

        {hasMore && anime.list && (
          <button onClick={loadMore} disabled={loading} className="btn-load-more">
            {loading ? '⏳ Loading...' : `📥 Load More Episodes (Page ${page + 1})`}
          </button>
        )}
      </div>
    </div>
  )
}

export default App