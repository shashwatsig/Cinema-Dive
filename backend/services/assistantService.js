const { GoogleGenerativeAI } = require('@google/generative-ai')
const tmdb = require('./tmdbService')
const aiInsightService = require('./aiInsightService')

class AssistantService {
  detectQueryType(question) {
    const q = question.toLowerCase()
    if (/\b(compare|vs\.?|versus|difference between)\b/.test(q)) return 'comparison'
    if (/\b(who watches|audience|target|demographic|for whom)\b/.test(q)) return 'persona'
    if (/\b(recommend|similar|after|next)\b/.test(q)) return 'recommendation'
    if (/\b(emotion|feel|mood|vibe|tone)\b/.test(q)) return 'emotional'
    if (/\b(dislike|hate|flaw|criticism|problem|weak|bad)\b/.test(q)) return 'negative'
    if (/\b(why|reason|popular|success|loved|great)\b/.test(q)) return 'why'
    return 'general'
  }

  extractTitleQueries(question) {
    const cleaned = question.replace(/[?!."']/g, ' ').trim()

    // Quoted titles take highest priority if user wrote quotes
    const quoted = [...question.matchAll(/"([^"]{2,60})"|'([^']{2,60})'/g)]
      .map((m) => (m[1] || m[2]).trim())
      .filter(Boolean)
    if (quoted.length > 0) return quoted.slice(0, 3)

    // Comparison split: "compare X and Y" or "X vs Y"
    const compMatch = cleaned.match(/(?:compare|difference between)\s+(.+?)\s+(?:and|with|vs\.?|versus)\s+(.+)/i)
      || cleaned.match(/(.+?)\s+(?:vs\.?|versus)\s+(.+)/i)
    if (compMatch) {
      return [compMatch[1], compMatch[2]]
        .map((part) => this.stripFillerWords(part))
        .filter((s) => s.length >= 2)
        .slice(0, 2)
    }

    const stripped = this.stripFillerWords(cleaned)
    return stripped ? [stripped] : []
  }

  stripFillerWords(text) {
    let s = text.trim()
    // Strip leading question stems
    s = s.replace(/^(?:why is|why are|why was|why do people like|what do (?:people|viewers|audiences) (?:like|dislike|love|hate|think|say)(?: or (?:criticize|dislike|hate))? about|what makes|what emotions dominate|who watches|who is|tell me about|how is|is|are|recommend something like)\s+/i, '')
    // Strip trailing analytical suffixes while keeping words inside titles like "Breaking Bad"
    s = s.replace(/\s+(?:so popular|popular|good|bad|worth watching|best for|reviews|emotions|mood|vibe|audiences|like that)\s*$/i, '')
    // Strip leading filler words like "the show" / "the movie" only if followed by another word
    s = s.replace(/^(?:the show|the movie|the series|about)\s+(?=\S)/i, '')
    return s.trim()
  }

  async resolveMediaContexts(question, conversationHistory = [], mediaContext = null) {
    const candidates = []

    if (mediaContext?.tmdbId && mediaContext?.mediaType) {
      candidates.push({ id: mediaContext.tmdbId, media_type: mediaContext.mediaType })
    }

    const queries = this.extractTitleQueries(question)

    // Resolve follow-ups ("it", "that show", "that movie") from recent history
    const hasFollowUp = /\b(it|that|this|the show|the movie|the series)\b/i.test(question)
    if (queries.length === 0 || (hasFollowUp && queries.join(' ').length < 3)) {
      const lastSource = [...conversationHistory].reverse().find((h) => h.sources?.length > 0)?.sources?.[0]
      if (lastSource?.tmdbId && lastSource?.mediaType) {
        candidates.push({ id: lastSource.tmdbId, media_type: lastSource.mediaType })
      }
    }

    if (tmdb.isConfigured() && queries.length > 0) {
      const searchPromises = queries.map((q) => tmdb.searchMulti(q, 1).catch(() => ({ results: [] })))
      const searchResults = await Promise.all(searchPromises)
      for (const res of searchResults) {
        const top = (res.results || [])[0]
        if (top && !candidates.some((c) => c.id === top.id && c.media_type === top.media_type)) {
          candidates.push(top)
        }
      }
    }

    const selected = candidates.slice(0, 2)
    const enriched = []

    for (const cand of selected) {
      try {
        const { details, reviews } = await tmdb.getMediaInsightsData(cand.media_type, cand.id)
        const whyInsights = aiInsightService.generateWhyInsights(reviews, details)
        enriched.push({
          tmdbId: details.id,
          mediaType: cand.media_type,
          title: details.title || details.name,
          details,
          reviews,
          whyInsights
        })
      } catch {
        // Skip unreachable candidate
      }
    }

    return enriched
  }

  buildPrompt(question, queryType, contexts, history = []) {
    let prompt = `You are the Cinema Dive Audience Intelligence Assistant.
Answer the user's question about movies and TV shows using ONLY the provided TMDB metadata, NLP insights, and audience review snippets below.

Guidelines:
- Keep answers clear, insightful, and well-structured (2-3 concise paragraphs or bullet points).
- Cite specific sentiment percentages, themes, or short review evidence when available.
- Be honest if TMDB written reviews are limited or missing.
- Never invent plot details or reviews not present in the context.
`

    if (history.length > 0) {
      prompt += '\nRecent conversation:\n'
      for (const h of history.slice(-3)) {
        prompt += `User: ${h.question}\nAssistant: ${h.answer.slice(0, 220)}\n`
      }
    }

    prompt += '\nMedia Context:\n'
    for (const ctx of contexts) {
      const d = ctx.details
      const w = ctx.whyInsights
      const genres = (d.genres || []).map((g) => g.name).join(', ') || 'N/A'
      const pos = Math.round((w.overallSentiment?.positive || 0) * 100)
      const neu = Math.round((w.overallSentiment?.neutral || 0) * 100)
      const neg = Math.round((w.overallSentiment?.negative || 0) * 100)

      prompt += `\n### ${ctx.title} (${ctx.mediaType.toUpperCase()})\n`
      prompt += `- Rating: ${d.vote_average ? d.vote_average.toFixed(1) : 'N/A'}/10 (${d.vote_count || 0} votes) | Genres: ${genres}\n`
      if (d.overview) prompt += `- Overview: ${d.overview}\n`
      prompt += `- Sentiment: ${pos}% positive, ${neu}% neutral, ${neg}% negative (${w.reviewCount} reviews analyzed)\n`
      if (w.whyLiked?.length) prompt += `- Why liked: ${w.whyLiked.join('; ')}\n`
      if (w.whyDisliked?.length) prompt += `- Criticisms: ${w.whyDisliked.join('; ')}\n`
      if (w.keyThemes?.length) prompt += `- Key themes: ${w.keyThemes.map((t) => `${t.topic} (${t.frequency})`).join(', ')}\n`
      if (w.audienceProfile) {
        prompt += `- Audience profile: ${w.audienceProfile.primaryDemographic} | Engagement: ${w.audienceProfile.engagementLevel} | Best for: ${w.audienceProfile.recommendedFor}\n`
      }

      if (ctx.reviews.length > 0) {
        prompt += '- Review snippets:\n'
        ctx.reviews.slice(0, 3).forEach((rev, i) => {
          const snippet = (rev.content || '').replace(/\s+/g, ' ').slice(0, 280)
          const rScore = rev.author_details?.rating ? `${rev.author_details.rating}/10` : 'unrated'
          prompt += `  ${i + 1}. "${snippet}" (${rev.author || 'Viewer'}, ${rScore})\n`
        })
      }
    }

    prompt += `\nQuery type: ${queryType}\nUser Question: ${question}\n`
    return prompt
  }

  buildDeterministicFallback(question, queryType, contexts, geminiNote = '') {
    const lines = []
    if (queryType === 'comparison' && contexts.length >= 2) {
      const [a, b] = contexts
      lines.push(`Here is a data-grounded comparison between **${a.title}** and **${b.title}**:`)
    }

    for (const ctx of contexts) {
      const w = ctx.whyInsights
      const pos = Math.round((w.overallSentiment?.positive || 0) * 100)
      const neg = Math.round((w.overallSentiment?.negative || 0) * 100)
      const rating = ctx.details.vote_average ? `${ctx.details.vote_average.toFixed(1)}/10` : 'N/A'

      lines.push(
        `**${ctx.title}** (${ctx.mediaType === 'movie' ? 'Movie' : 'TV Series'} • ⭐ ${rating}): ` +
        `Audience sentiment is ${pos}% positive / ${neg}% negative across ${w.reviewCount} TMDB review(s).`
      )
      if (w.whyLiked?.length) lines.push(`• **What stands out:** ${w.whyLiked.slice(0, 2).join('; ')}.`)
      if (w.whyDisliked?.length) lines.push(`• **Common concerns:** ${w.whyDisliked.slice(0, 2).join('; ')}.`)
      if (w.audienceProfile?.recommendedFor) {
        lines.push(`• **Best suited for:** ${w.audienceProfile.recommendedFor} (${w.audienceProfile.primaryDemographic}).`)
      }
    }

    if (geminiNote) {
      lines.push(`\n_${geminiNote}_`)
    }

    return lines.join('\n')
  }

  formatSources(contexts) {
    const sources = []
    for (const ctx of contexts) {
      if (ctx.details.overview) {
        sources.push({
          tmdbId: ctx.tmdbId,
          mediaType: ctx.mediaType,
          title: ctx.title,
          documentType: 'overview',
          content: ctx.details.overview
        })
      }
      if (ctx.whyInsights.whyLiked?.length) {
        sources.push({
          tmdbId: ctx.tmdbId,
          mediaType: ctx.mediaType,
          title: ctx.title,
          documentType: 'insight',
          content: `Strengths: ${ctx.whyInsights.whyLiked.join(' • ')}`
        })
      }
      for (const rev of ctx.reviews.slice(0, 2)) {
        sources.push({
          tmdbId: ctx.tmdbId,
          mediaType: ctx.mediaType,
          title: ctx.title,
          documentType: 'review',
          content: (rev.content || '').slice(0, 320)
        })
      }
    }
    return sources
  }

  calculateConfidence(contexts, usedGemini) {
    if (contexts.length === 0) return 20
    let score = 45
    const totalReviews = contexts.reduce((s, c) => s + (c.reviews?.length || 0), 0)
    score += Math.min(totalReviews * 5, 30)
    if (usedGemini) score += 15
    if (contexts.every((c) => c.details?.overview)) score += 5
    return Math.min(score, 96)
  }

  async chat({ question, conversationHistory = [], mediaContext = null }) {
    const startTime = Date.now()

    if (!tmdb.isConfigured()) {
      return {
        answer: 'TMDB API is not configured yet, so I cannot look up live movie or TV show data. Set `TMDB_API_READ_ACCESS_TOKEN` in your environment variables.',
        sources: [],
        confidence: 0,
        reviewCount: 0,
        isComparison: false,
        comparedTitles: [],
        usedGemini: false,
        responseTime: Date.now() - startTime
      }
    }

    const queryType = this.detectQueryType(question)
    const contexts = await this.resolveMediaContexts(question, conversationHistory, mediaContext)

    if (contexts.length === 0) {
      return {
        answer: 'I could not match a specific movie or TV show in your question. Try naming the title clearly — for example: "Why is Breaking Bad so popular?" or "Compare Inception and Interstellar".',
        sources: [],
        confidence: 20,
        reviewCount: 0,
        isComparison: false,
        comparedTitles: [],
        usedGemini: false,
        responseTime: Date.now() - startTime
      }
    }

    let answer = ''
    let usedGemini = false

    if (process.env.GEMINI_API_KEY) {
      try {
        const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY)
        const model = genAI.getGenerativeModel({
          model: process.env.GEMINI_MODEL || 'gemini-2.5-flash'
        })
        const prompt = this.buildPrompt(question, queryType, contexts, conversationHistory)
        const result = await model.generateContent(prompt)
        answer = result.response.text()
        usedGemini = true
      } catch (err) {
        console.warn('Gemini fallback triggered:', err.message)
        answer = this.buildDeterministicFallback(
          question,
          queryType,
          contexts,
          'Generated from live TMDB NLP review analysis (Gemini API unavailable).'
        )
      }
    } else {
      answer = this.buildDeterministicFallback(
        question,
        queryType,
        contexts,
        'Generated from live TMDB NLP review analysis. Add GEMINI_API_KEY for full conversational AI answers.'
      )
    }

    const reviewCount = contexts.reduce((s, c) => s + (c.reviews?.length || 0), 0)
    const comparedTitles = contexts.length > 1 ? contexts.map((c) => c.title) : []

    return {
      answer,
      sources: this.formatSources(contexts),
      confidence: this.calculateConfidence(contexts, usedGemini),
      reviewCount,
      isComparison: queryType === 'comparison' && comparedTitles.length > 1,
      comparedTitles,
      usedGemini,
      responseTime: Date.now() - startTime
    }
  }
}

module.exports = new AssistantService()
