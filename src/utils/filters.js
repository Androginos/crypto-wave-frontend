export const VOLUME_STEPS = [
  { label: 'Tümü', value: 0 },
  { label: '1M$', value: 1_000_000 },
  { label: '5M$', value: 5_000_000 },
  { label: '10M$', value: 10_000_000 },
  { label: '50M$', value: 50_000_000 },
]

export const SMART_RADAR_ANALYTICS_MAX = 5
export const SMART_RADAR_MIN_PASS = 3

export function formatVolumeStepLabel(value) {
  const step = VOLUME_STEPS.find((s) => s.value === value)
  return step?.label ?? 'Tümü'
}

/** 5/5 Smart Radar garanti seti tamam mı? */
export function hasFullAnalyticsPass(s) {
  return !!(
    s.volume_spike
    && s.is_fresh_signal
    && s.htf_trend_bullish
    && s.rvol_heavy
    && s.orderbook_path_clear
  )
}

/**
 * Ortak kokpit filtreleri — hem Confluence hem Smart Radar tab'ında kullanılır.
 */
export function applyCommonFilters(summaries, opts) {
  const {
    onlySignals = false,
    directionTab = 'all',
    mcapGroups = [],
    minVolume24h = 0,
    groups = { large: [], mid: [], small: [] },
  } = opts

  const activeSymbolSet = new Set()
  if (mcapGroups.length === 0) {
    for (const syms of Object.values(groups)) {
      for (const s of syms || []) activeSymbolSet.add(s)
    }
  } else {
    for (const g of mcapGroups) {
      for (const s of groups[g] || []) activeSymbolSet.add(s)
    }
  }

  const out = []
  for (const s of summaries) {
    if (onlySignals && (s.confluence_score ?? 0) < 1) continue
    if (directionTab !== 'all' && s.direction !== directionTab) continue
    if (minVolume24h > 0 && (s.quote_volume_24h ?? 0) < minVolume24h) continue
    if (activeSymbolSet.size > 0 && !activeSymbolSet.has(s.symbol)) continue
    out.push(s)
  }
  return out
}

/** Ana Confluence tab sıralaması */
export function sortConfluenceList(items) {
  return [...items].sort((a, b) => {
    const scoreDiff = (b.confluence_score ?? 0) - (a.confluence_score ?? 0)
    if (scoreDiff !== 0) return scoreDiff
    return (b.quote_volume_24h ?? 0) - (a.quote_volume_24h ?? 0)
  })
}

/**
 * Smart Radar VIP: en az 3/5 analitik + 5/5 kusursuzlar en üstte.
 */
export function applySmartRadarList(summaries, commonOpts) {
  const base = applyCommonFilters(summaries, commonOpts)
  const elite = base.filter(
    (s) => (s.analytics_pass_count ?? 0) >= SMART_RADAR_MIN_PASS,
  )
  return [...elite].sort((a, b) => {
    const maxA = hasMaxGlowEffect(a) ? 1 : 0
    const maxB = hasMaxGlowEffect(b) ? 1 : 0
    if (maxB !== maxA) return maxB - maxA

    const fullA = hasFullAnalyticsPass(a) ? 1 : 0
    const fullB = hasFullAnalyticsPass(b) ? 1 : 0
    if (fullB !== fullA) return fullB - fullA

    const btDiff = backtestWinRate(b) - backtestWinRate(a)
    if (btDiff !== 0) return btDiff

    const passDiff = (b.analytics_pass_count ?? 0) - (a.analytics_pass_count ?? 0)
    if (passDiff !== 0) return passDiff
    const scoreDiff = (b.confluence_score ?? 0) - (a.confluence_score ?? 0)
    if (scoreDiff !== 0) return scoreDiff
    return (b.quote_volume_24h ?? 0) - (a.quote_volume_24h ?? 0)
  })
}

export function hasGlowEffect(s) {
  if (hasFullAnalyticsPass(s)) return true
  const highBuy = (s.buy_pct_1h ?? 0) >= 80
  return highBuy
}

export function hasMaxGlowEffect(s) {
  return hasFullAnalyticsPass(s) && !!s.wave_framework_approved
}

export function backtestWinRate(s) {
  const v = s?.backtest_win_rate
  return Number.isFinite(v) && v > 0 ? v : 0
}
