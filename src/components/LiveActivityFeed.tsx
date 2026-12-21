import { useEffect, useMemo, useRef, useState } from 'react'
import {
  Activity,
  Building2,
  CheckCircle2,
  Clock,
  Pause,
  Play,
  ShieldCheck,
  XCircle,
} from 'lucide-react'
import { getWorkerVisual } from '@/lib/workerAvatars'
import { useDemo, type ActivityEvent, type ActivityKind } from '@/store/DemoStore'

type FeedFilter = 'all' | ActivityKind

const FILTER_TABS: { id: FeedFilter; label: string }[] = [
  { id: 'all', label: 'Tümü' },
  { id: 'agent', label: 'AI Ajanlar' },
  { id: 'company', label: 'Şirket İçi' },
  { id: 'approval', label: 'Onaylar' },
]

const KIND_LABELS: Record<ActivityKind, string> = {
  agent: 'AI İşlemi',
  company: 'Şirket İçi',
  approval: 'Onay',
}

// Örnek Mobilya A.Ş. için simüle edilen gerçek zamanlı demo olay havuzu
const SIMULATED_EVENTS: Omit<ActivityEvent, 'id' | 'at' | 'isNew'>[] = [
  {
    kind: 'agent',
    actor: 'Finans Sorumlusu',
    workerId: 'w-6',
    title: 'Geciken 3 fatura için tahsilat özeti güncellendi',
    detail: 'T-2 · Müşteri A, B ve C alacak yaşlandırma kontrolü',
    tone: 'pending',
    targetRef: { kind: 'task', id: 't-2' },
  },
  {
    kind: 'company',
    actor: 'İnegöl Üretim Hattı',
    title: 'Sandalye serisi montaj ilerlemesi kaydedildi',
    detail: 'Üretim emri #4821 · 2. vardiya güncellemesi',
    tone: 'info',
    targetRef: { kind: 'task', id: 't-3' },
  },
  {
    kind: 'agent',
    actor: 'Danışman',
    workerId: 'w-2',
    title: 'Yetki sınırı ve politika taraması tamamlandı',
    detail: 'MAI-01 politikası · ihlal tespit edilmedi',
    tone: 'ok',
  },
  {
    kind: 'agent',
    actor: 'Üretim Planlama Sorumlusu',
    workerId: 'w-5',
    title: 'Sünger (30 dansite) kritik stok uyarısı yenilendi',
    detail: 'Tahmini kalan süre: 3 gün · satın alma önceliği arttı',
    tone: 'pending',
  },
  {
    kind: 'agent',
    actor: 'Satış Sorumlusu',
    workerId: 'w-3',
    title: 'Akme Mobilya teklif revizyon notu eklendi',
    detail: 'T-1 · Dönemsel fiyat listesi doğrulandı',
    tone: 'ok',
    targetRef: { kind: 'task', id: 't-1' },
  },
  {
    kind: 'company',
    actor: 'Tedarik Masası',
    title: 'Orman Ahşap sözleşme taslağı inceleme kuyruğuna alındı',
    detail: 'T-4 · 30 gün içinde yenileme bekleniyor',
    tone: 'info',
    targetRef: { kind: 'task', id: 't-4' },
  },
  {
    kind: 'agent',
    actor: 'Yönetim Raporlama Sorumlusu',
    workerId: 'w-9',
    title: 'Haftalık KPI özet taslağı yeniden hesaplandı',
    detail: 'T-6 · Satış, tahsilat ve üretim verileri birleştirildi',
    tone: 'info',
    targetRef: { kind: 'task', id: 't-6' },
  },
  {
    kind: 'agent',
    actor: 'Müşteri İlişkileri Sorumlusu',
    workerId: 'w-4',
    title: 'Kumaş örneği teslimat bildirimi kontrol edildi',
    detail: 'T-5 · Müşteri D geri bildirimi bekleniyor',
    tone: 'ok',
    targetRef: { kind: 'task', id: 't-5' },
  },
  {
    kind: 'approval',
    actor: 'Satın Alma Sorumlusu',
    workerId: 'w-7',
    title: 'Orman Ahşap siparişi onay kuyruğunda güncellendi',
    detail: 'A-2 · 27.000 TL · Yetkili kararı bekleniyor',
    tone: 'pending',
    targetRef: { kind: 'approval', id: 'a-2' },
  },
  {
    kind: 'company',
    actor: 'Yönetici',
    workerId: 'w-1',
    title: 'Departmanlar arası görev yükü dengelendi',
    detail: 'Satış ve Finans görev öncelikleri gözden geçirildi',
    tone: 'info',
  },
]

