import { useState, useEffect } from 'react'
import { moviesAPI, tvAPI } from '../services/api'
import WhyInsights from './WhyInsights'
import RecommendationsList from './RecommendationsList'
import './InsightsPanel.css'

const TABS = [
  { id: 'why', label: '🧠 WHY Insights' },
  { id: 'recommendations', label: '💡 Smart Picks' }
]

const MediaInsightsSection = ({ mediaType, mediaId }) => {
  const [activeTab, setActiveTab] = useState('why')
  const [data, setData] = useState(null)
  const [recommendations, setRecommendations] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    let cancelled = false
    const loadAll = async () => {
      setLoading(true)
      setError(null)
      try {
        const insightsReq = mediaType === 'movie'
          ? moviesAPI.insights(mediaId)
          : tvAPI.insights(mediaId)
        const recsReq = mediaType === 'movie'
          ? moviesAPI.recommendations(mediaId)
          : tvAPI.recommendations(mediaId)

        const [insightsRes, recsRes] = await Promise.allSettled([insightsReq, recsReq])
        if (cancelled) return

        if (insightsRes.status === 'fulfilled') {
          setData(insightsRes.value.data)
        } else {
          setError(insightsRes.reason?.response?.data?.message || 'Unable to load audience insights.')
        }

        if (recsRes.status === 'fulfilled' && Array.isArray(recsRes.value.data)) {
          setRecommendations(recsRes.value.data)
        } else {
          setRecommendations([])
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    if (mediaId) loadAll()
    return () => { cancelled = true }
  }, [mediaType, mediaId])

  return (
    <section className="detail-section">
      <h2 className="detail-section-title">Audience & AI Insights</h2>
      <div className="cd-insights-wrap">
        <div className="cd-insights-tabs">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              className={`cd-insights-tab ${activeTab === tab.id ? 'active' : ''}`}
              onClick={() => setActiveTab(tab.id)}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {loading && (
          <div className="cd-insights-state">
            <div className="spinner" />
            <p>Analyzing reviews & recommendations…</p>
          </div>
        )}

        {!loading && error && activeTab !== 'recommendations' && (
          <div className="cd-insights-state">
            <p>{error}</p>
          </div>
        )}

        {!loading && (
          <>
            {activeTab === 'why' && !error && data && (
              <WhyInsights insights={data.whyInsights} />
            )}
            {activeTab === 'recommendations' && (
              <RecommendationsList recommendations={recommendations} mediaType={mediaType} />
            )}
          </>
        )}
      </div>
    </section>
  )
}

export default MediaInsightsSection
