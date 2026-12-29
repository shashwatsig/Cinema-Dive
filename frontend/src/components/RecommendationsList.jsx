import { memo } from 'react'
import { useNavigate } from 'react-router-dom'
import './InsightsPanel.css'

const POSTER_BASE = 'https://image.tmdb.org/t/p/w200'

const RecommendationsList = memo(({ recommendations = [], mediaType = 'movie' }) => {
  const navigate = useNavigate()

  if (!recommendations || recommendations.length === 0) {
    return (
      <div className="cd-insights-state">
        <p>No explainable recommendations available for this title right now.</p>
      </div>
    )
  }

  const goToItem = (rec) => {
    const type = rec.mediaType || mediaType
    const id = rec.item?.id
    if (!id) return
    navigate(`/${type === 'movie' ? 'movies' : 'tv'}/${id}`)
  }

  return (
    <div>
      <div className="cd-insights-header">
        <p className="cd-insights-sub">
          Ranked picks explaining <strong>why</strong> each title matches what you&apos;re viewing.
        </p>
      </div>

      <div className="cd-rec-grid">
        {recommendations.slice(0, 4).map((rec, index) => {
          const item = rec.item || {}
          const title = item.title || item.name || 'Unknown Title'
          const pct = Math.round((rec.matchScore ?? 0) * 100)

          return (
            <div
              key={item.id ?? index}
              className="cd-rec-card"
              role="button"
              tabIndex={0}
              onClick={() => goToItem(rec)}
              onKeyDown={(e) => e.key === 'Enter' && goToItem(rec)}
              aria-label={`View ${title}`}
            >
              <div className="cd-rec-poster">
                {item.poster_path ? (
                  <img src={`${POSTER_BASE}${item.poster_path}`} alt={title} loading="lazy" />
                ) : (
                  <span className="cd-rec-fallback">🎬</span>
                )}
                <span className="cd-rec-rank">#{index + 1}</span>
              </div>

              <div className="cd-rec-body">
                <div className="cd-rec-top">
                  <h4 className="cd-rec-title">{title}</h4>
                  <div className="cd-rec-badges">
                    {item.vote_average > 0 && (
                      <span className="cd-rec-rating">⭐ {item.vote_average.toFixed(1)}</span>
                    )}
                    <span className="cd-rec-match">{pct}% Match</span>
                  </div>
                </div>

                <div className="cd-intensity-track" style={{ marginBottom: 10 }}>
                  <div
                    className="cd-intensity-bar"
                    style={{ width: `${pct}%`, background: 'var(--accent)' }}
                  />
                </div>

                {rec.explanation && (
                  <div className="cd-rec-why">
                    <span className="cd-rec-why-label">🎯 Why this matches: </span>
                    {rec.explanation}
                  </div>
                )}

                {item.overview && (
                  <p className="cd-rec-overview">{item.overview}</p>
                )}

                {rec.genres?.length > 0 && (
                  <div className="cd-rec-genres">
                    {rec.genres.map((g) => (
                      <span key={g} className="cd-rec-genre">{g}</span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
})

RecommendationsList.displayName = 'RecommendationsList'
export default RecommendationsList
