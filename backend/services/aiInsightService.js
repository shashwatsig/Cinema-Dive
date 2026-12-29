const nlpService = require('./nlpService')

const EMOTION_KEYWORDS = {
  curiosity: ['curious', 'wonder', 'mystery', 'intrigue', 'question', 'suspense'],
  anxiety: ['tense', 'stress', 'worry', 'fear', 'nervous', 'anxious', 'thriller', 'dark'],
  excitement: ['excited', 'thrill', 'amazing', 'awesome', 'fantastic', 'action', 'energetic'],
  sadness: ['sad', 'emotional', 'heartbreak', 'tragic', 'depressing', 'moving', 'cry'],
  anger: ['angry', 'frustrated', 'mad', 'annoying', 'hate', 'boring', 'disappointing'],
  satisfaction: ['satisfied', 'complete', 'perfect', 'closure', 'resolved', 'content', 'brilliant'],
  shock: ['surprise', 'unexpected', 'twist', 'shocking', 'unbelievable', 'mindblowing']
}

const capitalize = (str) => (str ? str.charAt(0).toUpperCase() + str.slice(1) : '')

class AIInsightService {
  generateWhyInsights(reviews = [], mediaData = {}) {
    const normalizedReviews = (reviews || []).map((review) => ({
      id: review.id,
      author: review.author,
      content: review.content || review.text || '',
      rating: review.author_details?.rating ?? null
    }))

    const processed = normalizedReviews.map((r) => ({
      ...r,
      processed: nlpService.processReview(r.content, r.rating)
    }))

    if (processed.length === 0) {
      return this.buildMetadataFallbackInsights(mediaData)
    }

    const positiveReviews = processed.filter((r) => r.processed.sentiment.score >= 0.15)
    const negativeReviews = processed.filter((r) => r.processed.sentiment.score <= -0.15)

    const whyLiked = this.extractReasons(positiveReviews, 'positive')
    const whyDisliked = this.extractReasons(negativeReviews, 'negative')

    const overallSentiment = this.calculateOverallSentiment(processed)
    const keyThemes = this.extractKeyThemes(processed)
    const audienceProfile = this.generateAudienceProfile(mediaData, overallSentiment)

    const ratedReviews = normalizedReviews.filter((r) => typeof r.rating === 'number')
    const averageReviewRating = ratedReviews.length > 0
      ? Number((ratedReviews.reduce((s, r) => s + r.rating, 0) / ratedReviews.length).toFixed(1))
      : null

    return {
      whyLiked,
      whyDisliked,
      overallSentiment,
      keyThemes,
      audienceProfile,
      reviewCount: processed.length,
      averageReviewRating,
      source: 'tmdb_reviews'
    }
  }

  buildMetadataFallbackInsights(mediaData = {}) {
    const vote = Number(mediaData.vote_average || 0)
    const genres = (mediaData.genres || []).map((g) => (typeof g === 'string' ? g : g.name)).filter(Boolean)
    const genreLabel = genres.slice(0, 2).join(' & ') || 'its core genre'

    let pos = 0.5
    let neu = 0.3
    let neg = 0.2
    if (vote >= 7.5) {
      pos = 0.72; neu = 0.18; neg = 0.1
    } else if (vote >= 6.0) {
      pos = 0.54; neu = 0.28; neg = 0.18
    } else if (vote > 0) {
      pos = 0.35; neu = 0.3; neg = 0.35
    }

    const whyLiked = [
      vote >= 7.5
        ? `Strong audience reception (${vote.toFixed(1)}/10 across ${mediaData.vote_count?.toLocaleString() || 'many'} votes)`
        : `Appeals to fans of ${genreLabel}`,
      ...(genres.slice(0, 2).map((g) => `${g} storytelling and tone highlighted in metadata`))
    ]

    const whyDisliked = [
      'No written TMDB user reviews available yet for detailed critique extraction'
    ]

    const keyThemes = genres.slice(0, 5).map((g, idx) => ({
      topic: g.toLowerCase(),
      frequency: Math.max(1, 5 - idx)
    }))

    return {
      whyLiked,
      whyDisliked,
      overallSentiment: { positive: pos, neutral: neu, negative: neg },
      keyThemes,
      audienceProfile: this.generateAudienceProfile(mediaData, { positive: pos, neutral: neu, negative: neg }),
      reviewCount: 0,
      averageReviewRating: null,
      source: 'metadata_fallback'
    }
  }

