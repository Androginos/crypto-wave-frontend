import { useMemo, useState } from 'react'
import useBinanceLivePrice from '../hooks/useBinanceLivePrice.js'
import Sparkline from './Sparkline.jsx'
import SparklineChartModal from './SparklineChartModal.jsx'
import {
  hasGlowEffect,
  hasFullAnalyticsPass,
  hasMaxGlowEffect,
  SMART_RADAR_ANALYTICS_MAX,
  SMART_RADAR_MIN_PASS,
} from '../utils/filters.js'

function formatPrice(p) {
  if (!Number.isFinite(p)) return '—'
  if (p >= 1000) return p.toLocaleString('en-US', { maximumFractionDigits: 2 })
  if (p >= 1) return p.toFixed(4)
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

const ANALYTICS_TOOLTIPS = {
  VOL: {
    label: 'VOL',
    title: 'Hacim Patlaması',
    desc: 'Son aktif mumun USDT hacmi, son 20 mumun hacim ortalamasının en az 1,5 katı mı?',
    pass: 'Onaylandı — hacim ortalamanın üzerinde, ilgi artışı var.',
    fail: 'Sağlanmadı — hacim henüz 1,5× eşiğini geçmedi.',
  },
  TZE: {
    label: 'TZE',
    title: 'Taze Sinyal',
    desc: 'Herhangi bir periyotta AL crossover son 3 mum içinde oluştu mu?',
    pass: 'Onaylandı — en az bir periyotta yeni AL crossover, sinyal taze.',
    fail: 'Sağlanmadı — crossover 3 mumdan eski veya henüz yok.',
  },
  HTF: {
    label: 'HTF',
    title: 'HTF Trend (4h EMA 200)',
    desc: 'Anlık fiyat, 4 saatlik periyottaki EMA 200 üzerinde mi?',
    pass: 'Onaylandı — fiyat 4h EMA 200 üstünde, boğa eğilimi.',
    fail: 'Sağlanmadı — fiyat 4h EMA 200 altında.',
  },
  RVOL: {
    label: 'RVOL',
    title: 'Relative Volume',
    desc: 'Son 1 saatlik hacim, 24s ortalama saatlik hacmin en az 2,5 katı mı?',
    pass: 'Onaylandı — hacim günlük ortalamanın 2,5× üzerinde.',
    fail: 'Sağlanmadı — göreli hacim eşiği karşılanmadı.',
  },
  OB: {
    label: 'OB',
    title: 'Order Book (Emir Defteri)',
    desc: 'Fiyatın %2 yukarısındaki satış (ask) duvarları analiz edilir.',
    pass: 'Otoban açık — devasa ask duvarı tespit edilmedi.',
    fail: 'Ask duvarı — %2 bandında balina satış bariyeri var.',
  },
}

function analyticsTooltip(key, ok) {
  const t = ANALYTICS_TOOLTIPS[key]
  return `${t.title}\n${t.desc}\n${ok ? t.pass : t.fail}`
}

function AnalyticsBadge({ ok, kind, wallFail = false }) {
  const t = ANALYTICS_TOOLTIPS[kind]
  const failCls = wallFail
    ? 'bg-[#7F1D1D]/20 text-red-500/80 border-red-500/25'
    : 'bg-[#18181B] text-[#71717A] border-[#27272A]'
  return (
    <span
      title={analyticsTooltip(kind, ok)}
      className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[9px] font-mono tabular-nums border cursor-help ${
        ok
          ? 'bg-[#022C22] text-[#4ADE80] border-[#4ADE80]/30 shadow-[0_0_6px_rgba(74,222,128,0.25)]'
          : failCls
      }`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${
          ok ? 'bg-[#4ADE80]' : wallFail ? 'bg-red-500/70' : 'bg-[#3F3F46]'
        }`}
      />
      {t.label}
    </span>
  )
}

