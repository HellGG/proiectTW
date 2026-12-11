import cors from 'cors'
import express from 'express'
import recipesRouter from './routes/recipes.js'
import categoriesRouter from './routes/categories.js'
import ingredientsRouter from './routes/ingredients.js'
import authRouter from './routes/auth.js'
import { requireAuth } from './middleware/auth.js'

const app = express()

app.use(cors({ origin: process.env.CORS_ORIGIN ?? 'http://localhost:5173' }))
app.use(express.json())

app.get('/health', (req, res) => {
  res.json({ status: 'ok' })
})

app.use('/auth', authRouter)
app.use('/recipes', requireAuth, recipesRouter)
app.use('/categories', requireAuth, categoriesRouter)
app.use('/ingredients', requireAuth, ingredientsRouter)

app.use((req, res) => {
  res.status(404).json({ error: 'Route not found.' })
})

app.use((err, req, res, next) => {
  if (err.code === 'ER_NO_REFERENCED_ROW_2') {
    return res.status(400).json({ error: 'Menu category does not exist.' })
  }

  console.error(err)
  const status = Number.isInteger(err.status) && err.status >= 400 && err.status < 600
    ? err.status
    : 500
  const message = status >= 500
    ? 'Internal server error.'
    : status === 400
      ? 'Invalid JSON request body.'
      : err.message
  res.status(status).json({ error: message })
})

export default app
