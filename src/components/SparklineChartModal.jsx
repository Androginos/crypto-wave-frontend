import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react'
import {
  normalizeSeries,
  buildChartGeometry,
  polylinePoints,
  areaPath,
  formatChartPrice,
  hourLabelForIndex,
  nearestPointIndex,
} from '../utils/chartUtils.js'

function formatPrice(p) {
  return formatChartPrice(p)
}

export default function SparklineChartModal({
  open,
  onClose,
  symbol,
  data,
  livePrice,
  confluenceScore = 0,
  confluenceMax = 9,
  direction,
}) {
  const uid = useId().replace(/:/g, '')
  const gradId = `modal-grad-${uid}`
  const glowId = `modal-glow-${uid}`
  const svgRef = useRef(null)
  const [hover, setHover] = useState(null)

  const pts = useMemo(() => normalizeSeries(data), [data])

  const chartW = 640
  const chartH = 280
  const pad = { top: 16, right: 56, bottom: 32, left: 12 }

  const geometry = useMemo(() => {
    if (pts.length < 2) return null
    return buildChartGeometry(pts, chartW, chartH, pad)
  }, [pts])

  const displayPrice = Number.isFinite(livePrice)
    ? livePrice
    : pts.length
      ? pts[pts.length - 1]
      : null

  useEffect(() => {
    if (!open) return undefined
    const onKey = (e) => {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = prev
    }
  }, [open, onClose])

  useEffect(() => {
    if (!open) setHover(null)
  }, [open])

  const handleMouseMove = useCallback(
    (e) => {
      if (!geometry || !svgRef.current) return
      const rect = svgRef.current.getBoundingClientRect()
      const scaleX = chartW / rect.width
      const mouseX = (e.clientX - rect.left) * scaleX
      const idx = nearestPointIndex(
        mouseX,
        geometry.points,
        geometry.padding.left,
        geometry.innerW,
      )
      const pt = geometry.points[idx]
      if (pt) setHover({ ...pt, label: hourLabelForIndex(idx, pts.length) })
    },
    [geometry, pts.length],
  )

  if (!open) return null

  const yTicks = geometry
    ? [geometry.max, (geometry.max + geometry.min) / 2, geometry.min]
    : []
  const xTickIndices =
    pts.length >= 2 ? [0, Math.floor((pts.length - 1) / 2), pts.length - 1] : []

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 backdrop-blur-sm bg-black/60 animate-fadeIn"
      role="dialog"
      aria-modal="true"
      aria-labelledby="spark-modal-title"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-3xl rounded-xl border border-[#27272A] bg-[#18181B] shadow-[0_0_40px_rgba(0,0,0,0.5)] overflow-hidden animate-modalIn"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 px-5 py-4 border-b border-[#27272A] bg-[#1F1F23]/80">
          <div className="flex flex-col gap-1 min-w-0">
            <h2
              id="spark-modal-title"
              className="text-xl font-bold font-mono tabular-nums text-text-primary tracking-tight"
            >
              #{symbol}
            </h2>
            <div className="flex flex-wrap items-center gap-3 text-sm">
              <span className="font-mono tabular-nums text-[#4ADE80] text-lg font-semibold">
                {formatPrice(displayPrice)}
              </span>
              <span className="text-text-muted">·</span>
              <span className="font-mono tabular-nums text-amber-400">
                Confluence {confluenceScore}/{confluenceMax}
              </span>
              {direction === 'AL' && (
                <span className="tag-buy text-[10px]">LONG ▲</span>
              )}
              {direction === 'SAT' && (
                <span className="tag-sell text-[10px]">SHORT ▼</span>
              )}
            </div>
            <p className="text-[11px] text-[#71717A]">Son 24 saat · 1h kapanışlar</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="shrink-0 h-8 w-8 rounded-lg border border-[#27272A] bg-[#09090B] text-text-muted hover:text-text-primary hover:border-[#3F3F46] transition-colors grid place-items-center text-lg leading-none"
            aria-label="Kapat"
          >
            ×
          </button>
        </div>

        {/* Chart */}
        <div className="px-4 py-5">
          {geometry ? (
            <div className="relative">
              <svg
                ref={svgRef}
                viewBox={`0 0 ${chartW} ${chartH}`}
                className="w-full h-auto select-none"
                onMouseMove={handleMouseMove}
                onMouseLeave={() => setHover(null)}
              >
                <defs>
                  <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#4ADE80" stopOpacity="0.28" />
                    <stop offset="50%" stopColor="#2DD4BF" stopOpacity="0.1" />
                    <stop offset="100%" stopColor="#09090B" stopOpacity="0" />
                  </linearGradient>
                  <filter id={glowId} x="-10%" y="-10%" width="120%" height="120%">
                    <feGaussianBlur stdDeviation="2" result="blur" />
                    <feMerge>
                      <feMergeNode in="blur" />
                      <feMergeNode in="SourceGraphic" />
                    </feMerge>
                  </filter>
                </defs>

                {/* Grid */}
                {yTicks.map((tick) => {
                  const y =
                    pad.top +
                    geometry.innerH -
                    ((tick - geometry.min) / geometry.range) * geometry.innerH
                  return (
                    <g key={tick}>
                      <line
                        x1={pad.left}
                        y1={y}
                        x2={chartW - pad.right}
                        y2={y}
                        stroke="#27272A"
                        strokeWidth="1"
                        strokeDasharray="4 4"
                      />
                      <text
                        x={chartW - pad.right + 6}
                        y={y + 4}
                        fill="#71717A"
                        fontSize="10"
                        fontFamily="JetBrains Mono, monospace"
                      >
                        {formatChartPrice(tick)}
                      </text>
                    </g>
                  )
                })}

                {/* Area + line */}
                <path
                  d={areaPath(
                    geometry.points,
                    pad.top + geometry.innerH,
                  )}
                  fill={`url(#${gradId})`}
                />
                <polyline
                  fill="none"
                  stroke="rgba(74,222,128,0.35)"
                  strokeWidth="3"
                  strokeLinejoin="round"
                  strokeLinecap="round"
                  points={polylinePoints(geometry.points)}
                  filter={`url(#${glowId})`}
                />
                <polyline
                  fill="none"
                  stroke="#4ADE80"
                  strokeWidth="2"
                  strokeLinejoin="round"
                  strokeLinecap="round"
                  points={polylinePoints(geometry.points)}
                />

                {/* X-axis labels */}
                {xTickIndices.map((idx) => {
                  const pt = geometry.points[idx]
                  if (!pt) return null
                  return (
                    <text
                      key={idx}
                      x={pt.x}
                      y={chartH - 8}
                      fill="#71717A"
                      fontSize="10"
                      fontFamily="JetBrains Mono, monospace"
                      textAnchor="middle"
                    >
                      {hourLabelForIndex(idx, pts.length)}
                    </text>
                  )
                })}

                {/* Crosshair */}
                {hover && (
                  <g>
                    <line
                      x1={hover.x}
                      y1={pad.top}
                      x2={hover.x}
                      y2={pad.top + geometry.innerH}
                      stroke="#4ADE80"
                      strokeWidth="1"
                      strokeDasharray="3 3"
                      opacity="0.7"
                    />
                    <circle
                      cx={hover.x}
                      cy={hover.y}
                      r="4"
                      fill="#18181B"
                      stroke="#4ADE80"
                      strokeWidth="2"
                    />
                  </g>
                )}
              </svg>

              {hover && (
                <div
                  className="pointer-events-none absolute top-2 left-2 px-2.5 py-1.5 rounded-lg border border-[#4ADE80]/30 bg-[#022C22]/90 text-[11px] font-mono tabular-nums text-[#4ADE80] shadow-[0_0_12px_rgba(74,222,128,0.2)]"
                >
                  <span className="text-[#71717A] mr-2">{hover.label}</span>
                  {formatChartPrice(hover.value)}
                </div>
              )}
            </div>
          ) : (
            <div className="h-48 grid place-items-center text-text-muted text-sm">
              Grafik verisi yetersiz
            </div>
          )}
        </div>

        <div className="px-5 py-3 border-t border-[#27272A] text-[10px] text-[#71717A] flex justify-between">
          <span>Grafik üzerinde gezinerek crosshair fiyat okuyun</span>
          <span className="font-mono">ESC · dışarı tıkla · kapat</span>
        </div>
      </div>
    </div>
  )
}
