import { useMemo } from 'react'
import useBinanceLivePrice from '../hooks/useBinanceLivePrice.js'

/* -------------------------------------------------------------------------- */
/* Yardımcılar                                                                */
/* -------------------------------------------------------------------------- */

function formatPrice(p) {
  if (!Number.isFinite(p)) return '—'
  if (p >= 1000) return p.toLocaleString('en-US', { maximumFractionDigits: 2 })
  if (p >= 1)    return p.toFixed(4)
  if (p >= 0.01) return p.toFixed(5)
  return p.toFixed(8)
}

function formatCompactUSD(n) {
  if (!Number.isFinite(n) || n <= 0) return '—'
  if (n >= 1e9) return `$${(n / 1e9).toFixed(2)}B`
  if (n >= 1e6) return `$${(n / 1e6).toFixed(2)}M`
  if (n >= 1e3) return `$${(n / 1e3).toFixed(1)}K`
  return `$${n.toFixed(0)}`
}

function formatCompactVol(n) {
  if (!Number.isFinite(n) || n <= 0) return '—'
  if (n >= 1e9) return `${(n / 1e9).toFixed(2)}B`
  if (n >= 1e6) return `${(n / 1e6).toFixed(2)}M`
  if (n >= 1e3) return `${(n / 1e3).toFixed(1)}K`
  return `${n.toFixed(0)}`
}

/**
 * UNIX ms → "HH:MM:SS UTC". Yerel saat dönüşümü YAPMAZ; piyasa saati
 * Binance UTC'dir, kullanıcı doğrudan piyasa zamanını görür.
 */
function formatUtcTime(ms) {
  if (!Number.isFinite(ms)) return '—'
  return new Date(ms).toISOString().slice(11, 19) + ' UTC'
}

/** UNIX ms → "YYYY-MM-DD HH:MM UTC" — tooltip ve mum kapanış için. */
function formatUtcDateTime(ms) {
  if (!Number.isFinite(ms)) return '—'
  const iso = new Date(ms).toISOString()
  return `${iso.slice(0, 10)} ${iso.slice(11, 16)} UTC`
}

/**
 * Cyber Carbon confluence skor katmanları (9 üzerinden).
 * Elite 8-9 · Orta 5-7 · Düşük 2-4 · Skor 0-1 nötr panel.
 * Tüm sınıflar harf-harf yazılı (Tailwind purge güvenliği).
 */
function rowBgClass(score, max) {
  const s = Math.max(0, score | 0)
  const m = Math.max(1, max | 0)
  if (s >= 8 || (m <= 8 && s >= m - 1)) {
    return 'bg-[#022C22] text-[#4ADE80] shadow-elite-glow'
  }
  if (s >= 5) {
    return 'bg-[#042F2E]/70 text-[#2DD4BF] border-l border-l-[#2DD4BF]/40'
  }
  if (s >= 2) {
    return 'bg-[#18181B] text-[#71717A]'
  }
  return 'bg-[#18181B] text-text-secondary'
}

function rowTextClass(score, max) {
  const s = Math.max(0, score | 0)
  const m = Math.max(1, max | 0)
  if (s >= 8 || (m <= 8 && s >= m - 1)) return 'text-[#4ADE80]'
  if (s >= 5) return 'text-[#2DD4BF]'
  if (s >= 2) return 'text-[#71717A]'
  return 'text-text-secondary'
}

/* -------------------------------------------------------------------------- */
/* PeriodCell: bir periyodun state + buy/sell volume bar'ı                    */
/* -------------------------------------------------------------------------- */

