export function formatPriceForShare(p) {
  if (!Number.isFinite(p)) return '—'
  if (p >= 1000) return p.toLocaleString('en-US', { maximumFractionDigits: 2 })
  if (p >= 1) return p.toFixed(4)
  if (p >= 0.01) return p.toFixed(5)
  return p.toFixed(8)
}

export function formatLocalTime(ms) {
  if (!ms) return '—'
  return new Date(ms).toLocaleString(undefined, {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  })
}

export function buildAlphaShareText(entry) {
  const symbol = entry.symbol || 'UNKNOWN'
  const periods = Array.isArray(entry.signal_periods)
    ? entry.signal_periods.join(', ')
    : '—'
  const signalPrice = formatPriceForShare(entry.signal_price)
  const highest = formatPriceForShare(entry.highest_price_since_signal)
  const pnl = Number(entry.max_pnl_pct ?? 0).toFixed(2)
  const localTime = formatLocalTime(entry.first_triggered_at_ms)

  return (
    '🚨 ALPHA RADAR DETECTED! 🚨\n' +
    `🎯 Symbol: #${symbol}\n` +
    `⏰ Signal Time: ${localTime}\n` +
    `⚡ Confluence: ${periods}\n` +
    `📊 Call Price: $${signalPrice}\n` +
    `🚀 Max Price Attained: $${highest}\n` +
    `📈 Peak Profit: +${pnl}% 🟢\n` +
    'Verified by Cyber Carbon Terminal 💻🤖'
  )
}

export async function copyToClipboard(text) {
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(text)
    return
  }
  const ta = document.createElement('textarea')
  ta.value = text
  ta.style.position = 'fixed'
  ta.style.left = '-9999px'
  document.body.appendChild(ta)
  ta.select()
  document.execCommand('copy')
  document.body.removeChild(ta)
}
