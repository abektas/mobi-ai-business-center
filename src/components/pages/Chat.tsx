import { useEffect, useMemo, useRef, useState } from 'react'
import {
  AlertTriangle,
  ArrowRight,
  BookOpenCheck,
  Check,
  CheckCircle2,
  ClipboardList,
  Clock,
  Pin,
  Plus,
  RotateCcw,
  Send,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Undo2,
  Users,
  X,
} from 'lucide-react'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import {
  MEMORY_CATEGORY_LABELS,
  PRIORITY_LABELS,
  REPORT_DATA,
  STATUS_LABELS,
  type Approval,
  type MemoryItem,
  type Task,
  type Worker,
} from '@/data/demoData'
import { getWorkerVisual } from '@/lib/workerAvatars'
import { useDemo } from '@/store/DemoStore'

const CHAT_STORAGE_KEY = 'mobi_ai_chat_history_v1'

interface SourceRef {
  kind: 'task' | 'approval' | 'memory' | 'worker'
  label: string
}

interface ChatMessage {
  id: string
  role: 'user' | 'assistant'
  agentId?: string
  agentName?: string
  text: string
  at: string
  sources?: SourceRef[]
  taskIds?: string[]
  approvalIds?: string[]
  memoryIds?: string[]
}

const AGENT_OPTIONS = [
  { id: 'w-1', label: 'Yönetici' },
  { id: 'w-3', label: 'Satış' },
  { id: 'w-6', label: 'Finans' },
  { id: 'w-5', label: 'Üretim' },
  { id: 'w-7', label: 'Satın Alma' },
  { id: 'w-4', label: 'Müşteri' },
  { id: 'w-2', label: 'Danışman' },
]

const QUICK_PROMPTS: { group: string; tone: string; text: string }[] = [
  {
    group: 'Görev Ata',
    tone: 'text-primary',
    text: "Satış Sorumlusu'na yüksek öncelikli görev ver: Müşteri D ziyareti planla",
  },
  {
    group: 'Onay',
    tone: 'text-amber-700',
    text: 'Bekleyen onay talepleri neler?',
  },
  {
    group: 'Onay Başlat',
    tone: 'text-amber-700',
    text: '18.500 TL satın alma siparişi için onay başlat',
  },
  {
    group: 'Hafıza',
    tone: 'text-violet-700',
    text: 'Müşteri 45 gün vade isterse ne yapmalıyız?',
  },
  {
    group: 'Hafıza',
    tone: 'text-violet-700',
    text: 'Yeni müşteriye ilk teklifte indirim kuralı nedir?',
  },
  {
    group: 'Özet',
    tone: 'text-emerald-700',
    text: 'Bugünkü işletme durumunu özetle',
  },
]

const PRIORITY_STYLE: Record<Task['priority'], string> = {
  critical: 'bg-red-50 text-red-700 border-red-200',
  high: 'bg-orange-50 text-orange-700 border-orange-200',
  medium: 'bg-blue-50 text-primary border-blue-200',
  low: 'bg-slate-100 text-slate-600 border-slate-200',
}

function nowTime(): string {
  return new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })
}

function tokenize(text: string): string[] {
  return text
    .toLocaleLowerCase('tr-TR')
    .split(/[^a-zçğıöşü0-9]+/i)
    .filter((w) => w.length >= 3)
}

function scoreMemory(query: string, item: MemoryItem): number {
  const q = query.toLocaleLowerCase('tr-TR')
  const tokens = tokenize(q)
  if (tokens.length === 0) return 0

  const title = item.title.toLocaleLowerCase('tr-TR')
  const golden = (item.goldenRule ?? '').toLocaleLowerCase('tr-TR')
  const summary = (item.summary ?? '').toLocaleLowerCase('tr-TR')
  const scenario = (item.exampleScenario ?? '').toLocaleLowerCase('tr-TR')
  const usage = (item.usage ?? '').toLocaleLowerCase('tr-TR')
  const catLabel = (MEMORY_CATEGORY_LABELS[item.category] ?? item.category).toLocaleLowerCase('tr-TR')

  let score = 0
  for (const tok of tokens) {
    // Türkçe ekler için kısa kök (ilk 4 karakter) desteği
    const stem = tok.length >= 5 ? tok.slice(0, 4) : tok
    if (title.includes(tok) || title.includes(stem)) score += 5
    if (golden.includes(tok) || golden.includes(stem)) score += 4
    if (scenario.includes(tok) || scenario.includes(stem)) score += 4
    if (summary.includes(tok) || summary.includes(stem)) score += 3
    if (usage.includes(tok) || usage.includes(stem)) score += 2
    if (catLabel.includes(tok) || catLabel.includes(stem)) score += 2
  }
  if (score > 0 && item.pinned) score += 2
  if (score > 0 && item.status === 'inactive') score -= 2
  return score
}

function findMatchingMemory(query: string, memory: MemoryItem[], limit = 3): MemoryItem[] {
  return memory
    .map((item) => ({ item, score: scoreMemory(query, item) }))
    .filter((x) => x.score >= 4)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((x) => x.item)
}

function parseAmountTL(text: string): number | null {
  const match = text.match(/(\d{1,3}(?:[.\s]\d{3})+|\d+)\s*(?:tl|₺|lira)/i)
  if (!match) return null
  const normalized = match[1].replace(/[.\s]/g, '')
  const val = Number(normalized)
  return Number.isFinite(val) && val > 0 ? val : null
}

