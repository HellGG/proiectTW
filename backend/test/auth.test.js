import assert from 'node:assert/strict'
import test from 'node:test'
import jwt from 'jsonwebtoken'
import { requireAuth } from '../src/middleware/auth.js'

const JWT_SECRET = 'unit-test-secret-that-is-long-enough'
process.env.JWT_SECRET = JWT_SECRET

function responseStub() {
  return {
    statusCode: null,
    body: null,
    status(code) {
      this.statusCode = code
      return this
    },
    json(body) {
      this.body = body
      return this
    },
  }
}

test('accepts a valid bearer token and takes the user id from its subject', () => {
  const token = jwt.sign({ email: 'user@example.com' }, JWT_SECRET, {
    subject: '42',
    expiresIn: '1h',
  })
  const req = { headers: { authorization: `Bearer ${token}` }, body: { user_id: 7 } }
  const res = responseStub()
  let calledNext = false

  requireAuth(req, res, () => {
    calledNext = true
  })

  assert.equal(calledNext, true)
  assert.deepEqual(req.user, { id: 42 })
  assert.equal(res.statusCode, null)
})

test('rejects missing, malformed, invalid, and expired bearer tokens', () => {
  const expiredToken = jwt.sign({}, JWT_SECRET, {
    subject: '42',
    expiresIn: '-1s',
  })
  const headers = [
    {},
    { authorization: 'Basic token' },
    { authorization: 'Bearer invalid.token.value' },
    { authorization: `Bearer ${expiredToken}` },
  ]

  for (const header of headers) {
    const req = { headers: header }
    const res = responseStub()
    let calledNext = false

    requireAuth(req, res, () => {
      calledNext = true
    })

    assert.equal(calledNext, false)
    assert.equal(res.statusCode, 401)
    assert.ok(res.body.error)
  }
})
