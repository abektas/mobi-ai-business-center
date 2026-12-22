import { useMemo, useState } from 'react'
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Eye,
  ListTodo,
  RefreshCw,
  ShieldCheck,
  Users2,
  X,
} from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { LiveActivityFeed } from '@/components/LiveActivityFeed'
import { BUSINESS, PRIORITY_LABELS, STATUS_LABELS, type Approval, type Task } from '@/data/demoData'
import { useDemo } from '@/store/DemoStore'

type SectorId = 'open' | 'approvals' | 'pending' | 'done'

type SelectedRef =
  | { kind: 'approval'; id: string }
  | { kind: 'task'; id: string }
  | null

interface SectorConfig {
  id: SectorId
  label: string
  ringLabel: string
  color: string
  softBg: string
  activeBg: string
  border: string
  textClass: string
  startDeg: number
  endDeg: number
}

const SECTORS: SectorConfig[] = [
  {
    id: 'open',
    label: 'Açık Görevler',
    ringLabel: 'AÇIK',
    color: '#2563EB',
    softBg: '#EFF6FF',
    activeBg: '#DBEAFE',
    border: '#93C5FD',
    textClass: 'text-primary',
    startDeg: -74,
    endDeg: -40,
  },
  {
    id: 'approvals',
    label: 'Onay Bekleyenler',
    ringLabel: 'ONAYDA',
    color: '#D97706',
    softBg: '#FFFBEB',
    activeBg: '#FEF3C7',
    border: '#FCD34D',
    textClass: 'text-amber-700',
    startDeg: -36,
    endDeg: -2,
  },
  {
    id: 'pending',
    label: 'Beklemede',
    ringLabel: 'BEKLEMEDE',
    color: '#EA580C',
    softBg: '#FFF7ED',
    activeBg: '#FFEDD5',
    border: '#FDBA74',
    textClass: 'text-accent',
    startDeg: 2,
    endDeg: 36,
  },
  {
    id: 'done',
    label: 'Tamamlandı',
    ringLabel: 'TAMAMLANDI',
    color: '#16A34A',
    softBg: '#F0FDF4',
    activeBg: '#DCFCE7',
    border: '#86EFAC',
    textClass: 'text-emerald-700',
    startDeg: 40,
    endDeg: 74,
  },
]

function degToRad(deg: number): number {
  return (deg * Math.PI) / 180
}

function polar(cx: number, cy: number, r: number, deg: number): { x: number; y: number } {
  const rad = degToRad(deg)
  return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) }
}

function wedgePath(cx: number, cy: number, rIn: number, rOut: number, startDeg: number, endDeg: number): string {
  const p1 = polar(cx, cy, rOut, startDeg)
  const p2 = polar(cx, cy, rOut, endDeg)
  const p3 = polar(cx, cy, rIn, endDeg)
  const p4 = polar(cx, cy, rIn, startDeg)
  const largeArc = Math.abs(endDeg - startDeg) > 180 ? 1 : 0
  return [
    `M ${p1.x.toFixed(2)} ${p1.y.toFixed(2)}`,
    `A ${rOut} ${rOut} 0 ${largeArc} 1 ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`,
    `L ${p3.x.toFixed(2)} ${p3.y.toFixed(2)}`,
    `A ${rIn} ${rIn} 0 ${largeArc} 0 ${p4.x.toFixed(2)} ${p4.y.toFixed(2)}`,
    'Z',
  ].join(' ')
}

function fmt(iso: string | null): string {
  if (!iso) return '—'
  return iso.slice(0, 16).replace('T', ' ')
}

