import { Router } from 'express'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { pool } from '../db.js'
import { requireAuth } from '../middleware/auth.js'

const router = Router()
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const NAME_MAX_LENGTH = 100
const PASSWORD_MIN_LENGTH = 8
const BCRYPT_MAX_BYTES = 72
const BCRYPT_COST = 10

function publicUser(user) {
  return {
    id: Number(user.id),
    nume: user.name,
    email: user.email,
  }
}

function createToken(user) {
  return jwt.sign(
    { email: user.email },
    process.env.JWT_SECRET,
    {
      subject: String(user.id),
      expiresIn: process.env.JWT_EXPIRES_IN || '2h',
    }
  )
}

router.post('/register', async (req, res) => {
  const name = typeof req.body?.nume === 'string' ? req.body.nume.trim() : ''
  const email = typeof req.body?.email === 'string'
    ? req.body.email.trim().toLowerCase()
    : ''
  const password = typeof req.body?.parola === 'string' ? req.body.parola : ''

  if (!name) {
    return res.status(400).json({ error: 'Name is required.' })
  }
  if (name.length > NAME_MAX_LENGTH) {
    return res.status(400).json({
      error: `Name must be at most ${NAME_MAX_LENGTH} characters.`,
    })
  }
  if (!EMAIL_PATTERN.test(email) || email.length > 255) {
    return res.status(400).json({ error: 'A valid email is required.' })
  }
  if (password.length < PASSWORD_MIN_LENGTH) {
    return res.status(400).json({
      error: `Password must be at least ${PASSWORD_MIN_LENGTH} characters.`,
    })
  }
  if (Buffer.byteLength(password, 'utf8') > BCRYPT_MAX_BYTES) {
    return res.status(400).json({
      error: 'Password must be at most 72 UTF-8 bytes.',
    })
  }

  const passwordHash = await bcrypt.hash(password, BCRYPT_COST)
  try {
    const [result] = await pool.execute(
      'INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)',
      [name, email, passwordHash]
    )
    const user = { id: result.insertId, name, email }
    res.status(201).json({ token: createToken(user), user: publicUser(user) })
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ error: 'An account with this email already exists.' })
    }
    throw error
  }
})

router.post('/login', async (req, res) => {
  const email = typeof req.body?.email === 'string'
    ? req.body.email.trim().toLowerCase()
    : ''
  const password = typeof req.body?.parola === 'string' ? req.body.parola : ''

  const [rows] = await pool.execute(
    'SELECT id, name, email, password_hash FROM users WHERE email = ?',
    [email]
  )
  const user = rows[0]
  const validPassword = user &&
    Buffer.byteLength(password, 'utf8') <= BCRYPT_MAX_BYTES &&
    await bcrypt.compare(password, user.password_hash)
  if (!validPassword) {
    return res.status(401).json({ error: 'Email or password is incorrect.' })
  }

  res.json({ token: createToken(user), user: publicUser(user) })
})

router.get('/me', requireAuth, async (req, res) => {
  const [rows] = await pool.execute(
    'SELECT id, name, email FROM users WHERE id = ?',
    [req.user.id]
  )
  if (rows.length === 0) {
    return res.status(401).json({ error: 'User no longer exists.' })
  }
  res.json(publicUser(rows[0]))
})

export default router