function PeriodCell({ pdata }) {
  if (!pdata) {
    return (
      <div className="flex flex-col items-center gap-1 py-1.5 px-1 min-w-[68px]">
        <span className="text-[10px] text-text-muted">—</span>
        <div className="w-full h-1.5 bg-[#27272A] rounded-full" />
        <span className="text-[9px] text-text-muted">veri yok</span>
      </div>
    )
  }

  const { state, signal, buy_pct = 50, sell_pct = 50, volume_total, volume_spike = 1, timestamp } = pdata
  const isAl = state === 'AL'
  const isSat = state === 'SAT'

  // Crossover etkin ise daha güçlü vurgula
  const hasCross = signal === 'AL' || signal === 'SAT'

  const stateLabel = isAl ? 'AL' : isSat ? 'SAT' : '–'
  const stateColor = isAl
    ? 'text-[#4ADE80]/70'
    : isSat
      ? 'text-[#71717A]'
      : 'text-text-muted'

  const spikeBadge =
    volume_spike >= 2.0 ? '🔥' : volume_spike >= 1.5 ? '⚡' : ''

  const crossWrap = hasCross
    ? signal === 'AL'
      ? 'ring-1 ring-[#4ADE80]/60 bg-[#022C22] shadow-cross-al'
      : 'ring-1 ring-[#7F1D1D]/80 bg-[#18181B] shadow-cross-sat'
    : ''

  return (
    <div
      className={`relative flex flex-col items-center gap-1 py-1.5 px-1.5 min-w-[68px] rounded transition-all ${crossWrap}`}
      title={
        (hasCross ? `★ CROSSOVER: ${signal}\n` : '') +
        `state: ${state ?? '-'}` +
        ` · alım %${buy_pct.toFixed(1)} · satım %${sell_pct.toFixed(1)}` +
        ` · hacim ${formatCompactVol(volume_total)}` +
        ` · spike ${volume_spike.toFixed(2)}x` +
        (Number.isFinite(timestamp) ? `\nmum kapanış: ${formatUtcDateTime(timestamp)}` : '')
      }
    >
      {hasCross && (
        <span
          className={`absolute -top-1 -right-1 inline-flex h-2.5 w-2.5 rounded-full ${
            signal === 'AL' ? 'bg-[#4ADE80]' : 'bg-[#7F1D1D]'
          } animate-pulseDot`}
          aria-hidden
        />
      )}
      <span
        className={`text-[10px] font-mono tabular-nums font-bold tracking-wide flex items-center gap-0.5 ${
          hasCross
            ? signal === 'AL'
              ? 'text-[#4ADE80]'
              : 'text-[#A1A1AA]'
            : stateColor
        }`}
      >
        {hasCross && (
          <span className="text-[10px] leading-none">
            {signal === 'AL' ? '▲' : '▼'}
          </span>
        )}
        {hasCross ? signal : stateLabel}
      </span>
      <div className="w-full h-1.5 bg-[#27272A] rounded-full overflow-hidden flex">
        <div
          className="h-full bg-[#059669] transition-[width] duration-300"
          style={{ width: `${Math.max(0, Math.min(100, buy_pct))}%` }}
        />
        <div
          className="h-full bg-[#7F1D1D] transition-[width] duration-300"
          style={{ width: `${Math.max(0, Math.min(100, sell_pct))}%` }}
        />
      </div>
      <span className="text-[9px] text-text-muted font-mono tabular-nums leading-none">
        {formatCompactVol(volume_total)} {spikeBadge}
      </span>
    </div>
  )
}

/* -------------------------------------------------------------------------- */
/* SignalTable                                                                */
/* -------------------------------------------------------------------------- */

