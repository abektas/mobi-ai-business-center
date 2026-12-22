import { useEffect, useMemo, useState } from 'react'
import {
  AlertTriangle,
  ArrowRight,
  BookOpenCheck,
  Calendar,
  Check,
  CheckCircle2,
  ClipboardList,
  Copy,
  Gavel,
  LayoutGrid,
  Lightbulb,
  List,
  Lock,
  Package,
  PauseCircle,
  Pencil,
  Pin,
  Plus,
  Search,
  ShieldCheck,
  Sparkles,
  Trash2,
  Truck,
  X,
} from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/Table'
import {
  MEMORY_CATEGORY_LABELS,
  STATUS_LABELS,
  type Approval,
  type MemoryItem,
  type MemoryStatus,
  type Task,
} from '@/data/demoData'
import { getWorkerVisual } from '@/lib/workerAvatars'
import { useAuth } from '@/store/AuthStore'
import { useDemo } from '@/store/DemoStore'

const CATEGORY_KEYS = ['tedarikci', 'prosedur', 'urun', 'karar', 'deneyim'] as const
type CategoryKey = (typeof CATEGORY_KEYS)[number]

const CATEGORY_META: Record<
  CategoryKey,
  {
    label: string
    shortDesc: string
    icon: React.ElementType
    color: string
    softBg: string
    border: string
  }
> = {
  tedarikci: {
    label: 'Tedarikçi',
    shortDesc: 'Firma tercihleri',
    icon: Truck,
    color: '#2563EB',
    softBg: '#EFF6FF',
    border: '#BFDBFE',
  },
  prosedur: {
    label: 'Prosedür',
    shortDesc: 'İş ve ödeme kuralları',
    icon: BookOpenCheck,
    color: '#0D9488',
    softBg: '#F0FDFA',
    border: '#99F6E4',
  },
  urun: {
    label: 'Ürün',
    shortDesc: 'Standart ve özellik',
    icon: Package,
    color: '#7C3AED',
    softBg: '#F5F3FF',
    border: '#DDD6FE',
  },
  karar: {
    label: 'Karar',
    shortDesc: 'Yönetim ilkeleri',
    icon: Gavel,
    color: '#D97706',
    softBg: '#FFFBEB',
    border: '#FDE68A',
  },
  deneyim: {
    label: 'Deneyim',
    shortDesc: 'Öğrenilen dersler',
    icon: Lightbulb,
    color: '#EA580C',
    softBg: '#FFF7ED',
    border: '#FED7AA',
  },
}

const STATUS_META: Record<
  MemoryStatus,
  {
    label: string
    icon: React.ElementType
    className: string
  }
> = {
  active: {
    label: 'Geçerli',
    icon: CheckCircle2,
    className: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  },
  review: {
    label: 'Gözden Geçirilmeli',
    icon: AlertTriangle,
    className: 'bg-amber-50 text-amber-800 border-amber-200',
  },
  inactive: {
    label: 'Pasif',
    icon: PauseCircle,
    className: 'bg-slate-100 text-slate-600 border-slate-200',
  },
}

const DEPARTMENTS = [
  { key: 'yonetici', label: 'Yönetici', workerId: 'w-1' },
  { key: 'satis', label: 'Satış', workerId: 'w-3' },
  { key: 'finans', label: 'Finans', workerId: 'w-6' },
  { key: 'satin-alma', label: 'Satın Alma', workerId: 'w-7' },
  { key: 'uretim', label: 'Üretim', workerId: 'w-5' },
  { key: 'musteri', label: 'Müşteri İlişkileri', workerId: 'w-4' },
] as const

const DEPT_NORMALIZE: Record<string, (typeof DEPARTMENTS)[number]> = {
  yonetici: DEPARTMENTS[0],
  satis: DEPARTMENTS[1],
  finans: DEPARTMENTS[2],
  'satin-alma': DEPARTMENTS[3],
  'satın-alma': DEPARTMENTS[3],
  uretim: DEPARTMENTS[4],
  musteri: DEPARTMENTS[5],
}

function parseDepartments(raw: string): (typeof DEPARTMENTS)[number][] {
  const seen = new Set<string>()
  const out: (typeof DEPARTMENTS)[number][] = []
  for (const part of raw.split(',')) {
    const norm = part.trim().toLocaleLowerCase('tr-TR')
    const hit = DEPT_NORMALIZE[norm]
    if (hit && !seen.has(hit.key)) {
      seen.add(hit.key)
      out.push(hit)
    }
  }
  return out
}

function formatTurkishDate(iso: string): string {
  const parts = iso.split('-').map(Number)
  if (parts.length !== 3 || parts.some(Number.isNaN)) return iso
  const months = ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara']
  return `${parts[2]} ${months[parts[1] - 1] ?? ''} ${parts[0]}`
}

function daysSince(iso: string): number {
  const ms = Date.parse(iso)
  if (Number.isNaN(ms)) return 0
  return Math.max(0, Math.floor((Date.now() - ms) / (1000 * 60 * 60 * 24)))
}

function getCategoryMeta(category: string) {
  return (
    CATEGORY_META[category as CategoryKey] ?? {
      label: MEMORY_CATEGORY_LABELS[category] ?? category,
      shortDesc: 'Genel kayıt',
      icon: BookOpenCheck,
      color: '#475569',
      softBg: '#F8FAFC',
      border: '#E2E8F0',
    }
  )
}

