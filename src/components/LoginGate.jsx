import { useCallback, useEffect, useState } from 'react'

/**
 * Vercel serverless (/api/login, /api/session) ile oturum koruması.
 * Kimlik bilgileri yalnızca Vercel env'de tutulur — bundle'a gömülmez.
 *
 * Yerel geliştirme: `vercel dev` kullanın veya .env.local içinde
 * VITE_AUTH_SKIP=1 (yalnızca dev) ile geçici bypass.
 */
export default function LoginGate({ children }) {
  const devSkip =
    import.meta.env.DEV && import.meta.env.VITE_AUTH_SKIP === '1'

  const [status, setStatus] = useState(devSkip ? 'authenticated' : 'checking')
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [userLabel, setUserLabel] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const checkSession = useCallback(async () => {
    if (devSkip) {
      setStatus('authenticated')
      setUserLabel('dev')
      return
    }

    try {
      const res = await fetch('/api/session', { credentials: 'same-origin' })
      if (res.ok) {
        const data = await res.json()
        setUserLabel(data.username || '')
        setStatus('authenticated')
        setError('')
        return
      }
      setStatus('login')
    } catch {
      setStatus('login')
      setError('Oturum doğrulanamadı. Vercel deploy veya vercel dev kullanın.')
    }
  }, [devSkip])

  useEffect(() => {
    checkSession()
  }, [checkSession])

  const handleSubmit = async (event) => {
    event.preventDefault()
    setSubmitting(true)
    setError('')

    try {
      const res = await fetch('/api/login', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      })
      const data = await res.json().catch(() => ({}))

      if (!res.ok) {
        setError(data.error || 'Giriş başarısız.')
        return
      }

      setPassword('')
      setUserLabel(data.username || username)
      setStatus('authenticated')
    } catch {
      setError('Sunucuya bağlanılamadı.')
    } finally {
      setSubmitting(false)
    }
  }

  const handleLogout = async () => {
    try {
      await fetch('/api/logout', {
        method: 'POST',
        credentials: 'same-origin',
      })
    } catch {
      /* ignore */
    }
    setUsername('')
    setPassword('')
    setUserLabel('')
    setStatus('login')
  }

  if (status === 'checking') {
    return (
      <div className="min-h-screen grid place-items-center bg-bg text-text-muted">
        <div className="flex items-center gap-3 text-sm">
          <span className="h-2 w-2 rounded-full bg-amber-400 animate-pulseDot" />
          Oturum kontrol ediliyor…
        </div>
      </div>
    )
  }

  if (status === 'login') {
    return (
      <div className="min-h-screen grid place-items-center px-4 bg-bg">
        <div className="w-full max-w-md panel p-6 border border-[#27272A] shadow-[0_0_40px_rgba(245,158,11,0.06)]">
          <div className="flex items-center gap-3 mb-6">
            <span className="inline-flex h-11 w-11 rounded-xl bg-[#18181B] border border-[#27272A] items-center justify-center text-amber-400 font-black text-lg">
              MTF
            </span>
            <div>
              <h1 className="text-xl font-bold text-text-primary">
                Confluence Tarayıcı
              </h1>
              <p className="text-sm text-text-secondary">
                Devam etmek için giriş yapın
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <label className="flex flex-col gap-1.5 text-sm">
              <span className="text-text-secondary font-medium">Kullanıcı adı</span>
              <input
                type="text"
                autoComplete="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full rounded-lg bg-[#18181B] border border-[#27272A] px-3 py-2.5 text-text-primary outline-none focus:border-amber-500/50 focus:ring-1 focus:ring-amber-500/30"
                required
              />
            </label>

            <label className="flex flex-col gap-1.5 text-sm">
              <span className="text-text-secondary font-medium">Şifre</span>
              <input
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-lg bg-[#18181B] border border-[#27272A] px-3 py-2.5 text-text-primary outline-none focus:border-amber-500/50 focus:ring-1 focus:ring-amber-500/30"
                required
              />
            </label>

            {error && (
              <p className="text-sm text-red-400 bg-red-500/10 border border-red-500/20 rounded-lg px-3 py-2">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="mt-1 w-full rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-60 text-[#09090B] font-bold py-2.5 transition-colors"
            >
              {submitting ? 'Giriş yapılıyor…' : 'Giriş Yap'}
            </button>
          </form>
        </div>
      </div>
    )
  }

  return (
    <>
      {typeof children === 'function' ? children({ userLabel, onLogout: handleLogout }) : children}
    </>
  )
}
