import AnimeCard from './AnimeCard'

function Watchlist({ items, order, onSelect }) {
  return (
    <div className="panel">
      <h3>Watchlist ({order.length})</h3>
      <div className="scrollable-list">
        {order.length === 0 ? (
          <div className="text-muted">No anime in your watchlist yet</div>
        ) : (
          order.map(id => {
            const anime = items[id]
            if (!anime) return null
            
            return (
              <AnimeCard
                key={id}
                anime={anime}
                onClick={() => onSelect(id)}
              />
            )
          })
        )}
      </div>
    </div>
  )
}

export default Watchlist