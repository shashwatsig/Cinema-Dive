const path = require('path')
const dotenv = require('dotenv')
dotenv.config({ path: path.join(__dirname, '.env') })

const express = require('express')
const cors = require('cors')
const compression = require('compression')
const helmet = require('helmet')
const { connectDB, isDBConnected } = require('./config/database')

const app = express()

const defaultOrigins = ['http://localhost:3000', 'http://localhost:5173']
const vercelOrigins = [
  process.env.VERCEL_URL && `https://${process.env.VERCEL_URL}`,
  process.env.VERCEL_BRANCH_URL && `https://${process.env.VERCEL_BRANCH_URL}`,
  process.env.VERCEL_PROJECT_PRODUCTION_URL && `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
].filter(Boolean)

const corsOrigins = [
  ...(process.env.CORS_ORIGIN
    ? process.env.CORS_ORIGIN.split(',').map(o => o.trim()).filter(Boolean)
    : defaultOrigins),
  ...vercelOrigins
]

app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      ...helmet.contentSecurityPolicy.getDefaultDirectives(),
      'img-src': ["'self'", 'data:', 'https:', 'https://image.tmdb.org'],
      'connect-src': ["'self'", 'http://localhost:5000', ...corsOrigins]
    }
  },
  crossOriginEmbedderPolicy: false
}))

app.use(compression({ level: 6, threshold: 1024 }))

app.use(cors({ origin: corsOrigins, credentials: true }))
app.use(express.json({ limit: '10mb' }))
app.use(express.urlencoded({ extended: true, limit: '10mb' }))

if (process.env.NODE_ENV === 'production' && !process.env.VERCEL) {
  const frontendDist = path.join(__dirname, '..', 'frontend', 'dist')
  app.use(express.static(frontendDist))
}

if (process.env.NODE_ENV !== 'production') {
  app.use((req, res, next) => { console.log(`${req.method} ${req.path}`); next() })
}

app.use((req, res, next) => {
  if (typeof res.setTimeout === 'function') {
    res.setTimeout(20000, () => {
      if (!res.headersSent) res.status(503).json({ message: 'Request timed out' })
    })
  }
  next()
})

const requireDB = async (req, res, next) => {
  if (!isDBConnected()) {
    await connectDB()
  }
  if (!isDBConnected()) {
    return res.status(503).json({ message: 'Database unavailable. Check MONGODB_URI and MongoDB connection.' })
  }
  next()
}

// Routes
app.use('/api/auth', requireDB, require('./routes/auth'))
app.use('/api/movies', require('./routes/movies'))
app.use('/api/tv', require('./routes/tv'))
app.use('/api/search', require('./routes/search'))
app.use('/api/watchlist', requireDB, require('./routes/watchlist'))
app.use('/api/favorites', requireDB, require('./routes/favorites'))
app.use('/api/chat', require('./routes/chat'))

app.get('/api/health', async (req, res) => {
  if (!isDBConnected() && process.env.MONGODB_URI) {
    await connectDB()
  }
  const dbConnected = isDBConnected()
  res.json({
    status: dbConnected ? 'ok' : 'degraded',
    message: 'Cinema Dive API is running',
    dbConnected,
    tmdbConfigured: require('./services/tmdbService').isConfigured()
  })
})

if (process.env.NODE_ENV === 'production' && !process.env.VERCEL) {
  const frontendDist = path.join(__dirname, '..', 'frontend', 'dist')
  app.get('*', (req, res) => {
    if (!req.path.startsWith('/api')) res.sendFile(path.join(frontendDist, 'index.html'))
  })
}

app.use((req, res) => res.status(404).json({ message: 'Route not found' }))
app.use((err, req, res, next) => {
  console.error(err.stack)
  res.status(500).json({ message: 'Something went wrong!' })
})

const PORT = Number(process.env.PORT || 5000)

const startServer = async (port = PORT) => {
  await connectDB().catch((err) => console.warn('DB init failed:', err.message))

  const server = app.listen(port, () => console.log(`Cinema Dive API running on port ${port}`))
  server.on('error', (err) => {
    if (err.code === 'EADDRINUSE') {
      console.error(`Port ${port} is already in use. Stop the conflicting process or set a different PORT.`)
      process.exit(1)
    } else {
      console.error('Server error:', err)
      process.exit(1)
    }
  })
}

if (require.main === module) {
  startServer()
}

module.exports = app
