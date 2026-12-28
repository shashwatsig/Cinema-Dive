import { useState, useEffect, useMemo } from 'react'
import { Link } from 'react-router-dom'
import { moviesAPI, tvAPI } from '../services/api'
import MediaCard from '../components/MediaCard'
import { AnimatedMarqueeHero } from '@/components/ui/hero-3'
import { HERO_FALLBACK_POSTERS } from '@/lib/hero-fallback-posters'
import './Home.css'

const POSTER_BASE = 'https://image.tmdb.org/t/p/w342'
const HERO_MAX_POSTERS = 18
const HERO_MIN_REAL_POSTERS = 6

const SkeletonRow = () => (
  <div className="poster-row">
    {Array.from({ length: 6 }).map((_, i) => (
      <div key={i} className="media-card">
        <div className="poster-wrap skeleton" style={{ aspectRatio: '2/3' }} />
        <div className="card-info">
          <div className="skeleton" style={{ height: 14, width: '80%', marginBottom: 6 }} />
          <div className="skeleton" style={{ height: 12, width: '40%' }} />
        </div>
      </div>
    ))}
  </div>
)

const SectionRow = ({ title, items, mediaType, linkTo, loading }) => (
  <div className="section-row">
    <div className="row-header">
      <h2 className="row-title">{title}</h2>
      {linkTo && <Link to={linkTo} className="row-link">See all →</Link>}
    </div>
    {loading ? <SkeletonRow /> : (
      <div className="poster-row">
        {items.map(item => <MediaCard key={item.id} item={item} mediaType={mediaType} />)}
      </div>
    )}
  </div>
)

const Home = () => {
  const [trendingMovies, setTrendingMovies] = useState([])
  const [trendingTV, setTrendingTV] = useState([])
  const [popularMovies, setPopularMovies] = useState([])
  const [topRatedMovies, setTopRatedMovies] = useState([])
  const [topRatedTV, setTopRatedTV] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    const fetchAll = async () => {
      try {
        const [tmRes, ttRes, pmRes, trMRes, trTRes] = await Promise.allSettled([
          moviesAPI.trending(),
          tvAPI.trending(),
          moviesAPI.popular(),
          moviesAPI.topRated(),
          tvAPI.topRated()
        ])

        const tm = tmRes.status === 'fulfilled' ? (tmRes.value.data?.results || []) : []
        const tt = ttRes.status === 'fulfilled' ? (ttRes.value.data?.results || []) : []
        const pm = pmRes.status === 'fulfilled' ? (pmRes.value.data?.results || []) : []
        const trM = trMRes.status === 'fulfilled' ? (trMRes.value.data?.results || []) : []
        const trT = trTRes.status === 'fulfilled' ? (trTRes.value.data?.results || []) : []

        if (tm.length === 0 && tt.length === 0) {
          setError('TMDB API key not configured. Please set TMDB_API_READ_ACCESS_TOKEN in backend .env')
        }

        setTrendingMovies(tm.slice(0, 12))
        setTrendingTV(tt.slice(0, 12))
        setPopularMovies(pm.slice(0, 12))
        setTopRatedMovies(trM.slice(0, 12))
        setTopRatedTV(trT.slice(0, 12))
      } catch (err) {
        setError(err.message)
      } finally {
        setLoading(false)
      }
    }
    fetchAll()
  }, [])

  // Poster URLs for the hero strip, taken from data the page already loads.
  // Interleaves movies and TV, de-duplicates, and falls back to local
  // placeholders until enough real posters are available.
  const heroImages = useMemo(() => {
    const lists = [trendingMovies, trendingTV, popularMovies, topRatedMovies, topRatedTV]
    const longest = Math.max(...lists.map(l => l.length))
    const urls = []
    const seen = new Set()
    for (let i = 0; i < longest && urls.length < HERO_MAX_POSTERS; i++) {
      for (const list of lists) {
        const path = list[i]?.poster_path
        if (!path) continue
        const url = `${POSTER_BASE}${path}`
        if (seen.has(url)) continue
        seen.add(url)
        urls.push(url)
        if (urls.length >= HERO_MAX_POSTERS) break
      }
    }
    return urls.length >= HERO_MIN_REAL_POSTERS ? urls : HERO_FALLBACK_POSTERS
  }, [trendingMovies, trendingTV, popularMovies, topRatedMovies, topRatedTV])

  return (
    <div className="home-page">
      {/* Hero */}
      <AnimatedMarqueeHero
        tagline="YOUR NEXT FAVORITE STORY STARTS HERE"
        title={<>Discover Your Next <span className="text-[color:var(--accent)]">Obsession</span></>}
        description="Explore unforgettable movies, binge-worthy series, and the stories everyone's talking about."
        ctaText="Explore Movies"
        ctaTo="/movies"
        images={heroImages}
      />

      {/* Content rows */}
      <div className="page-container">
        {error && (
          <div className="state-box">
            <span className="state-icon">⚙️</span>
            <p>{error}</p>
          </div>
        )}

        <SectionRow title="🔥 Trending Movies" items={trendingMovies} mediaType="movie" linkTo="/movies" loading={loading} />
        <SectionRow title="📺 Trending TV Shows" items={trendingTV} mediaType="tv" linkTo="/tv" loading={loading} />
        <SectionRow title="🎬 Popular Movies" items={popularMovies} mediaType="movie" linkTo="/movies" loading={loading} />
        <SectionRow title="⭐ Top Rated Movies" items={topRatedMovies} mediaType="movie" linkTo="/movies?sort=top_rated" loading={loading} />
        <SectionRow title="🏆 Top Rated TV Shows" items={topRatedTV} mediaType="tv" linkTo="/tv?sort=top_rated" loading={loading} />
      </div>
    </div>
  )
}

export default Home