export default function SmartRadarTable({
  summaries,
  liveSymbols,
  loading,
  updatedAt,
}) {
  const { prices } = useBinanceLivePrice(liveSymbols)
  const [chartModal, setChartModal] = useState(null)

  const updatedAgeSec = useMemo(() => {
    if (!updatedAt) return null
    return Math.max(0, Math.floor((Date.now() - updatedAt) / 1000))
  }, [updatedAt, summaries])

  return (
    <>
    <section className="panel overflow-hidden border border-[#27272A]">
      <div className="flex items-center justify-between px-4 py-3 border-b border-[#27272A]">
        <div className="flex items-center gap-3">
          <h2 className="font-sans font-semibold text-text-primary flex items-center gap-2">
            <span className="text-amber-400">◆</span>
            Smart Radar
            <span className="text-text-muted text-sm font-normal font-mono tabular-nums">
              ({summaries.length} elit)
            </span>
          </h2>
          <span className="text-[10px] text-text-muted">
            ≥{SMART_RADAR_MIN_PASS}/{SMART_RADAR_ANALYTICS_MAX} analitik onay · skor sıralı
          </span>
        </div>
        {updatedAgeSec !== null && (
          <span className="text-[11px] text-text-muted font-mono tabular-nums">
            özet: {updatedAgeSec}s önce
          </span>
        )}
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-[#1F1F23] text-text-secondary text-[11px] uppercase tracking-wider border-b border-[#27272A] font-sans">
            <tr>
              <th className="text-left px-3 py-3 font-semibold w-8">#</th>
              <th className="text-left px-3 py-3 font-semibold">Sembol</th>
              <th className="text-center px-1 py-3 font-semibold w-8">Yön</th>
              <th className="text-center px-1 py-3 font-semibold w-12">Skor</th>
              <th className="text-center px-2 py-3 font-semibold w-20">Başarı Oranı</th>
              <th className="text-right px-3 py-3 font-semibold">24h Hacim</th>
              <th className="text-right px-3 py-3 font-semibold">Canlı Fiyat</th>
              <th
                className="text-center px-3 py-3 font-semibold min-w-[240px] cursor-help"
                title={
                  '5 garanti filtresi: VOL · TZE · HTF · RVOL · OB.\n' +
                  `Listede ≥${SMART_RADAR_MIN_PASS}/5 onay gerekir. 5/5 = ultra garanti şerit.`
                }
              >
                Analitik Onaylar
              </th>
            </tr>
          </thead>
          <tbody>
            {loading && (
              <tr>
                <td colSpan={8} className="px-4 py-10 text-center text-text-muted">
                  Smart Radar taranıyor…
                </td>
              </tr>
            )}
            {!loading && summaries.length === 0 && (
              <tr>
                <td colSpan={8} className="px-4 py-12 text-center text-text-muted">
                  Filtrelere uyan elit sinyal yok. Kontrol panelini gevşetmeyi dene.
                </td>
              </tr>
            )}
            {summaries.map((s, idx) => {
              const live = prices[s.symbol]
              const livePrice = live?.price
              const fallbackPrice = Number.isFinite(s.current_price) ? s.current_price : null
              const displayPrice = Number.isFinite(livePrice) ? livePrice : fallbackPrice
              const isLive = Number.isFinite(livePrice)
              const score = s.confluence_score ?? 0
              const max = s.confluence_max ?? 9
              const dir = s.direction
              const fullPass = hasFullAnalyticsPass(s)
              const maxGlow = hasMaxGlowEffect(s)
              const glow = hasGlowEffect(s) && !maxGlow
              const passCount = s.analytics_pass_count ?? 0

              const waveApproved = !!s.wave_framework_approved
              const backtestRate = Number.isFinite(s.backtest_win_rate) ? s.backtest_win_rate : 0

              const rowCls = maxGlow
                ? 'bg-[#022C22]/90 shadow-[0_0_24px_rgba(74,222,128,0.5)] border-l-[5px] border-[#4ADE80]'
                : fullPass && waveApproved
                  ? 'bg-[#022C22]/85 shadow-[0_0_20px_rgba(74,222,128,0.42)] border-l-[5px] border-[#4ADE80]'
                : fullPass
                  ? 'bg-[#022C22]/75 shadow-[0_0_18px_rgba(74,222,128,0.35)] border-l-4 border-[#4ADE80]'
                  : glow
                    ? 'bg-[#022C22]/60 shadow-[0_0_15px_rgba(74,222,128,0.15)]'
                    : passCount >= SMART_RADAR_ANALYTICS_MAX - 1
                      ? 'bg-[#042F2E]/50'
                      : 'bg-[#18181B]'

              return (
                <tr
                  key={s.symbol}
                  className={`border-t border-[#27272A] hover:bg-[#27272A]/40 transition-colors ${rowCls}`}
                >
                  <td className="px-3 py-2.5 font-mono tabular-nums text-xs text-text-muted">
                    {idx + 1}
                  </td>
                  <td className="px-3 py-2.5">
                    <div className="flex items-center gap-2.5">
                      <div className="rounded border border-[#27272A]/80 bg-[#09090B]/60 p-0.5">
                        <Sparkline
                          data={s.sparkline_24h}
                          width={72}
                          height={26}
                          interactive
                          title={`${s.symbol} — 24s grafik detayı`}
                          onClick={() =>
                            setChartModal({
                              symbol: s.symbol,
                              data: s.sparkline_24h,
                              livePrice: displayPrice,
                              confluenceScore: score,
                              confluenceMax: max,
                              direction: dir,
                            })
                          }
                        />
                      </div>
                      <span className="font-mono tabular-nums font-semibold text-text-primary">
                        {s.symbol}
                      </span>
                      {waveApproved && (
                        <span
                          title="Wyckoff Box + Elliot 3. Dalga + OI onayı"
                          className="inline-flex items-center px-1.5 py-0.5 rounded text-[9px] font-mono font-bold tracking-wide bg-[#022C22] text-[#4ADE80] border border-[#4ADE80]/40 shadow-[0_0_8px_rgba(74,222,128,0.35)]"
                        >
                          WAVE
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="px-1 py-2.5 text-center">
                    {dir === 'AL' ? (
                      <span className="text-[#4ADE80] text-xl leading-none font-black">▲</span>
                    ) : dir === 'SAT' ? (
                      <span className="text-[#71717A] text-xl leading-none font-black">▼</span>
                    ) : (
                      <span className="text-text-muted text-xs">–</span>
                    )}
                  </td>
                  <td className="px-1 py-2.5 text-center font-mono tabular-nums">
                    <span
                      className={`font-bold ${maxGlow || fullPass ? 'text-[#4ADE80]' : 'text-text-primary'}`}
                    >
                      {score}
                      <span className="opacity-50 text-xs">/{max}</span>
                    </span>
                  </td>
                  <td className="px-2 py-2.5 text-center">
                    {backtestRate > 0 ? (
                      <span
                        title="Hibrit backtest kazanma oranı (LRC-300 + Wave framework)"
                        className="inline-flex items-center justify-center min-w-[52px] px-2 py-0.5 rounded text-[10px] font-mono tabular-nums font-bold text-[#4ADE80] bg-[#022C22]/70 border border-[#4ADE80]/25"
                      >
                        %{backtestRate.toFixed(1)}
                      </span>
                    ) : (
                      <span className="text-text-muted text-xs font-mono">—</span>
                    )}
                  </td>
                  <td className="px-3 py-2.5 text-right font-mono tabular-nums text-xs">
                    {formatCompactUSD(s.quote_volume_24h)}
                  </td>
                  <td className="px-3 py-2.5 text-right font-mono tabular-nums whitespace-nowrap">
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
                      >
                        {formatPrice(displayPrice)}
                      </span>
                    ) : (
                      <span className="text-text-muted">—</span>
                    )}
                  </td>
                  <td className="px-3 py-2.5">
                    <div className="flex flex-wrap items-center justify-center gap-1">
                      <AnalyticsBadge ok={!!s.volume_spike} kind="VOL" />
                      <AnalyticsBadge ok={!!s.is_fresh_signal} kind="TZE" />
                      <AnalyticsBadge ok={!!s.htf_trend_bullish} kind="HTF" />
                      <AnalyticsBadge ok={!!s.rvol_heavy} kind="RVOL" />
                      <AnalyticsBadge
                        ok={!!s.orderbook_path_clear}
                        kind="OB"
                        wallFail={s.orderbook_path_clear === false}
                      />
                      <span
                        className={`text-[9px] font-mono tabular-nums ml-1 cursor-help ${
                          maxGlow ? 'text-[#4ADE80] font-bold' : fullPass ? 'text-[#4ADE80]' : 'text-text-muted'
                        }`}
                        title={
                          `${passCount}/${SMART_RADAR_ANALYTICS_MAX} analitik onay.\n` +
                          `Listede ≥${SMART_RADAR_MIN_PASS}/5 · 5/5 kusursuz en üstte · Alpha History ≥2.5 puan.`
                        }
                      >
                        {passCount}/{SMART_RADAR_ANALYTICS_MAX}
                      </span>
                    </div>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </section>

    <SparklineChartModal
      open={!!chartModal}
      onClose={() => setChartModal(null)}
      symbol={chartModal?.symbol}
      data={chartModal?.data}
      livePrice={chartModal?.livePrice}
      confluenceScore={chartModal?.confluenceScore}
      confluenceMax={chartModal?.confluenceMax}
      direction={chartModal?.direction}
    />
    </>
  )
}
