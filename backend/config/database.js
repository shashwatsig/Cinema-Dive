const mongoose = require('mongoose')

let connectionPromise = null

const connectDB = async () => {
  if (!process.env.MONGODB_URI) {
    console.warn('Database connection skipped: MONGODB_URI is not set')
    return false
  }

  if (mongoose.connection.readyState === 1) {
    return true
  }

  if (!connectionPromise) {
    connectionPromise = mongoose
      .connect(process.env.MONGODB_URI, {
        family: 4,
        maxPoolSize: 10,
        serverSelectionTimeoutMS: 5000,
        connectTimeoutMS: 5000
      })
      .then((conn) => {
        console.log(`MongoDB Connected: ${conn.connection.host}`)
        return true
      })
      .catch((error) => {
        connectionPromise = null
        console.warn('Database connection failed:', error.message)
        return false
      })
  }

  const connected = await connectionPromise
  if (!connected) connectionPromise = null
  return connected
}

const isDBConnected = () => mongoose.connection.readyState === 1

module.exports = { connectDB, isDBConnected }