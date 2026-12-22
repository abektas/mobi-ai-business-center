import { useMemo, useState } from 'react'
import {
  AlertTriangle,
  Banknote,
  CheckCircle2,
  Clock,
  FileText,
  Package,
  Timer,
  TrendingUp,
  Users2,
} from 'lucide-react'
import { Badge } from '@/components/ui/Badge'
import { PRIORITY_LABELS, REPORT_DATA, STATUS_LABELS } from '@/data/demoData'
import { useDemo } from '@/store/DemoStore'

type PeriodKey = 'week' | 'month' | 'quarter'

const PERIOD_OPTIONS: { id: PeriodKey; label: string; factor: number; note: string }[] = [
  { id: 'week', label: 'Bu hafta', factor: 0.35, note: 'Son 7 gün' },
  { id: 'month', label: 'Bu ay', factor: 1, note: 'Son 30 gün' },
  { id: 'quarter', label: 'Bu çeyrek', factor: 2.7, note: 'Son 90 gün' },
]

const STATUS_META = {
  done: { label: STATUS_LABELS.done, color: '#16A34A', soft: '#F0FDF4' },
  open: { label: STATUS_LABELS.open, color: '#2563EB', soft: '#EFF6FF' },
  pending: { label: STATUS_LABELS.pending, color: '#EA580C', soft: '#FFF7ED' },
} as const

function scale(base: number, factor: number): number {
  return Math.max(0, Math.round(base * factor))
}

function polar(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180
  return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) }
}

function donutArcPath(
  cx: number,
  cy: number,
  rOuter: number,
  rInner: number,
  startDeg: number,
  endDeg: number,
): string {
  const safeEnd = endDeg - startDeg >= 360 ? startDeg + 359.99 : endDeg
  const p1 = polar(cx, cy, rOuter, startDeg)
  const p2 = polar(cx, cy, rOuter, safeEnd)
  const p3 = polar(cx, cy, rInner, safeEnd)
  const p4 = polar(cx, cy, rInner, startDeg)
  const large = safeEnd - startDeg > 180 ? 1 : 0
  return [
    `M ${p1.x.toFixed(2)} ${p1.y.toFixed(2)}`,
    `A ${rOuter} ${rOuter} 0 ${large} 1 ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`,
    `L ${p3.x.toFixed(2)} ${p3.y.toFixed(2)}`,
    `A ${rInner} ${rInner} 0 ${large} 0 ${p4.x.toFixed(2)} ${p4.y.toFixed(2)}`,
    'Z',
  ].join(' ')
}

