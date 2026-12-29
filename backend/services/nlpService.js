const compromise = require('compromise')
const Sentiment = require('sentiment')

const STOP_TOPICS = new Set([
  'movie', 'film', 'show', 'series', 'season', 'episode', 'episodes',
  'thing', 'things', 'something', 'anything', 'everything', 'nothing',
  'people', 'person', 'someone', 'anyone', 'everyone', 'time', 'times',
  'year', 'years', 'way', 'lot', 'lots', 'part', 'bit', 'end', 'watch',
  'watching', 'viewer', 'viewers', 'audience', 'review', 'reviews', 'one', 'two'
])

const MEDIA_KEYWORDS = [
  'plot', 'character', 'characters', 'acting', 'story', 'storytelling',
  'ending', 'season', 'episode', 'dialogue', 'pacing', 'twist',
  'cinematography', 'soundtrack', 'music', 'direction', 'writing',
  'visuals', 'chemistry', 'suspense', 'humor', 'performance'
]

const EMOTION_LEXICON = {
  curiosity: ['mystery', 'question', 'wonder', 'intrigue', 'intriguing', 'puzzle', 'curious'],
  anxiety: ['tension', 'tense', 'stress', 'worry', 'fear', 'nervous', 'anxious', 'suspense', 'dark'],
  excitement: ['thrill', 'thrilling', 'amazing', 'incredible', 'awesome', 'fantastic', 'exciting', 'brilliant'],
  sadness: ['sad', 'cry', 'emotional', 'heartbreak', 'tragic', 'moving', 'tear', 'poignant'],
  anger: ['angry', 'frustrated', 'frustrating', 'annoying', 'hate', 'boring', 'disappointing', 'weak'],
  satisfaction: ['satisfied', 'satisfying', 'complete', 'perfect', 'closure', 'resolved', 'worth', 'masterpiece'],
  shock: ['surprise', 'surprising', 'unexpected', 'twist', 'shocking', 'unbelievable', 'mindblowing']
}

class NLPService {
  constructor() {
    this.sentiment = new Sentiment()
  }

  analyzeSentiment(text, rating = null) {
    try {
      const result = this.sentiment.analyze(text || '')
      const rawScore = result.score || 0
      const textScore = Math.max(-1, Math.min(1, rawScore / 10))

      // Blend TMDB 1-10 author rating when present so concise reviews align with numeric score
      let score = textScore
      if (typeof rating === 'number' && rating > 0) {
        const ratingScore = Math.max(-1, Math.min(1, (rating - 5.5) / 4.5))
        score = text.trim().length > 40 ? textScore * 0.65 + ratingScore * 0.35 : ratingScore
      }

      const normalized = Number(score.toFixed(2))
      const positive = normalized > 0.1 ? Math.min(normalized, 1) : 0
      const negative = normalized < -0.1 ? Math.min(Math.abs(normalized), 1) : 0
      const neutral = Math.max(0, Number((1 - positive - negative).toFixed(2)))

      return { score: normalized, positive, negative, neutral }
    } catch {
      return { score: 0, positive: 0, negative: 0, neutral: 1 }
    }
  }

  extractTopics(text) {
    const cleanText = (text || '').trim()
    if (!cleanText) return { topics: [], emotions: [], keywords: [] }

    const lower = cleanText.toLowerCase()
    const keywords = MEDIA_KEYWORDS.filter(kw => lower.includes(kw))

    let nouns = []
    try {
      const doc = compromise(cleanText.slice(0, 2500))
      nouns = doc.nouns().out('array')
    } catch {
      nouns = []
    }

    const topicCounts = new Map()
    for (const raw of nouns) {
      const cleaned = raw.toLowerCase().replace(/[^a-z0-9\s-]/g, '').trim()
      if (!cleaned || cleaned.length < 4 || cleaned.length > 24) continue
      if (cleaned.includes(' ') && cleaned.split(/\s+/).length > 2) continue
      if (STOP_TOPICS.has(cleaned)) continue
      topicCounts.set(cleaned, (topicCounts.get(cleaned) || 0) + 1)
    }

    for (const kw of keywords) {
      topicCounts.set(kw, (topicCounts.get(kw) || 0) + 2)
    }

    const topics = [...topicCounts.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([t]) => t)

    const emotions = []
    for (const [emotion, words] of Object.entries(EMOTION_LEXICON)) {
      if (words.some(w => lower.includes(w))) {
        emotions.push(emotion)
      }
    }

    return {
      topics,
      emotions: emotions.slice(0, 4),
      keywords: keywords.slice(0, 6)
    }
  }

  processReview(reviewText, rating = null) {
    const sentiment = this.analyzeSentiment(reviewText, rating)
    const { topics, emotions, keywords } = this.extractTopics(reviewText)
    return { sentiment, topics, emotions, keywords }
  }
}

module.exports = new NLPService()
