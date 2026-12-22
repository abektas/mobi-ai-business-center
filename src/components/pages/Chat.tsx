import { useEffect, useMemo, useRef, useState } from 'react'
import {
  BookOpenCheck,
  CheckCircle2,
  ClipboardList,
  RotateCcw,
  Send,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react'
import { Button } from '@/components/ui/Button'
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

interface SourceRef {
  kind: 'task' | 'approval' | 'memory' | 'worker'
  label: string
}

interface ChatMessage {
  id: string
  role: 'user' | 'assistant'
  text: string
  at: string
  sources?: SourceRef[]
}

const QUICK_PROMPTS: { group: string; text: string }[] = [
  { group: 'Özet', text: 'Bugünkü işletme durumunu özetle' },
  { group: 'Onay', text: 'Bekleyen onay talepleri neler?' },
  { group: 'Görev', text: 'Açık ve kritik görevleri listele' },
  { group: 'Finans', text: 'Geciken tahsilatlar ve ödeme vadesi kuralı nedir?' },
  { group: 'Hafıza', text: 'Şirket hafızasındaki kararları ve kuralları göster' },
  { group: 'Üretim', text: 'Üretim, stok ve tedarikçi tercihleri neler?' },
  { group: 'Ekip', text: 'AI çalışanların görev dağılımını göster' },
]

function nowTime(): string {
  return new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })
}

