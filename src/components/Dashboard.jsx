import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import SignalTable from './SignalTable.jsx'
import SmartRadarTable from './SmartRadarTable.jsx'
import AlphaHistoryTable from './AlphaHistoryTable.jsx'
import WeeklyPerformanceTable from './WeeklyPerformanceTable.jsx'
import ControlPanel from './ControlPanel.jsx'
import FilterHud from './FilterHud.jsx'
import {
  applyCommonFilters,
  sortConfluenceList,
  applySmartRadarList,
} from '../utils/filters.js'
import { playCrossoverPing, playCriticalAlert } from '../utils/audioAlerts.js'

const BACKEND_URL =
  import.meta.env.VITE_BACKEND_URL || 'http://localhost:8000'

const FETCH_TIMEOUT_MS = 90_000
const FETCH_MAX_RETRIES = 3

/** HF cold-start: Space uyanana kadar birkaç deneme + uzun timeout. */
async function backendFetch(path, attempt = 1) {
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), FETCH_TIMEOUT_MS)
  try {
    const res = await fetch(`${BACKEND_URL}${path}`, { signal: ctrl.signal })
    if (!res.ok && res.status >= 500 && attempt < FETCH_MAX_RETRIES) {
      await new Promise((r) => setTimeout(r, 2500 * attempt))
      return backendFetch(path, attempt + 1)
    }
    return res
  } catch (err) {
    if (attempt < FETCH_MAX_RETRIES) {
      await new Promise((r) => setTimeout(r, 2500 * attempt))
      return backendFetch(path, attempt + 1)
    }
    if (err instanceof Error && err.name === 'AbortError') {
      throw new Error(
        `Backend yanıt vermedi (${FETCH_TIMEOUT_MS / 1000}s). HF Space uyanıyor olabilir — birkaç saniye sonra tekrar deneyin.`,
      )
    }
    throw err
  } finally {
    clearTimeout(timer)
  }
}

const DEFAULT_PERIODS = ['5m', '15m', '30m', '1h', '2h', '4h', '8h', '1d', '1w']

const TABS = [
  { id: 'confluence', label: 'Confluence' },
  { id: 'smart-radar', label: 'Smart Radar', vip: true },
  { id: 'alpha-history', label: 'Alpha History', vip: true },
  { id: 'weekly-performance', label: 'Weekly Performance', vip: true },
]

const LIVE_TABS = new Set(['confluence', 'smart-radar'])

const POLL_INTERVAL_MS = 5000
const CRITICAL_SCORE = 7

function StatusDot({ status }) {
  const map = {
    ok: 'bg-[#4ADE80]',
    warn: 'bg-amber-400',
    error: 'bg-[#7F1D1D]',
    idle: 'bg-text-muted',
  }
  return (
    <span className="relative inline-flex h-2.5 w-2.5">
      <span
        className={`absolute inline-flex h-full w-full rounded-full ${map[status]} opacity-75 animate-pulseDot`}
      />
      <span className={`relative inline-flex rounded-full h-2.5 w-2.5 ${map[status]}`} />
    </span>
  )
}

