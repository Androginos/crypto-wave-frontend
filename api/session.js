import { parseSessionCookie } from './_auth.js'

export default function handler(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET')
    return res.status(405).json({ ok: false, error: 'Method not allowed' })
  }

  if (!process.env.AUTH_USERNAME || !process.env.AUTH_PASSWORD) {
    return res.status(503).json({
      ok: false,
      authenticated: false,
      error: 'AUTH_USERNAME / AUTH_PASSWORD tanımlı değil.',
    })
  }

  const session = parseSessionCookie(req.headers.cookie || '')
  if (!session) {
    return res.status(401).json({ ok: false, authenticated: false })
  }

  return res.status(200).json({
    ok: true,
    authenticated: true,
    username: session.username,
  })
}
