import jwt from 'jsonwebtoken'

export function requireAuth(req, res, next) {
  const match = /^Bearer ([^\s]+)$/.exec(req.headers.authorization ?? '')
  if (!match) {
    return res.status(401).json({ error: 'Authentication required.' })
  }

  try {
    const payload = jwt.verify(match[1], process.env.JWT_SECRET)
    if (
      typeof payload !== 'object' ||
      payload === null ||
      typeof payload.sub !== 'string' ||
      !/^[1-9]\d*$/.test(payload.sub) ||
      !Number.isSafeInteger(Number(payload.sub))
    ) {
      return res.status(401).json({ error: 'Invalid or expired token.' })
    }

    req.user = { id: Number(payload.sub) }
    next()
  } catch {
    return res.status(401).json({ error: 'Invalid or expired token.' })
  }
}