function buildLiveAnswer(
  question: string,
  data: { workers: Worker[]; tasks: Task[]; approvals: Approval[]; memory: MemoryItem[] },
): { text: string; sources: SourceRef[] } {
  const q = question.trim().toLocaleLowerCase('tr-TR')
  const { workers, tasks, approvals, memory } = data

  const openTasks = tasks.filter((t) => t.status === 'open')
  const pendingTasks = tasks.filter((t) => t.status === 'pending')
  const doneTasks = tasks.filter((t) => t.status === 'done')
  const criticalTasks = tasks.filter((t) => t.priority === 'critical' || t.priority === 'high')
  const openApprovals = approvals.filter((a) => a.status === 'open')
  const activeWorkers = workers.filter((w) => w.status === 'active')

  // 1. Genel özet / rapor
  if (q.includes('özet') || q.includes('rapor') || q.includes('bugün') || q.includes('durum')) {
    const critLine = openTasks[0]
      ? `Öncelikli açık görev: “${openTasks[0].title}” (${openTasks[0].ownerName}).`
      : 'Şu anda açık görev bulunmuyor.'
    const appLine = openApprovals.length
      ? `${openApprovals.length} işlem insan onayı bekliyor: ${openApprovals
          .map((a) => `${a.title}${a.amount ? ` (${a.amount.toLocaleString('tr-TR')} TL)` : ''}`)
          .join('; ')}.`
      : 'Bekleyen onay talebi yok.'

    return {
      text: `Güncel işletme özeti:\n• ${doneTasks.length} görev tamamlandı, ${openTasks.length} görev açık, ${pendingTasks.length} görev beklemede.\n• ${appLine}\n• ${activeWorkers.length}/${workers.length} AI çalışan aktif durumda.\n• ${critLine}\n• Şirket hafızasında ${memory.length} kayıtlı kural ve deneyim bulunuyor.`,
      sources: [
        ...openTasks.slice(0, 2).map((t) => ({ kind: 'task' as const, label: t.title })),
        ...openApprovals.slice(0, 2).map((a) => ({ kind: 'approval' as const, label: a.title })),
      ],
    }
  }

  // 2. Onay talepleri
  if (q.includes('onay') || q.includes('imza')) {
    if (openApprovals.length === 0) {
      const done = approvals.filter((a) => a.status !== 'open')
      return {
        text: `Şu anda bekleyen onay talebi bulunmuyor. Toplam ${done.length} talep daha önce sonuçlandırıldı.`,
        sources: done.slice(0, 2).map((a) => ({ kind: 'approval', label: a.title })),
      }
    }
    const lines = openApprovals.map(
      (a) =>
        `• ${a.title} — ${a.requestedBy}${a.amount ? ` · ${a.amount.toLocaleString('tr-TR')} TL` : ''}`,
    )
    const rule = memory.find((m) => m.id === 'm-4' || m.title.toLocaleLowerCase('tr-TR').includes('imza'))
    return {
      text: `İnsan onayı bekleyen ${openApprovals.length} talep var:\n${lines.join('\n')}${
        rule ? `\n\nİlgili hafıza kuralı: ${rule.summary ?? rule.title}` : ''
      }`,
      sources: [
        ...openApprovals.map((a) => ({ kind: 'approval' as const, label: a.title })),
        ...(rule ? [{ kind: 'memory' as const, label: rule.title }] : []),
      ],
    }
  }

  // 3. Tahsilat / finans / vade
  if (q.includes('tahsilat') || q.includes('fatura') || q.includes('finans') || q.includes('vade') || q.includes('alacak')) {
    const finTasks = tasks.filter(
      (t) =>
        t.ownerName.toLocaleLowerCase('tr-TR').includes('finans') ||
        t.title.toLocaleLowerCase('tr-TR').includes('tahsilat'),
    )
    const finMem = memory.filter(
      (m) =>
        m.access.toLocaleLowerCase('tr-TR').includes('finans') ||
        m.title.toLocaleLowerCase('tr-TR').includes('vade') ||
        m.title.toLocaleLowerCase('tr-TR').includes('ödeme'),
    )
    const c = REPORT_DATA.collections
    return {
      text: `Finans ve tahsilat özeti:\n• Geciken ${c.overdueCount} fatura toplam ${c.overdueAmount.toLocaleString('tr-TR')} TL tutarında; önümüzdeki 15 günde ${c.upcomingCount} fatura vadesi yaklaşıyor.\n${
        finTasks.length
          ? `• İlgili görevler: ${finTasks.map((t) => `${t.title} (${STATUS_LABELS[t.status]})`).join(', ')}.`
          : ''
      }${
        finMem.length
          ? `\n• Kayıtlı kural: ${finMem.map((m) => m.summary ?? m.title).join(' ')}`
          : ''
      }`,
      sources: [
        ...finTasks.map((t) => ({ kind: 'task' as const, label: t.title })),
        ...finMem.map((m) => ({ kind: 'memory' as const, label: m.title })),
      ],
    }
  }

  // 4. Üretim / stok / tedarikçi
  if (
    q.includes('üretim') ||
    q.includes('stok') ||
    q.includes('tedarik') ||
    q.includes('ahşap') ||
    q.includes('kumaş') ||
    q.includes('sünger')
  ) {
    const prodTasks = tasks.filter((t) => {
      const hay = `${t.title} ${t.ownerName} ${t.description}`.toLocaleLowerCase('tr-TR')
      return hay.includes('üretim') || hay.includes('tedarik') || hay.includes('kumaş')
    })
    const prodMem = memory.filter((m) => m.category === 'tedarikci' || m.category === 'urun' || m.category === 'deneyim')
    const stockLines = REPORT_DATA.production.lowStock.map(
      (s) => `${s.item} (${s.level} kaldı${s.critical ? ' — kritik' : ''})`,
    )
    return {
      text: `Üretim, stok ve tedarikçi durumu:\n• ${REPORT_DATA.production.activeOrders} aktif üretim emri var (${REPORT_DATA.production.delayed} geciken).\n• Kritik/düşük stok: ${stockLines.join(', ')}.\n${
        prodMem.length
          ? `• Hafıza kayıtları:\n${prodMem.map((m) => `  – ${m.title}: ${m.summary ?? ''}`).join('\n')}`
          : ''
      }`,
      sources: [
        ...prodTasks.slice(0, 2).map((t) => ({ kind: 'task' as const, label: t.title })),
        ...prodMem.slice(0, 2).map((m) => ({ kind: 'memory' as const, label: m.title })),
      ],
    }
  }

  // 5. Şirket hafızası / karar / kural
  if (q.includes('hafıza') || q.includes('kural') || q.includes('karar') || q.includes('indirim') || q.includes('esneklik')) {
    const lines = memory.map(
      (m) => `• [${MEMORY_CATEGORY_LABELS[m.category] ?? m.category}] ${m.title}${m.summary ? ` — ${m.summary}` : ''}`,
    )
    return {
      text: `Şirket hafızasında şu anda ${memory.length} kayıt bulunuyor:\n${lines.join('\n')}`,
      sources: memory.slice(0, 4).map((m) => ({ kind: 'memory' as const, label: m.title })),
    }
  }

  // 6. Açık / kritik görevler
  if (q.includes('görev') || q.includes('kritik') || q.includes('açık') || q.includes('bekleyen')) {
    const target = q.includes('kritik') ? criticalTasks : openTasks.length ? openTasks : tasks
    const lines = target.map(
      (t) => `• ${t.title} — ${t.ownerName} (${STATUS_LABELS[t.status]} · ${PRIORITY_LABELS[t.priority]})`,
    )
    return {
      text: `Canlı görev listesi (${target.length} kayıt):\n${lines.join('\n')}`,
      sources: target.slice(0, 4).map((t) => ({ kind: 'task' as const, label: t.title })),
    }
  }

  // 7. AI çalışanlar / ekip
  if (q.includes('çalışan') || q.includes('ekip') || q.includes('ajan') || q.includes('kim')) {
    const lines = workers.map(
      (w) => `• ${w.name} (${w.status === 'active' ? 'Aktif' : 'Boşta'}) — ${w.completed}/${w.tasks} görev`,
    )
    return {
      text: `Ekibinizde ${workers.length} AI çalışan tanımlı (${activeWorkers.length} aktif):\n${lines.join('\n')}`,
      sources: workers.slice(0, 3).map((w) => ({ kind: 'worker' as const, label: w.name })),
    }
  }

  // 8. Serbest kelime araması — canlı veride eşleşen her kaydı topla
  const tokens = q
    .split(/\s+/)
    .map((w) => w.replace(/[^a-zçğıöşü0-9]/gi, ''))
    .filter((w) => w.length >= 3)

  const matchedTasks = tasks.filter((t) =>
    tokens.some((tok) => `${t.title} ${t.description} ${t.ownerName}`.toLocaleLowerCase('tr-TR').includes(tok)),
  )
  const matchedApprovals = approvals.filter((a) =>
    tokens.some((tok) => `${a.title} ${a.requestedBy} ${a.scope}`.toLocaleLowerCase('tr-TR').includes(tok)),
  )
  const matchedMemory = memory.filter((m) =>
    tokens.some((tok) => `${m.title} ${m.summary ?? ''} ${m.usage ?? ''} ${m.source}`.toLocaleLowerCase('tr-TR').includes(tok)),
  )

  if (matchedTasks.length || matchedApprovals.length || matchedMemory.length) {
    const parts: string[] = ['Canlı kayıtlarınızda sorunuzla eşleşen bilgiler:']
    if (matchedTasks.length) {
      parts.push(
        ...matchedTasks.slice(0, 3).map((t) => `• Görev: ${t.title} (${STATUS_LABELS[t.status]} · ${t.ownerName})`),
      )
    }
    if (matchedApprovals.length) {
      parts.push(
        ...matchedApprovals.slice(0, 3).map((a) => `• Onay: ${a.title} (${STATUS_LABELS[a.status]})`),
      )
    }
    if (matchedMemory.length) {
      parts.push(
        ...matchedMemory.slice(0, 3).map((m) => `• Hafıza: ${m.title}${m.summary ? ` — ${m.summary}` : ''}`),
      )
    }
    return {
      text: parts.join('\n'),
      sources: [
        ...matchedTasks.slice(0, 2).map((t) => ({ kind: 'task' as const, label: t.title })),
        ...matchedApprovals.slice(0, 2).map((a) => ({ kind: 'approval' as const, label: a.title })),
        ...matchedMemory.slice(0, 2).map((m) => ({ kind: 'memory' as const, label: m.title })),
      ],
    }
  }

  return {
    text: `“${question.trim()}” ile doğrudan eşleşen bir kayıt bulamadım. Şu anda ${openTasks.length} açık görev, ${openApprovals.length} bekleyen onay ve ${memory.length} hafıza kaydı üzerinden yanıt verebilirim. Sol taraftaki hızlı sorulardan birini deneyebilir veya bir konu adı (ör. “tahsilat”, “Orman Ahşap”, “vade”) yazabilirsiniz.`,
    sources: [],
  }
}