export default function Dashboard({ authUser, onLogout }) {
  const [activeTab, setActiveTab] = useState('confluence')
  const [mcapGroups, setMcapGroups] = useState([])
  const [minVolume24h, setMinVolume24h] = useState(0)
  const [directionTab, setDirectionTab] = useState('all')
  const [onlySignals, setOnlySignals] = useState(true)
  const [summaries, setSummaries] = useState([])
  const [periods, setPeriods] = useState(DEFAULT_PERIODS)
  const [groups, setGroups] = useState({ large: [], mid: [], small: [] })
  const [health, setHealth] = useState(null)
  const [soundOn, setSoundOn] = useState(true)
  const [lastError, setLastError] = useState(null)
  const [loading, setLoading] = useState(true)
  const [updatedAt, setUpdatedAt] = useState(null)
  const [alphaHistory, setAlphaHistory] = useState([])
  const [weeklyPerformance, setWeeklyPerformance] = useState([])
  const [alphaUpdatedAt, setAlphaUpdatedAt] = useState(null)
  const [weeklyUpdatedAt, setWeeklyUpdatedAt] = useState(null)

  const seenSignalKeysRef = useRef(new Set())
  const seenCriticalRef = useRef(new Set())
  const firstLoadRef = useRef(true)

  const [nowMs, setNowMs] = useState(() => Date.now())
  useEffect(() => {
    const id = setInterval(() => setNowMs(Date.now()), 1000)
    return () => clearInterval(id)
  }, [])
  const utcClock = useMemo(() => {
    return new Date(nowMs).toISOString().slice(11, 19)
  }, [nowMs])

  const filterOpts = useMemo(
    () => ({
      onlySignals,
      directionTab,
      mcapGroups,
      minVolume24h,
      groups,
    }),
    [onlySignals, directionTab, mcapGroups, minVolume24h, groups],
  )

  const confluenceList = useMemo(
    () => sortConfluenceList(applyCommonFilters(summaries, filterOpts)),
    [summaries, filterOpts],
  )

  const smartRadarList = useMemo(
    () => applySmartRadarList(summaries, filterOpts),
    [summaries, filterOpts],
  )

  const displayList = useMemo(() => {
    if (activeTab === 'smart-radar') return smartRadarList
    if (activeTab === 'alpha-history') return alphaHistory
    if (activeTab === 'weekly-performance') return weeklyPerformance
    return confluenceList
  }, [activeTab, smartRadarList, alphaHistory, weeklyPerformance, confluenceList])

  const fetchAll = useCallback(async () => {
    try {
      const [sumRes, grpRes, hlRes, alphaRes, weeklyRes] = await Promise.all([
        backendFetch('/signals?min_score=0&limit=1000'),
        backendFetch('/groups'),
        backendFetch('/health'),
        backendFetch('/alpha-history'),
        backendFetch('/weekly-performance'),
      ])
      if (!sumRes.ok) throw new Error(`/signals HTTP ${sumRes.status}`)
      if (!grpRes.ok) throw new Error(`/groups HTTP ${grpRes.status}`)
      if (!hlRes.ok) throw new Error(`/health HTTP ${hlRes.status}`)
      if (!alphaRes.ok) throw new Error(`/alpha-history HTTP ${alphaRes.status}`)
      if (!weeklyRes.ok) throw new Error(`/weekly-performance HTTP ${weeklyRes.status}`)

      const sumJson = await sumRes.json()
      const grpJson = await grpRes.json()
      const hlJson = await hlRes.json()
      const alphaJson = await alphaRes.json()
      const weeklyJson = await weeklyRes.json()

      const items = Array.isArray(sumJson.items) ? sumJson.items : []
      const apiPeriots = Array.isArray(sumJson.periots) ? sumJson.periots : DEFAULT_PERIODS

      setSummaries(items)
      setPeriods(apiPeriots)
      setUpdatedAt(sumJson.updated_at_ms ?? null)
      setAlphaHistory(Array.isArray(alphaJson.items) ? alphaJson.items : [])
      setWeeklyPerformance(Array.isArray(weeklyJson.items) ? weeklyJson.items : [])
      setAlphaUpdatedAt(alphaJson.updated_at_ms ?? null)
      setWeeklyUpdatedAt(weeklyJson.updated_at_ms ?? null)

      const newKeys = new Set()
      let newlyAdded = 0
      let newCritical = 0

      for (const s of items) {
        const score = s.confluence_score ?? 0
        if (score >= CRITICAL_SCORE && !seenCriticalRef.current.has(s.symbol)) {
          seenCriticalRef.current.add(s.symbol)
          if (!firstLoadRef.current) newCritical += 1
        }

        for (const [p, pdata] of Object.entries(s.periods || {})) {
          if (pdata?.signal) {
            const key = `${s.symbol}|${p}|${pdata.timestamp}|${pdata.signal}`
            newKeys.add(key)
            if (!seenSignalKeysRef.current.has(key)) newlyAdded += 1
          }
        }
      }

      if (!firstLoadRef.current && soundOn) {
        if (newCritical > 0) playCriticalAlert()
        else if (newlyAdded > 0) playCrossoverPing()
      }

      seenSignalKeysRef.current = newKeys
      firstLoadRef.current = false

      setGroups({
        large: grpJson?.large?.symbols ?? [],
        mid: grpJson?.mid?.symbols ?? [],
        small: grpJson?.small?.symbols ?? [],
      })
      setHealth(hlJson)
      setLastError(null)
    } catch (err) {
      console.error(err)
      setLastError(err.message || String(err))
    } finally {
      setLoading(false)
    }
  }, [soundOn])

  useEffect(() => {
    fetchAll()
    const id = setInterval(fetchAll, POLL_INTERVAL_MS)
    return () => clearInterval(id)
  }, [fetchAll])

  const totalSignalCount = useMemo(
    () => summaries.reduce((n, s) => n + ((s.confluence_score ?? 0) >= 1 ? 1 : 0), 0),
    [summaries],
  )

  const liveSymbols = useMemo(() => {
    if (!LIVE_TABS.has(activeTab)) return []
    return displayList.slice(0, 200).map((s) => s.symbol)
  }, [displayList, activeTab])

  const stats = useMemo(() => {
    if (activeTab === 'alpha-history') {
      const triggers = alphaHistory.reduce(
        (n, r) => n + (r.trigger_count ?? 1),
        0,
      )
      return {
        total: alphaHistory.length,
        buys: triggers,
        sells: 0,
        topScore: 0,
        withSignal: alphaHistory.length,
        elite: alphaHistory.length,
        bestPnl: 0,
      }
    }
    if (activeTab === 'weekly-performance') {
      const bestPnl = weeklyPerformance.reduce(
        (m, r) => Math.max(m, Number(r.max_pnl_pct ?? 0)),
        0,
      )
      return {
        total: weeklyPerformance.length,
        buys: weeklyPerformance.filter((r) => (r.max_pnl_pct ?? 0) > 0).length,
        sells: 0,
        topScore: 0,
        withSignal: weeklyPerformance.length,
        elite: weeklyPerformance.length,
        bestPnl,
      }
    }

    const buys = displayList.filter((s) => s.direction === 'AL').length
    const sells = displayList.filter((s) => s.direction === 'SAT').length
    const topScore = displayList[0]?.confluence_score ?? 0
    const withSignal = displayList.filter(
      (s) => (s.confluence_score ?? 0) >= 1,
    ).length
    const elite =
      activeTab === 'smart-radar'
        ? displayList.length
        : displayList.filter((s) => (s.analytics_pass_count ?? 0) >= 3).length
    return { total: displayList.length, buys, sells, topScore, withSignal, elite, bestPnl: 0 }
  }, [displayList, activeTab, alphaHistory, weeklyPerformance])

  const wsConnected = !!health?.ws_connected
  const restPollActive = !!health?.rest_poll_active
  const dataMode = health?.data_mode
  const restDataReady =
    (health?.summaries_count ?? 0) > 0 && !!health?.backfill_complete
  const wsStatus = wsConnected || restPollActive ? 'ok' : restDataReady ? 'warn' : 'warn'
  const wsLabel = wsConnected
    ? 'Canlı'
    : restPollActive || dataMode === 'rest_poll'
      ? 'REST↻'
      : restDataReady
        ? 'REST'
        : 'Bekle'
  const wsTitle = wsConnected
    ? 'Backend Binance WebSocket bağlı — canlı mum güncellemesi aktif'
    : restPollActive
      ? 'HF REST modu: mumlar periyodik REST ile tazeleniyor (WS kapalı, normal)'
      : restDataReady
        ? 'Backfill hazır — REST poll döngüsü başlamak üzere'
        : 'Backend verisi yükleniyor'
  const tracked = health?.symbols_tracked ?? 0
  const apiStatus = lastError ? 'error' : loading ? 'warn' : 'ok'

  const capLabel =
    mcapGroups.length === 0
      ? 'Tümü'
      : mcapGroups.map((g) => g.charAt(0).toUpperCase() + g.slice(1)).join('+')

  const dirLabel =
    directionTab === 'all' ? 'Tümü' : directionTab === 'AL' ? 'LONG' : 'SHORT'

  return (
    <div className="max-w-[1700px] mx-auto px-5 py-6 flex flex-col gap-5">
      {/* HEADER */}
      <header className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight flex items-center gap-3">
            <span className="inline-block h-9 w-9 rounded-xl bg-[#18181B] border border-[#27272A] grid place-items-center text-amber-400 font-black text-lg shadow-[0_0_12px_rgba(245,158,11,0.15)]">
              MTF
            </span>
            Multi-Timeframe Confluence Tarayıcısı
          </h1>
          <p className="text-text-secondary text-sm mt-1">
            {periods.length} periyot · doğrusal regresyon crossover + hacim
            radarı · canlı Binance verisi
          </p>
        </div>
        <div className="flex items-center gap-1.5 flex-nowrap overflow-x-auto">
          <div className="pill-static" title="Backend bağlantı durumu">
            <StatusDot status={apiStatus} />
            <span>Backend</span>
            <span className="text-text-primary font-bold">
              {lastError ? 'Hata' : 'Bağlı'}
            </span>
          </div>
          <div className="pill-static" title={wsTitle}>
            <StatusDot status={wsStatus} />
            <span>WS</span>
            <span className="text-text-primary font-bold">{wsLabel}</span>
          </div>
          {activeTab === 'confluence' && (
            <button
              onClick={() => setOnlySignals((v) => !v)}
              className={`pill ${onlySignals ? 'pill-active' : ''}`}
              title={
                onlySignals
                  ? 'Yalnızca crossover veren coinler. Tıkla → tüm evren.'
                  : 'Tüm evren. Tıkla → yalnızca sinyalliler.'
              }
            >
              <span className="text-[13px] leading-none">🎯</span>
              <span>{onlySignals ? 'Sinyaller' : 'Tümü'}</span>
              <span
                className={`inline-flex items-center justify-center min-w-[18px] h-[16px] px-1 rounded text-[10px] font-bold font-mono tabular-nums leading-none ${
                  onlySignals
                    ? 'bg-[#022C22] text-[#4ADE80]'
                    : 'bg-[#27272A] text-text-muted'
                }`}
              >
                {totalSignalCount}
              </span>
            </button>
          )}
          <button
            onClick={() => setSoundOn((v) => !v)}
            className={`pill ${soundOn ? 'pill-active' : ''}`}
            title="Sesli uyarıları aç/kapat (crossover + kritik skor ≥7)"
            aria-label={soundOn ? 'Sesi kapat' : 'Sesi aç'}
          >
            <span className="text-[13px] leading-none">
              {soundOn ? '🔔' : '🔕'}
            </span>
            <span className="hidden sm:inline">{soundOn ? 'Ses' : 'Sessiz'}</span>
          </button>
          {onLogout && (
            <button
              type="button"
              onClick={onLogout}
              className="pill"
              title={authUser ? `${authUser} — çıkış yap` : 'Çıkış yap'}
            >
              <span className="text-[13px] leading-none">⎋</span>
              <span className="hidden sm:inline">Çıkış</span>
            </button>
          )}
        </div>
      </header>

      {/* HUD — filtre açıklamaları */}
      {LIVE_TABS.has(activeTab) && <FilterHud />}

      {/* KONTROL PANELİ — canlı tarama sekmeleri */}
      {LIVE_TABS.has(activeTab) && (
        <ControlPanel
          minVolume24h={minVolume24h}
          onMinVolumeChange={setMinVolume24h}
          mcapGroups={mcapGroups}
          onMcapGroupsChange={setMcapGroups}
          directionTab={directionTab}
          onDirectionChange={setDirectionTab}
          groups={groups}
        />
      )}

      {/* STATS */}
      <section className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="stat-card">
          <span className="stat-label">İzlenen Sembol</span>
          <span className="stat-value">{tracked.toLocaleString('tr-TR')}</span>
          <span className="text-xs text-text-muted">large + mid + small</span>
        </div>
        <div className="stat-card">
          <span className="stat-label">
            {activeTab === 'weekly-performance'
              ? 'En İyi PnL'
              : activeTab === 'alpha-history'
                ? 'Elit Kayıt'
                : activeTab === 'smart-radar'
                  ? 'Elit Radar'
                  : 'Sinyalli'}
          </span>
          <span className="stat-value text-[#4ADE80]">
            {activeTab === 'weekly-performance'
              ? `+${stats.bestPnl.toFixed(2)}%`
              : activeTab === 'alpha-history'
                ? stats.elite
                : activeTab === 'smart-radar'
                  ? stats.elite
                  : stats.withSignal}
          </span>
          <span className="text-xs text-text-muted">
            {activeTab === 'weekly-performance'
              ? 'son 7 gün zirve kâr'
              : activeTab === 'alpha-history'
                ? 'son 24s hafıza'
                : activeTab === 'smart-radar'
                  ? '≥3/5 analitik onay'
                  : `≥1 crossover · ${onlySignals ? 'filtreli' : 'tüm evren'}`}
          </span>
        </div>
        <div className="stat-card">
          <span className="stat-label">
            {activeTab === 'alpha-history'
              ? 'Toplam Tetiklenme'
              : activeTab === 'weekly-performance'
                ? 'Kârlı Sinyal'
                : 'AL / SAT'}
          </span>
          <span className="stat-value">
            {activeTab === 'alpha-history' || activeTab === 'weekly-performance' ? (
              <span className="text-[#4ADE80]">{stats.buys}</span>
            ) : (
              <>
                <span className="text-[#4ADE80]">{stats.buys}</span>
                <span className="text-text-muted mx-1">/</span>
                <span className="text-[#71717A]">{stats.sells}</span>
              </>
            )}
          </span>
          <span className="text-xs text-text-muted">
            {activeTab === 'alpha-history'
              ? 'tüm sembol tetiklemeleri'
              : activeTab === 'weekly-performance'
                ? 'pozitif max PnL'
                : `${capLabel} · ${dirLabel}`}
          </span>
        </div>
        <div className="stat-card">
          <span className="stat-label flex items-center gap-1.5">
            <span className="text-base leading-none">🕐</span>
            Piyasa Saati
          </span>
          <span className="stat-value">{utcClock}</span>
          <span className="text-xs text-text-muted">
            Binance UTC · yerel saat değil
          </span>
        </div>
      </section>

      {/* TAB BAR */}
      <div className="flex items-center gap-1 border-b border-[#27272A] pb-0 overflow-x-auto">
        {TABS.map((t) => {
          const on = activeTab === t.id
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              className={`relative px-3 py-2.5 text-sm font-semibold transition-colors rounded-t-lg border border-b-0 -mb-px whitespace-nowrap shrink-0 ${
                on
                  ? 'bg-[#18181B] text-text-primary border-[#27272A] shadow-[0_-2px_12px_rgba(245,158,11,0.08)]'
                  : 'bg-transparent text-text-muted border-transparent hover:text-text-secondary'
              }`}
            >
              {t.vip && (
                <span className="text-amber-400 mr-1 text-[10px]">◆</span>
              )}
              {t.label}
            </button>
          )
        })}
        <span className="ml-auto text-[11px] text-text-muted font-mono tabular-nums pr-1 shrink-0">
          {displayList.length} kayıt
        </span>
      </div>

      {/* ERROR BANNER */}
      {lastError && (
        <div className="panel border-[#7F1D1D]/50 bg-[#7F1D1D]/10 text-[#A1A1AA] p-3 text-sm">
          <b>Bağlantı sorunu:</b> {lastError}
          <span className="text-text-secondary ml-2">
            Backend'in {BACKEND_URL} üzerinde çalıştığından emin olun.
          </span>
        </div>
      )}

      {/* TABLE */}
      {activeTab === 'confluence' && (
        <SignalTable
          summaries={confluenceList}
          periods={periods}
          liveSymbols={liveSymbols}
          loading={loading && confluenceList.length === 0}
          updatedAt={updatedAt}
        />
      )}
      {activeTab === 'smart-radar' && (
        <SmartRadarTable
          summaries={smartRadarList}
          liveSymbols={liveSymbols}
          loading={loading && smartRadarList.length === 0}
          updatedAt={updatedAt}
        />
      )}
      {activeTab === 'alpha-history' && (
        <AlphaHistoryTable
          items={alphaHistory}
          loading={loading && alphaHistory.length === 0}
          updatedAt={alphaUpdatedAt}
        />
      )}
      {activeTab === 'weekly-performance' && (
        <WeeklyPerformanceTable
          items={weeklyPerformance}
          loading={loading && weeklyPerformance.length === 0}
          updatedAt={weeklyUpdatedAt}
        />
      )}

      <footer className="text-center text-xs text-text-muted py-2">
        Veriler Binance Spot REST + WebSocket üzerinden alınır. Yatırım
        tavsiyesi değildir.
      </footer>
    </div>
  )
}
