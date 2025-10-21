const BASE_URL = 'https://api.jikan.moe/v4'

// Search anime
export const searchAnime = async (query) => {
  try {
    const response = await fetch(
      `${BASE_URL}/anime?q=${encodeURIComponent(query)}&limit=10`
    )
    
    if (!response.ok) {
      throw new Error('Search failed')
    }
    
    const data = await response.json()
    return data.data || []
  } catch (error) {
    console.error('Search error:', error)
    throw error
  }
}

// Get anime episodes
export const getAnimeEpisodes = async (animeId) => {
  const episodes = []
  
  try {
    for (let page = 1; page <= 3; page++) {
      const response = await fetch(
        `${BASE_URL}/anime/${animeId}/episodes?page=${page}`
      )
      
      if (!response.ok) break
      
      const data = await response.json()
      
      if (!data.data || data.data.length === 0) break
      
      data.data.forEach(ep => {
        episodes.push({
          episode: ep.mal_id || ep.episode,
          title: ep.title || '',
          score: ep.score || null,
          aired: ep.aired?.string || ''
        })
      })
      
      if (!data.pagination?.has_next_page) break
      
      // Rate limiting - wait before next request
      await new Promise(resolve => setTimeout(resolve, 300))
    }
  } catch (error) {
    console.error('Episodes error:', error)
  }
  
  return episodes
}