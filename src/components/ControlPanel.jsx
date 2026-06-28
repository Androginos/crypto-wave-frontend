import { VOLUME_STEPS, formatVolumeStepLabel } from '../utils/filters.js'

const CAP_OPTIONS = [
  { id: 'large', label: 'Large' },
  { id: 'mid', label: 'Mid' },
  { id: 'small', label: 'Small' },
]

const DIR_OPTIONS = [
  { id: 'all', label: 'Tümü' },
  { id: 'AL', label: 'LONG' },
  { id: 'SAT', label: 'SHORT' },
]

export default function ControlPanel({
  minVolume24h,
  onMinVolumeChange,
  mcapGroups,
  onMcapGroupsChange,
  directionTab,
  onDirectionChange,
  groups,
}) {
  const volIdx = Math.max(
    0,
    VOLUME_STEPS.findIndex((s) => s.value === minVolume24h),
  )

  const toggleCap = (id) => {
    onMcapGroupsChange((prev) => {
      const set = new Set(prev)
      if (set.has(id)) set.delete(id)
      else set.add(id)
      return [...set]
    })
  }

  return (
    <section className="panel px-4 py-3 border border-[#27272A]">
      <div className="flex items-center gap-2 mb-3">
        <span className="text-[10px] uppercase tracking-[0.2em] text-amber-400/80 font-semibold">
          Kontrol Paneli
        </span>
        <span className="h-px flex-1 bg-[#27272A]" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* 24s Hacim */}
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <span className="stat-label">Min 24s Hacim</span>
            <span className="text-[11px] font-mono tabular-nums text-amber-400">
              {formatVolumeStepLabel(minVolume24h)}
            </span>
          </div>
          <input
            type="range"
            min="0"
            max={VOLUME_STEPS.length - 1}
            value={volIdx}
            onChange={(e) =>
              onMinVolumeChange(VOLUME_STEPS[Number(e.target.value)].value)
            }
            className="w-full accent-amber-500 h-1"
          />
          <div className="flex justify-between text-[9px] text-text-muted font-mono tabular-nums">
            {VOLUME_STEPS.map((s) => (
              <span key={s.value}>{s.label}</span>
            ))}
          </div>
        </div>

        {/* Cap Grubu — çoklu seçim */}
        <div className="flex flex-col gap-2">
          <span className="stat-label">Cap Grubu</span>
          <div className="flex flex-wrap gap-1.5">
            {CAP_OPTIONS.map((c) => {
              const on = mcapGroups.includes(c.id)
              const count = groups[c.id]?.length ?? 0
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => toggleCap(c.id)}
                  className={`pill ${on ? 'pill-active' : ''}`}
                >
                  {c.label}
                  <span className="text-[10px] font-mono tabular-nums opacity-70">
                    {count}
                  </span>
                </button>
              )
            })}
          </div>
        </div>

        {/* Yön */}
        <div className="flex flex-col gap-2">
          <span className="stat-label">Sinyal Yönü</span>
          <div className="flex flex-wrap gap-1.5">
            {DIR_OPTIONS.map((d) => (
              <button
                key={d.id}
                type="button"
                onClick={() => onDirectionChange(d.id)}
                className={`pill ${directionTab === d.id ? 'pill-active' : ''}`}
              >
                {d.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