function formatEventTime(iso: string): string {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return iso.slice(11, 19) || '—'
  const now = new Date()
  const sameDay =
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate()
  const time = d.toLocaleTimeString('tr-TR', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  })
  if (sameDay) return time
  const day = d.toLocaleDateString('tr-TR', { day: '2-digit', month: 'short' })
  return `${day} ${time}`
}

function EventAvatar({ event }: { event: ActivityEvent }) {
  const [imgFailed, setImgFailed] = useState(false)

  if (event.workerId && !imgFailed) {
    const visual = getWorkerVisual(event.workerId, event.actor)
    return (
      <div className="relative h-9 w-9 shrink-0 rounded-full overflow-hidden bg-[#171514] ring-1 ring-border">
        <img
          src={visual.src}
          alt={event.actor}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className={`w-full h-full ${visual.imgClassName}`}
        />
      </div>
    )
  }

  if (event.kind === 'approval') {
    const icon =
      event.tone === 'ok' ? (
        <CheckCircle2 size={16} className="text-emerald-600" />
      ) : event.tone === 'rejected' ? (
        <XCircle size={16} className="text-destructive" />
      ) : (
        <ShieldCheck size={16} className="text-amber-600" />
      )
    return (
      <div className="h-9 w-9 shrink-0 rounded-full bg-muted/80 ring-1 ring-border flex items-center justify-center">
        {icon}
      </div>
    )
  }

  return (
    <div className="h-9 w-9 shrink-0 rounded-full bg-primary/10 ring-1 ring-primary/20 flex items-center justify-center">
      <Building2 size={15} className="text-primary" />
    </div>
  )
}

function toneMeta(tone: ActivityEvent['tone']): { label: string; className: string } {
  switch (tone) {
    case 'ok':
      return { label: 'Tamam', className: 'text-emerald-700' }
    case 'pending':
      return { label: 'Bekliyor', className: 'text-amber-700' }
    case 'rejected':
      return { label: 'Reddedildi', className: 'text-destructive' }
    default:
      return { label: 'Bilgi', className: 'text-primary' }
  }
}