  extractReasons(reviews, type) {
    if (!reviews || reviews.length === 0) {
      return [
        type === 'positive'
          ? 'Few strongly positive written reviews in the current sample'
          : 'No major recurring criticisms found in available reviews'
      ]
    }

    const topicCount = {}
    const emotionCount = {}

    for (const r of reviews) {
      for (const topic of r.processed.topics || []) {
        topicCount[topic] = (topicCount[topic] || 0) + 1
      }
      for (const emotion of r.processed.emotions || []) {
        emotionCount[emotion] = (emotionCount[emotion] || 0) + 1
      }
    }

    const topTopics = Object.entries(topicCount)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)

    const topEmotions = Object.entries(emotionCount)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 2)

    const reasons = []
    for (const [topic, count] of topTopics) {
      const label = capitalize(topic)
      if (type === 'positive') {
        reasons.push(
          count > 1
            ? `${label} was frequently praised across ${count} reviews`
            : `${label} stood out positively to reviewers`
        )
      } else {
        reasons.push(
          count > 1
            ? `${label} drew criticism in ${count} reviews`
            : `${label} left some viewers wanting more`
        )
      }
    }

    for (const [emotion] of topEmotions) {
      reasons.push(
        type === 'positive'
          ? `${capitalize(emotion)} tone resonated well with viewers`
          : `Moments of ${emotion} did not land for every viewer`
      )
    }

    return reasons.slice(0, 4)
  }

  calculateOverallSentiment(processedReviews) {
    const total = processedReviews.length
    if (!total) return { positive: 0, neutral: 1, negative: 0 }

    let posCount = 0
    let neuCount = 0
    let negCount = 0

    for (const r of processedReviews) {
      const score = r.processed.sentiment.score
      if (score >= 0.15) posCount++
      else if (score <= -0.15) negCount++
      else neuCount++
    }

    return {
      positive: Number((posCount / total).toFixed(2)),
      neutral: Number((neuCount / total).toFixed(2)),
      negative: Number((negCount / total).toFixed(2))
    }
  }

  extractKeyThemes(processedReviews) {
    const allTopics = {}
    for (const r of processedReviews) {
      for (const topic of r.processed.topics || []) {
        allTopics[topic] = (allTopics[topic] || 0) + 1
      }
    }
    return Object.entries(allTopics)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([topic, frequency]) => ({ topic, frequency }))
  }

  generateAudienceProfile(mediaData = {}, sentiment = {}) {
    const genreNames = (mediaData.genres || [])
      .map((g) => (typeof g === 'string' ? g : g.name || '').toLowerCase())
      .join(' ')

    let primaryDemographic = 'General audiences'
    let recommendedFor = 'Casual & weekend viewers'

    if (genreNames.includes('animation') || genreNames.includes('family')) {
      primaryDemographic = 'Families & animation fans'
      recommendedFor = 'All-ages watchlists'
    } else if (genreNames.includes('thriller') || genreNames.includes('mystery') || genreNames.includes('crime')) {
      primaryDemographic = 'Adults 18–45'
      recommendedFor = 'Mystery & suspense fans'
    } else if (genreNames.includes('drama')) {
      primaryDemographic = 'Adults 25–45'
      recommendedFor = 'Character-driven drama enthusiasts'
    } else if (genreNames.includes('comedy')) {
      primaryDemographic = 'Teens & young adults'
      recommendedFor = 'Lighthearted comedy fans'
    } else if (genreNames.includes('action') || genreNames.includes('science fiction') || genreNames.includes('adventure')) {
      primaryDemographic = 'Young adults & genre fans'
      recommendedFor = 'High-energy & sci-fi/action seekers'
    }

    const engagementLevel = (mediaData.vote_count || 0) > 1000
      ? 'High'
      : (mediaData.vote_count || 0) > 200
        ? 'Moderate'
        : 'Niche'

    const pos = sentiment.positive ?? 0.5
    const neg = sentiment.negative ?? 0.2
    const emotionalResponse = pos >= 0.65
      ? 'Enthusiastic & strongly positive'
      : neg >= 0.35
        ? 'Polarized / divided'
        : 'Balanced & engaged'

    return {
      primaryDemographic,
      engagementLevel,
      emotionalResponse,
      recommendedFor
    }
  }

  generateEmotionTimeline(mediaData = {}, reviews = [], mediaType = 'tv') {
    const reviewText = (reviews || []).map((r) => r.content || r.text || '').join(' ')
    const emotionScores = this.analyzeEmotionFromText(reviewText)
    const genres = (mediaData.genres || []).map((g) => (typeof g === 'string' ? g : g.name || '').toLowerCase())

    const isThriller = genres.some((g) => g.includes('thriller') || g.includes('mystery') || g.includes('crime') || g.includes('horror'))
    const isDrama = genres.some((g) => g.includes('drama'))
    const isComedy = genres.some((g) => g.includes('comedy'))

    const title = mediaData.name || mediaData.title || 'this title'

    if (mediaType === 'movie') {
      const stages = [
        { label: 'Opening', role: 'hook' },
        { label: 'Setup', role: 'build' },
        { label: 'Midpoint', role: 'turn' },
        { label: 'Escalation', role: 'peak' },
        { label: 'Climax', role: 'climax' },
        { label: 'Resolution', role: 'end' }
      ]

      return stages.map((stage, idx) => {
        const { primaryEmotion, intensity } = this.pickStageEmotion(
          idx + 1,
          stages.length,
          { isThriller, isDrama, isComedy },
          emotionScores
        )
        return {
          step: idx + 1,
          label: stage.label,
          primaryEmotion,
          intensity,
          description: this.getEmotionDescription(primaryEmotion, stage.label, title)
        }
      })
    }

    const rawEpisodes = mediaData.number_of_episodes || (mediaData.number_of_seasons || 1) * 8 || 8
    const count = Math.max(4, Math.min(rawEpisodes, 12))
    const timeline = []

    for (let i = 1; i <= count; i++) {
      const { primaryEmotion, intensity } = this.pickStageEmotion(
        i,
        count,
        { isThriller, isDrama, isComedy },
        emotionScores
      )
      timeline.push({
        step: i,
        episode: i,
        label: `Ep ${i}`,
        primaryEmotion,
        intensity,
        description: this.getEmotionDescription(primaryEmotion, `Episode ${i}`, title)
      })
    }

    return timeline
  }

  pickStageEmotion(step, total, { isThriller, isDrama, isComedy }, emotionScores) {
    const progress = step / total
    let primaryEmotion = 'curiosity'
    let intensity = 0.55

    if (isThriller) {
      if (step === 1) primaryEmotion = 'curiosity'
      else if (progress <= 0.45) primaryEmotion = 'anxiety'
      else if (progress <= 0.75) primaryEmotion = emotionScores.shock >= emotionScores.anxiety ? 'shock' : 'anxiety'
      else if (step < total) primaryEmotion = 'excitement'
      else primaryEmotion = 'satisfaction'
      intensity = 0.65 + progress * 0.25 + (emotionScores.anxiety + emotionScores.shock) * 0.2
    } else if (isDrama) {
      if (step === 1) primaryEmotion = 'curiosity'
      else if (progress <= 0.45) primaryEmotion = 'excitement'
      else if (progress <= 0.85) primaryEmotion = emotionScores.sadness >= emotionScores.anger ? 'sadness' : 'anger'
      else primaryEmotion = 'satisfaction'
      intensity = 0.55 + Math.sin(progress * Math.PI) * 0.3 + emotionScores.sadness * 0.2
    } else if (isComedy) {
      primaryEmotion = step % 3 === 0 ? 'satisfaction' : 'excitement'
      intensity = 0.6 + Math.sin(progress * Math.PI * 2) * 0.15 + emotionScores.excitement * 0.2
    } else {
      const arc = ['curiosity', 'excitement', 'anxiety', 'satisfaction']
      primaryEmotion = arc[Math.min(arc.length - 1, Math.floor(((step - 1) / total) * arc.length))]
      intensity = 0.52 + Math.sin(progress * Math.PI) * 0.3
    }

    return {
      primaryEmotion,
      intensity: Number(Math.min(Math.max(intensity, 0.2), 0.98).toFixed(2))
    }
  }

  analyzeEmotionFromText(text) {
    const words = (text || '').toLowerCase().split(/\s+/).filter(Boolean)
    const scores = {}
    const denom = Math.max(words.length, 1)

    for (const [emotion, kws] of Object.entries(EMOTION_KEYWORDS)) {
      const hits = kws.reduce((sum, kw) => sum + words.filter((w) => w.includes(kw)).length, 0)
      scores[emotion] = hits / denom
    }
    return scores
  }

  getEmotionDescription(emotion, stageLabel, title) {
    const descriptions = {
      curiosity: `${stageLabel}: Builds intrigue and introduces key questions in ${title}.`,
      anxiety: `${stageLabel}: Tension tightens as stakes and uncertainty climb.`,
      excitement: `${stageLabel}: High momentum and standout turning points.`,
      sadness: `${stageLabel}: Deeper emotional weight and character vulnerability.`,
      shock: `${stageLabel}: Sharp reveals and unexpected narrative shifts.`,
      satisfaction: `${stageLabel}: Payoff, thematic closure, and character resolution.`,
      anger: `${stageLabel}: Conflict peaks and difficult confrontations unfold.`
    }
    return descriptions[emotion] || `${stageLabel}: ${capitalize(emotion)} shapes the pacing.`
  }

  generateExplainableRecommendations(sourceMedia = {}, candidates = [], genreMap = {}, mediaType = 'movie') {
    const sourceGenres = (sourceMedia.genres || [])
      .map((g) => (typeof g === 'string' ? g : g.name))
      .filter(Boolean)
    const sourceGenreSet = new Set(sourceGenres.map((g) => g.toLowerCase()))
    const sourceTitle = sourceMedia.title || sourceMedia.name || 'this title'

    const scored = (candidates || [])
      .filter((item) => item && item.id && item.id !== sourceMedia.id)
      .map((item) => {
        const candidateGenres = (item.genre_ids || [])
          .map((gid) => genreMap[gid])
          .filter(Boolean)
        const matchingGenres = candidateGenres.filter((g) => sourceGenreSet.has(g.toLowerCase()))

        const overlapRatio = sourceGenreSet.size > 0
          ? matchingGenres.length / Math.max(sourceGenreSet.size, 1)
          : 0
        const rating = Number(item.vote_average || 0)
        const ratingBonus = rating >= 8 ? 0.2 : rating >= 7 ? 0.14 : rating >= 6 ? 0.08 : 0.02
        const popularityBonus = (item.popularity || 0) > 100 ? 0.08 : (item.popularity || 0) > 30 ? 0.04 : 0

        const matchScore = Number(Math.min(0.55 + overlapRatio * 0.35 + ratingBonus + popularityBonus, 0.98).toFixed(2))

        const reasons = []
        if (matchingGenres.length > 0) {
          reasons.push(`Shares ${matchingGenres.slice(0, 2).join(' & ')} DNA with ${sourceTitle}`)
        } else if (candidateGenres.length > 0) {
          reasons.push(`Offers a complementary ${candidateGenres.slice(0, 2).join(' / ')} angle`)
        }
        if (rating >= 7.8) {
          reasons.push(`Critically acclaimed (${rating.toFixed(1)}/10 rating)`)
        } else if (rating >= 6.8) {
          reasons.push(`Solid audience score (${rating.toFixed(1)}/10)`)
        }
        if ((item.vote_count || 0) > 1500) {
          reasons.push('Strong global viewer engagement')
        }

        return {
          item,
          mediaType,
          matchScore,
          genres: candidateGenres.slice(0, 3),
          explanation: reasons.join(' • ') || `Recommended for fans of ${sourceTitle}`
        }
      })

    return scored
      .sort((a, b) => b.matchScore - a.matchScore)
      .slice(0, 6)
  }
}

module.exports = new AIInsightService()
