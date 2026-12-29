import { useState, useRef, useCallback, useEffect, memo } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import { ArrowRight, Clapperboard, Film, Search, Star, User, X } from 'lucide-react'
import { useAuth } from '../hooks/useAuth'
import { searchAPI } from '../services/api'
import './Header.css'

const DEBOUNCE_MS = 350
const POSTER_BASE = 'https://image.tmdb.org/t/p/w92'

const Header = memo(() => {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [query, setQuery] = useState('')
  const [results, setResults] = useState([])
  const [searching, setSearching] = useState(false)
  const [open, setOpen] = useState(false)
  const [focused, setFocused] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const debounceRef = useRef(null)
  const searchRef = useRef(null)
  const inputRef = useRef(null)

  useEffect(() => { setMenuOpen(false) }, [location.pathname])

  useEffect(() => {
    const handler = (e) => {
      if (searchRef.current && !searchRef.current.contains(e.target)) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  // Keyboard shortcuts: "/" or Ctrl/Cmd+K focuses search; Escape closes/blurs
  useEffect(() => {
    const onKeyDown = (e) => {
      const target = e.target
      const isTyping =
        target instanceof HTMLElement &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)

      if ((e.key === 'k' && (e.ctrlKey || e.metaKey)) || (e.key === '/' && !isTyping)) {
        if (inputRef.current && window.getComputedStyle(searchRef.current).display !== 'none') {
          e.preventDefault()
          inputRef.current.focus()
          if (results.length > 0) setOpen(true)
        }
      } else if (e.key === 'Escape' && document.activeElement === inputRef.current) {
        setOpen(false)
        inputRef.current?.blur()
      }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [results.length])

  const handleSearch = useCallback((e) => {
    const val = e.target.value
    setQuery(val)
    clearTimeout(debounceRef.current)
    if (!val.trim()) { setResults([]); setOpen(false); return }
    debounceRef.current = setTimeout(async () => {
      setSearching(true)
      try {
        const res = await searchAPI.multi(val.trim())
        const data = (res.data?.results || []).slice(0, 6)
        setResults(data)
        setOpen(data.length > 0)
      } catch {
        setResults([])
        setOpen(false)
      } finally {
        setSearching(false)
      }
    }, DEBOUNCE_MS)
  }, [])

  const handleClear = useCallback(() => {
    clearTimeout(debounceRef.current)
    setQuery('')
    setResults([])
    setOpen(false)
    setSearching(false)
    inputRef.current?.focus()
  }, [])

  const handleSelect = useCallback((item) => {
    setQuery('')
    setResults([])
    setOpen(false)
    const path = item.media_type === 'movie' ? `/movies/${item.id}` : `/tv/${item.id}`
    navigate(path)
  }, [navigate])

  const handleSearchSubmit = useCallback((e) => {
    e.preventDefault()
    if (!query.trim()) return
    setOpen(false)
    navigate(`/search?q=${encodeURIComponent(query.trim())}`)
    setQuery('')
  }, [query, navigate])

  const isActive = (path) => location.pathname === path

  return (
    <header className="cd-header">
      <div className="cd-header-inner">
        <Link to="/" className="cd-logo">
          <Clapperboard size={20} strokeWidth={1.85} className="cd-logo-icon" aria-hidden="true" />
          <span className="cd-logo-text">Cinema<span className="cd-logo-accent">Dive</span></span>
        </Link>

        <nav className="cd-nav">
          <Link to="/" className={`cd-nav-link ${isActive('/') ? 'active' : ''}`}>Home</Link>
          <Link to="/movies" className={`cd-nav-link ${isActive('/movies') ? 'active' : ''}`}>Movies</Link>
          <Link to="/tv" className={`cd-nav-link ${isActive('/tv') ? 'active' : ''}`}>TV Shows</Link>
          <Link to="/assistant" className={`cd-nav-link ${isActive('/assistant') ? 'active' : ''}`}>AI Assistant</Link>
          {user && (
            <>
              <Link to="/watchlist" className={`cd-nav-link ${isActive('/watchlist') ? 'active' : ''}`}>Watchlist</Link>
              <Link to="/favorites" className={`cd-nav-link ${isActive('/favorites') ? 'active' : ''}`}>Favorites</Link>
            </>
          )}
        </nav>

        <div className="cd-header-right">
          <form className="cd-search-wrap" ref={searchRef} onSubmit={handleSearchSubmit}>
            <div className="cd-search">
              <Search size={16} strokeWidth={1.75} className="cd-search-icon" aria-hidden="true" />
              <input
                ref={inputRef}
                type="text"
                placeholder="Search movies & shows..."
                value={query}
                onChange={handleSearch}
                onFocus={() => {
                  setFocused(true)
                  if (results.length > 0) setOpen(true)
                }}
                onBlur={() => setFocused(false)}
                aria-label="Search movies and TV shows"
              />
              {searching && <span className="cd-search-spinner" aria-hidden="true" />}
              {query ? (
                <button
                  type="button"
                  className="cd-search-clear"
                  onClick={handleClear}
                  aria-label="Clear search"
                >
                  <X size={14} strokeWidth={2} aria-hidden="true" />
                </button>
              ) : (
                !focused && !searching && (
                  <kbd className="cd-search-kbd" title="Press / or Ctrl+K to search">/</kbd>
                )
              )}
            </div>

            {open && (
              <div className="cd-search-dropdown">
                {results.map((item) => (
                  <button key={`${item.media_type}-${item.id}`} type="button" className="cd-search-item" onClick={() => handleSelect(item)}>
                    <div className="cd-search-thumb">
                      {item.poster_path
                        ? <img src={`${POSTER_BASE}${item.poster_path}`} alt={item.title || item.name} loading="lazy" />
                        : <Film size={16} strokeWidth={1.5} aria-hidden="true" />
                      }
                    </div>
                    <div className="cd-search-info">
                      <span className="cd-search-title">{item.title || item.name}</span>
                      <span className="cd-search-meta">
                        <span className={`cd-type-tag ${item.media_type}`}>{item.media_type === 'movie' ? 'Movie' : 'TV'}</span>
                        {(item.release_date || item.first_air_date) && (
                          <span>{new Date(item.release_date || item.first_air_date).getFullYear()}</span>
                        )}
                        {item.vote_average > 0 && (
                          <span className="cd-search-rating">
                            <Star size={12} strokeWidth={1.75} aria-hidden="true" />
                            {item.vote_average.toFixed(1)}
                          </span>
                        )}
                      </span>
                    </div>
                  </button>
                ))}
                <button type="submit" className="cd-search-all">
                  <span>Search all results for &ldquo;{query}&rdquo;</span>
                  <ArrowRight size={14} strokeWidth={1.75} aria-hidden="true" />
                </button>
              </div>
            )}
          </form>

          {user ? (
            <div className="cd-user-menu">
              <span className="cd-user-name">
                <User size={15} strokeWidth={1.75} aria-hidden="true" />
                {user.name}
              </span>
              <button className="btn btn-ghost" onClick={logout}>Logout</button>
            </div>
          ) : (
            <div className="cd-auth-links">
              <Link to="/login" className="btn btn-ghost">Login</Link>
              <Link to="/register" className="btn btn-primary">Sign Up</Link>
            </div>
          )}

          <button className="cd-hamburger" onClick={() => setMenuOpen(m => !m)} aria-label="Menu">
            <span /><span /><span />
          </button>
        </div>
      </div>

      {menuOpen && (
        <div className="cd-mobile-menu">
          <Link to="/" className="cd-mobile-link">Home</Link>
          <Link to="/movies" className="cd-mobile-link">Movies</Link>
          <Link to="/tv" className="cd-mobile-link">TV Shows</Link>
          <Link to="/search" className="cd-mobile-link">Search</Link>
          <Link to="/assistant" className="cd-mobile-link">AI Assistant</Link>
          {user && (
            <>
              <Link to="/watchlist" className="cd-mobile-link">Watchlist</Link>
              <Link to="/favorites" className="cd-mobile-link">Favorites</Link>
            </>
          )}
          {user
            ? <button className="cd-mobile-link" onClick={logout}>Logout</button>
            : <>
                <Link to="/login" className="cd-mobile-link">Login</Link>
                <Link to="/register" className="cd-mobile-link">Sign Up</Link>
              </>
          }
        </div>
      )}
    </header>
  )
})

Header.displayName = 'Header'
export default Header
