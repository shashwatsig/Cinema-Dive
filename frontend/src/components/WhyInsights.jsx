import { memo, useMemo } from 'react'
import { Doughnut } from 'react-chartjs-2'
import { Chart as ChartJS, ArcElement, Tooltip, Legend } from 'chart.js'
import './InsightsPanel.css'

ChartJS.register(ArcElement, Tooltip, Legend)

const AUDIENCE_FIELDS = [
  { key: 'primaryDemographic', label: 'Primary Demographic' },
  { key: 'engagementLevel', label: 'Engagement Level' },
  { key: 'emotionalResponse', label: 'Emotional Response' },
  { key: 'recommendedFor', label: 'Recommended For' }
]

const WhyInsights = memo(({ insights }) => {
  const {
    whyLiked = [],
    whyDisliked = [],
    overallSentiment = {},
    keyThemes = [],
    audienceProfile = null,
    reviewCount = 0,
    averageReviewRating = null,
    source = 'tmdb_reviews'
  } = insights || {}

  const pos = Math.round((overallSentiment.positive ?? 0) * 100)
  const neu = Math.round((overallSentiment.neutral ?? 0) * 100)
  const neg = Math.round((overallSentiment.negative ?? 0) * 100)

  const maxFreq = useMemo(
    () => Math.max(...keyThemes.map((t) => t.frequency), 1),
    [keyThemes]
  )

  const doughnutData = useMemo(() => ({
    labels: ['Positive', 'Neutral', 'Negative'],
    datasets: [{
      data: [pos, neu, neg],
      backgroundColor: ['rgba(34,197,94,0.85)', 'rgba(100,116,139,0.85)', 'rgba(239,68,68,0.85)'],
      borderColor: 'transparent',
      borderWidth: 0,
      hoverOffset: 6
    }]
  }), [pos, neu, neg])

  const doughnutOpts = useMemo(() => ({
    responsive: true,
    maintainAspectRatio: true,
    cutout: '70%',
    plugins: {
      legend: { display: false },
      tooltip: {
        callbacks: { label: (ctx) => ` ${ctx.label}: ${ctx.raw}%` }
      }
    }
  }), [])

  if (!insights) return null

  return (
    <div>
      <div className="cd-insights-header">
        <p className="cd-insights-sub">
          NLP breakdown of what viewers praised, what divided them, and who it fits best.
        </p>
        <span className="cd-insights-source-pill">
          {source === 'tmdb_reviews'
            ? `Based on ${reviewCount} TMDB review${reviewCount === 1 ? '' : 's'}${averageReviewRating ? ` • Avg ${averageReviewRating}/10` : ''}`
            : 'Estimated from TMDB rating & genre metadata'}
        </span>
      </div>

      <div className="cd-sentiment-strip" title={`Positive ${pos}% • Neutral ${neu}% • Negative ${neg}%`}>
        <div className="cd-strip-pos" style={{ width: `${pos}%` }} />
        <div className="cd-strip-neu" style={{ width: `${neu}%` }} />
        <div className="cd-strip-neg" style={{ width: `${neg}%` }} />
      </div>

      <div className="cd-why-grid">
        <div className="cd-why-card positive">
          <div className="cd-why-card-head">
            <span>👍 Why Viewers Loved It</span>
            <span className="cd-badge pos">{pos}% Positive</span>
          </div>
          <ul className="cd-reason-list">
            {whyLiked.map((reason, i) => (
              <li key={i} className="cd-reason-item">
                <span className="cd-reason-dot" />
                <span>{reason}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="cd-why-card negative">
          <div className="cd-why-card-head">
            <span>👎 Areas of Concern</span>
            <span className="cd-badge neg">{neg}% Negative</span>
          </div>
          <ul className="cd-reason-list">
            {whyDisliked.map((reason, i) => (
              <li key={i} className="cd-reason-item">
                <span className="cd-reason-dot" />
                <span>{reason}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="cd-analytics-split">
        <div className="cd-subpanel">
          <div className="cd-subpanel-title">📊 Sentiment Split</div>
          <div className="cd-doughnut-box">
            <Doughnut data={doughnutData} options={doughnutOpts} />
          </div>
          <div className="cd-legend-list">
            {[
              { label: 'Positive', pct: pos, color: '#22c55e' },
              { label: 'Neutral', pct: neu, color: '#64748b' },
              { label: 'Negative', pct: neg, color: '#ef4444' }
            ].map((item) => (
              <div key={item.label} className="cd-legend-row">
                <span className="cd-legend-left">
                  <span className="cd-legend-dot" style={{ background: item.color }} />
                  {item.label}
                </span>
                <strong style={{ color: item.color }}>{item.pct}%</strong>
              </div>
            ))}
          </div>
        </div>

        <div className="cd-subpanel">
          <div className="cd-subpanel-title">🔑 Most Discussed Themes</div>
          {keyThemes.length > 0 ? (
            keyThemes.map((t, i) => (
              <div key={i} className="cd-theme-row">
                <span className="cd-theme-name">{t.topic}</span>
                <div className="cd-theme-track">
                  <div
                    className="cd-theme-fill"
                    style={{ width: `${(t.frequency / maxFreq) * 100}%` }}
                  />
                </div>
                <span className="cd-theme-count">{t.frequency}</span>
              </div>
            ))
          ) : (
            <p className="cd-insights-sub">Not enough review text to extract recurring themes.</p>
          )}
        </div>
      </div>

      {audienceProfile && (
        <div>
          <div className="cd-subpanel-title">👥 Audience Profile</div>
          <div className="cd-audience-grid">
            {AUDIENCE_FIELDS.map(({ key, label }) => (
              <div key={key} className="cd-audience-card">
                <div className="cd-audience-label">{label}</div>
                <div className="cd-audience-value">{audienceProfile[key] || '—'}</div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
})

WhyInsights.displayName = 'WhyInsights'
export default WhyInsights