function findRelatedRecords(
  item: MemoryItem,
  tasks: Task[],
  approvals: Approval[],
): { kind: 'task' | 'approval'; id: string; title: string; status: string }[] {
  const keywords = `${item.title} ${item.goldenRule ?? ''} ${item.summary ?? ''}`
    .toLocaleLowerCase('tr-TR')
    .split(/[\s—,.%()]+/)
    .filter((w) => w.length >= 5)

  const hits: { kind: 'task' | 'approval'; id: string; title: string; status: string }[] = []

  for (const a of approvals) {
    const hay = `${a.title} ${a.requestedBy} ${a.scope}`.toLocaleLowerCase('tr-TR')
    if (keywords.some((k) => hay.includes(k))) {
      hits.push({
        kind: 'approval',
        id: a.id,
        title: a.title,
        status: STATUS_LABELS[a.status] ?? a.status,
      })
    }
  }

  for (const t of tasks) {
    const hay = `${t.title} ${t.description} ${t.ownerName}`.toLocaleLowerCase('tr-TR')
    if (keywords.some((k) => hay.includes(k))) {
      hits.push({
        kind: 'task',
        id: t.id,
        title: t.title,
        status: STATUS_LABELS[t.status] ?? t.status,
      })
    }
  }

  // Eğer anahtar kelime doğrudan eşleşmezse departmana göre eşleşen son kaydı göster
  if (hits.length === 0) {
    const deptLabels = parseDepartments(item.access).map((d) => d.label.toLocaleLowerCase('tr-TR'))
    for (const t of tasks) {
      const owner = t.ownerName.toLocaleLowerCase('tr-TR')
      if (deptLabels.some((lbl) => owner.includes(lbl))) {
        hits.push({
          kind: 'task',
          id: t.id,
          title: t.title,
          status: STATUS_LABELS[t.status] ?? t.status,
        })
      }
    }
  }

  return hits.slice(0, 3)
}

