import { useEffect, useRef, useState } from 'react'
import MediaCard from './MediaCard'

const estimateInitialColumns = () => {
  if (typeof window === 'undefined') return 6
  const w = window.innerWidth
  if (w < 480) return 2
  if (w < 640) return 3
  if (w < 900) return 4
  if (w < 1180) return 5
  if (w < 1380) return 6
  return 7
}

const getTwoRowCount = (total, cols) => {
  if (total <= 0) return 0
  const target = cols * 2
  if (total >= target) return target
  if (total >= cols) return Math.floor(total / cols) * cols
  return total
}

const PosterRow = ({ items = [], mediaType, loading = false, showType = false }) => {
  const gridRef = useRef(null)
  const [cols, setCols] = useState(estimateInitialColumns)

  useEffect(() => {
    const el = gridRef.current
    if (!el) return

    const measure = () => {
      const style = window.getComputedStyle(el)
      const trackList = style.gridTemplateColumns.trim()
      if (!trackList || trackList === 'none') return
      const count = trackList.split(/\s+/).length
      if (count > 0) setCols(count)
    }

    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  if (loading) {
    const skeletonCount = cols * 2
    return (
      <div className="poster-row" ref={gridRef}>
        {Array.from({ length: skeletonCount }).map((_, i) => (
          <div key={i} className="media-card">
            <div className="poster-wrap skeleton" style={{ aspectRatio: '2/3' }} />
            <div className="card-info">
              <div className="skeleton" style={{ height: 14, width: '78%', marginBottom: 6 }} />
              <div className="skeleton" style={{ height: 12, width: '36%' }} />
            </div>
          </div>
        ))}
      </div>
    )
  }

  const visibleCount = getTwoRowCount(items.length, cols)
  const visibleItems = items.slice(0, visibleCount)

  return (
    <div className="poster-row" ref={gridRef}>
      {visibleItems.map((item) => (
        <MediaCard
          key={`${item.media_type || mediaType}-${item.id}`}
          item={item}
          mediaType={mediaType}
          showType={showType}
        />
      ))}
    </div>
  )
}

export default PosterRow
