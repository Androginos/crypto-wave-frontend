import crypto from 'crypto'

const COOKIE_NAME = 'cw_session'
const MAX_AGE_SEC = 7 * 24 * 60 * 60

function authSecret() {
  return process.env.AUTH_SECRET || process.env.AUTH_PASSWORD || ''
}

export function verifyCredentials(username, password) {
  const expectedUser = process.env.AUTH_USERNAME || ''
  const expectedPass = process.env.AUTH_PASSWORD || ''
  if (!expectedUser || !expectedPass) return false

  const u = String(username ?? '')
  const p = String(password ?? '')

  if (u.length !== expectedUser.length || p.length !== expectedPass.length) {
    return false
  }

  const userOk = crypto.timingSafeEqual(Buffer.from(u), Buffer.from(expectedUser))
  const passOk = crypto.timingSafeEqual(Buffer.from(p), Buffer.from(expectedPass))
  return userOk && passOk
}

export function createSessionCookie(username) {
  const secret = authSecret()
  if (!secret) throw new Error('AUTH_SECRET or AUTH_PASSWORD must be set')

  const exp = Date.now() + MAX_AGE_SEC * 1000
  const payload = `${username}:${exp}`
  const sig = crypto.createHmac('sha256', secret).update(payload).digest('hex')
  const value = Buffer.from(`${payload}:${sig}`).toString('base64url')

  return `${COOKIE_NAME}=${value}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${MAX_AGE_SEC}`
}

export function clearSessionCookie() {
  return `${COOKIE_NAME}=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0`
}

export function parseSessionCookie(cookieHeader) {
  if (!cookieHeader || !authSecret()) return null

  const match = cookieHeader.match(new RegExp(`${COOKIE_NAME}=([^;]+)`))
  if (!match || !match[1]) return null

  try {
    const decoded = Buffer.from(match[1], 'base64url').toString('utf8')
    const sep = decoded.lastIndexOf(':')
    if (sep <= 0) return null

    const payload = decoded.slice(0, sep)
    const sig = decoded.slice(sep + 1)
    const expected = crypto
      .createHmac('sha256', authSecret())
      .update(payload)
      .digest('hex')

    if (
      sig.length !== expected.length ||
      !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))
    ) {
      return null
    }

    const colon = payload.indexOf(':')
    const username = payload.slice(0, colon)
    const exp = Number(payload.slice(colon + 1))
    if (!username || !Number.isFinite(exp) || Date.now() > exp) return null

    return { username, exp }
  } catch {
    return null
  }
}
