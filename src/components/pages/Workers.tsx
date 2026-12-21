import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, Check, Pencil, Plus, Search, X } from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/Table'
import { PRIORITY_LABELS, STATUS_LABELS, type Worker } from '@/data/demoData'
import { getWorkerVisual } from '@/lib/workerAvatars'
import { useDemo } from '@/store/DemoStore'

const STATUS_LABEL: Record<string, string> = {
  active: 'Aktif',
  idle: 'Boşta',
  stopped: 'Durduruldu',
}

interface MissionPreset {
  id: string
  label: string
  prompt: string
  crewIds: string[]
}

const MISSION_PRESETS: MissionPreset[] = [
  {
    id: 'quotes-collections',
    label: 'Teklif ve tahsilat',
    prompt: 'Geciken müşteri tekliflerini toparla ve tahsilat riskini raporla',
    crewIds: ['w-3', 'w-6'],
  },
  {
    id: 'production-stock',
    label: 'Üretim ve stok',
    prompt: 'Kritik sünger ve kumaş stoğuna göre üretim hattını yeniden planla',
    crewIds: ['w-5', 'w-7', 'w-2'],
  },
  {
    id: 'supplier-renewal',
    label: 'Tedarik yenileme',
    prompt: 'Süresi yaklaşan ahşap tedarik sözleşmesini denetle ve yenile',
    crewIds: ['w-7', 'w-2', 'w-6'],
  },
  {
    id: 'executive-report',
    label: 'Yönetim özeti',
    prompt: 'Haftalık satış, tahsilat ve üretim performans özetini çıkar',
    crewIds: ['w-9', 'w-3', 'w-6', 'w-5'],
  },
  {
    id: 'customer-growth',
    label: 'Müşteri deneyimi',
    prompt: 'Açık müşteri taleplerini yanıtla ve yeni kampanya fırsatlarını belirle',
    crewIds: ['w-4', 'w-8'],
  },
]

// Uzmanların 2x4 ızgaradaki yerleşim sırası (Yönetici merkezde ayrı konumlanır)
const SPECIALIST_ORDER = ['w-3', 'w-6', 'w-2', 'w-8', 'w-5', 'w-4', 'w-7', 'w-9']

function matchCrewFromPrompt(text: string): string[] {
  const q = text.toLocaleLowerCase('tr-TR')
  const matched = new Set<string>()
  const rules: { id: string; terms: string[] }[] = [
    { id: 'w-2', terms: ['denet', 'kural', 'güvenlik', 'yetki', 'risk', 'politika', 'sözleşme'] },
    { id: 'w-3', terms: ['teklif', 'satış', 'fiyat', 'müşteri teklif', 'sipariş'] },
    { id: 'w-4', terms: ['şikayet', 'destek', 'talep', 'memnuniyet', 'yanıt', 'kumaş'] },
    { id: 'w-5', terms: ['üretim', 'hat', 'montaj', 'stok', 'sünger', 'planla', 'gecikme'] },
    { id: 'w-6', terms: ['finans', 'tahsilat', 'fatura', 'alacak', 'ödeme', 'vade', 'bütçe'] },
    { id: 'w-7', terms: ['tedarik', 'satın alma', 'hammadde', 'ahşap', 'sözleşme', 'orman'] },
    { id: 'w-8', terms: ['pazarlama', 'kampanya', 'lead', 'tanıtım', 'marka', 'sosyal'] },
    { id: 'w-9', terms: ['rapor', 'özet', 'kpi', 'haftalık', 'analiz', 'performans'] },
  ]
  for (const rule of rules) {
    if (rule.terms.some((term) => q.includes(term))) matched.add(rule.id)
  }
  if (matched.size === 0) {
    return ['w-3', 'w-9']
  }
  return Array.from(matched).slice(0, 4)
}

interface AgentPortraitProps {
  worker: Worker
  sizeClass: string
  ringMode: 'boss' | 'active' | 'idle'
  dimmed?: boolean
}

