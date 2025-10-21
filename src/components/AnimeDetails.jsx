import { useState, useEffect } from 'react'
import { getAnimeEpisodes } from '../services/jikanApi'

function AnimeDetails({ anime, onUpdate, onRemove }) {
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (!anime.episodesList && anime.id) {
      loadEpisodes()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [anime.id])

  const loadEpisodes = async () => {
    setLoading(true)
    try {
      const episodes = await getAnimeEpisodes(anime.id)
      onUpdate({ episodesList: episodes })
    } catch (error) {
      console.error('Error loading episodes:', error)
    } finally {
      setLoading(false)
    }
  }

  const toggleMainWatched = () => {
    const newWatched = { ...anime.watched }
    if (newWatched.main) {
      delete newWatched.main
    } else {
      newWatched.main = true
    }
    onUpdate({ watched: newWatched })
  }

  const toggleEpisode = (episodeNum) => {
    const newWatched = { ...anime.watched }
    const key = `e${episodeNum}`
    
    if (newWatched[key]) {
      delete newWatched[key]
    } else {
      newWatched[key] = true
    }
    
    onUpdate({ watched: newWatched })
  }

  const handleRemove = () => {
    if (window.confirm('Remove this anime from your watchlist?')) {
      onRemove()
    }
  }

  if (!anime) {
    return <div className="panel">No anime selected</div>
  }

  return (
    <div className="panel">
      <div className="details-header">
        <img 
          src={anime.cover} 
          alt={anime.title}
          className="details-cover"
          onError={(e) => {
            e.target.src = 'https://via.placeholder.com/140x200?text=No+Image'
          }}
        />
        <div className="details-info">
          <h2>{anime.title}</h2>
          {anime.score && (
            <div className="rating-badge" style={{ fontSize: '16px' }}>
              ★ {anime.score}/10
            </div>
          )}
          <div className="details-actions">
            <button className="primary" onClick={toggleMainWatched}>
              {anime.watched?.main ? '✓ Watched' : 'Mark Watched'}
            </button>
            <button onClick={handleRemove}>Remove</button>
          </div>
        </div>
      </div>

      <div className="episodes-section">
        <h3>Episodes</h3>
        
        {loading && <div className="loading">Loading episodes...</div>}
        
        {!loading && (!anime.episodesList || anime.episodesList.length === 0) && (
          <div className="text-muted">No episodes available</div>
        )}
        
        {!loading && anime.episodesList && anime.episodesList.length > 0 && (
          <div>
            {anime.episodesList.map((episode, index) => (
              <div key={episode.episode || index} className="episode-item">
                <div className="episode-info">
                  <div className="episode-title">
                    Ep {episode.episode}
                    {episode.title && ` · ${episode.title}`}
                    {episode.score && (
                      <span className="rating-badge" style={{ marginLeft: '8px' }}>
                        ★ {episode.score}
                      </span>
                    )}
                  </div>
                  {episode.aired && (
                    <div className="episode-meta">{episode.aired}</div>
                  )}
                </div>
                <input
                  type="checkbox"
                  checked={!!anime.watched[`e${episode.episode}`]}
                  onChange={() => toggleEpisode(episode.episode)}
                />
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

export default AnimeDetails