export function LiveActivityFeed({
  onSelectTarget,
}: {
  onSelectTarget?: (ref: { kind: 'approval' | 'task'; id: string }) => void
}) {
  const { activityEvents, pushEvent } = useDemo()
  const [filter, setFilter] = useState<FeedFilter>('all')
  const [isLive, setIsLive] = useState(true)
  const cursorRef = useRef(0)

  // Gerçek zamanlı simüle edilmiş akış (demo modu — kullanıcı duraklatabilir)
  useEffect(() => {
    if (!isLive) return
    const timer = window.setInterval(() => {
      const next = SIMULATED_EVENTS[cursorRef.current % SIMULATED_EVENTS.length]
      cursorRef.current += 1
      pushEvent(next)
    }, 6500)
    return () => window.clearInterval(timer)
  }, [isLive, pushEvent])

  const filtered = useMemo(() => {
    if (filter === 'all') return activityEvents
    return activityEvents.filter((e) => e.kind === filter)
  }, [activityEvents, filter])

  return (
    <section
      className="rounded-xl border border-border bg-card overflow-hidden"
      aria-label="Gerçek zamanlı AI işlem ve olay akışı"
    >
      {/* Üst Başlık ve Kontroller */}
      <div className="px-5 py-4 border-b border-border flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0">
          <div className="h-9 w-9 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0 mt-0.5">
            <Activity size={17} />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
              <h2 className="text-base font-semibold text-foreground">
                Canlı İşlem ve Olay Akışı
              </h2>
              <span
                className={`inline-flex items-center gap-1.5 text-[11px] font-medium ${
                  isLive ? 'text-emerald-700' : 'text-muted-foreground'
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    isLive ? 'bg-emerald-500 animate-pulse' : 'bg-muted-foreground/50'
                  }`}
                  aria-hidden="true"
                />
                {isLive ? 'Canlı (demo)' : 'Duraklatıldı'}
              </span>
            </div>
            <p className="text-xs text-muted-foreground mt-0.5">
              Son AI ajan işlemleri, onay kararları ve şirket içi olaylar anlık olarak listelenir.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <div className="inline-flex items-center p-1 rounded-lg bg-muted/80 border border-border">
            {FILTER_TABS.map((tab) => {
              const active = filter === tab.id
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilter(tab.id)}
                  aria-pressed={active}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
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

          <button
            type="button"
            onClick={() => setIsLive((prev) => !prev)}
            className="h-8 px-3 rounded-lg border border-border bg-card text-xs font-medium text-foreground hover:border-primary/50 hover:text-primary transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            aria-pressed={isLive}
          >
            {isLive ? (
              <>
                <Pause size={13} />
                Duraklat
              </>
            ) : (
              <>
                <Play size={13} />
                Devam et
              </>
            )}
          </button>
        </div>
      </div>

      {/* Akış Listesi */}
      <div className="max-h-[380px] overflow-y-auto divide-y divide-border">
        {filtered.length === 0 ? (
          <div className="py-10 px-6 text-center text-sm text-muted-foreground">
            Bu kategoride henüz kayıt bulunmuyor.
          </div>
        ) : (
          filtered.map((event) => {
            const tone = toneMeta(event.tone)
            const clickable = Boolean(event.targetRef && onSelectTarget)
            const RowTag = clickable ? 'button' : 'div'

            return (
              <RowTag
                key={event.id}
                {...(clickable
                  ? {
                      type: 'button' as const,
                      onClick: () => {
                        if (event.targetRef && onSelectTarget) {
                          onSelectTarget(event.targetRef)
                        }
                      },
                    }
                  : {})}
                className={`w-full text-left px-5 py-3.5 flex items-start gap-3.5 transition-colors ${
                  event.isNew ? 'animate-slide-up' : ''
                } ${
                  clickable
                    ? 'hover:bg-muted/40 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring'
                    : ''
                }`}
              >
                <EventAvatar event={event} />

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-muted-foreground">
                    <span className="font-semibold text-foreground">{event.actor}</span>
                    <span aria-hidden="true">·</span>
                    <span>{KIND_LABELS[event.kind]}</span>
                    <span aria-hidden="true">·</span>
                    <span className={`font-medium ${tone.className}`}>{tone.label}</span>
                  </div>
                  <div className="text-sm font-medium text-foreground mt-0.5 leading-snug">
                    {event.title}
                  </div>
                  <div className="text-xs text-muted-foreground mt-0.5 truncate">
                    {event.detail}
                  </div>
                </div>

                <div className="hidden sm:flex items-center gap-1 text-[11px] text-muted-foreground tabular-nums shrink-0 pt-0.5">
                  <Clock size={12} className="opacity-70" />
                  <span>{formatEventTime(event.at)}</span>
                </div>
              </RowTag>
            )
          })
        )}
      </div>

      {/* Alt Özet Çubuğu */}
      <div className="px-5 py-2.5 border-t border-border bg-muted/30 flex items-center justify-between gap-3 text-[11px] text-muted-foreground">
        <span className="tabular-nums">{filtered.length} kayıt gösteriliyor</span>
        <span>Bir kayda tıklayarak ilgili görevi veya onayı yukarıda açabilirsiniz</span>
      </div>
    </section>
  )
}
