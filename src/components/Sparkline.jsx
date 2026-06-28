import { useId } from 'react'
import {
  normalizeSeries,
  buildChartGeometry,
  polylinePoints,
  areaPath,
} from '../utils/chartUtils.js'

/**
 * Son 24 saatlik kapanış dizisinden neon gradient mini sparkline.
 * interactive=true iken hover glow + tıklanabilir.
 */
export default function Sparkline({
  data,
  width = 72,
  height = 24,
  className = '',
  interactive = false,
  onClick,
  title,
}) {
  const uid = useId().replace(/:/g, '')
  const gradId = `spark-grad-${uid}`
  const glowId = `spark-glow-${uid}`
  const pts = normalizeSeries(data)

  const wrapperCls = [
    'inline-flex rounded overflow-hidden transition-shadow duration-200',
    interactive
      ? 'cursor-pointer hover:shadow-[0_0_8px_rgba(74,222,128,0.4)] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#4ADE80]/50'
      : '',
    className,
  ]
    .filter(Boolean)
    .join(' ')

  if (pts.length < 2) {
    const empty = (
      <svg width={width} height={height} className="opacity-30" aria-hidden>
        <line
          x1="2"
          y1={height / 2}
          x2={width - 2}
          y2={height / 2}
          stroke="#27272A"
          strokeWidth="1"
        />
      </svg>
    )
    if (!interactive) return empty
    return (
      <button type="button" className={wrapperCls} onClick={onClick} title={title} disabled>
        {empty}
      </button>
    )
  }

  const { points, padding } = buildChartGeometry(pts, width, height)
  const baselineY = padding.top + (height - padding.top - padding.bottom)
  const up = pts[pts.length - 1] >= pts[0]
  const stroke = up ? '#4ADE80' : '#2DD4BF'
  const strokeDim = up ? 'rgba(74,222,128,0.85)' : 'rgba(45,212,191,0.85)'

  const svg = (
    <svg width={width} height={height} aria-hidden className="block">
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={up ? '#4ADE80' : '#2DD4BF'} stopOpacity="0.35" />
          <stop offset="55%" stopColor={up ? '#2DD4BF' : '#4ADE80'} stopOpacity="0.12" />
          <stop offset="100%" stopColor="#09090B" stopOpacity="0" />
        </linearGradient>
        <filter id={glowId} x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="1.2" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>
      <path d={areaPath(points, baselineY)} fill={`url(#${gradId})`} />
      <polyline
        fill="none"
        stroke={strokeDim}
        strokeWidth="2"
        strokeLinejoin="round"
        strokeLinecap="round"
        points={polylinePoints(points)}
        filter={`url(#${glowId})`}
        opacity="0.45"
      />
      <polyline
        fill="none"
        stroke={stroke}
        strokeWidth="1.25"
        strokeLinejoin="round"
        strokeLinecap="round"
        points={polylinePoints(points)}
      />
    </svg>
  )

  if (!interactive) return svg

  return (
    <button
      type="button"
      className={wrapperCls}
      onClick={(e) => {
        e.stopPropagation()
        onClick?.()
      }}
      title={title ?? '24s grafik — tıkla'}
      aria-label={title ?? '24 saatlik grafik detayı'}
    >
      {svg}
    </button>
  )
}
