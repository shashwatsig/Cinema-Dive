import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import {
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  type AnimationPlaybackControls,
  type Variants
} from 'framer-motion'
import { cn } from '@/lib/utils'

/**
 * Poster strip tuning.
 * - MIN_UNIT: each repeating unit holds at least this many posters so a single
 *   unit is wider than any realistic viewport (no gap at the loop point).
 * - SECONDS_PER_POSTER: travel time per poster; higher = slower, calmer motion.
 */
const MIN_UNIT = 16
const SECONDS_PER_POSTER = 3
const POSTER_SIZE = 'w-24 sm:w-32 md:w-36 lg:w-40'

export interface AnimatedMarqueeHeroProps {
  /** Small uppercase pill above the headline. */
  tagline: string
  /** Headline content. Rendered inside the page's <h1>. */
  title: ReactNode
  /** Supporting paragraph under the headline. */
  description: string
  /** Label of the call-to-action link. */
  ctaText: string
  /** Poster / still image URLs for the moving strip. Decorative. */
  images: string[]
  className?: string
  /**
   * In-app route the CTA navigates to (rendered with React Router's <Link>,
   * so it must be used inside a <Router>). Defaults to the movie discovery page.
   */
  ctaTo?: string
}

// Motion props on the <a> itself: Framer Motion adds tabIndex=0 to any non-interactive
// element that has whileTap, which created a phantom keyboard stop when used on a wrapper.
const MotionLink = motion.create(Link)

const containerVariants: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.12, delayChildren: 0.05 } }
}

const itemVariants: Variants = {
  hidden: { opacity: 0, y: 16 },
  show: { opacity: 1, y: 0, transition: { duration: 0.6, ease: 'easeOut' } }
}

function PosterPlaceholder() {
  return (
    <div
      className="flex h-full w-full items-center justify-center bg-linear-to-b from-[var(--bg3)] to-[var(--bg)]"
      aria-hidden="true"
    >
      <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="text-[color:var(--text3)]">
        <rect x="3" y="4" width="18" height="16" rx="2" />
        <path d="m10 9 5 3-5 3z" />
      </svg>
    </div>
  )
}

interface PosterProps {
  src: string
  failed: boolean
  onError: (src: string) => void
  lazy: boolean
}

function Poster({ src, failed, onError, lazy }: PosterProps) {
  return (
    <div
      className={cn(
        'relative aspect-[2/3] shrink-0 overflow-hidden rounded-[var(--radius-lg)] border border-[color:var(--border)] bg-[var(--bg3)] shadow-[0_8px_24px_rgba(0,0,0,0.5)]',
        POSTER_SIZE
      )}
    >
      {failed ? (
        <PosterPlaceholder />
      ) : (
        // Decorative: the strip is aria-hidden, so the empty alt is intentional.
        <img
          src={src}
          alt=""
          draggable={false}
          loading={lazy ? 'lazy' : 'eager'}
          decoding="async"
          onError={() => onError(src)}
          className="h-full w-full object-cover"
        />
      )}
    </div>
  )
}

interface PosterStripProps {
  images: string[]
  reduceMotion: boolean
  paused: boolean
}

function PosterStrip({ images, reduceMotion, paused }: PosterStripProps) {
  const [failed, setFailed] = useState<ReadonlySet<string>>(() => new Set())
  const x = useMotionValue('0%')
  const controlsRef = useRef<AnimationPlaybackControls | null>(null)
  const pausedRef = useRef(paused)
  pausedRef.current = paused

  // Stable across parent re-renders that pass an equal-but-new array.
  const imagesKey = images.join('\n')

  const base = useMemo(() => (imagesKey ? imagesKey.split('\n') : []), [imagesKey])

  const unit = useMemo(() => {
    if (base.length === 0) return []
    const repeats = Math.ceil(MIN_UNIT / base.length)
    return Array.from({ length: repeats }, () => base).flat()
  }, [base])

  const handleError = (src: string) => {
    setFailed((prev) => {
      if (prev.has(src)) return prev
      const next = new Set(prev)
      next.add(src)
      return next
    })
  }

  // Marquee: translate the two-unit track by exactly one unit (-50%), forever.
  useEffect(() => {
    if (reduceMotion || unit.length === 0) {
      x.set('0%')
      return
    }
    const controls = animate(x, ['0%', '-50%'], {
      duration: unit.length * SECONDS_PER_POSTER,
      ease: 'linear',
      repeat: Infinity
    })
    controlsRef.current = controls
    if (pausedRef.current) controls.pause()
    return () => {
      controls.stop()
      controlsRef.current = null
    }
  }, [reduceMotion, unit.length, x])

  // Pause / resume without restarting from the beginning.
  useEffect(() => {
    const controls = controlsRef.current
    if (!controls) return
    if (paused) controls.pause()
    else controls.play()
  }, [paused])

  if (base.length === 0) return null

  const maskClass =
    '[mask-image:linear-gradient(to_right,transparent,#000_8%,#000_92%,transparent)] [-webkit-mask-image:linear-gradient(to_right,transparent,#000_8%,#000_92%,transparent)]'

  if (reduceMotion) {
    // Reduced-motion alternative: a static, centered row. No movement at all.
    return (
      <div className={cn('flex w-full justify-center gap-4 overflow-hidden', maskClass)}>
        {base.slice(0, 12).map((src, i) => (
          <Poster key={`${src}-${i}`} src={src} failed={failed.has(src)} onError={handleError} lazy={false} />
        ))}
      </div>
    )
  }

  return (
    <div className={cn('w-full overflow-hidden', maskClass)}>
      <motion.div style={{ x }} className="flex w-max will-change-transform">
        {[0, 1].map((copy) => (
          <div key={copy} className="flex shrink-0 gap-4 pr-4">
            {unit.map((src, i) => (
              <Poster
                key={`${copy}-${i}`}
                src={src}
                failed={failed.has(src)}
                onError={handleError}
                lazy={copy === 1}
              />
            ))}
          </div>
        ))}
      </motion.div>
    </div>
  )
}