const SOURCE_ICON: Record<SourceRef['kind'], React.ElementType> = {
  task: ClipboardList,
  approval: ShieldCheck,
  memory: BookOpenCheck,
  worker: Users,
}

export function ChatPage() {
  const { workers, tasks, approvals, memory } = useDemo()
  const [input, setInput] = useState('')
  const [typing, setTyping] = useState(false)
  const scrollRef = useRef<HTMLDivElement>(null)
  const bossVisual = getWorkerVisual('w-1', 'Yönetici')

  const openTasksCount = tasks.filter((t) => t.status === 'open').length
  const pendingApprovalsCount = approvals.filter((a) => a.status === 'open').length
  const activeWorkersCount = workers.filter((w) => w.status === 'active').length

  const welcomeMessage = useMemo<ChatMessage>(
    () => ({
      id: 'welcome',
      role: 'assistant',
      at: nowTime(),
      text: `Merhaba! Ben Yönetici AI. Şu anda canlı demo kayıtlarınızı takip ediyorum: ${openTasksCount} açık görev, ${pendingApprovalsCount} bekleyen onay ve ${memory.length} şirket hafızası kaydı hazır. Bana durum özeti, onaylar, tahsilatlar veya şirket kuralları hakkında soru sorabilirsiniz.`,
    }),
    // Yalnızca ilk oluşturma için; sonraki güncellemeler canlı cevaplarda görünür.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  )

  const [messages, setMessages] = useState<ChatMessage[]>([welcomeMessage])

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' })
  }, [messages, typing])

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
      const answer = buildLiveAnswer(clean, { workers, tasks, approvals, memory })
      const botMsg: ChatMessage = {
        id: `a-${Date.now()}`,
        role: 'assistant',
        text: answer.text,
        sources: answer.sources,
        at: nowTime(),
      }
      setMessages((prev) => [...prev, botMsg])
      setTyping(false)
    }, 320)
  }

  const handleReset = () => {
    setMessages([
      {
        id: `welcome-${Date.now()}`,
        role: 'assistant',
        at: nowTime(),
        text: `Sohbet temizlendi. Güncel durumda ${openTasksCount} açık görev, ${pendingApprovalsCount} bekleyen onay ve ${memory.length} hafıza kaydı üzerinden yanıt verebilirim.`,
      },
    ])
    setInput('')
  }

  return (
    <div className="space-y-6">
      <section className="tasks-orbit-bg rounded-2xl border border-border px-5 py-5 sm:px-7 sm:py-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4 min-w-0">
          <div className="h-12 w-12 rounded-full overflow-hidden ring-2 ring-primary/30 shrink-0 bg-slate-200">
            <img
              src={bossVisual.src}
              alt="Yönetici AI"
              className={`h-full w-full ${bossVisual.imgClassName}`}
            />
          </div>
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-primary">
              Canlı Veri Destekli İletişim
            </p>
            <h1 className="font-editorial text-[clamp(1.8rem,3vw,2.4rem)] font-medium leading-tight text-slate-900">
              İletişim Merkezi
            </h1>
            <p className="text-xs text-slate-600 truncate">
              Sorularınız mevcut görev, onay, çalışan ve şirket hafızası kayıtlarından yanıtlanır.
            </p>
          </div>
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={handleReset}
          className="gap-1.5 bg-white/90 self-start sm:self-auto shrink-0"
        >
          <RotateCcw size={14} />
          Sohbeti Temizle
        </Button>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-[290px_1fr] gap-6 items-start">
        {/* Sol: Canlı özet + hızlı sorular */}
        <aside className="space-y-4">
          <div className="rounded-2xl border border-border bg-card p-4 space-y-3">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
              <Sparkles size={12} className="text-primary" />
              Bağlı Veri Özeti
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
                <div className="text-[10.5px] text-muted-foreground">Hafıza kaydı</div>
              </div>
              <div className="rounded-xl border border-border bg-muted/35 p-2.5">
                <div className="text-lg font-bold text-emerald-700 tabular-nums">{activeWorkersCount}</div>
                <div className="text-[10.5px] text-muted-foreground">Aktif çalışan</div>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-border bg-card p-4 space-y-2.5">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              Hızlı Sorular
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
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-primary block">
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

        {/* Sağ: Sohbet Alanı */}
        <section className="rounded-2xl border border-border bg-card flex flex-col h-[580px] overflow-hidden">
          <div
            ref={scrollRef}
            className="flex-1 overflow-y-auto px-5 py-5 space-y-4 bg-slate-50/40"
          >
            {messages.map((m) => {
              const isUser = m.role === 'user'
              return (
                <div
                  key={m.id}
                  className={`flex gap-3 ${isUser ? 'justify-end' : 'justify-start'}`}
                >
                  {!isUser && (
                    <div className="h-8 w-8 rounded-full overflow-hidden ring-1 ring-border shrink-0 mt-0.5 bg-slate-200">
                      <img
                        src={bossVisual.src}
                        alt="Yönetici AI"
                        className={`h-full w-full ${bossVisual.imgClassName}`}
                      />
                    </div>
                  )}
                  <div className={`max-w-[82%] space-y-1.5 ${isUser ? 'items-end flex flex-col' : ''}`}>
                    <div
                      className={`px-4 py-3 rounded-2xl text-xs sm:text-sm leading-relaxed whitespace-pre-line ${
                        isUser
                          ? 'bg-primary text-white rounded-br-md shadow-sm'
                          : 'bg-white border border-border text-foreground rounded-bl-md'
                      }`}
                    >
                      {m.text}
                    </div>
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
                      {isUser ? 'Siz' : 'Yönetici AI'} · {m.at}
                    </span>
                  </div>
                </div>
              )
            })}

            {typing && (
              <div className="flex items-center gap-3">
                <div className="h-8 w-8 rounded-full overflow-hidden ring-1 ring-border shrink-0 bg-slate-200">
                  <img
                    src={bossVisual.src}
                    alt="Yönetici AI"
                    className={`h-full w-full ${bossVisual.imgClassName}`}
                  />
                </div>
                <div className="px-4 py-3 rounded-2xl rounded-bl-md border border-border bg-white text-xs text-muted-foreground flex items-center gap-2">
                  <CheckCircle2 size={13} className="text-primary animate-pulse" />
                  Kayıtlar taranıyor…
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
              placeholder="Görevler, onaylar, tahsilat veya hafıza kuralları hakkında yazın…"
              aria-label="Yönetici AI'ya mesaj yaz"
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
    </div>
  )
}