function AgentPortrait({ worker, sizeClass, ringMode, dimmed = false }: AgentPortraitProps) {
  const [imgFailed, setImgFailed] = useState(false)
  const visual = getWorkerVisual(worker.id, worker.name)
  const ringClass =
    ringMode === 'boss'
      ? 'agent-ring-boss'
      : ringMode === 'active'
        ? 'agent-ring-active'
        : 'agent-ring-idle'

  return (
    <div
      className={`relative overflow-hidden rounded-full bg-[#171514] shrink-0 transition-[transform,opacity,box-shadow] duration-200 ${sizeClass} ${ringClass} ${
        dimmed ? 'opacity-70 grayscale-[0.4] group-hover:opacity-100 group-hover:grayscale-0' : 'opacity-100'
      }`}
    >
      {!imgFailed ? (
        <>
          <img
            src={visual.src}
            alt={`${worker.name} portresi`}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className={`w-full h-full select-none pointer-events-none transition-transform duration-200 ${visual.imgClassName}`}
          />
          <div
            className={`absolute inset-0 bg-gradient-to-b pointer-events-none ${visual.scrimClassName}`}
            aria-hidden="true"
          />
        </>
      ) : (
        <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-[#2b2623] to-[#12100f] text-sm font-semibold text-white/90 tracking-wide">
          {worker.avatar}
        </div>
      )}
    </div>
  )
}

interface CurvePath {
  id: string
  d: string
  dotX: number
  dotY: number
}

interface ConnectorState {
  width: number
  height: number
  missionLine: { x1: number; y1: number; x2: number; y2: number } | null
  curves: CurvePath[]
}

export function WorkersPage({ onOpenWorker }: { onOpenWorker: (id: string) => void }) {
  const { workers } = useDemo()

  const boss = useMemo(() => workers.find((w) => w.id === 'w-1') ?? workers[0], [workers])
  const specialists = useMemo(() => {
    const map = new Map(workers.map((w) => [w.id, w]))
    const ordered = SPECIALIST_ORDER.map((id) => map.get(id)).filter((w): w is Worker => Boolean(w))
    const extras = workers.filter((w) => w.id !== boss?.id && !SPECIALIST_ORDER.includes(w.id))
    return [...ordered, ...extras]
  }, [workers, boss])

  const [activePresetId, setActivePresetId] = useState<string>(MISSION_PRESETS[0].id)
  const [missionText, setMissionText] = useState<string>(MISSION_PRESETS[0].prompt)
  const [isEditingMission, setIsEditingMission] = useState(false)
  const [draftMission, setDraftMission] = useState(MISSION_PRESETS[0].prompt)
  const [assignedIds, setAssignedIds] = useState<string[]>(MISSION_PRESETS[0].crewIds)
  const [inspectedId, setInspectedId] = useState<string>('w-3')
  const [hoveredId, setHoveredId] = useState<string | null>(null)

  // Alt liste filtreleme state'i
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'idle' | 'assigned'>('all')

  // SVG bağlantı ölçümleri
  const stageRef = useRef<HTMLDivElement>(null)
  const missionCardRef = useRef<HTMLDivElement>(null)
  const bossCircleRef = useRef<HTMLButtonElement>(null)
  const gridRowRef = useRef<HTMLDivElement>(null)
  const nodeRefs = useRef<Record<string, HTMLButtonElement | null>>({})

  const [connectors, setConnectors] = useState<ConnectorState>({
    width: 0,
    height: 0,
    missionLine: null,
    curves: [],
  })

  const measureConnectors = useCallback(() => {
    const stage = stageRef.current
    const missionEl = missionCardRef.current
    const bossEl = bossCircleRef.current
    if (!stage || !missionEl || !bossEl) return

    const sr = stage.getBoundingClientRect()
    if (sr.width < 100 || sr.height < 100) return

    const mr = missionEl.getBoundingClientRect()
    const br = bossEl.getBoundingClientRect()

    const missionLine = {
      x1: mr.right - sr.left,
      y1: mr.top + mr.height / 2 - sr.top,
      x2: br.left - sr.left - 5,
      y2: br.top + br.height / 2 - sr.top,
    }

    const startX = br.right - sr.left + 5
    const startY = br.top + br.height / 2 - sr.top

    // Portre ve etiket çakışmasını önlemek için üst ve orta koridor koordinatları
    const row0Node = specialists[0] ? nodeRefs.current[specialists[0].id] : null
    const row1Node = specialists[4] ? nodeRefs.current[specialists[4].id] : null
    const row0Top = row0Node ? row0Node.getBoundingClientRect().top - sr.top : startY - 80
    const row1Top = row1Node ? row1Node.getBoundingClientRect().top - sr.top : startY + 80
    const firstColLeft = row0Node ? row0Node.getBoundingClientRect().left - sr.left : startX + 80

    const curves: CurvePath[] = []
    for (let i = 0; i < specialists.length; i++) {
      const worker = specialists[i]
      const el = nodeRefs.current[worker.id]
      if (!el) continue
      const nr = el.getBoundingClientRect()
      const col = i % 4
      const row = Math.floor(i / 4)

      if (col === 0) {
        const endX = nr.left - sr.left - 5
        const endY = nr.top + nr.height / 2 - sr.top
        const dx = Math.max(36, endX - startX)
        const d = `M ${startX} ${startY} C ${startX + dx * 0.48} ${startY}, ${endX - dx * 0.44} ${endY}, ${endX} ${endY}`
        curves.push({ id: worker.id, d, dotX: endX, dotY: endY })
      } else {
        // Sağ sütunlar: üst satır üstten, alt satır orta koridordan temizce hedef portrenin üst kenarına iner
        const endX = nr.left + nr.width / 2 - sr.left
        const endY = nr.top - sr.top - 5
        const laneY =
          row === 0
            ? row0Top - 22 - (col - 1) * 7
            : row1Top - 20 - (col - 1) * 5
        const elbowX = Math.max(startX + 24, firstColLeft - 20)
        const r = Math.min(15, Math.abs(endY - laneY) * 0.8)
        const curveStartX = Math.min(elbowX + r, endX - r)

        const d =
          Math.abs(endY - laneY) < 10 || curveStartX >= endX - r
            ? `M ${startX} ${startY} C ${startX + 42} ${startY}, ${elbowX} ${laneY}, ${endX} ${laneY} L ${endX} ${endY}`
            : [
                `M ${startX} ${startY}`,
                `C ${startX + 28} ${startY}, ${elbowX - 16} ${laneY}, ${curveStartX} ${laneY}`,
                `L ${Math.max(curveStartX, endX - r)} ${laneY}`,
                `Q ${endX} ${laneY}, ${endX} ${laneY + r}`,
                `L ${endX} ${endY}`,
              ].join(' ')
        curves.push({ id: worker.id, d, dotX: endX, dotY: endY })
      }
    }

    setConnectors({
      width: sr.width,
      height: sr.height,
      missionLine,
      curves,
    })
  }, [specialists])

  useLayoutEffect(() => {
    measureConnectors()
    const raf = window.requestAnimationFrame(measureConnectors)
    return () => window.cancelAnimationFrame(raf)
  }, [measureConnectors, missionText])

  useEffect(() => {
    const stage = stageRef.current
    if (!stage || typeof ResizeObserver === 'undefined') return
    const ro = new ResizeObserver(() => measureConnectors())
    ro.observe(stage)
    if (gridRowRef.current) ro.observe(gridRowRef.current)
    window.addEventListener('resize', measureConnectors)
    return () => {
      ro.disconnect()
      window.removeEventListener('resize', measureConnectors)
    }
  }, [measureConnectors])

  const applyPreset = (preset: MissionPreset) => {
    setActivePresetId(preset.id)
    setMissionText(preset.prompt)
    setDraftMission(preset.prompt)
    setIsEditingMission(false)
    setAssignedIds(preset.crewIds)
    if (preset.crewIds[0]) setInspectedId(preset.crewIds[0])
  }

  const commitCustomMission = () => {
    const cleaned = draftMission.trim()
    if (!cleaned) {
      setDraftMission(missionText)
      setIsEditingMission(false)
      return
    }
    setMissionText(cleaned)
    setActivePresetId('custom')
    setIsEditingMission(false)
    const nextCrew = matchCrewFromPrompt(cleaned)
    setAssignedIds(nextCrew)
    if (nextCrew[0]) setInspectedId(nextCrew[0])
  }

  const toggleAssigned = (id: string) => {
    if (boss && id === boss.id) return
    setActivePresetId('custom')
    setAssignedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    )
  }

  const inspectedWorker = useMemo(
    () => workers.find((w) => w.id === inspectedId) ?? boss,
    [workers, inspectedId, boss]
  )

  const filteredWorkers = useMemo(() => {
    const q = query.trim().toLocaleLowerCase('tr-TR')
    return workers.filter((w) => {
      if (statusFilter === 'active' && w.status !== 'active') return false
      if (statusFilter === 'idle' && w.status !== 'idle') return false
      if (statusFilter === 'assigned' && w.id !== boss?.id && !assignedIds.includes(w.id)) {
        return false
      }
      if (!q) return true
      return (
        w.name.toLocaleLowerCase('tr-TR').includes(q) ||
        w.role.toLocaleLowerCase('tr-TR').includes(q) ||
        w.tools.some((t) => t.toLocaleLowerCase('tr-TR').includes(q)) ||
        w.dataAccess.some((d) => d.toLocaleLowerCase('tr-TR').includes(q))
      )
    })
  }, [workers, query, statusFilter, assignedIds, boss])

  const inspectedIsAssigned =
    inspectedWorker && (inspectedWorker.id === boss?.id || assignedIds.includes(inspectedWorker.id))

  return (
    <div className="space-y-8">
      {/* Editoryal Orkestrasyon Sahnesi */}
      <section className="crew-canvas-bg relative overflow-hidden rounded-2xl border border-[#e7dfd5] px-5 py-7 sm:px-8 sm:py-9 lg:px-10 lg:py-11">
        {/* Başlık Bölümü */}
        <div className="max-w-3xl">
          <div className="text-[11px] font-medium uppercase tracking-[0.18em] text-[#786f67] mb-2.5">
            Görev ekibini nasıl buluyor
          </div>
          <h1 className="font-editorial text-[clamp(2.2rem,4.4vw,3.55rem)] leading-[1.03] tracking-[-0.02em] text-[#181513] text-balance">
            Hedefi siz belirlersiniz.{' '}
            <span className="italic text-[#f04e23] font-normal">Yönetici ekibi seçer.</span>
          </h1>
        </div>

        {/* Masaüstü Etkileşimli Akış Diyagramı */}
        <div
          ref={stageRef}
          className="hidden lg:grid relative mt-14 items-center gap-8 xl:gap-10"
          style={{ gridTemplateColumns: 'minmax(220px, 260px) auto minmax(0, 1fr)' }}
        >
          {/* SVG Bağlantı Katmanı */}
          {connectors.width > 0 && (
            <svg
              className="pointer-events-none absolute inset-0 overflow-visible"
              width={connectors.width}
              height={connectors.height}
              viewBox={`0 0 ${connectors.width} ${connectors.height}`}
              aria-hidden="true"
            >
              {connectors.missionLine && (
                <g>
                  <line
                    x1={connectors.missionLine.x1}
                    y1={connectors.missionLine.y1}
                    x2={connectors.missionLine.x2}
                    y2={connectors.missionLine.y2}
                    stroke="#f04e23"
                    strokeWidth={1.75}
                    strokeLinecap="round"
                  />
                  <line
                    x1={connectors.missionLine.x1}
                    y1={connectors.missionLine.y1}
                    x2={connectors.missionLine.x2}
                    y2={connectors.missionLine.y2}
                    stroke="#ff9b7d"
                    strokeWidth={2.75}
                    strokeLinecap="round"
                    className="crew-flow-line"
                  />
                  <circle
                    cx={connectors.missionLine.x1 + 2}
                    cy={connectors.missionLine.y1}
                    r={2.5}
                    fill="#f04e23"
                  />
                </g>
              )}

              {connectors.curves.map((curve) => {
                const isVisible = hoveredId === curve.id
                return (
                  <g
                    key={curve.id}
                    className="transition-opacity duration-200"
                    style={{ opacity: isVisible ? 1 : 0 }}
                  >
                    <path
                      d={curve.d}
                      fill="none"
                      stroke="#f04e23"
                      strokeWidth={1.75}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    {isVisible && (
                      <path
                        d={curve.d}
                        fill="none"
                        stroke="#ff9b7d"
                        strokeWidth={2.75}
                        strokeLinecap="round"
                        className="crew-flow-line"
                      />
                    )}
                    <circle cx={curve.dotX} cy={curve.dotY} r={2.75} fill="#f04e23" />
                  </g>
                )
              })}
            </svg>
          )}

          {/* Sol: Görev Kartı */}
          <div className="relative z-10">
            <div
              ref={missionCardRef}
              className="rounded-2xl bg-[#fffdfb] border border-[#e7dfd5] p-5 shadow-[0_14px_34px_-20px_rgba(24,21,19,0.22)] transition-shadow duration-200 hover:shadow-[0_18px_38px_-20px_rgba(24,21,19,0.3)]"
            >
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-medium uppercase tracking-[0.14em] text-[#8a8077]">
                  Göreviniz
                </span>
                {!isEditingMission && (
                  <button
                    type="button"
                    onClick={() => {
                      setDraftMission(missionText)
                      setIsEditingMission(true)
                    }}
                    className="p-1 -mr-1 rounded-md text-[#8a8077] hover:text-[#181513] hover:bg-[#f2ebe3] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f04e23]"
                    aria-label="Görevi düzenle"
                    title="Görevi düzenle"
                  >
                    <Pencil size={13} />
                  </button>
                )}
              </div>

              {isEditingMission ? (
                <div className="space-y-2.5">
                  <textarea
                    value={draftMission}
                    onChange={(e) => setDraftMission(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.shiftKey) {
                        e.preventDefault()
                        commitCustomMission()
                      }
                      if (e.key === 'Escape') {
                        setDraftMission(missionText)
                        setIsEditingMission(false)
                      }
                    }}
                    rows={3}
                    autoFocus
                    aria-label="Görev tanımı"
                    className="w-full resize-none rounded-lg border border-[#d8cec2] bg-white px-2.5 py-2 text-sm text-[#181513] focus:outline-none focus:ring-2 focus:ring-[#f04e23]"
                  />
                  <div className="flex items-center justify-end gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setDraftMission(missionText)
                        setIsEditingMission(false)
                      }}
                      className="px-2.5 py-1 text-xs font-medium text-[#6e655d] hover:text-[#181513] rounded-md whitespace-nowrap"
                    >
                      İptal
                    </button>
                    <button
                      type="button"
                      onClick={commitCustomMission}
                      className="px-3 py-1 text-xs font-medium bg-[#181513] text-white rounded-md hover:bg-[#f04e23] transition-colors whitespace-nowrap"
                    >
                      Ekibi seç
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setDraftMission(missionText)
                    setIsEditingMission(true)
                  }}
                  className="text-left w-full group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f04e23] rounded-md"
                >
                  <p className="font-editorial text-[23px] leading-[1.16] text-[#181513] group-hover:text-[#f04e23] transition-colors">
                    {missionText}
                  </p>
                </button>
              )}
            </div>
          </div>

          {/* Orta: Yönetici (Ana Koordinatör) */}
          {boss && (
            <div className="relative z-10 flex flex-col items-center px-2 xl:px-4">
              <button
                ref={bossCircleRef}
                type="button"
                onClick={() => setInspectedId(boss.id)}
                className="group rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f04e23] focus-visible:ring-offset-4 focus-visible:ring-offset-[#faf6f1]"
                aria-label={`${boss.name} — ${boss.role}`}
              >
                <AgentPortrait
                  worker={boss}
                  sizeClass="h-32 w-32 xl:h-[138px] xl:w-[138px] group-hover:scale-[1.03]"
                  ringMode="boss"
                />
              </button>
              <div className="mt-3.5 text-center">
                <div className="text-[13px] font-semibold text-[#181513] whitespace-nowrap">
                  Yönetici · ana koordinatör
                </div>
                <div className="text-[11px] text-[#786f67] tabular-nums mt-0.5 whitespace-nowrap">
                  {assignedIds.length} uzman görevlendirildi
                </div>
              </div>
            </div>
          )}

          {/* Sağ: 2x4 Uzman Ekip Izgarası */}
          <div
            ref={gridRowRef}
            className="relative z-10 grid grid-cols-4 gap-x-4 xl:gap-x-6 gap-y-12 xl:gap-y-14 pl-2 xl:pl-6"
          >
            {specialists.map((w) => {
              const visual = getWorkerVisual(w.id, w.name)
              const assigned = assignedIds.includes(w.id)
              const selected = inspectedId === w.id

              return (
                <div key={w.id} className="flex flex-col items-center text-center min-w-0">
                  <button
                    ref={(el) => {
                      nodeRefs.current[w.id] = el
                    }}
                    type="button"
                    onClick={() => setInspectedId(w.id)}
                    onDoubleClick={() => toggleAssigned(w.id)}
                    onMouseEnter={() => setHoveredId(w.id)}
                    onMouseLeave={() => setHoveredId((prev) => (prev === w.id ? null : prev))}
                    onFocus={() => setHoveredId(w.id)}
                    onBlur={() => setHoveredId((prev) => (prev === w.id ? null : prev))}
                    className={`group relative rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f04e23] focus-visible:ring-offset-4 focus-visible:ring-offset-[#faf6f1] ${
                      selected || hoveredId === w.id ? 'scale-[1.05]' : ''
                    } transition-transform duration-200`}
                    aria-label={`${w.name} (${assigned ? 'görevde' : 'hazırda'})`}
                    aria-pressed={selected}
                    title={`${w.name} — bağlantıyı görmek için üzerine gelin, seçmek için tıklayın`}
                  >
                    <AgentPortrait
                      worker={w}
                      sizeClass="h-[92px] w-[92px] xl:h-[104px] xl:w-[104px] group-hover:scale-[1.04]"
                      ringMode="active"
                      dimmed={false}
                    />
                  </button>
                  <span
                    className={`mt-2.5 text-[12.5px] leading-tight whitespace-nowrap truncate max-w-full transition-colors ${
                      hoveredId === w.id ? 'font-semibold text-[#f04e23]' : 'font-semibold text-[#181513]'
                    }`}
                  >
                    {visual.shortName}
                  </span>
                </div>
              )
            })}
          </div>
        </div>

        {/* Mobil / Tablet Dikey Akış */}
        <div className="lg:hidden mt-7 space-y-5">
          <div className="rounded-2xl bg-[#fffdfb] border border-[#e7dfd5] p-4 shadow-sm">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[11px] font-medium uppercase tracking-[0.14em] text-[#8a8077]">
                Göreviniz
              </span>
              {!isEditingMission && (
                <button
                  type="button"
                  onClick={() => {
                    setDraftMission(missionText)
                    setIsEditingMission(true)
                  }}
                  className="p-1.5 rounded-md text-[#8a8077] hover:text-[#181513]"
                  aria-label="Görevi düzenle"
                >
                  <Pencil size={14} />
                </button>
              )}
            </div>
            {isEditingMission ? (
              <div className="space-y-2">
                <textarea
                  value={draftMission}
                  onChange={(e) => setDraftMission(e.target.value)}
                  rows={2}
                  autoFocus
                  aria-label="Görev tanımı"
                  className="w-full resize-none rounded-lg border border-[#d8cec2] bg-white px-2.5 py-2 text-sm text-[#181513] focus:outline-none focus:ring-2 focus:ring-[#f04e23]"
                />
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setIsEditingMission(false)}
                    className="px-3 py-1.5 text-xs text-[#6e655d]"
                  >
                    İptal
                  </button>
                  <button
                    type="button"
                    onClick={commitCustomMission}
                    className="px-3 py-1.5 text-xs font-medium bg-[#181513] text-white rounded-md"
                  >
                    Ekibi seç
                  </button>
                </div>
              </div>
            ) : (
              <p className="font-editorial text-2xl leading-[1.15] text-[#181513]">{missionText}</p>
            )}
          </div>

          {boss && (
            <div className="flex flex-col items-center">
              <div className="w-[2px] h-6 bg-[#f04e23]" aria-hidden="true" />
              <button
                type="button"
                onClick={() => setInspectedId(boss.id)}
                className="rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f04e23]"
              >
                <AgentPortrait worker={boss} sizeClass="h-24 w-24" ringMode="boss" />
              </button>
              <div className="mt-2.5 text-sm font-semibold text-[#181513]">
                Yönetici · ana koordinatör
              </div>
              <div className="w-[2px] h-6 bg-[#f04e23] mt-2" aria-hidden="true" />
            </div>
          )}

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-x-3 gap-y-6">
            {specialists.map((w) => {
              const visual = getWorkerVisual(w.id, w.name)
              const assigned = assignedIds.includes(w.id)
              return (
                <button
                  key={w.id}
                  type="button"
                  onClick={() => setInspectedId(w.id)}
                  className="group flex flex-col items-center text-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f04e23] rounded-xl p-1"
                >
                  <AgentPortrait
                    worker={w}
                    sizeClass="h-20 w-20"
                    ringMode="active"
                    dimmed={false}
                  />
                  <span className="mt-2 text-xs leading-tight font-semibold text-[#181513]">
                    {visual.shortName}
                  </span>
                </button>
              )
            })}
          </div>
        </div>

        {/* Hızlı Görev Senaryoları */}
        <div className="mt-8 pt-5 border-t border-[#e7dfd5] flex flex-col xl:flex-row xl:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2 min-w-0">
            <span className="text-[11px] font-medium uppercase tracking-[0.14em] text-[#8a8077] mr-1 whitespace-nowrap">
              Senaryolar
            </span>
            {MISSION_PRESETS.map((preset) => {
              const active = activePresetId === preset.id
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => applyPreset(preset)}
                  aria-pressed={active}
                  className={`h-8 px-3 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f04e23] ${
                    active
                      ? 'bg-[#181513] border-[#181513] text-white'
                      : 'bg-white/75 text-[#5c534c] border-[#e3dbd0] hover:border-[#f04e23]/60 hover:text-[#181513] hover:bg-white'
                  }`}
                >
                  {preset.label}
                </button>
              )
            })}
            {activePresetId === 'custom' && (
              <button
                type="button"
                onClick={() => applyPreset(MISSION_PRESETS[0])}
                className="h-8 px-2.5 text-xs font-medium text-[#f04e23] hover:text-[#181513] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f04e23] rounded-lg"
              >
                Varsayılana dön
              </button>
            )}
          </div>

          <div className="text-xs text-[#786f67] shrink-0 xl:text-right">
            {hoveredId ? (
              <span className="font-medium text-[#f04e23]">
                Yönetici → {workers.find((w) => w.id === hoveredId)?.name}
              </span>
            ) : (
              <span>Bağlantı için portrenin üzerine gelin</span>
            )}
          </div>
        </div>
      </section>

      {/* Seçili Çalışan İnceleme Çubuğu */}
      {inspectedWorker && (
        <section className="rounded-xl border border-border bg-card px-5 py-5 sm:px-6 flex flex-col lg:flex-row lg:items-center gap-5">
          <div className="flex items-center gap-4 min-w-0 flex-1">
            <AgentPortrait
              worker={inspectedWorker}
              sizeClass="h-16 w-16"
              ringMode={inspectedWorker.id === boss?.id ? 'boss' : 'active'}
            />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-muted-foreground">
                <span>{STATUS_LABEL[inspectedWorker.status]}</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">
                  {inspectedWorker.completed} / {inspectedWorker.tasks} görev tamamlandı
                </span>
                <span aria-hidden="true">·</span>
                <span>{inspectedIsAssigned ? 'Mevcut görevde' : 'Hazır bekliyor'}</span>
              </div>
              <h2 className="text-lg font-semibold text-foreground truncate mt-0.5">
                {inspectedWorker.name}
              </h2>
              <p className="text-sm text-muted-foreground truncate">
                {inspectedWorker.role} — araçlar: {inspectedWorker.tools.join(', ')}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {boss && inspectedWorker.id !== boss.id && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => toggleAssigned(inspectedWorker.id)}
                className="whitespace-nowrap"
              >
                {assignedIds.includes(inspectedWorker.id) ? (
                  <>
                    <Check size={14} className="mr-1.5 text-[#f04e23]" />
                    Görevden çıkar
                  </>
                ) : (
                  <>
                    <Plus size={14} className="mr-1.5" />
                    Göreve dahil et
                  </>
                )}
              </Button>
            )}
            <Button
              size="sm"
              onClick={() => onOpenWorker(inspectedWorker.id)}
              className="whitespace-nowrap bg-[#181513] hover:bg-[#f04e23] text-white"
            >
              Profili görüntüle
              <ArrowRight size={14} className="ml-1.5" />
            </Button>
          </div>
        </section>
      )}

      {/* Tüm Ekip Dizini */}
      <section className="space-y-4">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <h2 className="text-xl font-semibold text-foreground tracking-tight">Tüm AI Çalışanlar</h2>
            <p className="text-sm text-muted-foreground">
              Bu işletmeye özel kurulmuş dijital çalışan ekibi ve yetki sınırları
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
            <label className="relative flex items-center">
              <Search size={15} className="absolute left-3 text-muted-foreground pointer-events-none" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="İsim, rol veya araç ara…"
                aria-label="AI çalışanlarda ara"
                className="h-9 w-full sm:w-56 rounded-lg border border-border bg-card pl-9 pr-3 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-[#f04e23]/40 focus:border-[#f04e23]"
              />
            </label>

            <div className="inline-flex items-center p-1 rounded-lg bg-muted/70 border border-border shrink-0">
              {(
                [
                  { id: 'all', label: 'Tümü' },
                  { id: 'active', label: 'Aktif' },
                  { id: 'idle', label: 'Boşta' },
                  { id: 'assigned', label: 'Görevde' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setStatusFilter(tab.id)}
                  className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f04e23] ${
                    statusFilter === tab.id
                      ? 'bg-card text-foreground shadow-sm'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-border bg-card overflow-hidden">
          {filteredWorkers.length === 0 ? (
            <div className="py-12 px-6 text-center space-y-3">
              <p className="text-sm text-muted-foreground">
                Arama ölçütünüze uyan AI çalışan bulunamadı.
              </p>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setQuery('')
                  setStatusFilter('all')
                }}
              >
                <X size={14} className="mr-1.5" /> Filtreyi temizle
              </Button>
            </div>
          ) : (
            <div className="divide-y divide-border">
              {filteredWorkers.map((w) => {
                const isBoss = w.id === boss?.id
                const isAssigned = isBoss || assignedIds.includes(w.id)
                return (
                  <div
                    key={w.id}
                    className={`flex flex-col md:flex-row md:items-center gap-4 px-5 py-4 transition-colors hover:bg-muted/35 ${
                      inspectedId === w.id ? 'bg-[#faf6f1]/80' : ''
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setInspectedId(w.id)}
                      className="flex items-center gap-3.5 min-w-0 flex-1 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f04e23] rounded-lg"
                    >
                      <AgentPortrait
                        worker={w}
                        sizeClass="h-11 w-11"
                        ringMode={isBoss ? 'boss' : 'active'}
                        dimmed={false}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-sm text-foreground truncate">
                            {w.name}
                          </span>
                          {isAssigned && (
                            <span className="text-[11px] font-medium text-[#f04e23] whitespace-nowrap">
                              · {isBoss ? 'Koordinatör' : 'Görevde'}
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-muted-foreground truncate mt-0.5">
                          {w.role}
                        </div>
                      </div>
                    </button>

                    <div className="hidden lg:block w-52 shrink-0 text-xs text-muted-foreground truncate">
                      {w.tools.join(', ')}
                    </div>

                    <div className="flex items-center justify-between md:justify-end gap-5 text-xs shrink-0">
                      <span
                        className={
                          w.status === 'active'
                            ? 'font-medium text-emerald-700'
                            : 'font-medium text-amber-700'
                        }
                      >
                        {STATUS_LABEL[w.status]}
                      </span>
                      <span className="text-muted-foreground tabular-nums w-24 text-right">
                        {w.completed} / {w.tasks} görev
                      </span>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => onOpenWorker(w.id)}
                        className="whitespace-nowrap"
                      >
                        Profil
                      </Button>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </section>
    </div>
  )
}

export function WorkerProfilePage({
  workerId,
  onBack,
}: {
  workerId: string
  onBack: () => void
}) {
  const { workers, tasks } = useDemo()
  const w = workers.find((x) => x.id === workerId)

  if (!w) {
    return (
      <div className="space-y-4">
        <Button variant="outline" size="sm" onClick={onBack}>
          <ArrowLeft size={14} className="mr-1" /> Geri
        </Button>
        <p className="text-muted-foreground">Çalışan bulunamadı.</p>
      </div>
    )
  }

  const ownTasks = tasks.filter((t) => t.ownerId === w.id)
  const ownDone = ownTasks.filter((t) => t.status === 'done').length
  const isManager = w.role === 'Ana koordinatör'
  const isAdvisor = w.role === 'Bağımsız güvenlik ve kural denetçisi'

  return (
    <div className="space-y-6">
      <Button variant="outline" size="sm" onClick={onBack}>
        <ArrowLeft size={14} className="mr-1" /> AI Çalışanlar
      </Button>

      <section className="crew-canvas-bg rounded-2xl border border-[#e7dfd5] px-6 py-7 sm:px-8 flex flex-col sm:flex-row sm:items-center gap-6">
        <AgentPortrait
          worker={w}
          sizeClass="h-24 w-24 sm:h-28 sm:w-28"
          ringMode={isManager ? 'boss' : 'active'}
        />
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#786f67] mb-1">
            <span className={w.status === 'active' ? 'text-emerald-700 font-medium' : 'text-amber-700 font-medium'}>
              {STATUS_LABEL[w.status]}
            </span>
            {isManager && (
              <>
                <span aria-hidden="true">·</span>
                <span>Ana koordinatör</span>
              </>
            )}
            {isAdvisor && (
              <>
                <span aria-hidden="true">·</span>
                <span>Bağımsız denetçi</span>
              </>
            )}
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">
              {ownDone} / {ownTasks.length} görev tamamlandı
            </span>
          </div>
          <h1 className="font-editorial text-4xl sm:text-5xl leading-[1.06] text-[#181513]">
            {w.name}
          </h1>
          <p className="text-sm text-[#5c534c] mt-1">{w.role}</p>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Görev tanımı ve sorumluluklar</CardTitle>
            <CardDescription>Şirket analizine göre belirlenmiş rol</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 text-sm text-muted-foreground">
            <p>
              <span className="font-medium text-foreground">{w.name}</span>, bu işletmede
              &ldquo;{w.role}&rdquo; rolünde tanımlıdır. Bu çalışana atanmış{' '}
              <span className="tabular-nums">{ownTasks.length}</span> görev var (
              <span className="tabular-nums">{ownDone}</span> tamamlandı).
            </p>
            {isManager && (
              <p className="rounded-md border border-border bg-muted/50 p-3">
                Yönetici görevleri dağıtır; kendisi yalnızca koordinasyon görevlerini yürütür.
                Bu yüzden doğrudan atanmış görev sayısı düşüktür.
              </p>
            )}
            <div>
              <h4 className="font-medium text-foreground mb-2">Yetkiler ve araçlar</h4>
              <ul className="space-y-1 list-disc pl-5">
                {w.tools.map((t) => (
                  <li key={t}>{t}</li>
                ))}
              </ul>
            </div>
            <div>
              <h4 className="font-medium text-foreground mb-2">Erişebildiği işletme verileri</h4>
              <ul className="space-y-1 list-disc pl-5">
                {w.dataAccess.map((d) => (
                  <li key={d}>{d}</li>
                ))}
              </ul>
            </div>
            {isAdvisor && (
              <p className="rounded-md border border-amber-200 bg-amber-50 p-3 text-amber-800">
                Danışman, Yönetici&apos;den bağımsız çalışır. Güvenlik durdurmasını Yönetici
                tek başına kaldıramaz; yalnızca önceden yetkilendirilmiş insan kaldırabilir.
              </p>
            )}
            {isManager && (
              <p className="rounded-md border border-border bg-muted/50 p-3">
                Yönetici koordinatördür; sınırsız yetki anlamına gelmez. Kendi yetkisini
                genişletemez, başka ajana kendinde olmayan yetki veremez.
              </p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Performans göstergeleri</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <div className="flex justify-between text-sm mb-1.5 tabular-nums">
                <span>Tamamlanan</span>
                <span className="font-medium">
                  {ownDone} / {ownTasks.length}
                </span>
              </div>
              <div className="h-2 w-full bg-[#efe7de] rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#f04e23] transition-[width] duration-300"
                  style={{
                    width: `${ownTasks.length ? Math.round((ownDone / ownTasks.length) * 100) : 0}%`,
                  }}
                />
              </div>
            </div>
            <div className="text-xs text-muted-foreground">
              Görev geçmişi aşağıda listelenir. Bu değerler kurgusal demo verisidir.
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Görev geçmişi</CardTitle>
          <CardDescription>Bu çalışana atanmış görevler</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Görev</TableHead>
                <TableHead className="text-right">Öncelik</TableHead>
                <TableHead className="text-right">Durum</TableHead>
                <TableHead className="text-right">Sonuç</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {ownTasks.length === 0 && (
                <TableRow>
                  <TableCell colSpan={4} className="text-center text-muted-foreground py-6">
                    Bu çalışana atanmış görev yok.
                  </TableCell>
                </TableRow>
              )}
              {ownTasks.map((t) => (
                <TableRow key={t.id}>
                  <TableCell className="font-medium">{t.title}</TableCell>
                  <TableCell className="text-right text-xs">
                    <span className={t.priority === 'critical' ? 'text-red-600 font-medium' : 'text-muted-foreground'}>
                      {PRIORITY_LABELS[t.priority]}
                    </span>
                  </TableCell>
                  <TableCell className="text-right text-xs">
                    <span className={t.status === 'done' ? 'text-emerald-700 font-medium' : 'text-amber-700 font-medium'}>
                      {STATUS_LABELS[t.status]}
                    </span>
                  </TableCell>
                  <TableCell className="text-right text-xs text-muted-foreground">
                    {t.result ?? '—'}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}