export function AnimatedMarqueeHero({
  tagline,
  title,
  description,
  ctaText,
  images,
  className,
  ctaTo = '/movies'
}: AnimatedMarqueeHeroProps) {
  const headingId = useId()
  const reduceMotion = useReducedMotion() ?? false
  const [paused, setPaused] = useState(false)
  const hasImages = images.some(Boolean)

  return (
    <section
      aria-labelledby={headingId}
      className={cn(
        'relative isolate w-full overflow-hidden bg-transparent text-[color:var(--text)]',
        'pt-10 pb-8 sm:pt-14 md:pt-16',
        className
      )}
    >
      {/* Soft cinematic glow behind the headline (decorative). */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(60%_55%_at_50%_0%,var(--accent-dim),transparent)]"
      />

      <motion.div
        variants={containerVariants}
        initial={reduceMotion ? false : 'hidden'}
        animate="show"
        className="mx-auto flex max-w-3xl flex-col items-center px-6 text-center"
      >
        <motion.p
          variants={itemVariants}
          className="mb-5 inline-block max-w-full rounded-[1.25rem] border border-[color:rgba(229,184,75,0.4)] bg-[rgba(229,184,75,0.08)] px-4 py-1.5 text-center text-[0.65rem] font-semibold uppercase leading-snug tracking-[0.12em] text-balance text-[color:var(--gold)] sm:mb-6 sm:text-xs sm:tracking-[0.16em]"
        >
          {tagline}
        </motion.p>

        <motion.h1
          id={headingId}
          variants={itemVariants}
          className="font-[family-name:var(--font-display)] text-balance text-4xl font-bold leading-[1.1] tracking-tight text-[color:var(--text)] sm:text-5xl md:text-6xl"
        >
          {title}
        </motion.h1>

        <motion.p
          variants={itemVariants}
          className="mt-4 max-w-2xl text-pretty text-base leading-relaxed text-[color:var(--text2)] sm:mt-5 md:text-lg"
        >
          {description}
        </motion.p>

        <motion.div variants={itemVariants} className="mt-6 sm:mt-8">
          <MotionLink
            to={ctaTo}
            whileHover={reduceMotion ? undefined : { scale: 1.04 }}
            whileTap={reduceMotion ? undefined : { scale: 0.97 }}
            className="inline-flex items-center gap-2 rounded-[var(--radius)] bg-[var(--accent)] px-7 py-3 text-base font-semibold text-white shadow-[0_8px_32px_var(--accent-dim)] transition-colors hover:bg-[var(--accent-hover)]"
          >
            {ctaText}
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M5 12h14" />
              <path d="m13 6 6 6-6 6" />
            </svg>
          </MotionLink>
        </motion.div>
      </motion.div>

      {hasImages && (
        <motion.div
          className="mt-8 sm:mt-10"
          initial={reduceMotion ? false : { opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.5, ease: 'easeOut' }}
        >
          <div className="relative">
            {/* Decorative poster strip: hidden from assistive tech. */}
            <div aria-hidden="true">
              <PosterStrip images={images} reduceMotion={reduceMotion} paused={paused} />
            </div>

            {!reduceMotion && (
              <button
                type="button"
                onClick={() => setPaused((p) => !p)}
                aria-pressed={paused}
                aria-label={paused ? 'Play poster animation' : 'Pause poster animation'}
                className="absolute bottom-3 right-4 z-10 inline-flex h-9 w-9 items-center justify-center rounded-full border border-[color:var(--border)] bg-[var(--bg2)] text-[color:var(--text2)] transition-colors hover:text-[color:var(--text)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white pointer-coarse:h-11 pointer-coarse:w-11"
              >
                {paused ? (
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                    <path d="M8 5v14l11-7z" />
                  </svg>
                ) : (
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                    <rect x="6" y="5" width="4" height="14" rx="1" />
                    <rect x="14" y="5" width="4" height="14" rx="1" />
                  </svg>
                )}
              </button>
            )}
          </div>
        </motion.div>
      )}
    </section>
  )
}

export default AnimatedMarqueeHero
