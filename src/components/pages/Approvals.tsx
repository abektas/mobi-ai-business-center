import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  ShieldCheck,
  X,
  XCircle,
} from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { APPROVAL_LIMITS, STATUS_LABELS, type Approval } from '@/data/demoData'
import { getWorkerVisual } from '@/lib/workerAvatars'
import { useDemo } from '@/store/DemoStore'

type LedgerFilter = 'all' | 'open' | 'approved' | 'rejected'

const SCOPE_LABELS: Record<string, { label: string; limit: string; limitAmount: number | null }> = {
  'quote.send': { label: 'Teklif gönderme', limit: 'Her tutar', limitAmount: null },
  'po.create': { label: 'Satın alma siparişi', limit: '10.000 TL üzeri', limitAmount: 10000 },
  'customer.message.external': { label: 'Dış iletişim', limit: 'Her mesaj', limitAmount: null },
  'stock.critical.change': {
    label: 'Kritik veri değişikliği',
    limit: 'Danışman + Yetkili',
    limitAmount: null,
  },
}

const FALLBACK_SCOPE = { label: 'Genel işlem', limit: 'Yetkili onayı', limitAmount: null }

function fmtDate(iso: string | null): string {
  if (!iso) return '—'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return iso.slice(0, 16).replace('T', ' ')
  return d.toLocaleString('tr-TR', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function fmtMoney(amount: number | null): string {
  if (amount === null) return 'Tutar yok'
  return `${amount.toLocaleString('tr-TR')} TL`
}

function AgentAvatar({ workerId, name, size = 'md' }: { workerId?: string; name: string; size?: 'sm' | 'md' }) {
  const [failed, setFailed] = useState(false)
  const dim = size === 'sm' ? 'h-8 w-8' : 'h-11 w-11'
  if (!workerId || failed) {
    return (
      <div
        className={`${dim} rounded-full bg-muted border border-border flex items-center justify-center text-xs font-semibold text-foreground shrink-0`}
      >
        {name.slice(0, 2).toLocaleUpperCase('tr-TR')}
      </div>
    )
  }
  const visual = getWorkerVisual(workerId, name)
  return (
    <div className={`${dim} rounded-full overflow-hidden bg-[#171514] ring-1 ring-border shrink-0`}>
      <img
        src={visual.src}
        alt={name}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={`w-full h-full ${visual.imgClassName}`}
      />
    </div>
  )
}

export function ApprovalsPage() {
  const { approvals, workers, approve, reject, reopenApproval, reset } = useDemo()
  const [activeOpenId, setActiveOpenId] = useState<string | null>(null)
  const [ledgerFilter, setLedgerFilter] = useState<LedgerFilter>('all')
  const [rulesOpen, setRulesOpen] = useState(false)
  const [note, setNote] = useState('')
  const [toast, setToast] = useState<{
    id: string
    title: string
    kind: 'approved' | 'rejected'
  } | null>(null)

  const workerIdByName = useMemo(
    () => new Map(workers.map((w) => [w.name, w.id])),
    [workers]
  )

  const pending = useMemo(() => approvals.filter((a) => a.status === 'open'), [approvals])
  const approvedCount = useMemo(
    () => approvals.filter((a) => a.status === 'approved').length,
    [approvals]
  )
  const rejectedCount = useMemo(
    () => approvals.filter((a) => a.status === 'rejected').length,
    [approvals]
  )
  const pendingTotal = useMemo(
    () => pending.reduce((sum, a) => sum + (a.amount ?? 0), 0),
    [pending]
  )

  // Aktif odak kartı (sadece bekleyenler içinden)
  const currentIdx = useMemo(() => {
    if (pending.length === 0) return -1
    if (activeOpenId) {
      const found = pending.findIndex((a) => a.id === activeOpenId)
      if (found >= 0) return found
    }
    return 0
  }, [pending, activeOpenId])

  const current: Approval | null = currentIdx >= 0 ? pending[currentIdx] : null

  const stepCard = useCallback(
    (dir: 1 | -1) => {
      if (pending.length < 2) return
      const nextIdx = (currentIdx + dir + pending.length) % pending.length
      setActiveOpenId(pending[nextIdx].id)
      setNote('')
    },
    [pending, currentIdx]
  )

  const decideCurrent = useCallback(
    (item: Approval, kind: 'approved' | 'rejected') => {
      if (kind === 'approved') approve(item.id, note)
      else reject(item.id, note)
      setToast({ id: item.id, title: item.title, kind })
      setNote('')
      const nextItem = pending.find((a) => a.id !== item.id)
      setActiveOpenId(nextItem?.id ?? null)
    },
    [approve, reject, note, pending]
  )

  const handleUndo = (id: string) => {
    reopenApproval(id)
    setActiveOpenId(id)
    setToast(null)
  }

  // Klavye kısayolları (not alanına yazarken çalışmaz)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (rulesOpen && e.key === 'Escape') {
        setRulesOpen(false)
        return
      }
      const tag = (e.target as HTMLElement | null)?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA' || rulesOpen || !current) return
      if (e.key === 'ArrowRight') {
        e.preventDefault()
        stepCard(1)
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault()
        stepCard(-1)
      } else if (e.key.toLowerCase() === 'a') {
        e.preventDefault()
        decideCurrent(current, 'approved')
      } else if (e.key.toLowerCase() === 'r') {
        e.preventDefault()
        decideCurrent(current, 'rejected')
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [rulesOpen, current, stepCard, decideCurrent])

  const ledgerRows = useMemo(() => {
    if (ledgerFilter === 'all') return approvals
    return approvals.filter((a) => a.status === ledgerFilter)
  }, [approvals, ledgerFilter])

  const scopeInfo = current ? (SCOPE_LABELS[current.scope] ?? FALLBACK_SCOPE) : null
  const isOverLimit =
    current &&
    scopeInfo &&
    scopeInfo.limitAmount !== null &&
    current.amount !== null &&
    current.amount > scopeInfo.limitAmount

  return (
    <div className="space-y-10">
      {/* Sade Tek Satır Üst Başlık */}
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-border">
        <div>
          <h1 className="font-editorial text-[clamp(2.2rem,4vw,3.1rem)] leading-[1.03] tracking-[-0.02em] text-foreground">
            Onay <span className="italic text-primary font-normal">Merkezi</span>
          </h1>
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs sm:text-sm text-muted-foreground mt-2 tabular-nums">
            <span>
              <strong className="text-foreground font-semibold">{pending.length}</strong> bekliyor
            </span>
            <span aria-hidden="true">·</span>
            <span>
              <strong className="text-primary font-semibold">
                {pendingTotal.toLocaleString('tr-TR')} TL
              </strong>{' '}
              açık tutar
            </span>
            <span aria-hidden="true">·</span>
            <span>
              <strong className="text-emerald-700 font-semibold">{approvedCount}</strong> onaylı
            </span>
            <span aria-hidden="true">·</span>
            <span>
              <strong className="text-destructive font-semibold">{rejectedCount}</strong> reddedilen
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Button variant="outline" size="sm" onClick={() => setRulesOpen(true)}>
            <ShieldCheck size={14} className="mr-1.5" />
            Yetki kuralları
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              reset()
              setToast(null)
              setActiveOpenId(null)
              setNote('')
            }}
          >
            <RotateCcw size={14} className="mr-1.5" />
            Sıfırla
          </Button>
        </div>
      </header>

      {/* Kısa Geri Alma Bildirimi */}
      {toast && (
        <div
          className="max-w-2xl mx-auto flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card px-4 py-2.5 text-sm shadow-sm"
          role="status"
        >
          <div className="flex items-center gap-2 min-w-0">
            {toast.kind === 'approved' ? (
              <CheckCircle2 size={16} className="text-emerald-600 shrink-0" />
            ) : (
              <XCircle size={16} className="text-destructive shrink-0" />
            )}
            <span className="truncate text-foreground">
              {toast.title} —{' '}
              <strong>{toast.kind === 'approved' ? 'onaylandı' : 'reddedildi'}</strong>
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => handleUndo(toast.id)}
              className="text-xs font-semibold text-primary hover:underline inline-flex items-center gap-1"
            >
              <RotateCcw size={12} /> Geri al
            </button>
            <button
              type="button"
              onClick={() => setToast(null)}
              className="p-1 text-muted-foreground hover:text-foreground"
              aria-label="Kapat"
            >
              <X size={14} />
            </button>
          </div>
        </div>
      )}

      {/* Odak Alanı: Tek Kartlık "Karar Masası" Destesi */}
      <section className="max-w-2xl mx-auto" aria-label="Bekleyen karar kartı">
        {current && scopeInfo ? (
          <div className="space-y-4">
            {/* Deste Üst Gezinme */}
            <div className="flex items-center justify-between px-1">
              <span className="text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground tabular-nums">
                Karar {currentIdx + 1} / {pending.length}
              </span>
              {pending.length > 1 && (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => stepCard(-1)}
                    className="h-8 w-8 rounded-full border border-border bg-card flex items-center justify-center text-foreground hover:border-primary hover:text-primary transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    aria-label="Önceki talep"
                  >
                    <ChevronLeft size={16} />
                  </button>
                  <button
                    type="button"
                    onClick={() => stepCard(1)}
                    className="h-8 w-8 rounded-full border border-border bg-card flex items-center justify-center text-foreground hover:border-primary hover:text-primary transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    aria-label="Sonraki talep"
                  >
                    <ChevronRight size={16} />
                  </button>
                </div>
              )}
            </div>

            {/* Derinlikli Kart Destesi */}
            <div className="relative">
              {pending.length > 2 && (
                <div
                  className="pointer-events-none absolute inset-x-6 -bottom-3 top-6 rounded-2xl border border-border/70 bg-muted/60"
                  aria-hidden="true"
                />
              )}
              {pending.length > 1 && (
                <div
                  className="pointer-events-none absolute inset-x-3 -bottom-1.5 top-3 rounded-2xl border border-border bg-card/70"
                  aria-hidden="true"
                />
              )}

              <article className="relative rounded-2xl border border-border bg-card shadow-[0_24px_56px_-26px_rgba(30,41,59,0.22)] overflow-hidden">
                {/* Üst Kimlik Satırı */}
                <div className="px-6 pt-6 pb-5 sm:px-8 flex items-center justify-between gap-4 border-b border-border/80">
                  <div className="flex items-center gap-3.5 min-w-0">
                    <AgentAvatar
                      workerId={workerIdByName.get(current.requestedBy)}
                      name={current.requestedBy}
                    />
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-foreground truncate">
                        {current.requestedBy}
                      </div>
                      <div className="text-xs text-muted-foreground tabular-nums">
                        {current.id.toUpperCase()} · {fmtDate(current.requestedAt)}
                      </div>
                    </div>
                  </div>
                  <span className="text-xs font-medium text-amber-700 shrink-0">
                    Onay bekliyor
                  </span>
                </div>

                {/* Merkez Odak: Büyük Tutar ve İşlem Başlığı */}
                <div className="px-6 py-8 sm:px-8 text-center">
                  <div className="font-editorial text-[clamp(2.8rem,6vw,4.1rem)] leading-none tracking-[-0.02em] text-foreground tabular-nums">
                    {fmtMoney(current.amount)}
                  </div>
                  <h2 className="text-base sm:text-lg font-semibold text-foreground mt-3">
                    {current.title}
                  </h2>
                  {isOverLimit && (
                    <div className="text-xs font-medium text-accent mt-1.5">
                      Yetki eşiğini aşıyor ({scopeInfo.limit})
                    </div>
                  )}
                </div>

                {/* 3 Yalın Bilgi Sütunu */}
                <div className="grid grid-cols-3 divide-x divide-border border-y border-border/80 bg-background/60 text-center">
                  <div className="px-3 py-3.5">
                    <div className="text-[11px] text-muted-foreground">Tür</div>
                    <div className="text-xs sm:text-sm font-semibold text-foreground mt-0.5 truncate">
                      {scopeInfo.label}
                    </div>
                  </div>
                  <div className="px-3 py-3.5">
                    <div className="text-[11px] text-muted-foreground">Limit</div>
                    <div className="text-xs sm:text-sm font-semibold text-foreground mt-0.5 truncate tabular-nums">
                      {scopeInfo.limit}
                    </div>
                  </div>
                  <div className="px-3 py-3.5">
                    <div className="text-[11px] text-muted-foreground">Denetim</div>
                    <div className="text-xs sm:text-sm font-semibold text-emerald-700 mt-0.5">
                      İhlal yok
                    </div>
                  </div>
                </div>

                {/* Not ve Tek Tıkla Karar */}
                <div className="px-6 py-5 sm:px-8 space-y-4">
                  <input
                    type="text"
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="İsteğe bağlı karar notu ekleyin…"
                    aria-label="Karar notu"
                    className="h-10 w-full rounded-xl border border-border bg-background px-3.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring/40 focus:border-primary"
                  />

                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => decideCurrent(current, 'rejected')}
                      className="h-11 rounded-xl border border-border bg-card text-sm font-semibold text-destructive hover:bg-red-50 hover:border-red-200 transition-colors inline-flex items-center justify-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-destructive"
                    >
                      <X size={16} />
                      Reddet
                    </button>
                    <button
                      type="button"
                      onClick={() => decideCurrent(current, 'approved')}
                      className="h-11 rounded-xl bg-primary text-white text-sm font-semibold hover:bg-secondary transition-colors inline-flex items-center justify-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                    >
                      <Check size={16} />
                      Onayla
                    </button>
                  </div>
                </div>
              </article>
            </div>

            {/* Sade Kısayol İpucu */}
            <p className="text-center text-[11px] text-muted-foreground pt-2">
              Kısayollar: <kbd className="font-mono text-foreground">A</kbd> onayla ·{' '}
              <kbd className="font-mono text-foreground">R</kbd> reddet ·{' '}
              <kbd className="font-mono text-foreground">← →</kbd> değiştir
            </p>
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-border bg-card py-14 px-6 text-center space-y-3">
            <div className="mx-auto h-12 w-12 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <CheckCircle2 size={24} />
            </div>
            <h2 className="font-editorial text-3xl text-foreground">Bekleyen onay kalmadı</h2>
            <p className="text-sm text-muted-foreground">
              Tüm kararlar kaydedildi ve aşağıdaki listeye işlendi.
            </p>
            <div className="pt-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  reset()
                  setToast(null)
                  setActiveOpenId(null)
                }}
              >
                <RotateCcw size={14} className="mr-1.5" />
                Demoyu sıfırla
              </Button>
            </div>
          </div>
        )}
      </section>

      {/* Yalın Kayıt Tablosu (Tüm İşlemler) */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="text-lg font-semibold text-foreground tracking-tight">Tüm Kayıtlar</h2>

          <div className="flex items-center gap-4 border-b border-border sm:border-b-0 text-xs font-medium overflow-x-auto">
            {(
              [
                { id: 'all', label: 'Tümü' },
                { id: 'open', label: 'Bekleyen' },
                { id: 'approved', label: 'Onaylanan' },
                { id: 'rejected', label: 'Reddedilen' },
              ] as const
            ).map((t) => {
              const active = ledgerFilter === t.id
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setLedgerFilter(t.id)}
                  className={`pb-1.5 sm:pb-1 border-b-2 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                    active
                      ? 'border-primary text-foreground font-semibold'
                      : 'border-transparent text-muted-foreground hover:text-foreground'
                  }`}
                >
                  {t.label}
                </button>
              )
            })}
          </div>
        </div>

        <div className="rounded-xl border border-border bg-card overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border text-left text-[11px] font-semibold uppercase tracking-[0.1em] text-muted-foreground">
                <th className="py-3 pl-5 pr-3">İşlem</th>
                <th className="py-3 px-3">Talep Eden</th>
                <th className="py-3 px-3 text-right">Tutar</th>
                <th className="py-3 px-3 text-right">Durum</th>
                <th className="py-3 pl-3 pr-5 text-right">Aksiyon</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {ledgerRows.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-sm text-muted-foreground">
                    Kayıt bulunamadı.
                  </td>
                </tr>
              ) : (
                ledgerRows.map((row) => {
                  const isFocused = current?.id === row.id
                  return (
                    <tr
                      key={row.id}
                      onClick={() => {
                        if (row.status === 'open') {
                          setActiveOpenId(row.id)
                          window.scrollTo({ top: 0, behavior: 'smooth' })
                        }
                      }}
                      className={`transition-colors ${
                        row.status === 'open' ? 'cursor-pointer hover:bg-muted/40' : ''
                      } ${isFocused ? 'bg-primary/[0.04]' : ''}`}
                    >
                      <td className="py-3.5 pl-5 pr-3">
                        <div className="font-medium text-foreground">{row.title}</div>
                        <div className="text-xs text-muted-foreground tabular-nums mt-0.5">
                          {row.id.toUpperCase()} · {fmtDate(row.decidedAt ?? row.requestedAt)}
                        </div>
                      </td>
                      <td className="py-3.5 px-3">
                        <div className="flex items-center gap-2.5">
                          <AgentAvatar
                            workerId={workerIdByName.get(row.requestedBy)}
                            name={row.requestedBy}
                            size="sm"
                          />
                          <span className="text-xs sm:text-sm text-foreground whitespace-nowrap">
                            {row.requestedBy}
                          </span>
                        </div>
                      </td>
                      <td className="py-3.5 px-3 text-right font-semibold text-foreground tabular-nums whitespace-nowrap">
                        {row.amount ? `${row.amount.toLocaleString('tr-TR')} TL` : '—'}
                      </td>
                      <td className="py-3.5 px-3 text-right text-xs font-medium whitespace-nowrap">
                        <span
                          className={
                            row.status === 'approved'
                              ? 'text-emerald-700'
                              : row.status === 'rejected'
                                ? 'text-destructive'
                                : 'text-amber-700'
                          }
                        >
                          {STATUS_LABELS[row.status]}
                        </span>
                      </td>
                      <td
                        className="py-3.5 pl-3 pr-5 text-right text-xs whitespace-nowrap"
                        onClick={(e) => e.stopPropagation()}
                      >
                        {row.status === 'open' ? (
                          <button
                            type="button"
                            onClick={() => {
                              setActiveOpenId(row.id)
                              window.scrollTo({ top: 0, behavior: 'smooth' })
                            }}
                            className="font-semibold text-primary hover:underline"
                          >
                            İncele
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleUndo(row.id)}
                            className="font-medium text-muted-foreground hover:text-primary inline-flex items-center gap-1"
                          >
                            <RotateCcw size={12} /> Geri al
                          </button>
                        )}
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Yetki Kuralları Penceresi */}
      {rulesOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/35 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={() => setRulesOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="approval-rules-title"
        >
          <div
            className="w-full max-w-lg rounded-2xl border border-border bg-card shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-border flex items-center justify-between">
              <h2 id="approval-rules-title" className="text-base font-semibold text-foreground">
                Yetki ve Onay Eşikleri
              </h2>
              <button
                type="button"
                onClick={() => setRulesOpen(false)}
                className="p-1.5 rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"
                aria-label="Kapat"
              >
                <X size={16} />
              </button>
            </div>
            <div className="divide-y divide-border">
              {APPROVAL_LIMITS.map((rule) => (
                <div
                  key={rule.id}
                  className="px-6 py-3.5 flex items-center justify-between gap-4 text-sm"
                >
                  <div>
                    <div className="font-medium text-foreground">{rule.label}</div>
                    <div className="text-xs text-muted-foreground">{rule.approver}</div>
                  </div>
                  <div className="font-semibold text-primary tabular-nums whitespace-nowrap text-xs sm:text-sm">
                    {rule.threshold}
                  </div>
                </div>
              ))}
            </div>
            <div className="px-6 py-3.5 border-t border-border bg-muted/35 flex justify-end">
              <Button variant="outline" size="sm" onClick={() => setRulesOpen(false)}>
                Kapat
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
