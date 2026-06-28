import { useEffect, useState } from 'react'

const HUD_STORAGE_KEY = 'botty_hud_open'

const HUD_ITEMS = [
  { tag: 'TV-LRC', text: '%100 TV Uyumlu 300 Bar LRC Kesişme Motoru' },
  { tag: 'OI & BOX', text: 'Vadeli Açık Pozisyon Artışı + Wyckoff Kutu Kırılımı Onayı' },
  { tag: 'ELLIOT 3', text: '3. Dalga Hacim SMA Onayı (Son mum > 20 bar Volume SMA)' },
  { tag: 'VOL SPIKE', text: 'Son mum hacmi > 20 MA Hacim x1.5' },
  { tag: 'TAZE SİNYAL', text: 'Crossover son 3 mum içinde oluştu' },
  { tag: 'HTF TREND', text: 'Anlık Fiyat > 4 Saatlik EMA 200 (Boğa Eğilimi)' },
  { tag: 'RVOL', text: 'Son 1 saatlik hacim > Günlük saatlik ortalama x2.5' },
  {
    tag: 'ORDER BOOK',
    text: 'Fiyatın %2 yukarısına kadar devasa bir satış duvarı (Ask Wall) yoksa otoban açık kabul edilir.',
  },
  {
    tag: 'ALPHA HISTORY',
    text: 'Wave onaylı TV sinyalleri 24s kilitli alpha havuzunda saklanır.',
  },
]

export default function FilterHud() {
  const [open, setOpen] = useState(() => {
    try {
      const saved = localStorage.getItem(HUD_STORAGE_KEY)
      return saved !== 'false'
    } catch {
      return true
    }
  })

  useEffect(() => {
    try {
      localStorage.setItem(HUD_STORAGE_KEY, String(open))
    } catch {
      /* ignore */
    }
  }, [open])

  if (!open) {
    return (
      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="inline-flex items-center gap-1.5 px-2.5 h-7 rounded-lg border border-[#27272A]/80 bg-[#18181B]/70 text-[10px] uppercase tracking-[0.18em] text-[#71717A] hover:text-amber-400/90 hover:border-[#3F3F46] transition-colors"
          title="HUD açıklamalarını göster"
          aria-expanded={false}
          aria-label="HUD panelini aç"
        >
          <span className="text-amber-400/70 font-semibold">HUD</span>
          <span className="text-[11px] leading-none text-text-muted" aria-hidden>
            ▼
          </span>
        </button>
      </div>
    )
  }

  return (
    <section className="relative overflow-hidden rounded-xl border border-[#27272A]/80 bg-[#18181B]/70 backdrop-blur-sm px-4 py-2.5">
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.04]"
        style={{
          backgroundImage:
            'repeating-linear-gradient(0deg, transparent, transparent 2px, #4ADE80 2px, #4ADE80 3px)',
        }}
        aria-hidden
      />
      <div className="relative flex items-start gap-2">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 flex-1 min-w-0">
          <span className="text-[9px] uppercase tracking-[0.22em] text-amber-400/70 font-semibold shrink-0">
            HUD
          </span>
          <span className="hidden sm:block h-3 w-px bg-[#27272A] shrink-0" aria-hidden />
          {HUD_ITEMS.map((item) => (
            <span
              key={item.tag}
              className="text-xs text-[#71717A] font-sans leading-snug"
            >
              <span className="font-mono text-[10px] text-[#A1A1AA] tracking-wide">
                [{item.tag}]
              </span>
              {': '}
              {item.text}
            </span>
          ))}
        </div>
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="shrink-0 h-6 w-6 rounded-md border border-[#27272A] bg-[#09090B]/60 text-text-muted hover:text-amber-400 hover:border-[#3F3F46] transition-colors grid place-items-center text-[10px] leading-none mt-0.5"
          title="HUD'u gizle"
          aria-expanded={true}
          aria-label="HUD panelini kapat"
        >
          ▲
        </button>
      </div>
    </section>
  )
}
