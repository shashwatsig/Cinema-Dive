const express = require('express')
const jwt = require('jsonwebtoken')
const { body, validationResult } = require('express-validator')
const User = require('../models/User')
const ChatHistory = require('../models/ChatHistory')
const auth = require('../middleware/auth')
const { connectDB, isDBConnected } = require('../config/database')
const assistantService = require('../services/assistantService')

const router = express.Router()

// Lightweight in-memory sliding-window rate limiter (20 req/min per user or IP)
const rateBuckets = new Map()
const RATE_WINDOW_MS = 60 * 1000
const RATE_MAX = 20

const chatRateLimit = (req, res, next) => {
  const key = req.user?._id?.toString() || req.ip || 'anon'
  const now = Date.now()
  const timestamps = (rateBuckets.get(key) || []).filter((ts) => now - ts < RATE_WINDOW_MS)
  if (timestamps.length >= RATE_MAX) {
    return res.status(429).json({ message: 'Too many chat requests. Please wait a minute.' })
  }
  timestamps.push(now)
  rateBuckets.set(key, timestamps)
  next()
}

// Optional auth: attaches req.user when a valid Bearer token is sent, otherwise continues as guest
const optionalAuth = async (req, res, next) => {
  try {
    const token = req.header('Authorization')?.replace('Bearer ', '')
    if (!token || !process.env.JWT_SECRET) return next()

    if (!isDBConnected()) await connectDB()
    if (!isDBConnected()) return next()

    const decoded = jwt.verify(token, process.env.JWT_SECRET)
    const user = await User.findById(decoded.userId).select('-password')
    if (user) req.user = user
  } catch {
    // Invalid/expired token falls back cleanly to guest mode on /api/chat
  }
  next()
}

const ensureDB = async (req, res, next) => {
  if (!isDBConnected()) await connectDB()
  if (!isDBConnected()) {
    return res.status(503).json({ message: 'Database unavailable. Check MONGODB_URI and MongoDB connection.' })
  }
  next()
}

// POST /api/chat
router.post(
  '/',
  optionalAuth,
  chatRateLimit,
  [
    body('question')
      .trim()
      .isLength({ min: 3, max: 1000 })
      .withMessage('Question must be between 3 and 1000 characters'),
    body('sessionId').optional().isString(),
    body('mediaContext').optional().isObject()
  ],
  async (req, res) => {
    const errors = validationResult(req)
    if (!errors.isEmpty()) {
      return res.status(400).json({ message: errors.array()[0].msg })
    }

    try {
      const { question, sessionId = `session_${Date.now()}`, mediaContext = null } = req.body

      let conversationHistory = []
      if (req.user && isDBConnected()) {
        const recent = await ChatHistory.find({ userId: req.user._id, sessionId })
          .sort({ createdAt: -1 })
          .limit(5)
          .select('question answer sources')
        conversationHistory = recent.reverse()
      }

      const result = await assistantService.chat({
        question,
        conversationHistory,
        mediaContext
      })

      let historyId = null
      if (req.user && isDBConnected()) {
        const saved = await ChatHistory.create({
          userId: req.user._id,
          sessionId,
          question,
          ...result
        })
        historyId = saved._id
      }

      res.json({ ...result, sessionId, historyId })
    } catch (err) {
      console.error('Chat route error:', err.message)
      res.status(500).json({ message: 'Failed to process chat request' })
    }
  }
)

// GET /api/chat/history
router.get('/history', ensureDB, auth, async (req, res) => {
  try {
    const limit = Math.min(parseInt(req.query.limit) || 20, 50)
    const items = await ChatHistory.find({ userId: req.user._id })
      .sort({ createdAt: -1 })
      .limit(limit)
      .select('sessionId question answer confidence reviewCount isComparison comparedTitles userFeedback createdAt')
    res.json(items)
  } catch (err) {
    res.status(500).json({ message: 'Failed to load chat history' })
  }
})

// POST /api/chat/feedback
router.post(
  '/feedback',
  ensureDB,
  auth,
  [
    body('historyId').notEmpty().withMessage('historyId is required'),
    body('helpful').isBoolean().withMessage('helpful must be boolean'),
    body('comment').optional().isString().isLength({ max: 500 })
  ],
  async (req, res) => {
    const errors = validationResult(req)
    if (!errors.isEmpty()) {
      return res.status(400).json({ message: errors.array()[0].msg })
    }

    try {
      const updated = await ChatHistory.findOneAndUpdate(
        { _id: req.body.historyId, userId: req.user._id },
        { userFeedback: { helpful: req.body.helpful, comment: req.body.comment || '' } },
        { new: true }
      )
      if (!updated) return res.status(404).json({ message: 'Chat message not found' })
      res.json({ message: 'Feedback saved' })
    } catch (err) {
      res.status(500).json({ message: 'Failed to save feedback' })
    }
  }
)

// GET /api/chat/health
router.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    geminiConfigured: !!process.env.GEMINI_API_KEY
  })
})

module.exports = router
