import { useMemo, useState } from 'react'
import {
  buildAlphaShareText,
  copyToClipboard,
  formatLocalTime,
} from '../utils/shareUtils.js'

function formatPrice(p) {
  if (!Number.isFinite(p)) return '—'
  if (p >= 1000) return p.toLocaleString('en-US', { maximumFractionDigits: 2 })
  if (p >= 1) return p.toFixed(4)
  if (p >= 0.01) return p.toFixed(5)
  return p.toFixed(8)
}

function pnlColor(pnl) {
  if (!Number.isFinite(pnl) || pnl <= 0) return 'text-text-muted'
  if (pnl >= 10) return 'text-[#4ADE80]'
  if (pnl >= 3) return 'text-[#2DD4BF]'
  return 'text-text-primary'
}

export default function WeeklyPerformanceTable({ items, loading, updatedAt }) {
  const [copiedKey, setCopiedKey] = useState(null)

  const updatedAgeSec = useMemo(() => {
    if (!updatedAt) return null
    return Math.max(0, Math.floor((Date.now() - updatedAt) / 1000))
  }, [updatedAt, items])

  const handleShare = async (row) => {
    const key = `${row.symbol}-${row.first_triggered_at_ms}`
    try {
      await copyToClipboard(buildAlphaShareText(row))
      setCopiedKey(key)
      setTimeout(() => setCopiedKey((k) => (k === key ? null : k)), 2200)
    } catch {
      /* ignore */
    }
  }

  return (
    <section className="panel overflow-hidden border border-[#27272A] relative">
      {copiedKey && (
        <div className="absolute top-3 right-4 z-20 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#022C22] text-[#4ADE80] border border-[#4ADE80]/30 shadow-[0_0_15px_rgba(74,222,128,0.25)] animate-fadeIn">
          Kopyalandı ✓
        </div>
      )}

      <div className="flex items-center justify-between px-4 py-3 border-b border-[#27272A]">
        <div className="flex items-center gap-3">
          <h2 className="font-sans font-semibold text-text-primary flex items-center gap-2">
            <span className="text-amber-400">◆</span>
            Weekly Performance
            <span className="text-text-muted text-sm font-normal font-mono tabular-nums">
              ({items.length} sinyal)
            </span>
          </h2>
          <span className="text-[10px] text-text-muted">
            Son 7 gün · max PnL takibi
          </span>
        </div>
        {updatedAgeSec !== null && (
          <span className="text-[11px] text-text-muted font-mono tabular-nums">
            güncelleme: {updatedAgeSec}s önce
          </span>
        )}
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-[#1F1F23] text-text-secondary text-[11px] uppercase tracking-wider border-b border-[#27272A] font-sans">
            <tr>
              <th className="text-left px-3 py-3 font-semibold w-8">#</th>
              <th className="text-left px-3 py-3 font-semibold">Sembol</th>
              <th className="text-left px-3 py-3 font-semibold">Sinyal Zamanı</th>
              <th className="text-left px-3 py-3 font-semibold">Periyotlar</th>
              <th className="text-right px-3 py-3 font-semibold">Sinyal Fiyatı</th>
              <th className="text-right px-3 py-3 font-semibold">En Yüksek</th>
              <th className="text-right px-3 py-3 font-semibold">Max PnL</th>
              <th className="text-center px-3 py-3 font-semibold w-24">Paylaş</th>
            </tr>
          </thead>
          <tbody>
            {loading && (
              <tr>
                <td colSpan={8} className="px-4 py-10 text-center text-text-muted">
                  Haftalık performans yükleniyor…
                </td>
              </tr>
            )}
            {!loading && items.length === 0 && (
              <tr>
                <td colSpan={8} className="px-4 py-12 text-center text-text-muted">
                  Son 7 günde elit sinyal kaydı yok.
                </td>
              </tr>
            )}
            {items.map((row, idx) => {
              const pnl = Number(row.max_pnl_pct ?? 0)
              const rowKey = `${row.symbol}-${row.first_triggered_at_ms}`
              const glow = pnl >= 10

              return (
                <tr
                  key={rowKey}
                  className={`border-t border-[#27272A] hover:bg-[#27272A]/40 transition-colors ${
                    glow
                      ? 'bg-[#022C22]/50 shadow-[0_0_15px_rgba(74,222,128,0.15)]'
                      : 'bg-[#18181B]'
                  }`}
                >
                  <td className="px-3 py-2.5 font-mono tabular-nums text-xs text-text-muted">
                    {idx + 1}
                  </td>
                  <td className="px-3 py-2.5 font-mono tabular-nums font-semibold text-text-primary">
                    {row.symbol}
                  </td>
                  <td className="px-3 py-2.5 font-mono tabular-nums text-xs text-text-secondary">
                    {formatLocalTime(row.first_triggered_at_ms)}
                  </td>
                  <td className="px-3 py-2.5">
                    <div className="flex flex-wrap gap-1">
                      {(row.signal_periods || []).map((p) => (
                        <span
                          key={p}
                          className="px-1.5 py-0.5 rounded text-[10px] font-mono tabular-nums bg-[#042F2E]/60 text-[#2DD4BF] border border-[#27272A]"
                        >
                          {p}
                        </span>
                      ))}
                    </div>
                  </td>
                  <td className="px-3 py-2.5 text-right font-mono tabular-nums">
                    {formatPrice(row.signal_price)}
                  </td>
                  <td className="px-3 py-2.5 text-right font-mono tabular-nums text-[#4ADE80]">
                    {formatPrice(row.highest_price_since_signal)}
                  </td>
                  <td className={`px-3 py-2.5 text-right font-mono tabular-nums font-bold ${pnlColor(pnl)}`}>
                    {pnl > 0 ? '+' : ''}{pnl.toFixed(2)}%
                  </td>
                  <td className="px-3 py-2.5 text-center">
                    <button
                      type="button"
                      onClick={() => handleShare(row)}
                      className="pill pill-active text-[10px] h-7 px-2"
                      title="X (Twitter) paylaşım metnini panoya kopyala"
                    >
                      𝕏 Paylaş
                    </button>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </section>
  )
}
