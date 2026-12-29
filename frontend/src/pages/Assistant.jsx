import { useState, useEffect, useRef, useCallback } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { chatAPI } from '../services/api'
import './Assistant.css'

const SUGGESTIONS = [
  'Why is Breaking Bad so popular?',
  'Compare Inception and Interstellar',
  'What do audiences love or criticize about Dune: Part Two?',
  'Who is Stranger Things best for?'
]

const newSessionId = () => `session_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`

const Assistant = () => {
  const { user } = useAuth()
  const [searchParams] = useSearchParams()
  const contextTitle = searchParams.get('title')
  const contextType = searchParams.get('type')
  const contextId = searchParams.get('id')

  const [sessionId, setSessionId] = useState(newSessionId)
  const [messages, setMessages] = useState([
    {
      id: 'welcome',
      type: 'assistant',
      content: contextTitle
        ? `Ask me anything about "${contextTitle}" — why viewers love it, common criticisms, pacing, or how it compares to other titles.`
        : 'Welcome to the Cinema Dive AI Assistant! Ask me why a movie or TV show is popular, what audiences criticize, or ask to compare two titles.',
      confidence: 100
    }
  ])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [expandedSources, setExpandedSources] = useState({})
  const [showHistory, setShowHistory] = useState(false)
  const [history, setHistory] = useState([])
  const endRef = useRef(null)

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, loading])

  const loadHistory = useCallback(async () => {
    if (!user) return
    try {
      const res = await chatAPI.history(20)
      setHistory(Array.isArray(res.data) ? res.data : [])
    } catch {
      setHistory([])
    }
  }, [user])

  useEffect(() => {
    if (showHistory && user) loadHistory()
  }, [showHistory, user, loadHistory])

  const sendQuestion = useCallback(async (rawQuestion) => {
    const question = rawQuestion.trim()
    if (!question || loading) return

    setMessages((prev) => [
      ...prev,
      { id: `u_${Date.now()}`, type: 'user', content: question }
    ])
    setInput('')
    setLoading(true)

    try {
      const mediaContext = contextId && contextType
        ? { tmdbId: Number(contextId), mediaType: contextType, title: contextTitle }
        : null

      const res = await chatAPI.ask({ question, sessionId, mediaContext })
      const data = res.data

      setMessages((prev) => [
        ...prev,
        {
          id: `a_${Date.now()}`,
          type: 'assistant',
          content: data.answer,
          sources: data.sources || [],
          confidence: data.confidence ?? 0,
          reviewCount: data.reviewCount ?? 0,
          isComparison: data.isComparison,
          comparedTitles: data.comparedTitles || [],
          usedGemini: data.usedGemini,
          responseTime: data.responseTime,
          historyId: data.historyId
        }
      ])

      if (user && showHistory) loadHistory()
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: `e_${Date.now()}`,
          type: 'error',
          content: err.response?.data?.message || 'Failed to get a response. Please try again.'
        }
      ])
    } finally {
      setLoading(false)
    }
  }, [loading, sessionId, contextId, contextType, contextTitle, user, showHistory, loadHistory])

  const handleSubmit = (e) => {
    e.preventDefault()
    sendQuestion(input)
  }

  const handleFeedback = async (msgId, historyId, helpful) => {
    if (!user || !historyId) return
    try {
      await chatAPI.feedback({ historyId, helpful })
      setMessages((prev) => prev.map((m) => (m.id === msgId ? { ...m, feedback: helpful } : m)))
    } catch {}
  }

  const startNewChat = () => {
    setSessionId(newSessionId())
    setMessages([
      {
        id: 'welcome_new',
        type: 'assistant',
        content: 'Started a fresh session. Ask me about any movie or TV series!',
        confidence: 100
      }
    ])
  }

  const activeSuggestions = contextTitle
    ? [
        `Why do viewers like ${contextTitle}?`,
        `What are the common criticisms of ${contextTitle}?`,
        `Who is ${contextTitle} best suited for?`
      ]
    : SUGGESTIONS

  return (
    <div className="page-container assistant-page fade-in">
      <div className="assistant-header">
        <div>
          <h1 className="assistant-title">🤖 Audience Intelligence Assistant</h1>
          <p className="assistant-subtitle">
            Ask questions grounded in live TMDB metadata, NLP sentiment analysis, and user reviews.
          </p>
        </div>
        <div className="assistant-actions">
          {user && (
            <button
              type="button"
              className={`btn ${showHistory ? 'btn-primary' : 'btn-ghost'}`}
              onClick={() => setShowHistory((v) => !v)}
            >
              📋 History
            </button>
          )}
          <button type="button" className="btn btn-ghost" onClick={startNewChat}>
            + New Chat
          </button>
        </div>
      </div>

      <div className={`assistant-shell ${showHistory && user ? 'with-history' : ''}`}>
        {showHistory && user && (
          <aside className="assistant-history-panel">
            <div className="assistant-history-title">Recent Questions</div>
            {history.length === 0 ? (
              <p style={{ fontSize: '0.82rem', color: 'var(--text3)' }}>No saved questions yet.</p>
            ) : (
              history.map((item) => (
                <button
                  key={item._id}
                  type="button"
                  className="assistant-history-item"
                  onClick={() => sendQuestion(item.question)}
                >
                  <div className="assistant-history-q">{item.question}</div>
                  <div className="assistant-history-meta">
                    Confidence {item.confidence}% • {new Date(item.createdAt).toLocaleDateString()}
                  </div>
                </button>
              ))
            )}
          </aside>
        )}

        <div className="assistant-chat-card">
          {!user && (
            <div className="assistant-guest-note">
              <span>Guest mode active — answers work without an account.</span>
              <Link to="/login">Sign in to save history →</Link>
            </div>
          )}

          <div className="assistant-messages">
            {messages.map((msg) => {
              const sourcesOpen = !!expandedSources[msg.id]
              return (
                <div key={msg.id} className={`assistant-msg ${msg.type}`}>
                  <div className="assistant-avatar">
                    {msg.type === 'user' ? '👤' : msg.type === 'error' ? '⚠️' : '🤖'}
                  </div>

                  <div className="assistant-bubble">
                    <div>{msg.content}</div>

                    {msg.type === 'assistant' && msg.id !== 'welcome' && msg.id !== 'welcome_new' && (
                      <>
                        <div className="assistant-meta-row">
                          <span className={`assistant-pill ${msg.confidence >= 75 ? 'high' : 'med'}`}>
                            Confidence: {msg.confidence}%
                          </span>
                          {msg.reviewCount > 0 && (
                            <span className="assistant-pill">
                              {msg.reviewCount} review{msg.reviewCount === 1 ? '' : 's'} analyzed
                            </span>
                          )}
                          <span className="assistant-pill">
                            {msg.usedGemini ? 'Gemini AI' : 'NLP Review Summary'}
                          </span>
                          {msg.responseTime != null && (
                            <span className="assistant-pill">{msg.responseTime}ms</span>
                          )}
                        </div>

                        {msg.isComparison && msg.comparedTitles?.length > 1 && (
                          <div style={{ marginTop: 8, fontSize: '0.8rem', color: '#fb7185', fontWeight: 600 }}>
                            Comparing: {msg.comparedTitles.join(' vs ')}
                          </div>
                        )}

                        {msg.sources?.length > 0 && (
                          <div>
                            <button
                              type="button"
                              className="assistant-sources-toggle"
                              onClick={() => setExpandedSources((s) => ({ ...s, [msg.id]: !s[msg.id] }))}
                            >
                              {sourcesOpen ? '▼' : '▶'} Sources ({msg.sources.length})
                            </button>

                            {sourcesOpen && (
                              <div className="assistant-sources-list">
                                {msg.sources.map((src, idx) => (
                                  <div key={idx} className="assistant-source-card">
                                    <div className="assistant-source-head">
                                      <span>
                                        {src.documentType.toUpperCase()} • {src.title}
                                      </span>
                                      {src.tmdbId && (
                                        <Link
                                          to={`/${src.mediaType === 'movie' ? 'movies' : 'tv'}/${src.tmdbId}`}
                                          className="assistant-source-link"
                                        >
                                          View →
                                        </Link>
                                      )}
                                    </div>
                                    <p className="assistant-source-body">{src.content}</p>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        )}

                        {user && msg.historyId && (
                          <div className="assistant-feedback">
                            <button
                              type="button"
                              className={`assistant-fb-btn ${msg.feedback === true ? 'active' : ''}`}
                              onClick={() => handleFeedback(msg.id, msg.historyId, true)}
                            >
                              👍 Helpful
                            </button>
                            <button
                              type="button"
                              className={`assistant-fb-btn ${msg.feedback === false ? 'active' : ''}`}
                              onClick={() => handleFeedback(msg.id, msg.historyId, false)}
                            >
                              👎 Not helpful
                            </button>
                          </div>
                        )}
                      </>
                    )}
                  </div>
                </div>
              )
            })}

            {loading && (
              <div className="assistant-msg assistant">
                <div className="assistant-avatar">🤖</div>
                <div className="assistant-bubble">Analyzing TMDB metadata & reviews…</div>
              </div>
            )}
            <div ref={endRef} />
          </div>

          <div className="assistant-footer">
            <div className="assistant-suggestions">
              {activeSuggestions.map((s) => (
                <button
                  key={s}
                  type="button"
                  className="assistant-chip"
                  disabled={loading}
                  onClick={() => sendQuestion(s)}
                >
                  {s}
                </button>
              ))}
            </div>

            <form className="assistant-form" onSubmit={handleSubmit}>
              <input
                type="text"
                className="assistant-input"
                placeholder="Ask about any movie or TV series..."
                value={input}
                onChange={(e) => setInput(e.target.value)}
                disabled={loading}
              />
              <button type="submit" className="btn btn-primary" disabled={loading || input.trim().length < 3}>
                Send
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  )
}

export default Assistant