export function ReportsPage() {
  const { workers, tasks, approvals } = useDemo()
  const [period, setPeriod] = useState<PeriodKey>('month')
  const [department, setDepartment] = useState<string>('all')
  const [hoveredStatus, setHoveredStatus] = useState<'done' | 'open' | 'pending' | null>(null)
  const [hoveredWorker, setHoveredWorker] = useState<string | null>(null)
  const [hoveredQuote, setHoveredQuote] = useState<string | null>(null)

  const periodMeta = PERIOD_OPTIONS.find((p) => p.id === period) ?? PERIOD_OPTIONS[1]

  const filteredTasks = useMemo(() => {
    if (department === 'all') return tasks
    return tasks.filter((t) => t.ownerId === department)
  }, [tasks, department])

  const filteredWorkers = useMemo(() => {
    if (department === 'all') return workers
    return workers.filter((w) => w.id === department)
  }, [workers, department])

  const done = filteredTasks.filter((t) => t.status === 'done').length
  const open = filteredTasks.filter((t) => t.status === 'open').length
  const pending = filteredTasks.filter((t) => t.status === 'pending').length
  const total = filteredTasks.length
  const completionRate = total ? Math.round((done / total) * 100) : 0
  const openApprovals = approvals.filter((a) => a.status === 'open').length
  const activeWorkers = filteredWorkers.filter((w) => w.status === 'active').length

  const donutSegments = useMemo(() => {
    const raw: { key: 'done' | 'open' | 'pending'; value: number }[] = [
      { key: 'done', value: done },
      { key: 'open', value: open },
      { key: 'pending', value: pending },
    ]
    const sum = Math.max(total, 1)
    let cursor = 0
    return raw.map((seg) => {
      const span = (seg.value / sum) * 360
      const start = cursor
      const end = cursor + span
      cursor = end
      return {
        ...seg,
        ...STATUS_META[seg.key],
        pct: total ? Math.round((seg.value / total) * 100) : 0,
        start,
        end,
      }
    })
  }, [done, open, pending, total])

  const activeDonut = hoveredStatus
    ? donutSegments.find((s) => s.key === hoveredStatus) ?? null
    : null

  const workloadRows = useMemo(() => {
    const base =
      department === 'all'
        ? workers
        : workers.filter((w) => w.id === department)
    return base
      .map((w) => {
        const wTasks = tasks.filter((t) => t.ownerId === w.id)
        const liveOpen = wTasks.filter((t) => t.status === 'open').length
        const livePending = wTasks.filter((t) => t.status === 'pending').length
        const liveDone = Math.max(w.completed, wTasks.filter((t) => t.status === 'done').length)
        const scaledDone = scale(liveDone, periodMeta.factor)
        const scaledOpen = Math.max(liveOpen, Math.round(liveOpen * Math.min(periodMeta.factor, 1.4)))
        return {
          id: w.id,
          name: w.name.replace(' Sorumlusu', ''),
          fullName: w.name,
          done: scaledDone,
          open: scaledOpen,
          pending: livePending,
          total: scaledDone + scaledOpen + livePending,
        }
      })
      .sort((a, b) => b.total - a.total)
  }, [workers, tasks, department, periodMeta.factor])

  const maxWorkload = Math.max(...workloadRows.map((r) => r.total), 1)

  const quoteBars = useMemo(() => {
    const f = periodMeta.factor
    const sent = Math.max(1, scale(REPORT_DATA.quotes.sent, f))
    const accepted = scale(REPORT_DATA.quotes.accepted, f)
    const qPending = Math.max(1, scale(REPORT_DATA.quotes.pending, Math.min(f, 1.6)))
    const rejected = scale(REPORT_DATA.quotes.rejected, f)
    return [
      { key: 'sent', label: 'Gönderilen', value: sent, color: '#2563EB' },
      { key: 'accepted', label: 'Kabul edilen', value: accepted, color: '#16A34A' },
      { key: 'pending', label: 'Bekleyen', value: qPending, color: '#D97706' },
      { key: 'rejected', label: 'Reddedilen', value: rejected, color: '#DC2626' },
    ]
  }, [periodMeta.factor])

  const maxQuote = Math.max(...quoteBars.map((q) => q.value), 1)
  const quoteAcceptRate = Math.round((quoteBars[1].value / Math.max(quoteBars[0].value, 1)) * 100)

  const scaledCollections = useMemo(() => {
    const f = periodMeta.factor
    return {
      overdueCount: Math.max(1, scale(REPORT_DATA.collections.overdueCount, Math.min(f, 1.7))),
      overdueAmount: scale(REPORT_DATA.collections.overdueAmount, f),
      upcomingCount: Math.max(1, scale(REPORT_DATA.collections.upcomingCount, f)),
    }
  }, [periodMeta.factor])

  const scaledTimeSaved = useMemo(
    () => ({
      hours: scale(REPORT_DATA.timeSaved.hoursThisMonth, periodMeta.factor),
      tasks: scale(REPORT_DATA.timeSaved.tasksAutomated, periodMeta.factor),
    }),
    [periodMeta.factor],
  )

  const scaledRequests = useMemo(
    () => ({
      open: Math.max(1, scale(REPORT_DATA.customerRequests.open, Math.min(periodMeta.factor, 1.6))),
      answered: scale(REPORT_DATA.customerRequests.answered, periodMeta.factor),
      avgHours: period === 'week' ? '3,8' : period === 'month' ? REPORT_DATA.customerRequests.avgHours : '4,9',
    }),
    [period, periodMeta.factor],
  )

  const priorityRows = useMemo(() => {
    const order: ('critical' | 'high' | 'medium' | 'low')[] = ['critical', 'high', 'medium', 'low']
    const colors: Record<(typeof order)[number], string> = {
      critical: '#DC2626',
      high: '#EA580C',
      medium: '#2563EB',
      low: '#64748B',
    }
    return order.map((key) => ({
      key,
      label: PRIORITY_LABELS[key],
      color: colors[key],
      count: filteredTasks.filter((t) => t.priority === key).length,
      openCount: filteredTasks.filter((t) => t.priority === key && t.status !== 'done').length,
    }))
  }, [filteredTasks])

  const maxPriority = Math.max(...priorityRows.map((p) => p.count), 1)

  return (
    <div className="space-y-6">
      {/* Üst Başlık ve Filtre Bandı */}
      <section className="tasks-orbit-bg rounded-2xl border border-border px-5 py-6 sm:px-7 sm:py-7">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5">
          <div className="space-y-1.5 max-w-2xl">
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-primary">
              Performans ve Analitik
            </p>
            <h1 className="font-editorial text-[clamp(2.1rem,3.6vw,3rem)] font-medium leading-[1.04] tracking-[-0.02em] text-slate-900">
              Raporlar
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              Görev akışı, ekip iş yükü ve satış göstergelerini dönem ve sorumlu bazında
              interaktif grafiklerle inceleyin. <span className="text-slate-500">({periodMeta.note})</span>
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 shrink-0">
            <div
              className="inline-flex p-1 rounded-xl border border-slate-200 bg-white/95"
              role="group"
              aria-label="Dönem seçimi"
            >
              {PERIOD_OPTIONS.map((opt) => {
                const active = period === opt.id
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setPeriod(opt.id)}
                    aria-pressed={active}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all whitespace-nowrap ${
                      active
                        ? 'bg-primary text-white shadow-sm'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                    }`}
                  >
                    {opt.label}
                  </button>
                )
              })}
            </div>

            <select
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              aria-label="Çalışan veya departman filtresi"
              className="h-[38px] rounded-xl border border-slate-200 bg-white/95 px-3 text-xs font-medium text-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <option value="all">Tüm AI çalışanlar</option>
              {workers.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.name}
                </option>
              ))}
            </select>
          </div>
        </div>
      </section>

      {/* Kompakt 4 Hücreli KPI Şeridi */}
      <section className="rounded-xl border border-border bg-card grid grid-cols-2 lg:grid-cols-4 overflow-hidden">
        <div className="px-5 py-4 flex items-start justify-between gap-3 border-b border-r lg:border-b-0 border-border">
          <div>
            <div className="text-xs text-muted-foreground">Tamamlama oranı</div>
            <div className="text-2xl font-bold text-foreground tabular-nums mt-0.5">
              %{completionRate}
            </div>
            <div className="text-[11px] text-emerald-700 mt-0.5 tabular-nums">
              {done}/{total} görev tamamlandı
            </div>
          </div>
          <TrendingUp className="h-4 w-4 text-emerald-600 mt-1 shrink-0" />
        </div>

        <div className="px-5 py-4 flex items-start justify-between gap-3 border-b lg:border-b-0 lg:border-r border-border">
          <div>
            <div className="text-xs text-muted-foreground">Açık / bekleyen görev</div>
            <div className="text-2xl font-bold text-foreground tabular-nums mt-0.5">
              {open + pending}
            </div>
            <div className="text-[11px] text-muted-foreground mt-0.5 tabular-nums">
              {open} açık · {pending} beklemede
            </div>
          </div>
          <Clock className="h-4 w-4 text-primary mt-1 shrink-0" />
        </div>

        <div className="px-5 py-4 flex items-start justify-between gap-3 border-r border-border">
          <div>
            <div className="text-xs text-muted-foreground">Bekleyen onay</div>
            <div className="text-2xl font-bold text-foreground tabular-nums mt-0.5">
              {openApprovals}
            </div>
            <div className="text-[11px] text-amber-700 mt-0.5">
              {openApprovals ? 'karar bekliyor' : 'tümü işlendi'}
            </div>
          </div>
          <AlertTriangle className="h-4 w-4 text-amber-600 mt-1 shrink-0" />
        </div>

        <div className="px-5 py-4 flex items-start justify-between gap-3">
          <div>
            <div className="text-xs text-muted-foreground">Aktif çalışan</div>
            <div className="text-2xl font-bold text-foreground tabular-nums mt-0.5">
              {activeWorkers}/{filteredWorkers.length}
            </div>
            <div className="text-[11px] text-muted-foreground mt-0.5">
              {department === 'all' ? 'ekip genelinde' : 'seçili sorumlu'}
            </div>
          </div>
          <Users2 className="h-4 w-4 text-muted-foreground mt-1 shrink-0" />
        </div>
      </section>

      {/* İnteraktif Grafikler (2x2 Grid) */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {/* 1. Görev Durumu Donut Grafiği */}
        <section className="rounded-2xl border border-border bg-card p-6 flex flex-col gap-5">
          <div>
            <h2 className="text-base font-semibold text-foreground">Görev Durum Dağılımı</h2>
            <p className="text-xs text-muted-foreground mt-0.5">
              Dilimlerin üzerine gelerek oran ve kayıt sayısını inceleyin
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-6 flex-1">
            <div className="relative shrink-0">
              <svg viewBox="0 0 200 200" className="w-44 h-44 select-none" role="img" aria-label="Görev durum dağılımı grafiği">
                {total === 0 ? (
                  <circle cx="100" cy="100" r="76" fill="none" stroke="#E2E8F0" strokeWidth="26" />
                ) : (
                  donutSegments.map((seg) => {
                    if (seg.value === 0) return null
                    const isActive = hoveredStatus === seg.key
                    return (
                      <path
                        key={seg.key}
                        d={donutArcPath(100, 100, isActive ? 92 : 86, 56, seg.start, seg.end)}
                        fill={seg.color}
                        opacity={hoveredStatus && !isActive ? 0.35 : 1}
                        className="cursor-pointer transition-all duration-200"
                        onMouseEnter={() => setHoveredStatus(seg.key)}
                        onMouseLeave={() => setHoveredStatus(null)}
                      />
                    )
                  })
                )}
                <text
                  x="100"
                  y="94"
                  textAnchor="middle"
                  dominantBaseline="central"
                  fill="#0F172A"
                  fontSize="30"
                  fontWeight="700"
                  className="tabular-nums"
                >
                  {activeDonut ? activeDonut.value : total}
                </text>
                <text
                  x="100"
                  y="118"
                  textAnchor="middle"
                  dominantBaseline="central"
                  fill={activeDonut ? activeDonut.color : '#64748B'}
                  fontSize="11"
                  fontWeight="600"
                >
                  {activeDonut ? `${activeDonut.label} (%${activeDonut.pct})` : 'Toplam görev'}
                </text>
              </svg>
            </div>

            <div className="flex-1 w-full space-y-2.5">
              {donutSegments.map((seg) => {
                const isActive = hoveredStatus === seg.key
                return (
                  <button
                    key={seg.key}
                    type="button"
                    onMouseEnter={() => setHoveredStatus(seg.key)}
                    onMouseLeave={() => setHoveredStatus(null)}
                    onFocus={() => setHoveredStatus(seg.key)}
                    onBlur={() => setHoveredStatus(null)}
                    className={`w-full flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl border text-left transition-all ${
                      isActive
                        ? 'border-slate-300 bg-slate-50 shadow-sm'
                        : 'border-border bg-white hover:bg-slate-50/70'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 text-xs font-medium text-foreground">
                      <span
                        className="h-2.5 w-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: seg.color }}
                      />
                      {seg.label}
                    </span>
                    <span className="text-xs font-semibold text-foreground tabular-nums">
                      {seg.value} <span className="text-muted-foreground font-normal">(%{seg.pct})</span>
                    </span>
                  </button>
                )
              })}
            </div>
          </div>
        </section>

        {/* 2. Çalışan İş Yükü (Yığılmış Çubuk Grafik) */}
        <section className="rounded-2xl border border-border bg-card p-6 flex flex-col gap-4">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-foreground">Çalışan İş Yükü</h2>
              <p className="text-xs text-muted-foreground mt-0.5">
                {periodMeta.label} için tamamlanan, açık ve bekleyen dağılımı
              </p>
            </div>
            <div className="flex items-center gap-3 text-[11px] text-muted-foreground shrink-0">
              <span className="inline-flex items-center gap-1">
                <span className="h-2 w-2 rounded-sm bg-primary" /> Bitti
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2 w-2 rounded-sm bg-amber-500" /> Açık
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2 w-2 rounded-sm bg-orange-600" /> Bekliyor
              </span>
            </div>
          </div>

          <div className="space-y-3 flex-1">
            {workloadRows.slice(0, 7).map((row) => {
              const isHovered = hoveredWorker === row.id
              const denom = Math.max(maxWorkload, 1)
              return (
                <div
                  key={row.id}
                  onMouseEnter={() => setHoveredWorker(row.id)}
                  onMouseLeave={() => setHoveredWorker(null)}
                  className={`rounded-lg px-2 py-1.5 -mx-2 transition-colors ${
                    isHovered ? 'bg-slate-50' : ''
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-xs mb-1.5">
                    <span className="font-medium text-foreground truncate">{row.name}</span>
                    <span className="text-muted-foreground tabular-nums whitespace-nowrap">
                      <strong className="text-foreground">{row.done}</strong> bitti · {row.open} açık
                      {row.pending > 0 ? ` · ${row.pending} bek.` : ''}
                    </span>
                  </div>
                  <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden flex">
                    <div
                      className="h-full bg-primary transition-all duration-300"
                      style={{ width: `${(row.done / denom) * 100}%` }}
                    />
                    <div
                      className="h-full bg-amber-500 transition-all duration-300"
                      style={{ width: `${(row.open / denom) * 100}%` }}
                    />
                    <div
                      className="h-full bg-orange-600 transition-all duration-300"
                      style={{ width: `${(row.pending / denom) * 100}%` }}
                    />
                  </div>
                </div>
              )
            })}
          </div>
        </section>

        {/* 3. Satış ve Teklif Sütun Grafiği */}
        <section className="rounded-2xl border border-border bg-card p-6 flex flex-col gap-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-foreground">Satış ve Teklif Akışı</h2>
              <p className="text-xs text-muted-foreground mt-0.5">
                {periodMeta.label} teklif yaşam döngüsü (kurgusal veri)
              </p>
            </div>
            <Badge variant="success">%{quoteAcceptRate} kabul</Badge>
          </div>

          <div className="grid grid-cols-4 gap-3 sm:gap-5 items-end h-44 pt-4 px-1">
            {quoteBars.map((bar) => {
              const heightPct = Math.max(10, Math.round((bar.value / maxQuote) * 100))
              const active = hoveredQuote === bar.key
              return (
                <button
                  key={bar.key}
                  type="button"
                  onMouseEnter={() => setHoveredQuote(bar.key)}
                  onMouseLeave={() => setHoveredQuote(null)}
                  className="flex flex-col items-center justify-end h-full gap-2 group focus-visible:outline-none"
                >
                  <span
                    className={`text-sm font-bold tabular-nums transition-transform ${
                      active ? 'scale-110' : ''
                    }`}
                    style={{ color: bar.color }}
                  >
                    {bar.value}
                  </span>
                  <div className="w-full max-w-[64px] h-28 bg-slate-100 rounded-t-xl flex items-end overflow-hidden">
                    <div
                      className="w-full rounded-t-xl transition-all duration-300"
                      style={{
                        height: `${heightPct}%`,
                        backgroundColor: bar.color,
                        opacity: hoveredQuote && !active ? 0.45 : 1,
                      }}
                    />
                  </div>
                  <span className="text-[11px] font-medium text-muted-foreground group-hover:text-foreground text-center leading-tight">
                    {bar.label}
                  </span>
                </button>
              )
            })}
          </div>
        </section>

        {/* 4. Öncelik Dağılımı */}
        <section className="rounded-2xl border border-border bg-card p-6 flex flex-col gap-5">
          <div>
            <h2 className="text-base font-semibold text-foreground">Görev Öncelik Dağılımı</h2>
            <p className="text-xs text-muted-foreground mt-0.5">
              Seçili kapsamdaki görevlerin aciliyet kırılımı
            </p>
          </div>

          <div className="space-y-4 flex-1 flex flex-col justify-center">
            {priorityRows.map((p) => (
              <div key={p.key} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-foreground flex items-center gap-2">
                    <span
                      className="h-2.5 w-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: p.color }}
                    />
                    {p.label}
                  </span>
                  <span className="tabular-nums text-muted-foreground">
                    <strong className="text-foreground">{p.count}</strong> toplam
                    {p.openCount > 0 ? ` · ${p.openCount} açık` : ''}
                  </span>
                </div>
                <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{
                      width: `${p.count ? Math.max(8, (p.count / maxPriority) * 100) : 0}%`,
                      backgroundColor: p.color,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Alt Operasyon Özeti Şeridi */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-border bg-card p-5 space-y-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-destructive">
            <Banknote size={15} /> Tahsilat Takibi
          </div>
          <div>
            <div className="text-2xl font-bold text-foreground tabular-nums">
              {scaledCollections.overdueAmount.toLocaleString('tr-TR')} TL
            </div>
            <p className="text-xs text-muted-foreground mt-0.5">
              {scaledCollections.overdueCount} geciken · {scaledCollections.upcomingCount} yaklaşan fatura
            </p>
          </div>
        </div>

        <div className="rounded-2xl border border-border bg-card p-5 space-y-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-foreground">
            <Package size={15} className="text-primary" /> Üretim ve Stok
          </div>
          <div className="space-y-1.5">
            <div className="text-xs text-muted-foreground">
              <strong className="text-foreground tabular-nums">{REPORT_DATA.production.activeOrders}</strong> aktif emir ·{' '}
              <strong className="text-amber-700 tabular-nums">{REPORT_DATA.production.delayed}</strong> geciken
            </div>
            {REPORT_DATA.production.lowStock.map((s) => (
              <div key={s.item} className="flex items-center justify-between gap-2 text-xs">
                <span className="truncate text-foreground">{s.item}</span>
                <Badge variant={s.critical ? 'destructive' : 'warning'}>{s.level}</Badge>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-border bg-card p-5 space-y-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-foreground">
            <CheckCircle2 size={15} className="text-emerald-600" /> Müşteri Talepleri
          </div>
          <div className="grid grid-cols-3 gap-2 text-center pt-1">
            <div>
              <div className="text-lg font-bold text-foreground tabular-nums">{scaledRequests.open}</div>
              <div className="text-[10.5px] text-muted-foreground">Açık</div>
            </div>
            <div>
              <div className="text-lg font-bold text-foreground tabular-nums">{scaledRequests.answered}</div>
              <div className="text-[10.5px] text-muted-foreground">Yanıtlı</div>
            </div>
            <div>
              <div className="text-lg font-bold text-foreground tabular-nums">{scaledRequests.avgHours} sa</div>
              <div className="text-[10.5px] text-muted-foreground">Ort. süre</div>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-border bg-card p-5 space-y-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-foreground">
            <Timer size={15} className="text-primary" /> Zaman Tasarrufu
          </div>
          <div className="space-y-1">
            <div className="text-2xl font-bold text-foreground tabular-nums">
              {scaledTimeSaved.hours} saat
            </div>
            <p className="text-xs text-muted-foreground flex items-center gap-1.5">
              <FileText size={12} /> {scaledTimeSaved.tasks} otomatikleşen görev
            </p>
          </div>
        </div>
      </div>

      <p className="text-[11px] text-muted-foreground px-1">
        Not: Görev ve onay rakamları canlı demo verinizden hesaplanır; satış, tahsilat ve tasarruf değerleri seçili döneme göre ölçeklenen örnek göstergelerdir.
      </p>
    </div>
  )
}
