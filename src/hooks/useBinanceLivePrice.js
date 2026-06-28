import { useEffect, useRef, useState, useCallback } from 'react'

/**
 * useBinanceLivePrice
 * --------------------
 * Verilen sembol listesi için Binance kamu WebSocket akışına (`miniTicker`)
 * tek bir bağlantı üzerinden abone olur ve canlı fiyatları React state
 * olarak yayınlar.
 *
 *   - Tek bir combined-stream bağlantısı açar:
 *       wss://stream.binance.com:9443/stream?streams=btcusdt@miniTicker/...
 *   - Sembol listesi değiştikçe bağlantıyı yeniden kurar (debounce'lu).
 *   - Otomatik yeniden bağlanma (exponential backoff).
 *   - State güncellemeleri ~150ms aralıklarla batch'lenir; render fırtınasını
 *     engeller ve tarayıcıyı dondurmaz.
 *   - Boş sembol listesinde bağlantı açmaz.
 *
 * @param {string[]} symbols      Binance USDT sembolleri (örn: ["BTCUSDT","ETHUSDT"])
 * @param {object}   [options]
 * @param {number}   [options.flushIntervalMs=150]  state batch flush periyodu
 * @param {number}   [options.reconnectBaseMs=1000] backoff başlangıcı
 * @param {number}   [options.reconnectMaxMs=20000] backoff tavanı
 * @returns {{
 *   prices: Record<string, { price: number, ts: number, dir: 'up'|'down'|'flat' }>,
 *   status: 'idle'|'connecting'|'open'|'reconnecting'|'closed',
 *   lastMessageAt: number | null
 * }}
 */
export default function useBinanceLivePrice(symbols, options = {}) {
  const {
    flushIntervalMs = 150,
    reconnectBaseMs = 1000,
    reconnectMaxMs = 20000,
  } = options

  const [prices, setPrices] = useState({})
  const [status, setStatus] = useState('idle')
  const [lastMessageAt, setLastMessageAt] = useState(null)

  // Batched buffer: mesajlar buraya yazılır, interval ile state'e flush edilir.
  const bufferRef = useRef({})
  const wsRef = useRef(null)
  const reconnectAttemptsRef = useRef(0)
  const reconnectTimerRef = useRef(null)
  const flushTimerRef = useRef(null)
  const symbolsKeyRef = useRef('')
  const closedByUserRef = useRef(false)

  // Sembol listesini normalize et: küçük harf, benzersiz, sıralı.
  const normalize = useCallback((list) => {
    if (!Array.isArray(list)) return []
    const set = new Set()
    for (const s of list) {
      if (typeof s === 'string' && s.length > 0) {
        set.add(s.toUpperCase())
      }
    }
    return Array.from(set).sort()
  }, [])

  const flushBuffer = useCallback(() => {
    const buf = bufferRef.current
    const keys = Object.keys(buf)
    if (keys.length === 0) return
    bufferRef.current = {}
    setPrices((prev) => {
      const next = { ...prev }
      for (const sym of keys) {
        const incoming = buf[sym]
        const prevEntry = next[sym]
        let dir = 'flat'
        if (prevEntry) {
          if (incoming.price > prevEntry.price) dir = 'up'
          else if (incoming.price < prevEntry.price) dir = 'down'
          else dir = prevEntry.dir || 'flat'
        }
        next[sym] = { price: incoming.price, ts: incoming.ts, dir }
      }
      return next
    })
  }, [])

  const teardown = useCallback(() => {
    if (flushTimerRef.current) {
      clearInterval(flushTimerRef.current)
      flushTimerRef.current = null
    }
    if (reconnectTimerRef.current) {
      clearTimeout(reconnectTimerRef.current)
      reconnectTimerRef.current = null
    }
    if (wsRef.current) {
      try {
        wsRef.current.onopen = null
        wsRef.current.onmessage = null
        wsRef.current.onerror = null
        wsRef.current.onclose = null
        wsRef.current.close()
      } catch {
        /* ignore */
      }
      wsRef.current = null
    }
  }, [])

  const connect = useCallback(
    (normalizedSymbols) => {
      if (normalizedSymbols.length === 0) {
        setStatus('idle')
        return
      }

      const streams = normalizedSymbols
        .map((s) => `${s.toLowerCase()}@miniTicker`)
        .join('/')
      const url = `wss://stream.binance.com:9443/stream?streams=${streams}`

      setStatus(reconnectAttemptsRef.current > 0 ? 'reconnecting' : 'connecting')

      let ws
      try {
        ws = new WebSocket(url)
      } catch (err) {
        console.error('[useBinanceLivePrice] WS oluşturulamadı:', err)
        scheduleReconnect(normalizedSymbols)
        return
      }
      wsRef.current = ws

      ws.onopen = () => {
        reconnectAttemptsRef.current = 0
        setStatus('open')
      }

      ws.onmessage = (event) => {
        let msg
        try {
          msg = JSON.parse(event.data)
        } catch {
          return
        }
        const data = msg?.data ?? msg
        if (!data || data.e !== '24hrMiniTicker') return
        const sym = data.s
        const price = parseFloat(data.c)
        if (!sym || !Number.isFinite(price)) return
        bufferRef.current[sym] = { price, ts: data.E ?? Date.now() }
        setLastMessageAt(Date.now())
      }

      ws.onerror = (err) => {
        console.warn('[useBinanceLivePrice] WS error:', err)
      }

      ws.onclose = () => {
        wsRef.current = null
        if (closedByUserRef.current) {
          setStatus('closed')
          return
        }
        scheduleReconnect(normalizedSymbols)
      }

      if (!flushTimerRef.current) {
        flushTimerRef.current = setInterval(flushBuffer, flushIntervalMs)
      }
    },
    [flushBuffer, flushIntervalMs],
  )

  const scheduleReconnect = useCallback(
    (normalizedSymbols) => {
      const attempt = reconnectAttemptsRef.current + 1
      reconnectAttemptsRef.current = attempt
      const delay = Math.min(
        reconnectMaxMs,
        reconnectBaseMs * Math.pow(2, Math.max(0, attempt - 1)),
      )
      setStatus('reconnecting')
      reconnectTimerRef.current = setTimeout(() => {
        connect(normalizedSymbols)
      }, delay)
    },
    [connect, reconnectBaseMs, reconnectMaxMs],
  )

  useEffect(() => {
    closedByUserRef.current = false
    const normalized = normalize(symbols)
    const key = normalized.join(',')

    // Aynı sembol seti: bir şey yapma.
    if (key === symbolsKeyRef.current && wsRef.current) {
      return
    }
    symbolsKeyRef.current = key

    teardown()
    reconnectAttemptsRef.current = 0

    if (normalized.length === 0) {
      setStatus('idle')
      return () => {
        closedByUserRef.current = true
        teardown()
      }
    }

    // Çok sayıda sembol değişimi olduğunda debounce'la.
    const t = setTimeout(() => connect(normalized), 120)
    return () => {
      clearTimeout(t)
      closedByUserRef.current = true
      teardown()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [symbols])

  return { prices, status, lastMessageAt }
}