function detectTargetWorker(text: string, workers: Worker[], fallbackId: string): Worker {
  const lower = text.toLocaleLowerCase('tr-TR')
  const keywordMap: [string[], string][] = [
    [['satış', 'satis', 'teklif'], 'w-3'],
    [['finans', 'tahsilat', 'fatura', 'ödeme', 'muhasebe'], 'w-6'],
    [['üretim', 'uretim', 'montaj', 'stok'], 'w-5'],
    [['satın alma', 'satin alma', 'tedarik'], 'w-7'],
    [['müşteri', 'musteri', 'şikayet', 'destek'], 'w-4'],
    [['pazarlama', 'kampanya', 'lead'], 'w-8'],
    [['raporlama', 'kpi'], 'w-9'],
    [['danışman', 'danisman', 'güvenlik', 'kural'], 'w-2'],
    [['yönetici', 'yonetici'], 'w-1'],
  ]
  for (const [keys, workerId] of keywordMap) {
    if (keys.some((k) => lower.includes(k))) {
      const found = workers.find((w) => w.id === workerId)
      if (found) return found
    }
  }
  return workers.find((w) => w.id === fallbackId) ?? workers[0]
}

function detectPriority(text: string): Task['priority'] {
  const lower = text.toLocaleLowerCase('tr-TR')
  if (lower.includes('kritik') || lower.includes('acil')) return 'critical'
  if (lower.includes('yüksek') || lower.includes('yuksek') || lower.includes('önemli')) return 'high'
  if (lower.includes('düşük') || lower.includes('dusuk')) return 'low'
  return 'medium'
}

