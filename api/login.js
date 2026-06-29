import {
  createSessionCookie,
  verifyCredentials,
} from './_auth.js'

export default function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST')
    return res.status(405).json({ ok: false, error: 'Method not allowed' })
  }

  if (!process.env.AUTH_USERNAME || !process.env.AUTH_PASSWORD) {
    return res.status(503).json({
      ok: false,
      error: 'Sunucuda AUTH_USERNAME / AUTH_PASSWORD tanımlı değil.',
    })
  }

  const { username, password } = req.body || {}

  if (!verifyCredentials(username, password)) {
    return res.status(401).json({
      ok: false,
      error: 'Geçersiz kullanıcı adı veya şifre.',
    })
  }

  try {
    res.setHeader('Set-Cookie', createSessionCookie(String(username)))
    return res.status(200).json({ ok: true, username: String(username) })
  } catch (err) {
    return res.status(500).json({
      ok: false,
      error: err instanceof Error ? err.message : 'Oturum oluşturulamadı.',
    })
  }
}
