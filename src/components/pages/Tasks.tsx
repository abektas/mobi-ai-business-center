import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  AlertTriangle,
  ArrowUpCircle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Layers,
  ListTodo,
  Search,
  ShieldCheck,
  Users2,
  X,
} from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/Table'
import { Button } from '@/components/ui/Button'
import { PRIORITY_LABELS, STATUS_LABELS } from '@/data/demoData'
import { useDemo } from '@/store/DemoStore'

type OrbitStationId =
  | 'all'
  | 'open'
  | 'done'
  | 'pending'
  | 'critical'
  | 'high'
  | 'approvals'
  | 'workers'

interface OrbitStation {
  id: OrbitStationId
  label: string
  actionLabel: string
  count: number
  ratio: number
  color: string
  track: string
  ringLabel: string
  icon: React.ElementType
  subtitle: string
}

const FILTER_TABS: { id: OrbitStationId; label: string }[] = [
  { id: 'all', label: 'Hepsi' },
  { id: 'open', label: STATUS_LABELS.open },
  { id: 'pending', label: STATUS_LABELS.pending },
  { id: 'done', label: STATUS_LABELS.done },
  { id: 'critical', label: 'Kritik' },
  { id: 'high', label: 'Yüksek' },
]

function fmt(iso: string | null): string {
  if (!iso) return '—'
  return iso.slice(0, 16).replace('T', ' ')
}

function normalizeAngle(deg: number): number {
  let a = deg % 360
  if (a > 180) a -= 360
  if (a < -180) a += 360
  return a
}

function StationGauge({
  value,
  ratio,
  color,
  track,
}: {
  value: number
  ratio: number
  color: string
  track: string
}) {
  const dim = 94
  const strokeWidth = 6.5
  const radius = (dim - strokeWidth) / 2
  const circumference = 2 * Math.PI * radius
  const clamped = Math.max(0.04, Math.min(1, ratio))
  const offset = circumference * (1 - clamped)

  return (
    <div className="relative flex items-center justify-center" style={{ width: dim, height: dim }}>
      <svg
        width={dim}
        height={dim}
        viewBox={`0 0 ${dim} ${dim}`}
        className="-rotate-90"
        aria-hidden="true"
      >
        <circle
          cx={dim / 2}
          cy={dim / 2}
          r={radius}
          fill="none"
          stroke={track}
          strokeWidth={strokeWidth}
        />
        <circle
          cx={dim / 2}
          cy={dim / 2}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          className="transition-[stroke-dashoffset,stroke] duration-300"
        />
      </svg>
      <span className="absolute font-editorial text-[36px] leading-none tabular-nums text-foreground">
        {value}
      </span>
    </div>
  )
}