export default function SignalTable({
  summaries,
  periods,
  liveSymbols,
  loading,
  updatedAt,
}) {
  const { prices, status, lastMessageAt } = useBinanceLivePrice(liveSymbols)

  const lastMsgAge = useMemo(() => {
    if (!lastMessageAt) return null
    return Math.floor((Date.now() - lastMessageAt) / 1000)
  }, [lastMessageAt, summaries])

  const wsBadge = useMemo(() => {
    const map = {
      open:         { label: 'CANLI',         cls: 'bg-[#022C22] text-[#4ADE80] border-[#4ADE80]/30' },
      connecting:   { label: 'BAĞLANIYOR',    cls: 'bg-amber-500/10 text-amber-400 border-amber-500/30' },
      reconnecting: { label: 'YENİDEN BAĞL.', cls: 'bg-amber-500/10 text-amber-400 border-amber-500/30' },
      idle:         { label: 'BEKLİYOR',      cls: 'bg-[#1F1F23] text-text-muted border-[#27272A]' },
      closed:       { label: 'KAPALI',        cls: 'bg-[#7F1D1D]/20 text-[#71717A] border-[#7F1D1D]/40' },
    }
    return map[status] ?? map.idle
  }, [status])

  const updatedAgeSec = useMemo(() => {
    if (!updatedAt) return null
    return Math.max(0, Math.floor((Date.now() - updatedAt) / 1000))
  }, [updatedAt, summaries])

  return (
    <section className="panel overflow-hidden">
      {/* Tablo başlığı */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-[#27272A] flex-wrap gap-2">
        <div className="flex items-center gap-3 flex-wrap">
          <h2 className="font-sans font-semibold text-text-primary">
            Confluence Listesi
            <span className="ml-2 text-text-muted text-sm font-normal font-mono tabular-nums">
              ({summaries.length} sembol)
            </span>
          </h2>
          <span className="text-xs text-text-muted">
            Skor (büyük) → 24h hacim (büyük) sırasıyla
          </span>
          {updatedAgeSec !== null && (
            <span
              className="text-[11px] text-text-muted font-mono tabular-nums"
              title="Son confluence özet hesaplaması — Binance piyasa saati (UTC)"
            >
              özet: {formatUtcTime(updatedAt)} ({updatedAgeSec}s önce)
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          <span className={`px-2 py-1 text-[10px] font-bold rounded-md border ${wsBadge.cls}`}>
            BINANCE WS · {wsBadge.label}
          </span>
          {lastMsgAge !== null && (
            <span className="text-[11px] text-text-muted font-mono tabular-nums">
              son tick: {lastMsgAge}s
            </span>
          )}
        </div>
      </div>

      {/* Tablo */}
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-[#1F1F23] text-text-secondary text-[11px] uppercase tracking-wider sticky top-0 z-10 border-b border-[#27272A] font-sans">
            <tr>
              <th className="text-left  px-3 py-3 font-semibold">#</th>
              <th className="text-left  px-3 py-3 font-semibold">Sembol</th>
              <th className="text-center px-1 py-3 font-semibold w-8">Yön</th>
              <th className="text-center px-1 py-3 font-semibold w-12">Skor</th>
              <th className="text-right px-3 py-3 font-semibold">24h Hacim</th>
              <th className="text-right px-3 py-3 font-semibold">Canlı Fiyat</th>
              {periods.map((p) => (
                <th key={p} className="text-center px-1 py-3 font-semibold font-mono tabular-nums normal-case">
                  {p}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading && (
              <tr>
                <td colSpan={6 + periods.length} className="px-4 py-10 text-center text-text-muted">
                  <span className="inline-flex items-center gap-2">
                    <span className="h-2 w-2 rounded-full bg-amber-400 animate-pulseDot" />
                    Veriler yükleniyor… (backfill tamamlanıyor olabilir)
                  </span>
                </td>
              </tr>
            )}
            {!loading && summaries.length === 0 && (
              <tr>
                <td colSpan={6 + periods.length} className="px-4 py-12 text-center text-text-muted">
                  Bu filtreler için confluence kriterini karşılayan sembol
                  yok. Min skor değerini düşürmeyi dene.
                </td>
              </tr>
            )}
            {summaries.map((s, idx) => {
              const live = prices[s.symbol]
              const livePrice = live?.price
              const fallbackPrice = Number.isFinite(s.current_price)
                ? s.current_price
                : null
              const displayPrice = Number.isFinite(livePrice)
                ? livePrice
                : fallbackPrice
              const isLive = Number.isFinite(livePrice)

              const score = s.confluence_score ?? 0
              const max = s.confluence_max ?? periods.length
              const dir = s.direction
              const bgCls = rowBgClass(score, max)
              const txtCls = rowTextClass(score, max)

              return (
                <tr
                  key={s.symbol}
                  className={`border-t border-[#27272A] hover:bg-[#27272A]/50 transition-colors ${bgCls}`}
                >
                  <td className={`px-3 py-2 font-mono tabular-nums text-xs opacity-60 ${txtCls}`}>
                    {idx + 1}
                  </td>
                  <td className={`px-3 py-2 font-mono tabular-nums font-semibold tracking-tight whitespace-nowrap ${txtCls}`}>
                    {s.symbol}
                  </td>
                  <td className="px-1 py-2 text-center">
                    {dir === 'AL' ? (
                      <span
                        className="text-[#4ADE80] text-xl leading-none font-black drop-shadow-[0_0_6px_rgba(74,222,128,0.5)]"
                        title="AL yönünde crossover"
                        aria-label="AL"
                      >
                        ▲
                      </span>
                    ) : dir === 'SAT' ? (
                      <span
                        className="text-[#71717A] text-xl leading-none font-black"
                        title="SAT yönünde crossover"
                        aria-label="SAT"
                      >
                        ▼
                      </span>
                    ) : (
                      <span className="text-text-muted text-xs">–</span>
                    )}
                  </td>
                  <td className={`px-1 py-2 text-center font-mono tabular-nums ${txtCls}`}>
                    <span className="font-bold">
                      {score}
                      <span className="opacity-50 text-xs">/{max}</span>
                    </span>
                  </td>
                  <td className="px-3 py-2 text-right font-mono tabular-nums text-xs whitespace-nowrap">
                    {formatCompactUSD(s.quote_volume_24h)}
                  </td>
                  <td className="px-3 py-2 text-right font-mono tabular-nums whitespace-nowrap">
                    {Number.isFinite(displayPrice) ? (
                      <span
                        className={
                          isLive
                            ? live?.dir === 'up'
                              ? 'text-[#4ADE80]'
                              : live?.dir === 'down'
                                ? 'text-[#71717A]'
                                : 'text-text-primary'
                            : 'text-text-muted italic'
                        }
                        title={isLive ? 'Canlı WS fiyatı' : 'Son kapanış'}
                      >
                        {formatPrice(displayPrice)}
                      </span>
                    ) : (
                      <span className="text-text-muted">—</span>
                    )}
                  </td>
                  {periods.map((p) => (
                    <td key={p} className="px-0.5 py-1 align-middle">
                      <PeriodCell pdata={s.periods?.[p]} />
                    </td>
                  ))}
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </section>
  )
}
