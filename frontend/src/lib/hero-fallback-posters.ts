/**
 * Fallback poster images for the homepage hero.
 *
 * Used only while real TMDB posters have not loaded (or the API returned too
 * few). They are generated inline SVG data URIs, so they can never 404, need
 * no network request, and carry no third-party artwork or credentials.
 * The palette matches the app's design tokens (dark background, red accent).
 */

const PALETTES: ReadonlyArray<readonly [string, string, string]> = [
  ['#2a0a10', '#0a0a0f', '#e50914'],
  ['#1a1a24', '#0a0a0f', '#f5c518'],
  ['#0f1a2a', '#0a0a0f', '#e50914'],
  ['#2a1a0a', '#0a0a0f', '#f5c518'],
  ['#1f0f2a', '#0a0a0f', '#e50914'],
  ['#0a2a22', '#0a0a0f', '#f5c518']
]

function buildPoster([top, bottom, accent]: readonly [string, string, string], id: number): string {
  const holes = Array.from({ length: 9 }, (_, i) => {
    const y = 18 + i * 48
    return `<rect x="10" y="${y}" width="10" height="18" rx="3"/><rect x="280" y="${y}" width="10" height="18" rx="3"/>`
  }).join('')

  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 450">` +
    `<defs><linearGradient id="g${id}" x1="0" y1="0" x2="0" y2="1">` +
    `<stop offset="0" stop-color="${top}"/><stop offset="1" stop-color="${bottom}"/></linearGradient></defs>` +
    `<rect width="300" height="450" fill="url(#g${id})"/>` +
    `<g fill="#ffffff" fill-opacity="0.08">${holes}</g>` +
    `<circle cx="150" cy="215" r="46" fill="${accent}" fill-opacity="0.16"/>` +
    `<path d="M137 190 L137 240 L180 215 Z" fill="${accent}" fill-opacity="0.85"/>` +
    `<rect x="60" y="300" width="180" height="8" rx="4" fill="#ffffff" fill-opacity="0.12"/>` +
    `<rect x="90" y="322" width="120" height="6" rx="3" fill="#ffffff" fill-opacity="0.07"/>` +
    `</svg>`

  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`
}

export const HERO_FALLBACK_POSTERS: string[] = PALETTES.map(buildPoster)