export function TasksPage() {
  const { tasks, approvals, workers } = useDemo()
  const [activeIndex, setActiveIndex] = useState(0)
  const [query, setQuery] = useState('')
  const [openId, setOpenId] = useState<string | null>(null)

  const tableSectionRef = useRef<HTMLDivElement>(null)
  const orbitViewportRef = useRef<HTMLDivElement>(null)
  const [stageWidth, setStageWidth] = useState(980)

  // Gerçek 360° dönüş state'i (derece)
  const [displayRotation, setDisplayRotation] = useState(0)
  const currentRotRef = useRef(0)
  const targetRotRef = useRef(0)
  const draggingRef = useRef<{ active: boolean; startX: number; startRot: number; moved: boolean }>({
    active: false,
    startX: 0,
    startRot: 0,
    moved: false,
  })
  const rafRef = useRef<number | null>(null)

  const stations: OrbitStation[] = useMemo(() => {
    const total = tasks.length || 1
    const openCount = tasks.filter((t) => t.status === 'open').length
    const doneCount = tasks.filter((t) => t.status === 'done').length
    const pendingCount = tasks.filter((t) => t.status === 'pending').length
    const criticalCount = tasks.filter((t) => t.priority === 'critical').length
    const highCount = tasks.filter((t) => t.priority === 'high').length
    const pendingApprovals = approvals.filter((a) => a.status === 'open').length
    const activeWorkers = workers.filter((w) => w.status === 'active').length

    return [
      {
        id: 'all',
        label: 'Toplam Görev',
        actionLabel: 'Panoyu aç',
        count: tasks.length,
        ratio: doneCount / total,
        color: '#2563EB',
        track: '#DBEAFE',
        ringLabel: 'GÖREVLER',
        icon: Layers,
        subtitle: `${doneCount} görev tamamlandı, ${openCount} görev açık`,
      },
      {
        id: 'done',
        label: 'Tamamlandı',
        actionLabel: 'Sonuçları gör',
        count: doneCount,
        ratio: doneCount / total,
        color: '#16A34A',
        track: '#DCFCE7',
        ringLabel: 'TAMAMLANAN',
        icon: CheckCircle2,
        subtitle: 'Başarıyla sonuçlanan işler',
      },
      {
        id: 'high',
        label: 'Yüksek Öncelik',
        actionLabel: 'Listele',
        count: highCount,
        ratio: highCount / total,
        color: '#3B82F6',
        track: '#DBEAFE',
        ringLabel: 'ÖNCELİK',
        icon: ArrowUpCircle,
        subtitle: 'Yakın takip gerektiren işler',
      },
      {
        id: 'approvals',
        label: 'Bekleyen Onay',
        actionLabel: 'Detayı gör',
        count: pendingApprovals,
        ratio: approvals.length ? pendingApprovals / approvals.length : 0,
        color: '#4F46E5',
        track: '#E0E7FF',
        ringLabel: 'ONAYLAR',
        icon: ShieldCheck,
        subtitle: 'İnsan kararı bekleyen talepler',
      },
      {
        id: 'workers',
        label: 'Aktif Çalışan',
        actionLabel: 'Ekibi gör',
        count: activeWorkers,
        ratio: workers.length ? activeWorkers / workers.length : 0,
        color: '#0284C7',
        track: '#E0F2FE',
        ringLabel: 'EKİP',
        icon: Users2,
        subtitle: `${workers.length} kayıtlı AI çalışan arasından aktif`,
      },
      {
        id: 'critical',
        label: 'Kritik',
        actionLabel: 'Kritikleri gör',
        count: criticalCount,
        ratio: criticalCount / total,
        color: '#DC2626',
        track: '#FEE2E2',
        ringLabel: 'KRİTİK',
        icon: AlertTriangle,
        subtitle: 'Acil müdahale gerektiren görevler',
      },
      {
        id: 'pending',
        label: 'Beklemede',
        actionLabel: 'Listele',
        count: pendingCount,
        ratio: pendingCount / total,
        color: '#D97706',
        track: '#FEF3C7',
        ringLabel: 'BEKLEMEDE',
        icon: Clock,
        subtitle: 'Yanıt veya onay bekleyen görevler',
      },
      {
        id: 'open',
        label: 'Açık Görev',
        actionLabel: 'Açıkları gör',
        count: openCount,
        ratio: openCount / total,
        color: '#EA580C',
        track: '#FFEDD5',
        ringLabel: 'AÇIK',
        icon: ListTodo,
        subtitle: 'Şu anda yürütülen görevler',
      },
    ]
  }, [tasks, approvals, workers])

  const count = stations.length
  const stepDeg = 360 / count
  const activeStation = stations[activeIndex] ?? stations[0]

  // Yörünge genişliğini dinamik ölç
  useEffect(() => {
    const el = orbitViewportRef.current
    if (!el) return
    const update = () => {
      const w = el.getBoundingClientRect().width
      if (w > 120) setStageWidth(w)
    }
    update()
    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', update)
      return () => window.removeEventListener('resize', update)
    }
    const ro = new ResizeObserver(update)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  // Yumuşak dönüş animasyonu (en kısa açıdan)
  const startAnimation = useCallback(() => {
    if (rafRef.current !== null) return
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches

    const tick = () => {
      if (draggingRef.current.active) {
        rafRef.current = null
        return
      }
      const diff = targetRotRef.current - currentRotRef.current
      if (reduced || Math.abs(diff) < 0.08) {
        currentRotRef.current = targetRotRef.current
        setDisplayRotation(currentRotRef.current)
        rafRef.current = null
        return
      }
      currentRotRef.current += diff * 0.14
      setDisplayRotation(currentRotRef.current)
      rafRef.current = window.requestAnimationFrame(tick)
    }
    rafRef.current = window.requestAnimationFrame(tick)
  }, [])

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) window.cancelAnimationFrame(rafRef.current)
    }
  }, [])

  const rotateToIndex = useCallback(
    (index: number) => {
      const wrapped = ((index % count) + count) % count
      const desired = wrapped * stepDeg
      const delta = normalizeAngle(desired - currentRotRef.current)
      targetRotRef.current = currentRotRef.current + delta
      setActiveIndex(wrapped)
      startAnimation()
    },
    [count, stepDeg, startAnimation]
  )

  const rotateByStep = useCallback(
    (dir: 1 | -1) => {
      rotateToIndex(activeIndex + dir)
    },
    [activeIndex, rotateToIndex]
  )

  const selectById = useCallback(
    (id: OrbitStationId) => {
      const idx = stations.findIndex((s) => s.id === id)
      if (idx >= 0) rotateToIndex(idx)
    },
    [stations, rotateToIndex]
  )

  // Sürükle-bırak ile 360° döndürme
  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    // Düğme tıklamasını kesme — sadece sürükleme hareketinde yakala
    draggingRef.current = {
      active: true,
      startX: e.clientX,
      startRot: currentRotRef.current,
      moved: false,
    }
  }

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current.active) return
    const dx = e.clientX - draggingRef.current.startX
    if (Math.abs(dx) > 6) draggingRef.current.moved = true
    if (!draggingRef.current.moved) return
    const nextRot = draggingRef.current.startRot - dx * 0.36
    currentRotRef.current = nextRot
    targetRotRef.current = nextRot
    setDisplayRotation(nextRot)
  }

  const handlePointerUp = () => {
    if (!draggingRef.current.active) return
    const wasMoved = draggingRef.current.moved
    draggingRef.current.active = false
    if (!wasMoved) return
    const snapped = Math.round(currentRotRef.current / stepDeg)
    const wrapped = ((snapped % count) + count) % count
    targetRotRef.current = snapped * stepDeg
    setActiveIndex(wrapped)
    startAnimation()
  }

  // Filtrelenmiş görev listesi
  const filteredTasks = useMemo(() => {
    const q = query.trim().toLocaleLowerCase('tr-TR')
    return tasks.filter((t) => {
      if (activeStation.id === 'open' && t.status !== 'open') return false
      if (activeStation.id === 'done' && t.status !== 'done') return false
      if (activeStation.id === 'pending' && t.status !== 'pending') return false
      if (activeStation.id === 'critical' && t.priority !== 'critical') return false
      if (activeStation.id === 'high' && t.priority !== 'high') return false
      if (!q) return true
      return (
        t.title.toLocaleLowerCase('tr-TR').includes(q) ||
        t.ownerName.toLocaleLowerCase('tr-TR').includes(q) ||
        t.description.toLocaleLowerCase('tr-TR').includes(q)
      )
    })
  }, [tasks, activeStation.id, query])

  const openApprovals = useMemo(
    () => approvals.filter((a) => a.status === 'open'),
    [approvals]
  )
  const activeWorkers = useMemo(
    () => workers.filter((w) => w.status === 'active'),
    [workers]
  )

  const selectedTask = tasks.find((t) => t.id === openId) ?? null

  // Elips geometri (stageWidth'e göre tam orantılı)
  const stageHeight = stageWidth < 640 ? 410 : 470
  const cx = stageWidth / 2
  const cy = stageWidth < 640 ? 290 : 322
  const rx = Math.max(125, Math.min(stageWidth * 0.42, 430))
  const ry = stageWidth < 640 ? 74 : 98
  const outerRx = Math.min(stageWidth * 0.475, rx + 58)
  const outerRy = ry + (stageWidth < 640 ? 24 : 30)
  const innerRx = rx * 0.56
  const innerRy = ry * 0.52

  return (
    <div className="space-y-8">
      {/* Gerçek 360° Etkileşimli Yörünge Sahnesi */}
      <section className="tasks-orbit-bg relative overflow-hidden rounded-2xl border border-border px-4 pt-6 pb-6 sm:px-8 sm:pt-8 sm:pb-7 select-none">
        {/* Üst Başlık ve Yörünge Kontrolleri */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <div className="text-[11px] font-medium uppercase tracking-[0.18em] text-muted-foreground mb-1.5">
              Etkileşimli görev yörüngesi
            </div>
            <h1 className="font-editorial text-[clamp(2.15rem,4vw,3.25rem)] leading-[1.03] tracking-[-0.02em] text-foreground">
              Görev <span className="italic text-primary font-normal">Merkezi</span>
            </h1>
            <p className="text-sm text-muted-foreground mt-1">
              Sürükleyin, oklara basın veya herhangi bir karta tıklayarak halkayı döndürün.
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => rotateByStep(-1)}
              className="h-9 w-9 rounded-full border border-border bg-card flex items-center justify-center text-foreground hover:border-primary hover:text-primary transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              aria-label="Önceki kartı öne getir"
            >
              <ChevronLeft size={17} />
            </button>
            <button
              type="button"
              onClick={() => rotateByStep(1)}
              className="h-9 w-9 rounded-full border border-border bg-card flex items-center justify-center text-foreground hover:border-primary hover:text-primary transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              aria-label="Sonraki kartı öne getir"
            >
              <ChevronRight size={17} />
            </button>
          </div>
        </div>

        {/* 3D Perspektifli Dairesel Yörünge */}
        <div
          ref={orbitViewportRef}
          tabIndex={0}
          role="region"
          aria-label="Dönen görev yörüngesi"
          onKeyDown={(e) => {
            if (e.key === 'ArrowRight') {
              e.preventDefault()
              rotateByStep(1)
            } else if (e.key === 'ArrowLeft') {
              e.preventDefault()
              rotateByStep(-1)
            }
          }}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          onPointerLeave={handlePointerUp}
          className="relative w-full mt-2 cursor-grab active:cursor-grabbing focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40 rounded-xl overflow-hidden"
          style={{ height: stageHeight, touchAction: 'pan-y' }}
        >
          {/* Konsantrik Elips Zemin Halkaları + Aktif Işıklı Yay */}
          <svg
            width={stageWidth}
            height={stageHeight}
            viewBox={`0 0 ${stageWidth} ${stageHeight}`}
            className="pointer-events-none absolute inset-0"
            aria-hidden="true"
          >
            <defs>
              <radialGradient id="taskOrbitDiscGlow" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor={activeStation.color} stopOpacity="0.16" />
                <stop offset="55%" stopColor="#2563EB" stopOpacity="0.06" />
                <stop offset="100%" stopColor="#2563EB" stopOpacity="0" />
              </radialGradient>
              <linearGradient id="taskOrbitTrackGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="rgba(30, 41, 59, 0.06)" />
                <stop offset="55%" stopColor="rgba(37, 99, 235, 0.14)" />
                <stop offset="100%" stopColor="rgba(37, 99, 235, 0.28)" />
              </linearGradient>
              {/* Ön alt yörünge yayında etiket yolu */}
              <path
                id="orbitRingFrontArc"
                d={`M ${cx - outerRx * 0.94} ${cy + outerRy * 0.341} A ${outerRx} ${outerRy} 0 0 0 ${cx + outerRx * 0.94} ${cy + outerRy * 0.341}`}
                fill="none"
              />
            </defs>

            {/* İç zemin parlaması */}
            <ellipse cx={cx} cy={cy} rx={outerRx} ry={outerRy} fill="url(#taskOrbitDiscGlow)" />

            {/* Dış geniş platform halkası */}
            <ellipse
              cx={cx}
              cy={cy}
              rx={outerRx}
              ry={outerRy}
              fill="none"
              stroke="url(#taskOrbitTrackGrad)"
              strokeWidth={stageWidth < 640 ? 22 : 32}
            />
            <ellipse
              cx={cx}
              cy={cy}
              rx={outerRx + (stageWidth < 640 ? 11 : 16)}
              ry={outerRy + (stageWidth < 640 ? 8 : 11)}
              fill="none"
              stroke="rgba(30, 41, 59, 0.14)"
              strokeWidth="1"
            />
            <ellipse
              cx={cx}
              cy={cy}
              rx={rx}
              ry={ry}
              fill="none"
              stroke="rgba(37, 99, 235, 0.24)"
              strokeWidth="1.25"
            />

            {/* Orta kesikli teknik yörünge */}
            <ellipse
              cx={cx}
              cy={cy}
              rx={rx * 0.78}
              ry={ry * 0.74}
              fill="none"
              stroke="rgba(30, 41, 59, 0.16)"
              strokeWidth="1"
              strokeDasharray="3 6"
            />

            {/* İç odak halkası */}
            <ellipse
              cx={cx}
              cy={cy}
              rx={innerRx}
              ry={innerRy}
              fill="none"
              stroke={activeStation.color}
              strokeWidth="1.5"
              opacity="0.45"
              className="transition-[stroke] duration-300"
            />

            {/* Ön merkez aktif ışıklı sektör yayı (dış kenarda — yazılarla çakışmaz) */}
            {(() => {
              const rimRx = outerRx + (stageWidth < 640 ? 11 : 16)
              const rimRy = outerRy + (stageWidth < 640 ? 8 : 11)
              return (
                <path
                  d={`M ${cx - rimRx * 0.34} ${cy + rimRy * 0.94} A ${rimRx} ${rimRy} 0 0 0 ${cx + rimRx * 0.34} ${cy + rimRy * 0.94}`}
                  fill="none"
                  stroke={activeStation.color}
                  strokeWidth={stageWidth < 640 ? 4 : 5.5}
                  strokeLinecap="round"
                  opacity="0.9"
                  className="transition-[stroke] duration-300"
                />
              )
            })()}

            {/* Halka üzerindeki sakin yön etiketleri (sol = +1 kart, sağ = -1 kart) */}
            <text
              fill="rgba(30, 41, 59, 0.5)"
              fontSize={stageWidth < 640 ? 8.5 : 10}
              fontWeight="600"
              letterSpacing="0.2em"
              dominantBaseline="central"
            >
              <textPath href="#orbitRingFrontArc" startOffset="16%" textAnchor="middle">
                {stations[(activeIndex + 1) % count].ringLabel}
              </textPath>
            </text>
            <text
              fill={activeStation.color}
              fontSize={stageWidth < 640 ? 9.5 : 11}
              fontWeight="700"
              letterSpacing="0.24em"
              dominantBaseline="central"
            >
              <textPath href="#orbitRingFrontArc" startOffset="50%" textAnchor="middle">
                {activeStation.ringLabel}
              </textPath>
            </text>
            <text
              fill="rgba(30, 41, 59, 0.5)"
              fontSize={stageWidth < 640 ? 8.5 : 10}
              fontWeight="600"
              letterSpacing="0.2em"
              dominantBaseline="central"
            >
              <textPath href="#orbitRingFrontArc" startOffset="84%" textAnchor="middle">
                {stations[(activeIndex + count - 1) % count].ringLabel}
              </textPath>
            </text>
          </svg>

          {/* 360° Elips Üzerindeki 8 Yüzen Görev Kartı */}
          {stations.map((station, i) => {
            const Icon = station.icon
            const angleDeg = 90 + i * stepDeg - displayRotation
            const rad = (angleDeg * Math.PI) / 180
            const sinA = Math.sin(rad)
            const cosA = Math.cos(rad)
            const depth = (sinA + 1) / 2 // 0 = arka tepe, 1 = ön merkez

            const anchorX = cx + rx * cosA
            const anchorY = cy + ry * sinA

            const scaleBase = stageWidth < 640 ? 0.44 : 0.56
            const scaleSpan = stageWidth < 640 ? 0.48 : 0.48
            const scale = scaleBase + scaleSpan * Math.pow(depth, 1.3)
            const opacity = 0.42 + 0.58 * Math.pow(depth, 1.05)
            const stemH = (stageWidth < 640 ? 22 : 30) + (1 - depth) * (stageWidth < 640 ? 18 : 26)
            const blurPx = depth < 0.34 ? (0.34 - depth) * 2.2 : 0
            const isFront = i === activeIndex && depth > 0.85

            return (
              <div
                key={station.id}
                className="absolute flex flex-col items-center pointer-events-none"
                style={{
                  left: anchorX,
                  top: anchorY,
                  transform: `translate(-50%, -100%) scale(${scale.toFixed(4)})`,
                  transformOrigin: 'bottom center',
                  opacity: Number(opacity.toFixed(3)),
                  zIndex: Math.round(depth * 100),
                  filter: blurPx > 0.05 ? `blur(${blurPx.toFixed(2)}px)` : 'none',
                  willChange: 'transform, opacity',
                }}
              >
                <button
                  type="button"
                  onClick={() => {
                    if (draggingRef.current.moved) return
                    if (i === activeIndex) {
                      tableSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
                    } else {
                      rotateToIndex(i)
                    }
                  }}
                  aria-pressed={i === activeIndex}
                  aria-label={`${station.label}: ${station.count}`}
                  className="pointer-events-auto group flex flex-col items-center w-[178px] rounded-2xl bg-card/95 backdrop-blur-md px-4 pt-4 pb-3.5 border transition-[border-color,box-shadow] duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  style={{
                    borderColor: isFront ? station.color : 'rgba(203, 213, 225, 0.9)',
                    borderWidth: isFront ? 1.75 : 1,
                    boxShadow: isFront
                      ? `0 24px 48px -14px ${station.color}52, 0 0 0 4px ${station.color}18`
                      : '0 14px 30px -18px rgba(30, 41, 59, 0.28)',
                  }}
                >
                  <Icon
                    size={19}
                    strokeWidth={2}
                    className="mb-2"
                    style={{ color: station.color }}
                  />

                  <StationGauge
                    value={station.count}
                    ratio={station.ratio}
                    color={station.color}
                    track={station.track}
                  />

                  <span className="mt-2.5 text-[10.5px] font-semibold uppercase tracking-[0.16em] text-muted-foreground whitespace-nowrap">
                    {station.label}
                  </span>

                  <span
                    className="mt-2.5 inline-flex items-center justify-center rounded-full border px-3.5 py-1 text-[11px] font-medium whitespace-nowrap transition-colors"
                    style={
                      isFront
                        ? {
                            backgroundColor: station.color,
                            borderColor: station.color,
                            color: '#FFFFFF',
                          }
                        : {
                            backgroundColor: '#F8FAFC',
                            borderColor: '#E2E8F0',
                            color: '#1E293B',
                          }
                    }
                  >
                    {station.actionLabel}
                  </span>
                </button>

                {/* Kartı doğrudan halka üzerindeki (anchorX, anchorY) noktasına bağlayan dikey çubuk */}
                <div className="flex flex-col items-center" aria-hidden="true">
                  <div
                    className="w-[1.5px]"
                    style={{
                      height: stemH,
                      background: isFront
                        ? `linear-gradient(to bottom, ${station.color}, ${station.color}33)`
                        : 'linear-gradient(to bottom, rgba(30, 41, 59, 0.3), rgba(30, 41, 59, 0.05))',
                    }}
                  />
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{
                      backgroundColor: isFront ? station.color : 'rgba(30, 41, 59, 0.32)',
                      boxShadow: isFront ? `0 0 0 4px ${station.color}28` : 'none',
                    }}
                  />
                </div>
              </div>
            )
          })}
        </div>

        {/* Alt Nokta Navigasyon ve Aktif İstasyon Özeti */}
        <div className="mt-3 pt-4 border-t border-border/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="text-xs text-muted-foreground">
            <span className="font-semibold" style={{ color: activeStation.color }}>
              {activeStation.label}
            </span>
            <span className="mx-1.5" aria-hidden="true">
              ·
            </span>
            <span>{activeStation.subtitle}</span>
          </div>

          <div className="flex items-center gap-1.5" role="tablist" aria-label="Yörünge istasyonları">
            {stations.map((s, idx) => {
              const active = idx === activeIndex
              return (
                <button
                  key={s.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  aria-label={s.label}
                  onClick={() => rotateToIndex(idx)}
                  className="h-2 rounded-full transition-[width,background-color] duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  style={{
                    width: active ? 22 : 8,
                    backgroundColor: active ? s.color : '#CBD5E1',
                  }}
                />
              )
            })}
          </div>
        </div>
      </section>

      {/* Bağlamsal Bilgi Şeridi: Onaylar veya Aktif Çalışanlar seçiliyse */}
      {activeStation.id === 'approvals' && (
        <section className="rounded-xl border border-indigo-200 bg-indigo-50/70 px-5 py-4 space-y-2.5">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-sm font-semibold text-foreground">
              Karar bekleyen onay talepleri ({openApprovals.length})
            </h2>
            <button
              type="button"
              onClick={() => selectById('all')}
              className="text-xs font-medium text-primary hover:text-foreground transition-colors"
            >
              Görevlere dön
            </button>
          </div>
          {openApprovals.length === 0 ? (
            <p className="text-xs text-muted-foreground">Bekleyen onay talebi yok.</p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {openApprovals.map((a) => (
                <div
                  key={a.id}
                  className="rounded-lg bg-card border border-border px-3.5 py-2.5 text-xs"
                >
                  <div className="font-semibold text-foreground">{a.title}</div>
                  <div className="text-muted-foreground mt-0.5 tabular-nums">
                    {a.requestedBy} · {a.scope}
                    {a.amount ? ` · ${a.amount.toLocaleString('tr-TR')} TL` : ''}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {activeStation.id === 'workers' && (
        <section className="rounded-xl border border-sky-200 bg-sky-50/70 px-5 py-4 space-y-2.5">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-sm font-semibold text-foreground">
              Aktif AI çalışanlar ({activeWorkers.length})
            </h2>
            <button
              type="button"
              onClick={() => selectById('all')}
              className="text-xs font-medium text-primary hover:text-foreground transition-colors"
            >
              Görevlere dön
            </button>
          </div>
          <div className="flex flex-wrap gap-x-5 gap-y-1.5 text-xs">
            {activeWorkers.map((w) => (
              <span key={w.id} className="text-foreground">
                <span className="font-medium">{w.name}</span>{' '}
                <span className="text-muted-foreground tabular-nums">
                  ({w.completed}/{w.tasks})
                </span>
              </span>
            ))}
          </div>
        </section>
      )}

      {/* Filtre ve Arama Araç Çubuğu */}
      <div ref={tableSectionRef} className="flex flex-col md:flex-row md:items-center justify-between gap-3 scroll-mt-20">
        <div className="inline-flex flex-wrap items-center gap-1 p-1 rounded-lg bg-muted/80 border border-border w-fit">
          {FILTER_TABS.map((tab) => {
            const active = activeStation.id === tab.id
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => selectById(tab.id)}
                aria-pressed={active}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                  active
                    ? 'bg-card text-foreground shadow-sm'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                {tab.label}
              </button>
            )
          })}
        </div>

        <div className="flex items-center gap-3">
          <label className="relative flex items-center flex-1 sm:flex-initial">
            <Search size={15} className="absolute left-3 text-muted-foreground pointer-events-none" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Görev veya sorumlu ara…"
              aria-label="Görevlerde ara"
              className="h-9 w-full sm:w-64 rounded-lg border border-border bg-card pl-9 pr-3 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring/40 focus:border-primary"
            />
          </label>
          <span className="text-xs text-muted-foreground whitespace-nowrap tabular-nums">
            {filteredTasks.length} görev
          </span>
        </div>
      </div>

      {/* Görev Listesi */}
      <Card className="overflow-hidden">
        <CardContent className="p-0">
          {filteredTasks.length === 0 ? (
            <div className="py-12 px-6 text-center space-y-3">
              <p className="text-sm text-muted-foreground">Bu filtreye uygun görev bulunamadı.</p>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setQuery('')
                  selectById('all')
                }}
              >
                <X size={14} className="mr-1.5" /> Filtreyi temizle
              </Button>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="pl-5">Görev</TableHead>
                  <TableHead className="text-right">Sorumlu</TableHead>
                  <TableHead className="text-right">Öncelik</TableHead>
                  <TableHead className="text-right">Başlangıç</TableHead>
                  <TableHead className="text-right pr-5">Durum</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredTasks.map((t) => {
                  const isOpen = openId === t.id
                  return (
                    <TableRow
                      key={t.id}
                      onClick={() => setOpenId(isOpen ? null : t.id)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault()
                          setOpenId(isOpen ? null : t.id)
                        }
                      }}
                      tabIndex={0}
                      role="button"
                      aria-expanded={isOpen}
                      className={`cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring ${
                        isOpen ? 'bg-muted/60' : 'hover:bg-muted/35'
                      }`}
                    >
                      <TableCell className="pl-5 font-medium text-foreground">{t.title}</TableCell>
                      <TableCell className="text-right text-muted-foreground">{t.ownerName}</TableCell>
                      <TableCell className="text-right text-xs">
                        <span
                          className={
                            t.priority === 'critical'
                              ? 'font-semibold text-destructive'
                              : t.priority === 'high'
                                ? 'font-medium text-primary'
                                : 'text-muted-foreground'
                          }
                        >
                          {PRIORITY_LABELS[t.priority]}
                        </span>
                      </TableCell>
                      <TableCell className="text-right text-muted-foreground text-xs tabular-nums whitespace-nowrap">
                        {fmt(t.startedAt)}
                      </TableCell>
                      <TableCell className="text-right pr-5 text-xs whitespace-nowrap">
                        <span
                          className={
                            t.status === 'done'
                              ? 'font-medium text-emerald-700'
                              : t.status === 'open'
                                ? 'font-medium text-accent'
                                : 'font-medium text-amber-700'
                          }
                        >
                          {STATUS_LABELS[t.status]}
                        </span>
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Seçili Görev Detay Paneli */}
      {selectedTask && (
        <Card>
          <CardHeader className="pb-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="text-xs text-muted-foreground mb-1">
                  {selectedTask.ownerName} · {PRIORITY_LABELS[selectedTask.priority]} öncelik ·{' '}
                  <span
                    className={
                      selectedTask.status === 'done'
                        ? 'text-emerald-700 font-medium'
                        : selectedTask.status === 'open'
                          ? 'text-accent font-medium'
                          : 'text-amber-700 font-medium'
                    }
                  >
                    {STATUS_LABELS[selectedTask.status]}
                  </span>
                </div>
                <CardTitle>{selectedTask.title}</CardTitle>
                <CardDescription>Görev ayrıntıları ve kayıtlı sonuç</CardDescription>
              </div>
              <Button variant="outline" size="sm" onClick={() => setOpenId(null)}>
                Kapat
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-4 text-sm">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1">
                  Açıklama
                </h4>
                <p className="text-foreground leading-relaxed">{selectedTask.description}</p>
              </div>
              <div>
                <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1">
                  Sonuç
                </h4>
                <p className="text-foreground leading-relaxed">
                  {selectedTask.result ?? 'Henüz sonuçlanmadı.'}
                </p>
              </div>
            </div>
            <div className="pt-4 border-t border-border grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
              <div>
                <span className="block text-muted-foreground">Başlangıç</span>
                <span className="font-medium text-foreground tabular-nums">
                  {fmt(selectedTask.startedAt)}
                </span>
              </div>
              <div>
                <span className="block text-muted-foreground">Tamamlanma</span>
                <span className="font-medium text-foreground tabular-nums">
                  {fmt(selectedTask.completedAt)}
                </span>
              </div>
              <div>
                <span className="block text-muted-foreground">Sorumlu</span>
                <span className="font-medium text-foreground">{selectedTask.ownerName}</span>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
