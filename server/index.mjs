import { MongoClient } from 'mongodb'
import { randomBytes } from 'node:crypto'
import { existsSync } from 'node:fs'
import { createApp } from './api.mjs'

if (existsSync('.env')) process.loadEnvFile('.env')
const demo = process.argv.includes('--demo')
if (demo && process.env.NODE_ENV === 'production') throw Error('Demo mode is development only.')
const { MONGODB_URI, MONGODB_DB, SESSION_SECRET, ADMIN_EMAIL, ADMIN_PASSWORD } = process.env
if (!demo && (!MONGODB_URI || !MONGODB_DB || !SESSION_SECRET || SESSION_SECRET.length < 32)) {
  throw Error('Set MONGODB_URI, MONGODB_DB and a long random SESSION_SECRET. See .env.example.')
}
const port = Number(process.env.PORT || 4174)
const client = new MongoClient(demo ? 'mongodb://127.0.0.1:27017' : MONGODB_URI, { serverSelectionTimeoutMS: 5000 })
try {
  await client.connect()
  const app = await createApp({
    client, demo, dbName: demo ? 'derma_solution_demo' : MONGODB_DB, secret: demo ? randomBytes(48).toString('hex') : SESSION_SECRET,
    email: ADMIN_EMAIL, password: ADMIN_PASSWORD, secure: process.env.NODE_ENV === 'production',
  })
  const server = app.listen(port, process.env.HOST || '127.0.0.1', () => console.log('Derma Solution — http://127.0.0.1:' + port + ' (MongoDB ' + (demo ? 'demo' : 'connected') + ')'))
  for (const signal of ['SIGINT', 'SIGTERM']) process.once(signal, () => server.close(() => client.close()))
} catch (error) { await client.close(); throw error }
