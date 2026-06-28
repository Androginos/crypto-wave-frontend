/** Sparkline ve detaylı grafik için ortak geometri yardımcıları */

export function normalizeSeries(data) {
  return Array.isArray(data) ? data.filter((n) => Number.isFinite(n)) : []
}

export function buildChartGeometry(pts, width, height, pad = null) {
  const padding = pad ?? { top: 4, right: 4, bottom: 4, left: 4 }
  const min = Math.min(...pts)
  const max = Math.max(...pts)
  const range = max - min || 1
  const innerW = width - padding.left - padding.right
  const innerH = height - padding.top - padding.bottom

  const points = pts.map((value, index) => ({
    x: padding.left + (index / (pts.length - 1)) * innerW,
    y: padding.top + innerH - ((value - min) / range) * innerH,
    value,
    index,
  }))

  return { points, min, max, range, padding, innerW, innerH }
}

export function polylinePoints(points) {
  return points.map((p) => `${p.x},${p.y}`).join(' ')
}

export function areaPath(points, baselineY) {
  if (points.length < 2) return ''
  const start = points[0]
  const end = points[points.length - 1]
  const line = points.map((p) => `L ${p.x} ${p.y}`).join(' ')
  return `M ${start.x} ${baselineY} L ${start.x} ${start.y} ${line} L ${end.x} ${baselineY} Z`
}

export function formatChartPrice(p) {
  if (!Number.isFinite(p)) return '—'
  if (p >= 1000) return p.toLocaleString('en-US', { maximumFractionDigits: 2 })
  if (p >= 1) return p.toFixed(4)
  if (p >= 0.01) return p.toFixed(5)
  return p.toFixed(8)
}

/** 24 saatlik 1h bar dizisi için yaklaşık zaman etiketi */
export function hourLabelForIndex(index, total) {
  if (total <= 1) return 'Şimdi'
  const hoursAgo = Math.round(((total - 1 - index) / (total - 1)) * 24)
  if (hoursAgo === 0) return 'Şimdi'
  if (hoursAgo === 24) return '-24s'
  return `-${hoursAgo}s`
}

export function nearestPointIndex(mouseX, points, paddingLeft, innerW) {
  if (!points.length) return 0
  const rel = Math.max(0, Math.min(innerW, mouseX - paddingLeft))
  const ratio = innerW > 0 ? rel / innerW : 0
  return Math.round(ratio * (points.length - 1))
}