function extractTaskTitle(raw: string): string {
  // İki nokta varsa sağ tarafı başlık olarak al
  const colonIdx = raw.indexOf(':')
  if (colonIdx !== -1 && raw.slice(colonIdx + 1).trim().length >= 3) {
    return raw.slice(colonIdx + 1).trim().replace(/^[“"']|[”"']$/g, '')
  }
  // Komut kalıplarını temizle
  const cleaned = raw
    .replace(/^(.*?(?:görev|gorev)\s*(?:ver|ata|aç|ac|oluştur|olustur|ekle)\s*[-–—]*)/i, '')
    .replace(/^(yeni\s*(?:görev|gorev)\s*[-–—]*)/i, '')
    .trim()
  return cleaned.length >= 3 ? cleaned : raw.trim()
}

function loadChatHistory(): ChatMessage[] | null {
  try {
    const raw = window.localStorage.getItem(CHAT_STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : null
  } catch {
    return null
  }
}

const SOURCE_ICON: Record<SourceRef['kind'], React.ElementType> = {
  task: ClipboardList,
  approval: ShieldCheck,
  memory: BookOpenCheck,
  worker: Users,
}

export function ChatPage() {
  const {
    workers,
    tasks,
    approvals,
    memory,
    approve,
    reject,
    reopenApproval,
    addTask,
    updateTaskStatus,
    addApproval,
  } = useDemo()

  const [selectedAgentId, setSelectedAgentId] = useState<string>('w-1')
  const [input, setInput] = useState('')
  const [typing, setTyping] = useState(false)
  const [approvalNotes, setApprovalNotes] = useState<Record<string, string>>({})
  const [showTaskModal, setShowTaskModal] = useState(false)

  // Hızlı Görev Atama Modal state'i
  const [taskTitle, setTaskTitle] = useState('')
  const [taskOwnerId, setTaskOwnerId] = useState('w-3')
  const [taskPriority, setTaskPriority] = useState<Task['priority']>('high')
  const [taskDesc, setTaskDesc] = useState('')

  const scrollRef = useRef<HTMLDivElement>(null)
  const activeAgent = workers.find((w) => w.id === selectedAgentId) ?? workers[0]
  const activeAgentVisual = getWorkerVisual(activeAgent.id, activeAgent.name)

  const openTasksCount = tasks.filter((t) => t.status === 'open').length
  const pendingApprovalsCount = approvals.filter((a) => a.status === 'open').length
  const activeWorkersCount = workers.filter((w) => w.status === 'active').length
  const pinnedMemoryCount = memory.filter((m) => m.pinned).length

  const makeWelcome = (): ChatMessage => ({
    id: `welcome-${Date.now()}`,
    role: 'assistant',
    agentId: 'w-1',
    agentName: 'Yönetici',
    at: nowTime(),
    text: `Merhaba! Ben Yönetici AI. Şu an canlı kayıtlarınız bağlı: ${openTasksCount} açık görev, ${pendingApprovalsCount} bekleyen onay ve ${memory.length} şirket hafızası kaydı (${pinnedMemoryCount} sabit kritik kural).\n\nBenden doğrudan görev atamamı, bekleyen onayları getirip burada sonuçlandırmamı veya şirket hafızasındaki kurallara göre yanıt vermemi isteyebilirsiniz.`,
  })

  const [messages, setMessages] = useState<ChatMessage[]>(() => loadChatHistory() ?? [makeWelcome()])

  useEffect(() => {
    try {
      window.localStorage.setItem(CHAT_STORAGE_KEY, JSON.stringify(messages.slice(-40)))
    } catch {
      // Depolama kotası dolarsa sessizce devam et.
    }
  }, [messages])

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' })
  }, [messages, typing])

  const processUserCommand = (clean: string): ChatMessage => {
    const q = clean.toLocaleLowerCase('tr-TR')
    const baseMsg = {
      id: `a-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      role: 'assistant' as const,
      agentId: activeAgent.id,
      agentName: activeAgent.name,
      at: nowTime(),
    }

    // 1. CANLI GÖREV ATAMA
    const isTaskCreate =
      /görev\s*(?:ver|ata|aç|oluştur|ekle)|gorev\s*(?:ver|ata|ac|olustur|ekle)|yeni\s*(?:görev|gorev)/i.test(q)
    if (isTaskCreate) {
      const targetWorker = detectTargetWorker(clean, workers, selectedAgentId)
      const priority = detectPriority(clean)
      const title = extractTaskTitle(clean)
      const created = addTask({
        title,
        ownerId: targetWorker.id,
        priority,
        description: `${activeAgent.name} aracılığıyla sohbetten atandı.`,
      })
      const relatedRules = findMatchingMemory(`${title} ${targetWorker.name}`, memory, 1)
      return {
        ...baseMsg,
        agentId: targetWorker.id,
        agentName: targetWorker.name,
        text: `Yeni görev oluşturuldu ve canlı olarak **${targetWorker.name}** üzerine atandı. Aşağıdaki karttan durumunu anında güncelleyebilirsiniz.${
          relatedRules.length ? `\n\nİlgili şirket hafızası kuralı dikkate alındı:` : ''
        }`,
        taskIds: [created.id],
        memoryIds: relatedRules.map((m) => m.id),
        sources: [
          { kind: 'task', label: created.title },
          ...relatedRules.map((m) => ({ kind: 'memory' as const, label: m.title })),
        ],
      }
    }

    // 2. CANLI ONAY TALEBİ BAŞLATMA (Ör. "18.500 TL satın alma siparişi için onay başlat")
    const amount = parseAmountTL(clean)
    const isApprovalCreate =
      /onay\s*(?:başlat|baslat|aç|ac|oluştur|olustur|iste|gönder|gonder)|sipariş.*onay|teklif.*onay/i.test(q) ||
      (amount !== null && (q.includes('satın alma') || q.includes('satin alma') || q.includes('teklif') || q.includes('ödeme')))
    if (isApprovalCreate) {
      const targetWorker = detectTargetWorker(clean, workers, selectedAgentId)
      const cleanedTitle = clean
        .replace(/için\s+onay\s+(?:başlat|baslat|aç|ac|oluştur|olustur|iste).*/i, '')
        .trim()
      const createdApproval = addApproval({
        title: cleanedTitle || clean,
        requestedBy: targetWorker.name,
        amount,
        scope: amount && amount >= 10000 ? 'po.high_value' : 'chat.approval',
      })
      const matchedRules = findMatchingMemory(
        `${clean} ${amount && amount >= 10000 ? '10.000 imza onay' : ''}`,
        memory,
        2,
      )
      return {
        ...baseMsg,
        text: `Yeni onay talebi oluşturuldu ve Onay Merkezi’ne eklendi.${
          amount && amount >= 10000
            ? ' Tutar 10.000 TL eşiğini aştığı için şirket hafızasındaki çift onay kuralı işaretlendi.'
            : ''
        } Kararınızı doğrudan aşağıdaki karttan verebilirsiniz.`,
        approvalIds: [createdApproval.id],
        memoryIds: matchedRules.map((m) => m.id),
        sources: [
          { kind: 'approval', label: createdApproval.title },
          ...matchedRules.map((m) => ({ kind: 'memory' as const, label: m.title })),
        ],
      }
    }

    // 3. BEKLEYEN ONAYLARI LİSTELE & DOĞRUDAN KARAR VER
    if (q.includes('onay') || q.includes('imza')) {
      const openApprovals = approvals.filter((a) => a.status === 'open')
      const rule = findMatchingMemory('10.000 TL imza onay', memory, 1)
      if (openApprovals.length === 0) {
        const recent = approvals.slice(0, 2)
        return {
          ...baseMsg,
          text: `Şu anda bekleyen onay talebi bulunmuyor. İsterseniz son kararlardan birini geri alabilir veya sohbetten yeni onay talebi başlatabilirsiniz.`,
          approvalIds: recent.map((a) => a.id),
          sources: recent.map((a) => ({ kind: 'approval' as const, label: a.title })),
        }
      }
      return {
        ...baseMsg,
        text: `İnsan onayı bekleyen **${openApprovals.length}** talep var. İsterseniz not ekleyip doğrudan aşağıdan **Onayla** veya **Reddet** düğmesine basabilirsiniz:`,
        approvalIds: openApprovals.map((a) => a.id),
        memoryIds: rule.map((m) => m.id),
        sources: [
          ...openApprovals.map((a) => ({ kind: 'approval' as const, label: a.title })),
          ...rule.map((m) => ({ kind: 'memory' as const, label: m.title })),
        ],
      }
    }

    // 4. GENEL ÖZET / BUGÜNKÜ DURUM
    if (q.includes('özet') || q.includes('rapor') || q.includes('bugün') || q.includes('durum')) {
      const openTasks = tasks.filter((t) => t.status === 'open')
      const pendingTasks = tasks.filter((t) => t.status === 'pending')
      const doneTasks = tasks.filter((t) => t.status === 'done')
      const openApprovals = approvals.filter((a) => a.status === 'open')
      const pinnedRules = memory.filter((m) => m.pinned)
      return {
        ...baseMsg,
        text: `Güncel işletme özeti:\n• **${doneTasks.length}** görev tamamlandı, **${openTasks.length}** açık, **${pendingTasks.length}** beklemede.\n• **${openApprovals.length}** işlem insan onayı bekliyor.\n• **${activeWorkersCount}/${workers.length}** AI çalışan aktif durumda.\n• Şirket hafızasında **${memory.length}** kayıt (${pinnedRules.length} kritik kural sabit) takip ediliyor.`,
        taskIds: openTasks.slice(0, 2).map((t) => t.id),
        approvalIds: openApprovals.slice(0, 2).map((a) => a.id),
        sources: [
          ...openTasks.slice(0, 2).map((t) => ({ kind: 'task' as const, label: t.title })),
          ...openApprovals.slice(0, 2).map((a) => ({ kind: 'approval' as const, label: a.title })),
        ],
      }
    }

    // 5. AKILLI ŞİRKET HAFIZASI ARAMASI (Öncelikli kural + örnek senaryo)
    const memoryMatches = findMatchingMemory(clean, memory, 3)
    const asksRule =
      q.includes('kural') ||
      q.includes('hafıza') ||
      q.includes('vade') ||
      q.includes('indirim') ||
      q.includes('esneklik') ||
      q.includes('tedarik') ||
      q.includes('kumaş') ||
      q.includes('ne yapmalıy') ||
      q.includes('isterse') ||
      q.includes('karar')

    if (memoryMatches.length > 0 && (asksRule || (!q.includes('görev') && !q.includes('ekip')))) {
      const hasReview = memoryMatches.some((m) => m.status === 'review')
      return {
        ...baseMsg,
        text: `Şirket hafızasından sorunuzla en ilgili **${memoryMatches.length} kural** bulundu:${
          hasReview
            ? '\n*(Dikkat: Eşleşen kayıtlardan en az biri “Gözden Geçirilmeli” durumunda.)*'
            : ''
        }`,
        memoryIds: memoryMatches.map((m) => m.id),
        sources: memoryMatches.map((m) => ({ kind: 'memory' as const, label: m.title })),
      }
    }

    // 6. TAHSİLAT / FİNANS
    if (q.includes('tahsilat') || q.includes('fatura') || q.includes('finans') || q.includes('alacak')) {
      const finTasks = tasks.filter(
        (t) =>
          t.ownerName.toLocaleLowerCase('tr-TR').includes('finans') ||
          t.title.toLocaleLowerCase('tr-TR').includes('tahsilat'),
      )
      const finMem = findMatchingMemory('vade ödeme finans', memory, 2)
      const c = REPORT_DATA.collections
      return {
        ...baseMsg,
        text: `Finans ve tahsilat özeti:\n• Geciken **${c.overdueCount}** fatura toplam **${c.overdueAmount.toLocaleString('tr-TR')} TL**.\n• Önümüzdeki 15 günde **${c.upcomingCount}** fatura vadesi yaklaşıyor.`,
        taskIds: finTasks.slice(0, 2).map((t) => t.id),
        memoryIds: finMem.map((m) => m.id),
        sources: [
          ...finTasks.map((t) => ({ kind: 'task' as const, label: t.title })),
          ...finMem.map((m) => ({ kind: 'memory' as const, label: m.title })),
        ],
      }
    }

    // 7. GÖREV LİSTELEME
    if (q.includes('görev') || q.includes('açık') || q.includes('kritik') || q.includes('bekleyen')) {
      const target = q.includes('kritik')
        ? tasks.filter((t) => t.priority === 'critical' || t.priority === 'high')
        : q.includes('bekleyen')
          ? tasks.filter((t) => t.status === 'pending')
          : tasks.filter((t) => t.status === 'open')
      const list = target.length ? target : tasks
      return {
        ...baseMsg,
        text: `İlgili görevlerden **${list.length}** kayıt aşağıda listelendi. Durumlarını doğrudan kart üzerinden değiştirebilirsiniz:`,
        taskIds: list.slice(0, 4).map((t) => t.id),
        sources: list.slice(0, 4).map((t) => ({ kind: 'task' as const, label: t.title })),
      }
    }

    // 8. EKİP / AI ÇALIŞANLAR
    if (q.includes('çalışan') || q.includes('ekip') || q.includes('ajan') || q.includes('kim')) {
      const lines = workers.map(
        (w) => `• ${w.name} (${w.status === 'active' ? 'Aktif' : 'Boşta'}) — ${w.completed}/${w.tasks} görev`,
      )
      return {
        ...baseMsg,
        text: `Ekibinizde **${workers.length}** AI çalışan tanımlı (${activeWorkersCount} aktif):\n${lines.join('\n')}`,
        sources: workers.slice(0, 3).map((w) => ({ kind: 'worker' as const, label: w.name })),
      }
    }

    // 9. Genel serbest kelime eşleşmesi
    const tokens = tokenize(clean)
    const matchedTasks = tasks.filter((t) =>
      tokens.some((tok) => `${t.title} ${t.description} ${t.ownerName}`.toLocaleLowerCase('tr-TR').includes(tok)),
    )
    const matchedApprovals = approvals.filter((a) =>
      tokens.some((tok) => `${a.title} ${a.requestedBy} ${a.scope}`.toLocaleLowerCase('tr-TR').includes(tok)),
    )
    if (matchedTasks.length || matchedApprovals.length || memoryMatches.length) {
      return {
        ...baseMsg,
        text: `Canlı kayıtlarınızda sorunuzla eşleşen bilgiler bulundu:`,
        taskIds: matchedTasks.slice(0, 2).map((t) => t.id),
        approvalIds: matchedApprovals.slice(0, 2).map((a) => a.id),
        memoryIds: memoryMatches.slice(0, 2).map((m) => m.id),
        sources: [
          ...matchedTasks.slice(0, 2).map((t) => ({ kind: 'task' as const, label: t.title })),
          ...matchedApprovals.slice(0, 2).map((a) => ({ kind: 'approval' as const, label: a.title })),
          ...memoryMatches.slice(0, 2).map((m) => ({ kind: 'memory' as const, label: m.title })),
        ],
      }
    }

    return {
      ...baseMsg,
      text: `“${clean}” için doğrudan bir kayıt bulamadım. Şu örnekleri deneyebilirsiniz:\n• “Satış Sorumlusu'na görev ver: Teklif revizyonu”\n• “Bekleyen onay talepleri neler?”\n• “15.000 TL satın alma siparişi için onay başlat”\n• “Müşteri 45 gün vade isterse ne yapmalıyız?”`,
      sources: [],
    }
  }

  const sendPrompt = (rawText: string) => {
    const clean = rawText.trim()
    if (!clean || typing) return
    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: clean,
      at: nowTime(),
    }
    setMessages((prev) => [...prev, userMsg])
    setInput('')
    setTyping(true)

    window.setTimeout(() => {
      const reply = processUserCommand(clean)
      setMessages((prev) => [...prev, reply])
      setTyping(false)
    }, 280)
  }

  const handleQuickTaskSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!taskTitle.trim()) return
    const owner = workers.find((w) => w.id === taskOwnerId) ?? workers[0]
    const created = addTask({
      title: taskTitle.trim(),
      ownerId: owner.id,
      priority: taskPriority,
      description: taskDesc.trim() || undefined,
    })
    const relatedMem = findMatchingMemory(`${taskTitle} ${owner.name}`, memory, 1)
    setMessages((prev) => [
      ...prev,
      {
        id: `u-${Date.now()}`,
        role: 'user',
        text: `Görev ata (${owner.name} · ${PRIORITY_LABELS[taskPriority]}): ${created.title}`,
        at: nowTime(),
      },
      {
        id: `a-${Date.now() + 1}`,
        role: 'assistant',
        agentId: owner.id,
        agentName: owner.name,
        at: nowTime(),
        text: `Görev kaydedildi ve **${owner.name}** üzerine atandı. Görev Merkezi ve Genel Bakış’a anında yansıdı.`,
        taskIds: [created.id],
        memoryIds: relatedMem.map((m) => m.id),
        sources: [
          { kind: 'task', label: created.title },
          ...relatedMem.map((m) => ({ kind: 'memory' as const, label: m.title })),
        ],
      },
    ])
    setTaskTitle('')
    setTaskDesc('')
    setTaskPriority('high')
    setShowTaskModal(false)
  }

  const handleReset = () => {
    const fresh = makeWelcome()
    setMessages([fresh])
    setInput('')
    try {
      window.localStorage.removeItem(CHAT_STORAGE_KEY)
    } catch {
      // ignore
    }
  }

  const renderInlineText = (text: string) => {
    const parts = text.split(/(\*\*[^*]+\*\*)/g)
    return parts.map((part, idx) =>
      part.startsWith('**') && part.endsWith('**') ? (
        <strong key={idx} className="font-semibold text-inherit">
          {part.slice(2, -2)}
        </strong>
      ) : (
        <span key={idx}>{part}</span>
      ),
    )
  }

  const renderTaskCard = (task: Task) => {
    const vis = getWorkerVisual(task.ownerId, task.ownerName)
    return (
      <div
        key={task.id}
        className="rounded-xl border border-border bg-white p-3.5 shadow-sm space-y-2.5"
      >
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <img
              src={vis.src}
              alt={task.ownerName}
              className="h-7 w-7 rounded-full object-cover object-top shrink-0 ring-1 ring-border"
            />
            <div className="min-w-0">
              <div className="text-xs font-semibold text-foreground truncate">{task.title}</div>
              <div className="text-[11px] text-muted-foreground truncate">
                {task.id.toUpperCase()} · {task.ownerName}
              </div>
            </div>
          </div>
          <span
            className={`px-2 py-0.5 rounded-md border text-[10px] font-semibold shrink-0 ${PRIORITY_STYLE[task.priority]}`}
          >
            {PRIORITY_LABELS[task.priority]}
          </span>
        </div>

        <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-slate-100">
          <span className="text-[10.5px] text-muted-foreground inline-flex items-center gap-1">
            {task.status === 'done' ? (
              <CheckCircle2 size={12} className="text-emerald-600" />
            ) : (
              <Clock size={12} className="text-primary" />
            )}
            Durum: <strong className="text-foreground">{STATUS_LABELS[task.status]}</strong>
          </span>
          <div className="flex items-center gap-1">
            {(['open', 'pending', 'done'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => updateTaskStatus(task.id, st)}
                className={`px-2 py-1 rounded-md text-[10.5px] font-medium transition-colors ${
                  task.status === st
                    ? st === 'done'
                      ? 'bg-emerald-600 text-white'
                      : st === 'pending'
                        ? 'bg-orange-500 text-white'
                        : 'bg-primary text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {STATUS_LABELS[st]}
              </button>
            ))}
          </div>
        </div>
      </div>
    )
  }

  const renderApprovalCard = (app: Approval) => {
    const isOpen = app.status === 'open'
    const note = approvalNotes[app.id] ?? ''
    return (
      <div
        key={app.id}
        className={`rounded-xl border p-3.5 shadow-sm space-y-2.5 ${
          isOpen ? 'border-amber-200 bg-amber-50/40' : 'border-border bg-white'
        }`}
      >
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-[10.5px] font-semibold uppercase tracking-wider text-amber-700">
              <ShieldAlert size={12} />
              {app.id.toUpperCase()} · {app.requestedBy}
            </div>
            <div className="text-xs sm:text-[13px] font-semibold text-foreground mt-0.5 leading-snug">
              {app.title}
            </div>
          </div>
          {app.amount ? (
            <span className="text-xs font-bold text-slate-900 tabular-nums shrink-0 bg-white border border-slate-200 px-2 py-1 rounded-lg">
              {app.amount.toLocaleString('tr-TR')} TL
            </span>
          ) : (
            <Badge variant={app.status === 'approved' ? 'success' : app.status === 'rejected' ? 'destructive' : 'warning'}>
              {STATUS_LABELS[app.status]}
            </Badge>
          )}
        </div>

        {isOpen ? (
          <div className="space-y-2 pt-1">
            <input
              type="text"
              value={note}
              onChange={(e) => setApprovalNotes((prev) => ({ ...prev, [app.id]: e.target.value }))}
              placeholder="İsteğe bağlı karar notu…"
              className="w-full h-8 rounded-lg border border-slate-200 bg-white px-2.5 text-[11.5px] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
            <div className="flex items-center gap-2">
              <Button
                type="button"
                size="sm"
                className="flex-1 h-8 text-xs gap-1"
                onClick={() => {
                  approve(app.id, note)
                  setApprovalNotes((prev) => ({ ...prev, [app.id]: '' }))
                }}
              >
                <Check size={13} /> Onayla
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                className="flex-1 h-8 text-xs text-destructive hover:bg-destructive/10 hover:text-destructive gap-1"
                onClick={() => {
                  reject(app.id, note)
                  setApprovalNotes((prev) => ({ ...prev, [app.id]: '' }))
                }}
              >
                <X size={13} /> Reddet
              </Button>
            </div>
          </div>
        ) : (
          <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-slate-100 text-[11px]">
            <span className="text-muted-foreground">
              Karar:{' '}
              <strong className={app.status === 'approved' ? 'text-emerald-700' : 'text-destructive'}>
                {STATUS_LABELS[app.status]}
              </strong>
              {app.decidedBy ? ` · ${app.decidedBy}` : ''}
            </span>
            <button
              type="button"
              onClick={() => reopenApproval(app.id)}
              className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
            >
              <Undo2 size={11} /> Geri Al
            </button>
          </div>
        )}
      </div>
    )
  }

  const renderMemoryCard = (mem: MemoryItem) => {
    const isReview = mem.status === 'review'
    return (
      <div
        key={mem.id}
        className={`rounded-xl border p-3.5 space-y-1.5 ${
          isReview ? 'border-amber-200 bg-amber-50/40' : 'border-primary/20 bg-primary/[0.03]'
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-[10.5px] font-semibold text-primary">
            <BookOpenCheck size={12} />
            {MEMORY_CATEGORY_LABELS[mem.category] ?? mem.category}
            {mem.pinned && <Pin size={10} className="fill-primary text-primary" />}
          </span>
          {isReview && (
            <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-amber-700">
              <AlertTriangle size={10} /> Gözden geçirilmeli
            </span>
          )}
        </div>
        <div className="text-xs font-semibold text-slate-900">{mem.title}</div>
        {mem.goldenRule && (
          <div className="text-[11.5px] font-medium text-slate-800 border-l-2 border-primary pl-2">
            {mem.goldenRule}
          </div>
        )}
        {mem.exampleScenario && (
          <div className="text-[11px] text-slate-600 flex items-start gap-1.5 pt-0.5">
            <ArrowRight size={11} className="text-primary shrink-0 mt-0.5" />
            <span>{mem.exampleScenario}</span>
          </div>
        )}
      </div>
    )
  }

  return (
    <div className="space-y-5">
      {/* Üst Başlık ve Ajan Seçici Bandı */}
      <section className="tasks-orbit-bg rounded-2xl border border-border px-5 py-5 sm:px-7 sm:py-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            <div className="h-12 w-12 rounded-full overflow-hidden ring-2 ring-primary/30 shrink-0 bg-slate-200">
              <img
                src={activeAgentVisual.src}
                alt={activeAgent.name}
                className={`h-full w-full ${activeAgentVisual.imgClassName}`}
              />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-primary">
                Canlı Görev · Onay · Hafıza Entegre
              </p>
              <h1 className="font-editorial text-[clamp(1.8rem,3vw,2.4rem)] font-medium leading-tight text-slate-900">
                İletişim Merkezi
              </h1>
              <p className="text-xs text-slate-600 truncate">
                Muhatap: <strong className="text-slate-900">{activeAgent.name}</strong> · {activeAgent.role}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto shrink-0">
            <Button
              type="button"
              size="sm"
              onClick={() => {
                setTaskOwnerId(selectedAgentId)
                setShowTaskModal(true)
              }}
              className="gap-1.5 rounded-full"
            >
              <Plus size={14} />
              Görev Ata
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleReset}
              className="gap-1.5 bg-white/90 rounded-full"
            >
              <RotateCcw size={13} />
              Temizle
            </Button>
          </div>
        </div>

        {/* Uzman AI Çalışan Seçici */}
        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-200/70">
          <span className="text-[10.5px] font-semibold uppercase tracking-wider text-slate-500 mr-1">
            Yazılacak ajan:
          </span>
          {AGENT_OPTIONS.map((opt) => {
            const vis = getWorkerVisual(opt.id, opt.label)
            const active = selectedAgentId === opt.id
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setSelectedAgentId(opt.id)}
                className={`h-8 pl-1 pr-3 rounded-full text-xs font-medium border inline-flex items-center gap-1.5 transition-all ${
                  active
                    ? 'bg-primary text-white border-primary shadow-sm'
                    : 'bg-white/90 text-slate-700 border-slate-200 hover:border-primary/40'
                }`}
              >
                <img
                  src={vis.src}
                  alt={opt.label}
                  className="h-6 w-6 rounded-full object-cover object-top shrink-0"
                />
                {opt.label}
              </button>
            )
          })}
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-[290px_1fr] gap-5 items-start">
        {/* Sol: Canlı özet + hızlı işlemler */}
        <aside className="space-y-4">
          <div className="rounded-2xl border border-border bg-card p-4 space-y-3">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
              <Sparkles size={12} className="text-primary" />
              Canlı Bağlantılar
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <div className="rounded-xl border border-border bg-muted/35 p-2.5">
                <div className="text-lg font-bold text-foreground tabular-nums">{openTasksCount}</div>
                <div className="text-[10.5px] text-muted-foreground">Açık görev</div>
              </div>
              <div className="rounded-xl border border-border bg-muted/35 p-2.5">
                <div className="text-lg font-bold text-amber-700 tabular-nums">{pendingApprovalsCount}</div>
                <div className="text-[10.5px] text-muted-foreground">Bekleyen onay</div>
              </div>
              <div className="rounded-xl border border-border bg-muted/35 p-2.5">
                <div className="text-lg font-bold text-primary tabular-nums">{memory.length}</div>
                <div className="text-[10.5px] text-muted-foreground">Hafıza kuralı</div>
              </div>
              <div className="rounded-xl border border-border bg-muted/35 p-2.5">
                <div className="text-lg font-bold text-emerald-700 tabular-nums">{activeWorkersCount}</div>
                <div className="text-[10.5px] text-muted-foreground">Aktif çalışan</div>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-border bg-card p-4 space-y-2.5">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              Hızlı Komutlar
            </div>
            <div className="space-y-1.5">
              {QUICK_PROMPTS.map((item) => (
                <button
                  key={item.text}
                  type="button"
                  onClick={() => sendPrompt(item.text)}
                  disabled={typing}
                  className="w-full text-left px-3 py-2 rounded-xl border border-border bg-white hover:border-primary/45 hover:bg-primary/[0.03] transition-colors disabled:opacity-50"
                >
                  <span className={`text-[10px] font-semibold uppercase tracking-wider block ${item.tone}`}>
                    {item.group}
                  </span>
                  <span className="text-xs text-foreground leading-snug block mt-0.5">
                    {item.text}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </aside>

        {/* Sağ: İnteraktif Sohbet Alanı */}
        <section className="rounded-2xl border border-border bg-card flex flex-col h-[620px] overflow-hidden">
          <div
            ref={scrollRef}
            className="flex-1 overflow-y-auto px-5 py-5 space-y-5 bg-slate-50/45"
          >
            {messages.map((m) => {
              const isUser = m.role === 'user'
              const msgAgent = getWorkerVisual(m.agentId ?? 'w-1', m.agentName ?? 'Yönetici')
              const linkedTasks = (m.taskIds ?? [])
                .map((id) => tasks.find((t) => t.id === id))
                .filter((t): t is Task => Boolean(t))
              const linkedApprovals = (m.approvalIds ?? [])
                .map((id) => approvals.find((a) => a.id === id))
                .filter((a): a is Approval => Boolean(a))
              const linkedMemories = (m.memoryIds ?? [])
                .map((id) => memory.find((mem) => mem.id === id))
                .filter((mem): mem is MemoryItem => Boolean(mem))

              return (
                <div
                  key={m.id}
                  className={`flex gap-3 ${isUser ? 'justify-end' : 'justify-start'}`}
                >
                  {!isUser && (
                    <div className="h-8 w-8 rounded-full overflow-hidden ring-1 ring-border shrink-0 mt-0.5 bg-slate-200">
                      <img
                        src={msgAgent.src}
                        alt={m.agentName ?? 'Yönetici'}
                        className={`h-full w-full ${msgAgent.imgClassName}`}
                      />
                    </div>
                  )}
                  <div className={`max-w-[86%] space-y-2 ${isUser ? 'items-end flex flex-col' : 'flex-1 min-w-0 max-w-[86%]'}`}>
                    <div
                      className={`px-4 py-3 rounded-2xl text-xs sm:text-sm leading-relaxed whitespace-pre-line ${
                        isUser
                          ? 'bg-primary text-white rounded-br-md shadow-sm'
                          : 'bg-white border border-border text-foreground rounded-bl-md'
                      }`}
                    >
                      {renderInlineText(m.text)}
                    </div>

                    {linkedTasks.length > 0 && (
                      <div className="space-y-2">{linkedTasks.map(renderTaskCard)}</div>
                    )}

                    {linkedApprovals.length > 0 && (
                      <div className="space-y-2">{linkedApprovals.map(renderApprovalCard)}</div>
                    )}

                    {linkedMemories.length > 0 && (
                      <div className="space-y-2">{linkedMemories.map(renderMemoryCard)}</div>
                    )}

                    {m.sources && m.sources.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-0.5">
                        {m.sources.map((src, idx) => {
                          const Icon = SOURCE_ICON[src.kind]
                          return (
                            <span
                              key={`${src.kind}-${idx}`}
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-border bg-white text-[10.5px] text-muted-foreground max-w-[220px]"
                            >
                              <Icon size={10} className="shrink-0 text-primary" />
                              <span className="truncate">{src.label}</span>
                            </span>
                          )
                        })}
                      </div>
                    )}

                    <span className="text-[10px] text-muted-foreground tabular-nums px-1">
                      {isUser ? 'Siz' : m.agentName ?? 'Yönetici AI'} · {m.at}
                    </span>
                  </div>
                </div>
              )
            })}

            {typing && (
              <div className="flex items-center gap-3">
                <div className="h-8 w-8 rounded-full overflow-hidden ring-1 ring-border shrink-0 bg-slate-200">
                  <img
                    src={activeAgentVisual.src}
                    alt={activeAgent.name}
                    className={`h-full w-full ${activeAgentVisual.imgClassName}`}
                  />
                </div>
                <div className="px-4 py-3 rounded-2xl rounded-bl-md border border-border bg-white text-xs text-muted-foreground flex items-center gap-2">
                  <Sparkles size={13} className="text-primary animate-pulse" />
                  Görevler, onaylar ve şirket hafızası kontrol ediliyor…
                </div>
              </div>
            )}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault()
              sendPrompt(input)
            }}
            className="p-4 border-t border-border bg-card flex items-center gap-2.5"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={`${activeAgent.name} ile yazışın (ör. “görev ver: ...” veya “bekleyen onaylar”)…`}
              aria-label="AI çalışana mesaj yaz"
              className="flex-1 h-10 border border-input rounded-xl px-3.5 text-sm bg-background text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
            <Button
              type="submit"
              disabled={!input.trim() || typing}
              className="h-10 px-4 gap-1.5 rounded-xl shrink-0"
            >
              <Send size={15} />
              <span className="hidden sm:inline">Gönder</span>
            </Button>
          </form>
        </section>
      </div>

      {/* Hızlı Görev Atama Modalı */}
      {showTaskModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/45 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          onClick={() => setShowTaskModal(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-slate-200 bg-white shadow-xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 pt-5 pb-4 border-b border-slate-100 flex items-start justify-between">
              <div>
                <h2 className="text-lg font-semibold text-slate-900">Canlı Görev Ata</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Görev hem sohbete hem Görev Merkezi’ne anında eklenir
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowTaskModal(false)}
                aria-label="Kapat"
                className="p-1.5 -mr-1.5 rounded-lg text-slate-400 hover:bg-slate-100"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleQuickTaskSubmit} className="px-6 py-5 space-y-3.5">
              <div className="space-y-1">
                <label htmlFor="chat-task-title" className="text-xs font-medium text-slate-700 block">
                  Görev Başlığı
                </label>
                <Input
                  id="chat-task-title"
                  value={taskTitle}
                  onChange={(e) => setTaskTitle(e.target.value)}
                  placeholder="Örn. Müşteri D için revize teklif hazırla"
                  required
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label htmlFor="chat-task-owner" className="text-xs font-medium text-slate-700 block">
                    Sorumlu AI Çalışan
                  </label>
                  <select
                    id="chat-task-owner"
                    value={taskOwnerId}
                    onChange={(e) => setTaskOwnerId(e.target.value)}
                    className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                  >
                    {workers.map((w) => (
                      <option key={w.id} value={w.id}>
                        {w.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <label htmlFor="chat-task-priority" className="text-xs font-medium text-slate-700 block">
                    Öncelik
                  </label>
                  <select
                    id="chat-task-priority"
                    value={taskPriority}
                    onChange={(e) => setTaskPriority(e.target.value as Task['priority'])}
                    className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                  >
                    <option value="critical">Kritik</option>
                    <option value="high">Yüksek</option>
                    <option value="medium">Orta</option>
                    <option value="low">Düşük</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                <label htmlFor="chat-task-desc" className="text-xs font-medium text-slate-700 block">
                  Açıklama <span className="text-slate-400 font-normal">(İsteğe bağlı)</span>
                </label>
                <textarea
                  id="chat-task-desc"
                  value={taskDesc}
                  onChange={(e) => setTaskDesc(e.target.value)}
                  rows={2}
                  placeholder="Görev detayı veya beklenen sonuç…"
                  className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                <Button type="button" variant="ghost" onClick={() => setShowTaskModal(false)}>
                  Vazgeç
                </Button>
                <Button type="submit" className="gap-1.5">
                  <Plus size={14} /> Görevi Oluştur ve Ata
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
