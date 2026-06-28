import { useMemo } from 'react'

import { formatLocalTime } from '../utils/shareUtils.js'



function formatPrice(p) {

  if (!Number.isFinite(p)) return '—'

  if (p >= 1000) return p.toLocaleString('en-US', { maximumFractionDigits: 2 })

  if (p >= 1) return p.toFixed(4)

  if (p >= 0.01) return p.toFixed(5)

  return p.toFixed(8)

}



export default function AlphaHistoryTable({ items, loading, updatedAt }) {

  const updatedAgeSec = useMemo(() => {

    if (!updatedAt) return null

    return Math.max(0, Math.floor((Date.now() - updatedAt) / 1000))

  }, [updatedAt, items])



  return (

    <section className="panel overflow-hidden border border-[#27272A]">

      <div className="flex items-center justify-between px-4 py-3 border-b border-[#27272A]">

        <div className="flex items-center gap-3">

          <h2 className="font-sans font-semibold text-text-primary flex items-center gap-2">

            <span className="text-amber-400">◆</span>

            Alpha History

            <span className="text-text-muted text-sm font-normal font-mono tabular-nums">

              ({items.length} kayıt)

            </span>

          </h2>

          <span className="text-[10px] text-text-muted">

            Son 24s · Wave onaylı TV sinyal havuzu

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

              <th className="text-left px-3 py-3 font-semibold">İlk Tetiklenme</th>

              <th className="text-center px-3 py-3 font-semibold">Periyot</th>

              <th className="text-center px-3 py-3 font-semibold">Başarı Oranı</th>

              <th className="text-center px-3 py-3 font-semibold">WAVE</th>

              <th className="text-center px-3 py-3 font-semibold">Tetiklenme</th>

              <th className="text-left px-3 py-3 font-semibold">Sinyal Periyotları</th>

              <th className="text-right px-3 py-3 font-semibold">Call Fiyatı</th>

            </tr>

          </thead>

          <tbody>

            {loading && (

              <tr>

                <td colSpan={9} className="px-4 py-10 text-center text-text-muted">

                  Alpha geçmişi yükleniyor…

                </td>

              </tr>

            )}

            {!loading && items.length === 0 && (

              <tr>

                <td colSpan={9} className="px-4 py-12 text-center text-text-muted">

                  Son 24 saatte wave onaylı alpha kaydı yok.

                </td>

              </tr>

            )}

            {items.map((row, idx) => {

              const callPrice = row.call_price ?? row.signal_price

              const backtestRate = Number.isFinite(row.backtest_win_rate)

                ? row.backtest_win_rate

                : 0

              const waveOk = !!row.wave_framework_approved



              return (

                <tr

                  key={`${row.symbol}-${row.first_triggered_at_ms ?? row.first_sealed_at_ms}`}

                  className={`border-t border-[#27272A] hover:bg-[#27272A]/40 transition-colors ${

                    waveOk

                      ? 'bg-[#022C22]/50 border-l-[4px] border-l-[#4ADE80]'

                      : 'bg-[#18181B]'

                  }`}

                >

                  <td className="px-3 py-2.5 font-mono tabular-nums text-xs text-text-muted">

                    {idx + 1}

                  </td>

                  <td className="px-3 py-2.5 font-mono tabular-nums font-semibold text-text-primary">

                    <div className="flex items-center gap-2">

                      {row.symbol}

                      {waveOk && (

                        <span className="inline-flex px-1.5 py-0.5 rounded text-[9px] font-mono font-bold text-[#4ADE80] bg-[#022C22] border border-[#4ADE80]/30">

                          WAVE

                        </span>

                      )}

                    </div>

                  </td>

                  <td className="px-3 py-2.5 font-mono tabular-nums text-xs text-text-secondary">

                    {formatLocalTime(row.first_triggered_at_ms ?? row.first_sealed_at_ms)}

                  </td>

                  <td className="px-3 py-2.5 text-center">

                    {row.trigger_period ? (

                      <span className="px-1.5 py-0.5 rounded text-[10px] font-mono tabular-nums bg-[#042F2E]/60 text-[#2DD4BF] border border-[#27272A]">

                        {row.trigger_period}

                      </span>

                    ) : (

                      <span className="text-text-muted text-xs">—</span>

                    )}

                  </td>

                  <td className="px-3 py-2.5 text-center">

                    {backtestRate > 0 ? (

                      <span className="inline-flex items-center justify-center min-w-[52px] px-2 py-0.5 rounded text-[10px] font-mono tabular-nums font-bold text-[#4ADE80] bg-[#022C22]/70 border border-[#4ADE80]/25">

                        %{backtestRate.toFixed(1)}

                      </span>

                    ) : (

                      <span className="text-text-muted text-xs font-mono">—</span>

                    )}

                  </td>

                  <td className="px-3 py-2.5 text-center">

                    {waveOk ? (

                      <span className="text-[#4ADE80] text-xs font-mono font-bold">✓</span>

                    ) : (

                      <span className="text-text-muted text-xs">—</span>

                    )}

                  </td>

                  <td className="px-3 py-2.5 text-center">

                    <span className="inline-flex items-center justify-center min-w-[28px] h-6 px-2 rounded text-xs font-mono tabular-nums font-bold bg-[#022C22] text-[#4ADE80] border border-[#4ADE80]/25">

                      {row.trigger_count ?? row.seal_count ?? 1}×

                    </span>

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

                  <td className="px-3 py-2.5 text-right font-mono tabular-nums text-text-primary">

                    {formatPrice(callPrice)}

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