export function MemoryPage() {
  const { memory, tasks, approvals, addMemory, updateMemory, togglePinMemory, removeMemory } = useDemo()
  const { currentUser } = useAuth()

  const [query, setQuery] = useState('')
  const [category, setCategory] = useState<'all' | CategoryKey>('all')
  const [deptFilter, setDeptFilter] = useState<string>('all')
  const [statusFilter, setStatusFilter] = useState<'all' | MemoryStatus>('all')
  const [view, setView] = useState<'cards' | 'table'>('cards')
  const [sortBy, setSortBy] = useState<'newest' | 'title'>('newest')

  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [editing, setEditing] = useState(false)
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const [showAddModal, setShowAddModal] = useState(false)

  // Düzenleme state'i
  const [editTitle, setEditTitle] = useState('')
  const [editGoldenRule, setEditGoldenRule] = useState('')
  const [editSummary, setEditSummary] = useState('')
  const [editScenario, setEditScenario] = useState('')
  const [editUsage, setEditUsage] = useState('')
  const [editCategory, setEditCategory] = useState<CategoryKey>('karar')
  const [editStatus, setEditStatus] = useState<MemoryStatus>('active')
  const [editDepts, setEditDepts] = useState<string[]>(['yonetici'])

  // Yeni bilgi ekleme formu
  const [newTitle, setNewTitle] = useState('')
  const [newGoldenRule, setNewGoldenRule] = useState('')
  const [newCategory, setNewCategory] = useState<CategoryKey>('karar')
  const [newSummary, setNewSummary] = useState('')
  const [newScenario, setNewScenario] = useState('')
  const [newUsage, setNewUsage] = useState('')
  const [newPinned, setNewPinned] = useState(false)
  const [newDepts, setNewDepts] = useState<string[]>(['yonetici'])

  const selectedItem = useMemo(
    () => (selectedId ? memory.find((m) => m.id === selectedId) ?? null : null),
    [memory, selectedId],
  )

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (editing) setEditing(false)
        else {
          setSelectedId(null)
          setShowAddModal(false)
        }
      }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [editing])

  const openDetail = (item: MemoryItem) => {
    setSelectedId(item.id)
    setEditing(false)
  }

  const startEdit = (item: MemoryItem) => {
    setEditTitle(item.title)
    setEditGoldenRule(item.goldenRule ?? '')
    setEditSummary(item.summary ?? '')
    setEditScenario(item.exampleScenario ?? '')
    setEditUsage(item.usage ?? '')
    setEditCategory((CATEGORY_KEYS.includes(item.category as CategoryKey) ? item.category : 'karar') as CategoryKey)
    setEditStatus(item.status ?? 'active')
    const parsed = parseDepartments(item.access).map((d) => d.key)
    setEditDepts(parsed.length ? parsed : ['yonetici'])
    setEditing(true)
  }

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedItem || !editTitle.trim()) return
    updateMemory(selectedItem.id, {
      title: editTitle.trim(),
      goldenRule: editGoldenRule.trim() || undefined,
      summary: editSummary.trim() || undefined,
      exampleScenario: editScenario.trim() || undefined,
      usage: editUsage.trim() || undefined,
      category: editCategory,
      status: editStatus,
      access: editDepts.join(', '),
    })
    setEditing(false)
  }

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = {}
    for (const key of CATEGORY_KEYS) counts[key] = 0
    for (const m of memory) counts[m.category] = (counts[m.category] ?? 0) + 1
    return counts
  }, [memory])

  const reviewCount = useMemo(
    () => memory.filter((m) => (m.status ?? 'active') === 'review').length,
    [memory],
  )

  const results = useMemo(() => {
    const needle = query.trim().toLocaleLowerCase('tr-TR')
    const filtered = memory.filter((m) => {
      if (category !== 'all' && m.category !== category) return false
      if (statusFilter !== 'all' && (m.status ?? 'active') !== statusFilter) return false
      if (deptFilter !== 'all') {
        const depts = parseDepartments(m.access)
        if (!depts.some((d) => d.key === deptFilter)) return false
      }
      if (!needle) return true
      const accessReadable = parseDepartments(m.access)
        .map((d) => d.label)
        .join(' ')
      return [
        m.title,
        m.goldenRule ?? '',
        m.summary ?? '',
        m.exampleScenario ?? '',
        m.usage ?? '',
        MEMORY_CATEGORY_LABELS[m.category] ?? m.category,
        m.source,
        accessReadable,
      ]
        .join(' ')
        .toLocaleLowerCase('tr-TR')
        .includes(needle)
    })
    return [...filtered].sort((a, b) => {
      if (sortBy === 'title') return a.title.localeCompare(b.title, 'tr-TR')
      return b.date.localeCompare(a.date)
    })
  }, [memory, query, category, deptFilter, statusFilter, sortBy])

  const pinnedItems = useMemo(() => results.filter((m) => m.pinned), [results])
  const regularItems = useMemo(() => results.filter((m) => !m.pinned), [results])

  const handleCopy = async (item: MemoryItem) => {
    const text = [
      item.title,
      item.goldenRule ? `Altın kural: ${item.goldenRule}` : '',
      item.summary ?? '',
      item.exampleScenario ? `Örnek: ${item.exampleScenario}` : '',
    ]
      .filter(Boolean)
      .join('\n')
    try {
      await navigator.clipboard.writeText(text)
      setCopiedId(item.id)
      window.setTimeout(() => setCopiedId(null), 1800)
    } catch {
      setCopiedId(null)
    }
  }

  const toggleInList = (list: string[], key: string): string[] =>
    list.includes(key)
      ? list.length > 1
        ? list.filter((k) => k !== key)
        : list
      : [...list, key]

  const handleCreateMemory = (e: React.FormEvent) => {
    e.preventDefault()
    if (!newTitle.trim() || !newSummary.trim()) return
    addMemory({
      title: newTitle.trim(),
      goldenRule: newGoldenRule.trim() || undefined,
      category: newCategory,
      source: currentUser?.name ?? 'İşletme Yetkilisi',
      access: newDepts.join(', '),
      summary: newSummary.trim(),
      exampleScenario: newScenario.trim() || undefined,
      usage: newUsage.trim() || undefined,
      status: 'active',
      pinned: newPinned,
    })
    setNewTitle('')
    setNewGoldenRule('')
    setNewSummary('')
    setNewScenario('')
    setNewUsage('')
    setNewPinned(false)
    setNewCategory('karar')
    setNewDepts(['yonetici'])
    setShowAddModal(false)
  }

  const renderCard = (m: MemoryItem, highlightPinned = false) => {
    const meta = getCategoryMeta(m.category)
    const Icon = meta.icon
    const statusKey: MemoryStatus = m.status ?? 'active'
    const sMeta = STATUS_META[statusKey]
    const SIcon = sMeta.icon
    const depts = parseDepartments(m.access)
    const ageDays = daysSince(m.date)
    const showStaleHint = statusKey === 'active' && ageDays >= 150

    return (
      <article
        key={m.id}
        className={`group rounded-2xl border bg-card p-5 flex flex-col gap-3.5 transition-all hover:border-primary/45 hover:shadow-[0_14px_32px_-20px_rgba(37,99,235,0.28)] ${
          highlightPinned ? 'border-primary/35 ring-1 ring-primary/10' : 'border-border'
        } ${statusKey === 'inactive' ? 'opacity-75' : ''}`}
      >
        {/* Üst satır: Kategori + Durum + Sabitle düğmesi */}
        <div className="flex items-start justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <span
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold"
              style={{
                backgroundColor: meta.softBg,
                color: meta.color,
                border: `1px solid ${meta.border}`,
              }}
            >
              <Icon size={11} />
              {meta.label}
            </span>
            <span
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10.5px] font-semibold border ${sMeta.className}`}
            >
              <SIcon size={10} />
              {sMeta.label}
            </span>
          </div>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation()
              togglePinMemory(m.id)
            }}
            title={m.pinned ? 'Sabitlemeyi kaldır' : 'Kritik kural olarak üste sabitle'}
            aria-label={m.pinned ? 'Sabitlemeyi kaldır' : 'Üste sabitle'}
            className={`p-1.5 rounded-lg transition-colors shrink-0 ${
              m.pinned
                ? 'bg-primary/10 text-primary'
                : 'text-slate-400 hover:bg-slate-100 hover:text-slate-700'
            }`}
          >
            <Pin size={14} className={m.pinned ? 'fill-primary' : ''} />
          </button>
        </div>

        {/* Tıklanabilir ana içerik */}
        <button
          type="button"
          onClick={() => openDetail(m)}
          className="text-left space-y-2.5 flex-1 focus-visible:outline-none"
        >
          <div>
            <h3 className="text-[15px] font-semibold text-foreground leading-snug group-hover:text-primary transition-colors">
              {m.title}
            </h3>
            {m.goldenRule && (
              <p className="mt-1.5 text-xs font-semibold text-slate-900 bg-slate-50 border-l-2 border-primary pl-2.5 py-1 rounded-r-md">
                {m.goldenRule}
              </p>
            )}
          </div>

          {m.exampleScenario && (
            <p className="text-[11.5px] text-slate-600 leading-relaxed flex items-start gap-1.5">
              <ArrowRight size={12} className="text-primary shrink-0 mt-0.5" />
              <span className="line-clamp-2">{m.exampleScenario}</span>
            </p>
          )}
        </button>

        {/* Alt satır: Kim biliyor (AI avatarları) + tarih */}
        <div className="pt-3 border-t border-border/80 flex items-center justify-between gap-2 mt-auto">
          <div className="flex items-center gap-2 min-w-0">
            <div className="flex -space-x-1.5 shrink-0">
              {depts.slice(0, 3).map((d) => {
                const vis = getWorkerVisual(d.workerId, d.label)
                return (
                  <div
                    key={d.key}
                    title={d.label}
                    className="h-6 w-6 rounded-full overflow-hidden ring-2 ring-white bg-slate-200"
                  >
                    <img
                      src={vis.src}
                      alt={d.label}
                      className={`h-full w-full ${vis.imgClassName}`}
                    />
                  </div>
                )
              })}
            </div>
            <span className="text-[11px] text-muted-foreground truncate">
              {depts.map((d) => d.label).join(', ')}
            </span>
          </div>

          <span
            className={`inline-flex items-center gap-1 text-[10.5px] tabular-nums shrink-0 ${
              showStaleHint ? 'text-amber-700 font-medium' : 'text-muted-foreground'
            }`}
            title={showStaleHint ? 'Bu kayıt 5 aydan uzun süredir güncellenmemiş' : undefined}
          >
            <Calendar size={10} />
            {formatTurkishDate(m.date)}
          </span>
        </div>
      </article>
    )
  }

  return (
    <div className="space-y-6">
      {/* Üst Başlık ve Kategori Özeti Bandı */}
      <section className="tasks-orbit-bg rounded-2xl border border-border px-5 py-6 sm:px-7 sm:py-7">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-1.5 max-w-2xl">
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-primary">
              Kurumsal Bilgi Merkezi
            </p>
            <h1 className="font-editorial text-[clamp(2.1rem,3.6vw,3rem)] font-medium leading-[1.04] tracking-[-0.02em] text-slate-900">
              Şirket Hafızası
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              Her kural için tek satırlık özet, somut örnek senaryo ve hangi AI çalışanının bu bilgiyi kullandığını tek bakışta görün.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 self-start md:self-auto shrink-0">
            {reviewCount > 0 && (
              <button
                type="button"
                onClick={() => setStatusFilter(statusFilter === 'review' ? 'all' : 'review')}
                className="h-10 px-3.5 rounded-full border border-amber-300 bg-amber-50 text-amber-800 text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-amber-100 transition-colors"
              >
                <AlertTriangle size={14} />
                {reviewCount} kural gözden geçirilmeli
              </button>
            )}
            <Button
              type="button"
              onClick={() => setShowAddModal(true)}
              className="gap-2 rounded-full h-10 px-5"
            >
              <Plus size={16} />
              Yeni Bilgi Ekle
            </Button>
          </div>
        </div>

        {/* Tıklanabilir Kategori Özet Kartları */}
        <div className="mt-6 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          {CATEGORY_KEYS.map((key) => {
            const meta = CATEGORY_META[key]
            const Icon = meta.icon
            const active = category === key
            return (
              <button
                key={key}
                type="button"
                onClick={() => setCategory(active ? 'all' : key)}
                aria-pressed={active}
                className={`text-left rounded-xl border p-3.5 transition-all bg-white/95 hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                  active ? 'shadow-sm ring-1' : 'border-slate-200/90 hover:border-slate-300'
                }`}
                style={
                  active
                    ? {
                        borderColor: meta.color,
                        boxShadow: `0 8px 20px -12px ${meta.color}66`,
                      }
                    : undefined
                }
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className="h-8 w-8 rounded-lg flex items-center justify-center shrink-0"
                    style={{ backgroundColor: meta.softBg, color: meta.color }}
                  >
                    <Icon size={16} />
                  </span>
                  <span
                    className="text-xl font-bold tabular-nums text-slate-900"
                    style={active ? { color: meta.color } : undefined}
                  >
                    {categoryCounts[key] ?? 0}
                  </span>
                </div>
                <div className="mt-2.5">
                  <div className="text-xs font-semibold text-slate-900">{meta.label}</div>
                  <div className="text-[11px] text-slate-500 leading-snug mt-0.5">
                    {meta.shortDesc}
                  </div>
                </div>
              </button>
            )
          })}
        </div>
      </section>

      {/* "Kim Neyi Biliyor?" Departman / Ajan Filtresi */}
      <section className="rounded-xl border border-border bg-card px-4 py-3 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground mr-1">
            Kim neyi biliyor:
          </span>
          <button
            type="button"
            onClick={() => setDeptFilter('all')}
            className={`h-8 px-3 rounded-full text-xs font-medium border transition-colors ${
              deptFilter === 'all'
                ? 'bg-primary text-white border-primary'
                : 'bg-background text-muted-foreground border-border hover:text-foreground'
            }`}
          >
            Tümü
          </button>
          {DEPARTMENTS.filter((d) => d.key !== 'musteri').map((dept) => {
            const active = deptFilter === dept.key
            const vis = getWorkerVisual(dept.workerId, dept.label)
            return (
              <button
                key={dept.key}
                type="button"
                onClick={() => setDeptFilter(active ? 'all' : dept.key)}
                className={`h-8 pl-1 pr-3 rounded-full text-xs font-medium border inline-flex items-center gap-1.5 transition-colors ${
                  active
                    ? 'bg-primary text-white border-primary'
                    : 'bg-background text-foreground border-border hover:bg-muted'
                }`}
              >
                <span className="h-6 w-6 rounded-full overflow-hidden shrink-0 bg-slate-200">
                  <img
                    src={vis.src}
                    alt={dept.label}
                    className={`h-full w-full ${vis.imgClassName}`}
                  />
                </span>
                {dept.label}
              </button>
            )
          })}
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'all' | MemoryStatus)}
          aria-label="Durum filtresi"
          className="h-8 rounded-lg border border-input bg-background px-2.5 text-xs font-medium text-foreground self-start lg:self-auto"
        >
          <option value="all">Tüm durumlar</option>
          <option value="active">Yalnızca geçerli</option>
          <option value="review">Gözden geçirilmeli</option>
          <option value="inactive">Pasif kayıtlar</option>
        </select>
      </section>

      {/* Arama ve Görünüm Araç Çubuğu */}
      <section className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Başlık, altın kural, senaryo veya departman ara…"
            className="pl-9 pr-8 bg-card"
            aria-label="Hafıza içinde ara"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Aramayı temizle"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5"
            >
              <X size={14} />
            </button>
          )}
        </div>

        <div className="flex items-center justify-between sm:justify-end gap-3">
          <span className="text-xs text-muted-foreground tabular-nums" role="status">
            {results.length} kayıt gösteriliyor
          </span>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'newest' | 'title')}
            aria-label="Sıralama ölçütü"
            className="h-9 rounded-md border border-input bg-card px-2.5 text-xs font-medium text-foreground"
          >
            <option value="newest">En yeni</option>
            <option value="title">Ada göre (A–Z)</option>
          </select>

          <div
            className="inline-flex p-0.5 rounded-lg border border-border bg-card"
            role="group"
            aria-label="Görünüm seçimi"
          >
            <button
              type="button"
              onClick={() => setView('cards')}
              aria-pressed={view === 'cards'}
              title="Kart görünümü"
              className={`h-8 w-8 rounded-md flex items-center justify-center transition-colors ${
                view === 'cards' ? 'bg-primary text-white' : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <LayoutGrid size={15} />
            </button>
            <button
              type="button"
              onClick={() => setView('table')}
              aria-pressed={view === 'table'}
              title="Liste görünümü"
              className={`h-8 w-8 rounded-md flex items-center justify-center transition-colors ${
                view === 'table' ? 'bg-primary text-white' : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <List size={15} />
            </button>
          </div>
        </div>
      </section>

      {/* İçerik Alanı */}
      {results.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-card px-6 py-14 text-center space-y-3">
          <p className="text-sm font-medium text-foreground">
            Seçtiğiniz filtrelere uygun şirket bilgisi bulunamadı.
          </p>
          <div className="flex items-center justify-center gap-2 pt-1">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                setQuery('')
                setCategory('all')
                setDeptFilter('all')
                setStatusFilter('all')
              }}
            >
              Tüm Filtreleri Temizle
            </Button>
            <Button type="button" size="sm" onClick={() => setShowAddModal(true)} className="gap-1.5">
              <Plus size={14} /> Yeni Bilgi Ekle
            </Button>
          </div>
        </div>
      ) : view === 'cards' ? (
        <div className="space-y-6">
          {pinnedItems.length > 0 && (
            <section className="space-y-3">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-primary px-0.5">
                <Pin size={13} className="fill-primary" />
                Sabitlenen Kritik Kurallar ({pinnedItems.length})
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {pinnedItems.map((m) => renderCard(m, true))}
              </div>
            </section>
          )}

          {regularItems.length > 0 && (
            <section className="space-y-3">
              {pinnedItems.length > 0 && (
                <div className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground px-0.5">
                  Diğer Hafıza Kayıtları ({regularItems.length})
                </div>
              )}
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {regularItems.map((m) => renderCard(m, false))}
              </div>
            </section>
          )}
        </div>
      ) : (
        <div className="rounded-2xl border border-border bg-card overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Altın Kural / Bilgi</TableHead>
                <TableHead>Kategori</TableHead>
                <TableHead>Durum</TableHead>
                <TableHead>Kullanan Departmanlar</TableHead>
                <TableHead className="text-right">Tarih</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {results.map((m) => {
                const meta = getCategoryMeta(m.category)
                const sMeta = STATUS_META[m.status ?? 'active']
                const depts = parseDepartments(m.access)
                return (
                  <TableRow
                    key={m.id}
                    className="cursor-pointer hover:bg-muted/50"
                    onClick={() => openDetail(m)}
                  >
                    <TableCell className="max-w-md">
                      <div className="flex items-center gap-1.5 font-semibold text-foreground text-sm">
                        {m.pinned && <Pin size={12} className="text-primary fill-primary shrink-0" />}
                        <span>{m.title}</span>
                      </div>
                      {(m.goldenRule || m.summary) && (
                        <div className="text-xs text-muted-foreground line-clamp-1 mt-0.5">
                          {m.goldenRule ?? m.summary}
                        </div>
                      )}
                    </TableCell>
                    <TableCell>
                      <span
                        className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold"
                        style={{
                          backgroundColor: meta.softBg,
                          color: meta.color,
                          border: `1px solid ${meta.border}`,
                        }}
                      >
                        {meta.label}
                      </span>
                    </TableCell>
                    <TableCell>
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-md text-[10.5px] font-semibold border ${sMeta.className}`}
                      >
                        {sMeta.label}
                      </span>
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-wrap gap-1">
                        {depts.map((d) => (
                          <span
                            key={d.key}
                            className="px-2 py-0.5 rounded bg-slate-100 text-[10.5px] font-medium text-slate-700"
                          >
                            {d.label}
                          </span>
                        ))}
                      </div>
                    </TableCell>
                    <TableCell className="text-right text-xs text-muted-foreground tabular-nums whitespace-nowrap">
                      {formatTurkishDate(m.date)}
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        </div>
      )}

      {/* Güvenlik Notu */}
      <div className="flex items-start gap-2.5 rounded-xl border border-border bg-card/80 px-4 py-3 text-xs text-muted-foreground">
        <Lock size={14} className="mt-0.5 shrink-0 text-primary" />
        <span>
          Müşteriler arası bilgi paylaşımı yapılmaz. Yaptığınız tüm ekleme, sabitleme ve düzenlemeler bu tarayıcıda kalıcı olarak saklanır.
        </span>
      </div>

      {/* Kayıt Detay & Düzenleme Modalı */}
      {selectedItem && (() => {
        const meta = getCategoryMeta(selectedItem.category)
        const Icon = meta.icon
        const statusKey: MemoryStatus = selectedItem.status ?? 'active'
        const sMeta = STATUS_META[statusKey]
        const SIcon = sMeta.icon
        const depts = parseDepartments(selectedItem.access)
        const related = findRelatedRecords(selectedItem, tasks, approvals)
        const ageDays = daysSince(selectedItem.date)

        return (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/45 backdrop-blur-[2px]"
            role="dialog"
            aria-modal="true"
            onClick={() => {
              setSelectedId(null)
              setEditing(false)
            }}
          >
            <div
              className="w-full max-w-xl rounded-2xl border border-slate-200 bg-white shadow-xl overflow-hidden max-h-[90vh] flex flex-col"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="px-6 pt-5 pb-4 border-b border-slate-100 flex items-start justify-between gap-3 shrink-0">
                <div className="space-y-2 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span
                      className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-[11px] font-semibold"
                      style={{
                        backgroundColor: meta.softBg,
                        color: meta.color,
                        border: `1px solid ${meta.border}`,
                      }}
                    >
                      <Icon size={12} />
                      {meta.label}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10.5px] font-semibold border ${sMeta.className}`}
                    >
                      <SIcon size={11} />
                      {sMeta.label}
                    </span>
                    <span className="text-[11px] font-medium text-slate-400 uppercase tabular-nums">
                      {selectedItem.id} · {formatTurkishDate(selectedItem.date)}
                    </span>
                  </div>
                  <h2 className="font-editorial text-[26px] leading-[1.12] text-slate-900">
                    {editing ? 'Kaydı Düzenle' : selectedItem.title}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedId(null)
                    setEditing(false)
                  }}
                  aria-label="Kapat"
                  className="p-1.5 -mr-1.5 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-600 shrink-0"
                >
                  <X size={18} />
                </button>
              </div>

              {editing ? (
                <form onSubmit={handleSaveEdit} className="px-6 py-5 space-y-3.5 overflow-y-auto">
                  <div className="space-y-1">
                    <label className="text-xs font-medium text-slate-700 block">Başlık</label>
                    <Input value={editTitle} onChange={(e) => setEditTitle(e.target.value)} required />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-medium text-slate-700 block">
                      Altın Kural (tek satırlık özet)
                    </label>
                    <Input
                      value={editGoldenRule}
                      onChange={(e) => setEditGoldenRule(e.target.value)}
                      placeholder="Örn. Standart satışta en fazla 30 gün vade uygulanır."
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="text-xs font-medium text-slate-700 block">Kategori</label>
                      <select
                        value={editCategory}
                        onChange={(e) => setEditCategory(e.target.value as CategoryKey)}
                        className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                      >
                        {CATEGORY_KEYS.map((k) => (
                          <option key={k} value={k}>
                            {CATEGORY_META[k].label}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-medium text-slate-700 block">Durum</label>
                      <select
                        value={editStatus}
                        onChange={(e) => setEditStatus(e.target.value as MemoryStatus)}
                        className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                      >
                        <option value="active">Geçerli</option>
                        <option value="review">Gözden Geçirilmeli</option>
                        <option value="inactive">Pasif</option>
                      </select>
                    </div>
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-medium text-slate-700 block">Açıklama</label>
                    <textarea
                      value={editSummary}
                      onChange={(e) => setEditSummary(e.target.value)}
                      rows={3}
                      className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-medium text-slate-700 block">
                      Örnek Senaryo (Durum → AI davranışı)
                    </label>
                    <Input
                      value={editScenario}
                      onChange={(e) => setEditScenario(e.target.value)}
                      placeholder="Örn. Müşteri 45 gün vade isterse → onaya düşürür."
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-medium text-slate-700 block">
                      Erişebilen Departmanlar
                    </label>
                    <div className="flex flex-wrap gap-1.5">
                      {DEPARTMENTS.map((dept) => {
                        const active = editDepts.includes(dept.key)
                        return (
                          <button
                            key={dept.key}
                            type="button"
                            onClick={() => setEditDepts((prev) => toggleInList(prev, dept.key))}
                            className={`px-2.5 py-1 rounded-md text-xs font-medium border transition-colors ${
                              active
                                ? 'bg-primary text-white border-primary'
                                : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                            }`}
                          >
                            {dept.label}
                          </button>
                        )
                      })}
                    </div>
                  </div>
                  <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                    <Button type="button" variant="ghost" onClick={() => setEditing(false)}>
                      Vazgeç
                    </Button>
                    <Button type="submit">Değişiklikleri Kaydet</Button>
                  </div>
                </form>
              ) : (
                <>
                  <div className="px-6 py-5 space-y-4 overflow-y-auto">
                    {ageDays >= 150 && statusKey === 'active' && (
                      <div className="flex items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-800">
                        <span className="flex items-center gap-2">
                          <AlertTriangle size={14} className="shrink-0" />
                          Bu kayıt yaklaşık {Math.floor(ageDays / 30)} aydır güncellenmemiş.
                        </span>
                        <button
                          type="button"
                          onClick={() => updateMemory(selectedItem.id, { status: 'review' })}
                          className="font-semibold underline shrink-0"
                        >
                          İncelemeye al
                        </button>
                      </div>
                    )}

                    {selectedItem.goldenRule && (
                      <div className="rounded-xl border-l-4 border-primary bg-slate-50 px-4 py-3">
                        <div className="text-[10.5px] font-semibold uppercase tracking-wider text-primary mb-0.5">
                          Altın Kural
                        </div>
                        <p className="text-sm font-semibold text-slate-900">
                          {selectedItem.goldenRule}
                        </p>
                      </div>
                    )}

                    <div className="space-y-1">
                      <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                        Kayıt Açıklaması
                      </div>
                      <p className="text-sm text-slate-700 leading-relaxed">
                        {selectedItem.summary ?? 'Bu kayıt için açıklama girilmemiş.'}
                      </p>
                    </div>

                    {selectedItem.exampleScenario && (
                      <div className="rounded-xl border border-primary/20 bg-primary/[0.04] p-4 space-y-1">
                        <div className="flex items-center gap-1.5 text-[11px] font-semibold text-primary">
                          <Sparkles size={13} />
                          Örnek Senaryo
                        </div>
                        <p className="text-xs sm:text-[13px] text-slate-800 leading-relaxed">
                          {selectedItem.exampleScenario}
                        </p>
                      </div>
                    )}

                    {selectedItem.usage && (
                      <div className="text-xs text-slate-600 leading-relaxed">
                        <strong className="text-slate-900">Kullanım notu:</strong> {selectedItem.usage}
                      </div>
                    )}

                    {/* Kullanım Geçmişi */}
                    <div className="space-y-2">
                      <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                        İlgili Görev ve Onaylar
                      </div>
                      {related.length === 0 ? (
                        <p className="text-xs text-slate-500">
                          Bu kayıtla doğrudan eşleşen aktif görev veya onay bulunmuyor.
                        </p>
                      ) : (
                        <div className="space-y-1.5">
                          {related.map((r) => (
                            <div
                              key={`${r.kind}-${r.id}`}
                              className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50/60 px-3 py-2 text-xs"
                            >
                              <span className="flex items-center gap-2 min-w-0 text-slate-800 font-medium">
                                {r.kind === 'approval' ? (
                                  <ShieldCheck size={13} className="text-amber-600 shrink-0" />
                                ) : (
                                  <ClipboardList size={13} className="text-primary shrink-0" />
                                )}
                                <span className="truncate">{r.title}</span>
                              </span>
                              <span className="text-[10.5px] text-slate-500 shrink-0">
                                {r.status}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Kaynak + Kim biliyor */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                      <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 space-y-1">
                        <div className="text-[10.5px] font-semibold uppercase tracking-wider text-slate-400">
                          Kaydı Ekleyen
                        </div>
                        <div className="text-xs font-semibold text-slate-900">
                          {selectedItem.source}
                        </div>
                      </div>
                      <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 space-y-1.5">
                        <div className="text-[10.5px] font-semibold uppercase tracking-wider text-slate-400">
                          Bu Kuralı Bilen AI Çalışanlar
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {depts.map((d) => {
                            const vis = getWorkerVisual(d.workerId, d.label)
                            return (
                              <span
                                key={d.key}
                                className="inline-flex items-center gap-1.5 pl-1 pr-2 py-0.5 rounded-full bg-white border border-slate-200 text-[10.5px] font-medium text-slate-700"
                              >
                                <img
                                  src={vis.src}
                                  alt={d.label}
                                  className={`h-4 w-4 rounded-full object-cover object-top`}
                                />
                                {d.label}
                              </span>
                            )
                          })}
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="px-6 py-3.5 border-t border-slate-100 bg-slate-50/60 flex flex-wrap items-center justify-between gap-2 shrink-0">
                    <div className="flex items-center gap-1.5">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="h-8 px-2.5 gap-1.5 text-xs"
                        onClick={() => togglePinMemory(selectedItem.id)}
                      >
                        <Pin size={12} className={selectedItem.pinned ? 'fill-primary text-primary' : ''} />
                        {selectedItem.pinned ? 'Sabit' : 'Sabitle'}
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="h-8 px-2.5 gap-1.5 text-xs"
                        onClick={() => startEdit(selectedItem)}
                      >
                        <Pencil size={12} />
                        Düzenle
                      </Button>
                      {selectedItem.isCustom && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="text-destructive hover:bg-destructive/10 h-8 px-2 gap-1 text-xs"
                          onClick={() => {
                            removeMemory(selectedItem.id)
                            setSelectedId(null)
                          }}
                        >
                          <Trash2 size={12} />
                          Sil
                        </Button>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="h-8 px-3 gap-1.5 text-xs"
                        onClick={() => handleCopy(selectedItem)}
                      >
                        {copiedId === selectedItem.id ? (
                          <>
                            <Check size={12} /> Kopyalandı
                          </>
                        ) : (
                          <>
                            <Copy size={12} /> Kopyala
                          </>
                        )}
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        className="h-8 px-3.5 text-xs"
                        onClick={() => setSelectedId(null)}
                      >
                        Tamam
                      </Button>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        )
      })()}

      {/* Yeni Bilgi Ekleme Modalı */}
      {showAddModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/45 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          onClick={() => setShowAddModal(false)}
        >
          <div
            className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white shadow-xl overflow-hidden max-h-[90vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 pt-5 pb-4 border-b border-slate-100 flex items-start justify-between shrink-0">
              <div>
                <h2 className="text-lg font-semibold text-slate-900">Yeni Şirket Bilgisi Ekle</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  AI çalışanların dikkate alacağı kural, tercih veya örnek senaryoyu kaydedin
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                aria-label="Kapat"
                className="p-1.5 -mr-1.5 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleCreateMemory} className="px-6 py-5 space-y-3.5 overflow-y-auto">
              <div className="space-y-1">
                <label htmlFor="mem-title" className="text-xs font-medium text-slate-700 block">
                  Başlık
                </label>
                <Input
                  id="mem-title"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="Örn. Kargo teslimat süresi — 3 iş günü"
                  required
                />
              </div>

              <div className="space-y-1">
                <label htmlFor="mem-golden" className="text-xs font-medium text-slate-700 block">
                  Altın Kural <span className="text-slate-400 font-normal">(Tek satırlık net özet)</span>
                </label>
                <Input
                  id="mem-golden"
                  value={newGoldenRule}
                  onChange={(e) => setNewGoldenRule(e.target.value)}
                  placeholder="Örn. Tüm siparişler en geç 3 iş gününde kargoya verilir."
                />
              </div>

              <div className="space-y-1">
                <span className="text-xs font-medium text-slate-700 block">Kategori</span>
                <div className="flex flex-wrap gap-1.5">
                  {CATEGORY_KEYS.map((key) => {
                    const meta = CATEGORY_META[key]
                    const active = newCategory === key
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setNewCategory(key)}
                        className="px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors"
                        style={
                          active
                            ? {
                                backgroundColor: meta.softBg,
                                color: meta.color,
                                borderColor: meta.color,
                              }
                            : {
                                backgroundColor: '#FFFFFF',
                                color: '#475569',
                                borderColor: '#E2E8F0',
                              }
                        }
                      >
                        {meta.label}
                      </button>
                    )
                  })}
                </div>
              </div>

              <div className="space-y-1">
                <label htmlFor="mem-summary" className="text-xs font-medium text-slate-700 block">
                  Açıklama
                </label>
                <textarea
                  id="mem-summary"
                  value={newSummary}
                  onChange={(e) => setNewSummary(e.target.value)}
                  rows={2}
                  placeholder="Bu kuralın ayrıntısını yazın…"
                  className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  required
                />
              </div>

              <div className="space-y-1">
                <label htmlFor="mem-scenario" className="text-xs font-medium text-slate-700 block">
                  Örnek Senaryo <span className="text-slate-400 font-normal">(İsteğe bağlı)</span>
                </label>
                <Input
                  id="mem-scenario"
                  value={newScenario}
                  onChange={(e) => setNewScenario(e.target.value)}
                  placeholder="Örn. Müşteri acil teslimat isterse → üretim ekibine bildirim açılır."
                />
              </div>

              <div className="space-y-1">
                <span className="text-xs font-medium text-slate-700 block">
                  Bu Kuralı Bilecek Departmanlar
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {DEPARTMENTS.map((dept) => {
                    const active = newDepts.includes(dept.key)
                    return (
                      <button
                        key={dept.key}
                        type="button"
                        onClick={() => setNewDepts((prev) => toggleInList(prev, dept.key))}
                        className={`px-2.5 py-1 rounded-md text-xs font-medium border transition-colors ${
                          active
                            ? 'bg-primary text-white border-primary'
                            : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        {dept.label}
                      </button>
                    )
                  })}
                </div>
              </div>

              <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={newPinned}
                  onChange={(e) => setNewPinned(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-primary focus:ring-primary"
                />
                Kritik kural olarak en üste sabitle
              </label>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                <Button type="button" variant="ghost" onClick={() => setShowAddModal(false)}>
                  Vazgeç
                </Button>
                <Button type="submit" className="gap-1.5">
                  <Plus size={14} />
                  Hafızaya Kaydet
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