export function DashboardPage() {
  const { workers, tasks, approvals, approve, reject, reset } = useDemo()
  const [notice, setNotice] = useState('')
  const [activeSector, setActiveSector] = useState<SectorId>('done')
  const [selectedRef, setSelectedRef] = useState<SelectedRef>({ kind: 'task', id: 't-1' })

  const activeWorkersCount = useMemo(() => workers.filter((w) => w.status === 'active').length, [workers])
  const openTasks = useMemo(() => tasks.filter((t) => t.status === 'open'), [tasks])
  const pendingTasks = useMemo(() => tasks.filter((t) => t.status === 'pending'), [tasks])
  const doneTasks = useMemo(() => tasks.filter((t) => t.status === 'done'), [tasks])
  const pendingApprovals = useMemo(() => approvals.filter((a) => a.status === 'open'), [approvals])
  const highPriorityCount = useMemo(
    () => tasks.filter((t) => t.priority === 'critical' || t.priority === 'high').length,
    [tasks]
  )

  const sectorCounts: Record<SectorId, number> = {
    open: openTasks.length,
    approvals: pendingApprovals.length,
    pending: pendingTasks.length,
    done: doneTasks.length,
  }

  // Sol sütun: Kullanıcının aksiyon/inceleme beklediği öğeler
  const waitingItems = useMemo(() => {
    const appEntries = pendingApprovals.map((a) => ({
      kind: 'approval' as const,
      id: a.id,
      code: a.id.toUpperCase(),
      title: a.title,
      action: a.amount ? `Onay ver · ${a.amount.toLocaleString('tr-TR')} TL` : 'İnsan onayı gerekiyor',
      accent: '#D97706',
      icon: ShieldCheck,
    }))
    const critTasks = openTasks
      .filter((t) => t.priority === 'critical' || t.priority === 'high')
      .map((t) => ({
        kind: 'task' as const,
        id: t.id,
        code: t.id.toUpperCase(),
        title: t.title,
        action: `${t.ownerName} · sonucu incele`,
        accent: '#2563EB',
        icon: Eye,
      }))
    return [...appEntries, ...critTasks].slice(0, 5)
  }, [pendingApprovals, openTasks])

  // Orta-sağ liste: Seçili sektördeki gerçek kayıtlar
  const sectorItems = useMemo(() => {
    if (activeSector === 'approvals') {
      return pendingApprovals.map((a) => ({
        kind: 'approval' as const,
        id: a.id,
        code: a.id.toUpperCase(),
        title: a.title,
        meta: `${a.requestedBy} · ${a.amount ? `${a.amount.toLocaleString('tr-TR')} TL` : a.scope}`,
      }))
    }
    const source: Task[] =
      activeSector === 'open' ? openTasks : activeSector === 'pending' ? pendingTasks : doneTasks
    return source.map((t) => ({
      kind: 'task' as const,
      id: t.id,
      code: t.id.toUpperCase(),
      title: t.title,
      meta: `${t.ownerName} · ${PRIORITY_LABELS[t.priority]} öncelik`,
    }))
  }, [activeSector, pendingApprovals, openTasks, pendingTasks, doneTasks])

  const selectedApproval: Approval | null =
    selectedRef?.kind === 'approval'
      ? approvals.find((a) => a.id === selectedRef.id) ?? null
      : null
  const selectedTask: Task | null =
    selectedRef?.kind === 'task'
      ? tasks.find((t) => t.id === selectedRef.id) ?? null
      : null

  const activeSectorMeta = SECTORS.find((s) => s.id === activeSector) ?? SECTORS[0]

  const handleDecision = (id: string, kind: 'approve' | 'reject') => {
    const item = approvals.find((a) => a.id === id)
    if (kind === 'approve') approve(id)
    else reject(id)
    setNotice(
      `${item?.title ?? id} — ${kind === 'approve' ? 'onaylandı' : 'reddedildi'} (demo). Gerçek işlem yapılmadı.`
    )
  }

  const handleSectorClick = (sectorId: SectorId) => {
    setActiveSector(sectorId)
    if (sectorId === 'approvals') {
      setSelectedRef(pendingApprovals[0] ? { kind: 'approval', id: pendingApprovals[0].id } : null)
    } else {
      const list = sectorId === 'open' ? openTasks : sectorId === 'pending' ? pendingTasks : doneTasks
      setSelectedRef(list[0] ? { kind: 'task', id: list[0].id } : null)
    }
  }

  // Radyal kadran geometri
  const cx = 148
  const cy = 195
  const rInner = 98
  const rTickIn = 108
  const rTickOut = 115
  const rTickMajor = 120
  const rWedgeIn = 128
  const rWedgeOut = 194

  const ticks = useMemo(() => {
    return Array.from({ length: 60 }, (_, idx) => {
      const deg = idx * 6 - 90
      const isMajor = idx % 5 === 0
      const p1 = polar(cx, cy, rTickIn, deg)
      const p2 = polar(cx, cy, isMajor ? rTickMajor : rTickOut, deg)
      return { idx, x1: p1.x, y1: p1.y, x2: p2.x, y2: p2.y, isMajor }
    })
  }, [])

  const activeCenterCount = sectorCounts[activeSector]

  return (
    <div className="space-y-6">
      {/* Ana Komuta Sahnesi */}
      <section className="tasks-orbit-bg relative overflow-hidden rounded-2xl border border-border px-5 py-6 sm:px-7 sm:py-7 lg:px-8">
        {/* Üst Başlık ve Aksiyon Çiftleri */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-border/80">
          <div className="min-w-0">
            <div className="text-[11px] font-medium uppercase tracking-[0.18em] text-muted-foreground mb-1">
              Günlük işletme özeti
            </div>
            <h1 className="font-editorial text-[clamp(2rem,3.6vw,2.9rem)] leading-[1.04] tracking-[-0.02em] text-foreground truncate">
              {BUSINESS.name}
            </h1>
            <p className="text-xs sm:text-sm text-muted-foreground mt-1">
              {BUSINESS.sector} · {BUSINESS.city} · <span className="tabular-nums">{BUSINESS.employees}</span> çalışan
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => handleSectorClick('approvals')}
              className="h-9 px-4 rounded-full bg-primary text-white text-xs font-medium hover:bg-secondary transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            >
              Bekleyen onaylar ({pendingApprovals.length})
            </button>
            <button
              type="button"
              onClick={() => {
                reset()
                setNotice('Demo verisi sıfırlandı.')
              }}
              className="h-9 px-4 rounded-full border border-border bg-card text-foreground text-xs font-medium hover:border-primary/50 hover:text-primary transition-colors inline-flex items-center gap-1.5 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <RefreshCw size={13} />
              Demoyu sıfırla
            </button>
          </div>
        </div>

        {notice && (
          <div
            className="mt-4 rounded-lg border border-primary/30 bg-card/90 px-4 py-2 text-xs sm:text-sm text-foreground flex items-center justify-between gap-3"
            role="status"
          >
            <span>{notice}</span>
            <button
              type="button"
              onClick={() => setNotice('')}
              className="p-1 text-muted-foreground hover:text-foreground rounded"
              aria-label="Bildirimi kapat"
            >
              <X size={14} />
            </button>
          </div>
        )}

        {/* Referans Düzendeki 4 Bölgeli Komuta Görünümü */}
        <div className="mt-7 grid grid-cols-1 lg:grid-cols-2 min-[1360px]:grid-cols-[minmax(195px,225px)_minmax(285px,330px)_minmax(195px,1fr)_minmax(255px,295px)] gap-6 min-[1360px]:gap-4 items-center">
          {/* 1. Sol Sütun: Sizi Bekleyenler */}
          <div className="space-y-3 min-w-0 order-2 lg:order-2 min-[1360px]:order-1">
            <div className="flex items-center justify-between px-0.5">
              <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                Sizi Bekleyenler
              </span>
              <span className="text-[11px] font-medium text-muted-foreground tabular-nums">
                {waitingItems.length}
              </span>
            </div>

            {waitingItems.length === 0 ? (
              <div className="rounded-xl border border-dashed border-border bg-card/70 px-4 py-6 text-center text-xs text-muted-foreground">
                Bekleyen kritik iş veya onay yok.
              </div>
            ) : (
              <div className="space-y-2.5">
                {waitingItems.map((item) => {
                  const Icon = item.icon
                  const isSelected =
                    selectedRef?.kind === item.kind && selectedRef.id === item.id
                  return (
                    <button
                      key={`${item.kind}-${item.id}`}
                      type="button"
                      onClick={() => {
                        setSelectedRef({ kind: item.kind, id: item.id })
                        if (item.kind === 'approval') setActiveSector('approvals')
                        else setActiveSector('open')
                      }}
                      className={`w-full text-left flex items-start gap-3 rounded-xl border bg-card/95 px-3.5 py-3 transition-[border-color,box-shadow,transform] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                        isSelected
                          ? 'border-primary shadow-[0_12px_28px_-14px_rgba(37,99,235,0.35)] -translate-y-0.5'
                          : 'border-border hover:border-primary/45'
                      }`}
                    >
                      <span
                        className="h-7 w-7 rounded-full shrink-0 flex items-center justify-center mt-0.5"
                        style={{
                          backgroundColor: `${item.accent}14`,
                          color: item.accent,
                        }}
                      >
                        <Icon size={14} />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="text-[10.5px] font-semibold tracking-[0.08em] text-muted-foreground tabular-nums">
                          {item.code}
                        </div>
                        <div className="text-[12.5px] font-semibold text-foreground leading-snug line-clamp-2 mt-0.5">
                          {item.title}
                        </div>
                        <div className="text-[11px] text-muted-foreground truncate mt-0.5">
                          {item.action}
                        </div>
                      </div>
                    </button>
                  )
                })}
              </div>
            )}
          </div>

          {/* 2. Orta Sol: Radyal Kadran + 4 Eğimli Sektör Dilimi */}
          <div className="relative flex flex-col items-center justify-center order-1 lg:order-1 min-[1360px]:order-2">
            {/* Sol ve sağ bağlayıcı kesikli çizgi ipuçları (yalnızca geniş masaüstünde) */}
            <div
              className="hidden min-[1360px]:block pointer-events-none absolute -left-4 top-1/2 -translate-y-1/2 w-5 border-t border-dashed border-primary/50"
              aria-hidden="true"
            />
            <div
              className="hidden min-[1360px]:block pointer-events-none absolute -right-3 top-1/2 -translate-y-1/2 w-4 border-t border-dashed"
              style={{ borderColor: activeSectorMeta.color }}
              aria-hidden="true"
            />

            <svg
              viewBox="0 0 368 394"
              className="w-full max-w-[368px] h-auto select-none"
              role="group"
              aria-label="İşletme görev ve onay dağılım kadranı"
            >
              <defs>
                <radialGradient id="dashDialGlow" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor={activeSectorMeta.color} stopOpacity="0.14" />
                  <stop offset="68%" stopColor="#2563EB" stopOpacity="0.05" />
                  <stop offset="100%" stopColor="#2563EB" stopOpacity="0" />
                </radialGradient>
              </defs>

              {/* Arka yumuşak ışık */}
              <circle cx={cx} cy={cy} r={126} fill="url(#dashDialGlow)" />

              {/* Dış teknik çizgi ve tik işaretleri */}
              <circle
                cx={cx}
                cy={cy}
                r={124}
                fill="none"
                stroke="rgba(30, 41, 59, 0.12)"
                strokeWidth="1"
              />
              {ticks.map((t) => (
                <line
                  key={t.idx}
                  x1={t.x1}
                  y1={t.y1}
                  x2={t.x2}
                  y2={t.y2}
                  stroke={t.isMajor ? 'rgba(30, 41, 59, 0.34)' : 'rgba(30, 41, 59, 0.16)'}
                  strokeWidth={t.isMajor ? 1.5 : 1}
                  strokeLinecap="round"
                />
              ))}

              {/* Ana iç daire */}
              <circle
                cx={cx}
                cy={cy}
                r={rInner}
                fill="#FFFFFF"
                fillOpacity="0.92"
                stroke={activeSectorMeta.color}
                strokeOpacity="0.45"
                strokeWidth="1.75"
                className="transition-[stroke] duration-300"
              />
              <circle
                cx={cx}
                cy={cy}
                r={rInner - 8}
                fill="none"
                stroke="rgba(30, 41, 59, 0.08)"
                strokeWidth="1"
                strokeDasharray="2 5"
              />

              {/* Merkez Büyük Sayı ve Etiket */}
              <text
                x={cx}
                y={cy - 18}
                textAnchor="middle"
                dominantBaseline="central"
                fill="#1E293B"
                className="font-editorial tabular-nums"
                style={{ fontVariantNumeric: 'lining-nums tabular-nums' }}
                fontSize="52"
                fontWeight="500"
              >
                {activeCenterCount}
              </text>
              <text
                x={cx}
                y={cy + 28}
                textAnchor="middle"
                dominantBaseline="central"
                fill={activeSectorMeta.color}
                fontSize="10.5"
                fontWeight="700"
                letterSpacing="0.18em"
              >
                {activeSectorMeta.ringLabel}
              </text>
              <text
                x={cx}
                y={cy + 47}
                textAnchor="middle"
                dominantBaseline="central"
                fill="#64748B"
                fontSize="10"
                fontWeight="500"
              >
                {tasks.length} toplam görev
              </text>

              {/* 4 Sağ Sektör Dilimi (Tıklanabilir) */}
              {SECTORS.map((sec) => {
                const isActive = activeSector === sec.id
                const midDeg = (sec.startDeg + sec.endDeg) / 2
                const numPos = polar(cx, cy, rWedgeIn + 18, midDeg)
                const lblPos = polar(cx, cy, rWedgeOut - 18, midDeg)
                const path = wedgePath(cx, cy, rWedgeIn, rWedgeOut, sec.startDeg, sec.endDeg)
                const rot = midDeg + 90
                const safeRot = midDeg > 0 ? rot - 180 : rot

                return (
                  <g
                    key={sec.id}
                    role="button"
                    tabIndex={0}
                    aria-label={`${sec.label}: ${sectorCounts[sec.id]}`}
                    aria-pressed={isActive}
                    onClick={() => handleSectorClick(sec.id)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault()
                        handleSectorClick(sec.id)
                      }
                    }}
                    className="cursor-pointer focus:outline-none"
                  >
                    <path
                      d={path}
                      fill={isActive ? sec.activeBg : sec.softBg}
                      stroke={isActive ? sec.color : sec.border}
                      strokeWidth={isActive ? 2 : 1.15}
                      className="transition-[fill,stroke,stroke-width] duration-200 hover:opacity-95"
                    />
                    <text
                      x={numPos.x}
                      y={numPos.y}
                      textAnchor="middle"
                      dominantBaseline="central"
                      fill={isActive ? sec.color : '#334155'}
                      fontSize="14"
                      fontWeight="700"
                      className="tabular-nums pointer-events-none"
                    >
                      {sectorCounts[sec.id]}
                    </text>
                    <text
                      x={lblPos.x}
                      y={lblPos.y}
                      textAnchor="middle"
                      dominantBaseline="central"
                      fill={isActive ? sec.color : '#475569'}
                      fontSize="8.5"
                      fontWeight="700"
                      letterSpacing="0.14em"
                      transform={`rotate(${safeRot.toFixed(1)} ${lblPos.x.toFixed(1)} ${lblPos.y.toFixed(1)})`}
                      className="pointer-events-none"
                    >
                      {sec.ringLabel}
                    </text>
                  </g>
                )
              })}
            </svg>
          </div>

          {/* 3. Orta Sağ Sütun: Seçili Sektör Kayıt Listesi */}
          <div className="space-y-3 min-w-0 order-3">
            <div className="flex items-center justify-between px-0.5">
              <span
                className="text-[11px] font-semibold uppercase tracking-[0.16em]"
                style={{ color: activeSectorMeta.color }}
              >
                {activeSectorMeta.ringLabel} · {sectorItems.length}
              </span>
              <span className="text-[11px] text-muted-foreground">Seç ve incele</span>
            </div>

            {sectorItems.length === 0 ? (
              <div className="rounded-xl border border-dashed border-border bg-card/70 px-4 py-6 text-center text-xs text-muted-foreground">
                Bu durumda kayıt yok.
              </div>
            ) : (
              <div className="space-y-2.5">
                {sectorItems.map((item) => {
                  const isSelected =
                    selectedRef?.kind === item.kind && selectedRef?.id === item.id
                  return (
                    <button
                      key={`${item.kind}-${item.id}`}
                      type="button"
                      onClick={() => setSelectedRef({ kind: item.kind, id: item.id })}
                      className={`w-full text-left flex items-start gap-3 rounded-xl border px-3.5 py-3 transition-[border-color,background-color,box-shadow] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                        isSelected
                          ? 'shadow-[0_14px_30px_-14px_rgba(30,41,59,0.22)]'
                          : 'bg-card/95 border-border hover:border-primary/40'
                      }`}
                      style={
                        isSelected
                          ? {
                              backgroundColor: activeSectorMeta.softBg,
                              borderColor: activeSectorMeta.color,
                              borderWidth: 1.5,
                            }
                          : undefined
                      }
                    >
                      <span
                        className="h-6 w-6 rounded-full shrink-0 flex items-center justify-center mt-0.5"
                        style={{
                          backgroundColor: `${activeSectorMeta.color}18`,
                          color: activeSectorMeta.color,
                        }}
                      >
                        <CheckCircle2 size={13} />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="text-[10.5px] font-semibold tracking-[0.08em] text-muted-foreground tabular-nums">
                          {item.code}
                        </div>
                        <div className="text-[12.5px] font-semibold text-foreground leading-snug line-clamp-2 mt-0.5">
                          {item.title}
                        </div>
                        <div className="text-[11px] text-muted-foreground truncate mt-0.5">
                          {item.meta}
                        </div>
                      </div>
                    </button>
                  )
                })}
              </div>
            )}
          </div>

          {/* 4. En Sağ Sütun: Yüzen Detay / Karar ve Özet Kartı */}
          <aside className="rounded-2xl border border-border bg-card p-5 shadow-[0_20px_48px_-22px_rgba(30,41,59,0.2)] flex flex-col gap-4 min-w-0 order-4">
            {selectedApproval ? (
              <>
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-[10.5px] font-semibold uppercase tracking-[0.14em] text-amber-700 tabular-nums">
                      {selectedApproval.id.toUpperCase()} · {STATUS_LABELS[selectedApproval.status]}
                    </div>
                    <h2 className="font-editorial text-[26px] leading-[1.12] text-foreground mt-1">
                      {selectedApproval.title}
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedRef(null)}
                    className="p-1.5 rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground shrink-0"
                    aria-label="Özete dön"
                  >
                    <X size={15} />
                  </button>
                </div>

                <div className="h-[2.5px] w-full rounded-full bg-amber-100 overflow-hidden">
                  <div
                    className="h-full bg-amber-500 rounded-full"
                    style={{ width: selectedApproval.status === 'open' ? '55%' : '100%' }}
                  />
                </div>

                <div className="text-xs text-muted-foreground tabular-nums">
                  Yetki kapsamı: <span className="font-medium text-foreground">{selectedApproval.scope}</span>
                </div>

                <div className="rounded-xl border border-border bg-muted/45 p-3.5 text-xs space-y-1.5">
                  <div className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                    Talep Eden ve Tutar
                  </div>
                  <div className="font-semibold text-foreground">{selectedApproval.requestedBy}</div>
                  <div className="text-muted-foreground tabular-nums">
                    {selectedApproval.requestedByRole}
                    {selectedApproval.amount
                      ? ` · ${selectedApproval.amount.toLocaleString('tr-TR')} TL`
                      : ''}
                  </div>
                </div>

                {selectedApproval.status === 'open' ? (
                  <div className="flex gap-2 pt-1">
                    <Button
                      size="sm"
                      className="flex-1 bg-primary hover:bg-secondary text-white"
                      onClick={() => handleDecision(selectedApproval.id, 'approve')}
                    >
                      Onayla
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      className="flex-1 text-destructive hover:text-destructive"
                      onClick={() => handleDecision(selectedApproval.id, 'reject')}
                    >
                      Reddet
                    </Button>
                  </div>
                ) : (
                  <div className="rounded-xl bg-muted/50 px-3.5 py-2.5 text-xs text-muted-foreground tabular-nums">
                    Karar: <span className="font-medium text-foreground">{STATUS_LABELS[selectedApproval.status]}</span>
                    {selectedApproval.decidedAt ? ` · ${fmt(selectedApproval.decidedAt)}` : ''}
                  </div>
                )}
              </>
            ) : selectedTask ? (
              <>
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div
                      className="text-[10.5px] font-semibold uppercase tracking-[0.14em] tabular-nums"
                      style={{ color: activeSectorMeta.color }}
                    >
                      {selectedTask.id.toUpperCase()} · {STATUS_LABELS[selectedTask.status]}
                    </div>
                    <h2 className="font-editorial text-[26px] leading-[1.12] text-foreground mt-1">
                      {selectedTask.title}
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedRef(null)}
                    className="p-1.5 rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground shrink-0"
                    aria-label="Özete dön"
                  >
                    <X size={15} />
                  </button>
                </div>

                <p className="text-xs text-muted-foreground leading-relaxed">
                  {selectedTask.description}
                </p>

                <div className="h-[2.5px] w-full rounded-full bg-muted overflow-hidden">
                  <div
                    className="h-full rounded-full transition-[width] duration-300"
                    style={{
                      width:
                        selectedTask.status === 'done'
                          ? '100%'
                          : selectedTask.status === 'open'
                            ? '60%'
                            : '30%',
                      backgroundColor:
                        selectedTask.status === 'done'
                          ? '#16A34A'
                          : selectedTask.status === 'open'
                            ? '#2563EB'
                            : '#EA580C',
                    }}
                  />
                </div>

                <div className="text-[11px] text-muted-foreground tabular-nums">
                  Başlangıç: {fmt(selectedTask.startedAt)}
                  {selectedTask.completedAt ? ` · Bitiş: ${fmt(selectedTask.completedAt)}` : ''}
                </div>

                <div className="rounded-xl border border-border bg-muted/45 p-3.5 text-xs space-y-1">
                  <div className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                    Sorumlu ve Öncelik
                  </div>
                  <div className="font-semibold text-foreground">{selectedTask.ownerName}</div>
                  <div className="text-muted-foreground">
                    {PRIORITY_LABELS[selectedTask.priority]} öncelik
                  </div>
                </div>

                <div className="rounded-xl border border-border bg-background p-3.5 text-xs space-y-1.5">
                  <div className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                    Sonuç
                  </div>
                  <p className="text-foreground leading-relaxed">
                    {selectedTask.result ?? 'Henüz sonuçlanmadı; görev takibi devam ediyor.'}
                  </p>
                </div>
              </>
            ) : (
              <>
                <div>
                  <div className="text-[10.5px] font-semibold uppercase tracking-[0.14em] text-primary">
                    Yönetici AI Özeti
                  </div>
                  <h2 className="font-editorial text-[26px] leading-[1.12] text-foreground mt-1">
                    Bugünün durumu
                  </h2>
                </div>
                <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                  Bugün <strong className="text-foreground tabular-nums">{doneTasks.length} görev</strong>{' '}
                  tamamlandı,{' '}
                  <strong className="text-foreground tabular-nums">{openTasks.length} görev</strong>{' '}
                  açık,{' '}
                  <strong className="text-foreground tabular-nums">{pendingApprovals.length} işlem</strong>{' '}
                  insan onayı bekliyor. En kritik konu: geciken tahsilatlar. Üretim emri #4821
                  planlandı ve montaja indirildi.
                </p>
                <div className="h-[2.5px] w-full rounded-full bg-blue-100 overflow-hidden">
                  <div
                    className="h-full bg-primary rounded-full"
                    style={{
                      width: `${tasks.length ? Math.round((doneTasks.length / tasks.length) * 100) : 0}%`,
                    }}
                  />
                </div>
                <p className="text-[11px] text-muted-foreground">
                  Ayrıntı görmek veya karar vermek için sol listeden bir kart ya da kadrandan bir
                  dilim seçin.
                </p>
              </>
            )}
          </aside>
        </div>
      </section>

      {/* Alt Kompakt KPI Şeridi (Tek Seviye, Temiz Ayırıcılar) */}
      <section className="rounded-xl border border-border bg-card grid grid-cols-2 lg:grid-cols-4 overflow-hidden">
        <div className="px-5 py-4 flex items-start justify-between gap-3 border-b border-r lg:border-b-0 border-border">
          <div>
            <div className="text-xs text-muted-foreground">AI çalışanı</div>
            <div className="text-2xl font-bold text-foreground tabular-nums mt-0.5">
              {workers.length}
            </div>
            <div className="text-[11px] text-muted-foreground mt-0.5">tanımlı</div>
          </div>
          <Users2 className="h-4 w-4 text-muted-foreground mt-1 shrink-0" />
        </div>

        <div className="px-5 py-4 flex items-start justify-between gap-3 border-b lg:border-b-0 lg:border-r border-border">
          <div>
            <div className="text-xs text-muted-foreground">Aktif</div>
            <div className="text-2xl font-bold text-foreground tabular-nums mt-0.5">
              {activeWorkersCount}
            </div>
            <div className="text-[11px] text-emerald-700 mt-0.5">çalışıyor</div>
          </div>
          <CheckCircle2 className="h-4 w-4 text-emerald-600 mt-1 shrink-0" />
        </div>

        <div className="px-5 py-4 flex items-start justify-between gap-3 border-r border-border">
          <div>
            <div className="text-xs text-muted-foreground">Açık görev</div>
            <div className="text-2xl font-bold text-foreground tabular-nums mt-0.5">
              {openTasks.length}
            </div>
            <div className="text-[11px] text-muted-foreground mt-0.5 tabular-nums">
              {highPriorityCount} yüksek öncelikli
            </div>
          </div>
          <Clock className="h-4 w-4 text-primary mt-1 shrink-0" />
        </div>

        <div className="px-5 py-4 flex items-start justify-between gap-3">
          <div>
            <div className="text-xs text-muted-foreground">Bekleyen onay</div>
            <div className="text-2xl font-bold text-foreground tabular-nums mt-0.5">
              {pendingApprovals.length}
            </div>
            <div className="text-[11px] text-amber-700 mt-0.5">
              {pendingApprovals.length ? 'karar bekliyor' : 'temiz'}
            </div>
          </div>
          <AlertTriangle className="h-4 w-4 text-amber-600 mt-1 shrink-0" />
        </div>
      </section>

      {/* Gerçek Zamanlı İşlem ve Olay Akışı */}
      <LiveActivityFeed
        onSelectTarget={(ref) => {
          setSelectedRef(ref)
          if (ref.kind === 'approval') {
            setActiveSector('approvals')
          } else {
            const targetTask = tasks.find((t) => t.id === ref.id)
            if (targetTask) {
              setActiveSector(
                targetTask.status === 'open'
                  ? 'open'
                  : targetTask.status === 'pending'
                    ? 'pending'
                    : 'done'
              )
            }
          }
          window.scrollTo({ top: 0, behavior: 'smooth' })
        }}
      />

      <p className="text-[11px] text-muted-foreground px-1 flex items-center gap-1.5">
        <ListTodo size={12} className="shrink-0" />
        Bu ekrandaki veriler kurgusal demo kayıtlarıdır; gerçek işletme performansı veya işlem içermez.
      </p>
    </div>
  )
}
