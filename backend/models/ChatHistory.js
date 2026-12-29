const mongoose = require('mongoose')

const chatHistorySchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  sessionId: {
    type: String,
    required: true,
    index: true
  },
  question: {
    type: String,
    required: true,
    trim: true
  },
  answer: {
    type: String,
    required: true
  },
  sources: [{
    tmdbId: Number,
    mediaType: { type: String, enum: ['movie', 'tv'] },
    title: String,
    documentType: {
      type: String,
      enum: ['review', 'insight', 'audience_profile', 'overview'],
      required: true
    },
    content: String
  }],
  confidence: {
    type: Number,
    min: 0,
    max: 100,
    default: 50
  },
  reviewCount: {
    type: Number,
    default: 0
  },
  isComparison: {
    type: Boolean,
    default: false
  },
  comparedTitles: [String],
  responseTime: {
    type: Number,
    default: 0
  },
  usedGemini: {
    type: Boolean,
    default: false
  },
  userFeedback: {
    helpful: Boolean,
    comment: String
  }
}, {
  timestamps: true
})

chatHistorySchema.index({ userId: 1, createdAt: -1 })
chatHistorySchema.index({ userId: 1, sessionId: 1, createdAt: -1 })

module.exports = mongoose.model('ChatHistory', chatHistorySchema)
