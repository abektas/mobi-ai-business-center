import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import {
  AlertTriangle,
  ArrowUpRight,
  Bell,
  CheckCheck,
  CheckCircle2,
  ClipboardList,
  ShieldAlert,
  Volume2,
  VolumeX,
  X,
  XCircle,
} from 'lucide-react'
import { useDemo, type ActivityEvent } from '@/store/DemoStore'

const STORAGE_KEY = 'mobi_ai_notifications_v1'
const AUTO_DISMISS_MS = 6500
const MAX_VISIBLE_TOASTS = 4

type AlertTargetPage = 'tasks' | 'approvals' | 'memory' | 'dashboard'
type AlertCategory = 'task' | 'approval' | 'decision' | 'info'

interface StoredPrefs {
  readIds: string[]
  soundEnabled: boolean
}

interface ActiveToast {
  eventId: string
  category: AlertCategory
  title: string
  detail: string
  actor: string
  at: string
  targetPage: AlertTargetPage
  createdAt: number
}

interface NotificationContextValue {
  alerts: ActivityEvent[]
  unreadCount: number
  readSet: Set<string>
  soundEnabled: boolean
  activeToasts: ActiveToast[]
  markAsRead: (id: string) => void
  markAllAsRead: () => void
  toggleSound: () => void
  dismissToast: (eventId: string) => void
}

const NotificationContext = createContext<NotificationContextValue | null>(null)

function loadPrefs(): StoredPrefs {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return { readIds: [], soundEnabled: false }
    const parsed = JSON.parse(raw) as Partial<StoredPrefs>
    return {
      readIds: Array.isArray(parsed.readIds) ? parsed.readIds.filter((x) => typeof x === 'string') : [],
      soundEnabled: Boolean(parsed.soundEnabled),
    }
  } catch {
    return { readIds: [], soundEnabled: false }
  }
}

function classifyEvent(event: ActivityEvent): { category: AlertCategory; targetPage: AlertTargetPage; shouldToast: boolean } | null {
  if (event.title === 'Yeni görev atandı') {
    return { category: 'task', targetPage: 'tasks', shouldToast: true }
  }
  if (event.title === 'İnsan onayı talep edildi') {
    return { category: 'approval', targetPage: 'approvals', shouldToast: true }
  }
  if (event.title === 'Onay talebi kabul edildi' || event.title === 'Onay talebi reddedildi' || event.title === 'Onay kararı geri alındı') {
    return { category: 'decision', targetPage: 'approvals', shouldToast: true }
  }
  if (event.title === 'Şirket hafızasına yeni kayıt eklendi' || event.title === 'Şirket hafızası kaydı güncellendi') {
    return { category: 'info', targetPage: 'memory', shouldToast: true }
  }
  if (event.title === 'Görev tamamlandı' || event.title === 'Görev beklemeye alındı' || event.title === 'Görev yeniden açıldı') {
    return { category: 'task', targetPage: 'tasks', shouldToast: false }
  }
  if (event.kind === 'approval') {
    return { category: 'approval', targetPage: 'approvals', shouldToast: false }
  }
  return null
}

function playGentleChime(category: AlertCategory) {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    if (!AudioCtx) return
    const ctx = new AudioCtx()
    const now = ctx.currentTime
    const freqs = category === 'approval' ? [659.25, 880] : [523.25, 659.25]
    freqs.forEach((freq, idx) => {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'sine'
      osc.frequency.setValueAtTime(freq, now + idx * 0.11)
      gain.gain.setValueAtTime(0.001, now + idx * 0.11)
      gain.gain.exponentialRampToValueAtTime(0.06, now + idx * 0.11 + 0.02)
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.11 + 0.28)
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.start(now + idx * 0.11)
      osc.stop(now + idx * 0.11 + 0.3)
    })
  } catch {
    // Tarayıcı ses engeline takılırsa sessizce yoksay.
  }
}

function formatClock(iso: string): string {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  return d.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })
}

export function NotificationProvider({ children }: { children: React.ReactNode }) {
  const { activityEvents } = useDemo()
  const [prefs, setPrefs] = useState<StoredPrefs>(() => loadPrefs())
  const [activeToasts, setActiveToasts] = useState<ActiveToast[]>([])
  const seenIdsRef = useRef<Set<string> | null>(null)
  const soundEnabledRef = useRef(prefs.soundEnabled)
  soundEnabledRef.current = prefs.soundEnabled

  useEffect(() => {
    try {
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          readIds: prefs.readIds.slice(-120),
          soundEnabled: prefs.soundEnabled,
        }),
      )
    } catch {
      // ignore
    }
  }, [prefs])

  // İlk yüklemedeki mevcut olayları gördü olarak işaretle; yalnızca SONRA eklenen yeni olayları alarm/toast olarak aç.
  useEffect(() => {
    if (seenIdsRef.current === null) {
      seenIdsRef.current = new Set(activityEvents.map((e) => e.id))
      return
    }
    const freshToasts: ActiveToast[] = []
    for (const evt of activityEvents) {
      if (seenIdsRef.current.has(evt.id)) continue
      seenIdsRef.current.add(evt.id)
      const meta = classifyEvent(evt)
      if (!meta || !meta.shouldToast) continue
      freshToasts.push({
        eventId: evt.id,
        category: meta.category,
        title: evt.title,
        detail: evt.detail,
        actor: evt.actor,
        at: evt.at,
        targetPage: meta.targetPage,
        createdAt: Date.now(),
      })
    }

    if (freshToasts.length > 0) {
      if (soundEnabledRef.current) {
        playGentleChime(freshToasts[0].category)
      }
      setActiveToasts((prev) => [...freshToasts, ...prev].slice(0, MAX_VISIBLE_TOASTS))
    }
  }, [activityEvents])

  const alerts = useMemo(
    () => activityEvents.filter((e) => classifyEvent(e) !== null).slice(0, 25),
    [activityEvents],
  )

  const readSet = useMemo(() => new Set(prefs.readIds), [prefs.readIds])

  const unreadCount = useMemo(
    () => alerts.filter((e) => !readSet.has(e.id)).length,
    [alerts, readSet],
  )

  const markAsRead = useCallback((id: string) => {
    setPrefs((prev) =>
      prev.readIds.includes(id) ? prev : { ...prev, readIds: [...prev.readIds, id] },
    )
  }, [])

  const markAllAsRead = useCallback(() => {
    setPrefs((prev) => {
      const merged = new Set([...prev.readIds, ...alerts.map((a) => a.id)])
      return { ...prev, readIds: Array.from(merged) }
    })
  }, [alerts])

  const toggleSound = useCallback(() => {
    setPrefs((prev) => {
      const next = !prev.soundEnabled
      if (next) playGentleChime('task')
      return { ...prev, soundEnabled: next }
    })
  }, [])

  const dismissToast = useCallback((eventId: string) => {
    setActiveToasts((prev) => prev.filter((t) => t.eventId !== eventId))
  }, [])

  const value = useMemo<NotificationContextValue>(
    () => ({
      alerts,
      unreadCount,
      readSet,
      soundEnabled: prefs.soundEnabled,
      activeToasts,
      markAsRead,
      markAllAsRead,
      toggleSound,
      dismissToast,
    }),
    [alerts, unreadCount, readSet, prefs.soundEnabled, activeToasts, markAsRead, markAllAsRead, toggleSound, dismissToast],
  )

  return <NotificationContext.Provider value={value}>{children}</NotificationContext.Provider>
}

function useNotifications() {
  const ctx = useContext(NotificationContext)
  if (!ctx) throw new Error('NotificationProvider eksik')
  return ctx
}

function ToastCard({
  toast,
  onNavigate,
  onDismiss,
}: {
  toast: ActiveToast
  onNavigate: (page: AlertTargetPage) => void
  onDismiss: (id: string) => void
}) {
  const [paused, setPaused] = useState(false)
  const remainingRef = useRef(AUTO_DISMISS_MS)
  const startedAtRef = useRef(Date.now())

  useEffect(() => {
    if (paused) {
      remainingRef.current = Math.max(0, remainingRef.current - (Date.now() - startedAtRef.current))
      return
    }
    startedAtRef.current = Date.now()
    const timer = window.setTimeout(() => {
      onDismiss(toast.eventId)
    }, remainingRef.current)
    return () => window.clearTimeout(timer)
  }, [paused, onDismiss, toast.eventId])

  const style =
    toast.category === 'approval'
      ? {
          ring: 'border-amber-300 bg-white',
          iconWrap: 'bg-amber-50 text-amber-700',
          bar: 'bg-amber-500',
          cta: 'Onaya Git',
          ctaClass: 'text-amber-700 hover:bg-amber-50',
          Icon: ShieldAlert,
        }
      : toast.category === 'decision'
        ? toast.title.includes('reddedildi')
          ? {
              ring: 'border-red-200 bg-white',
              iconWrap: 'bg-red-50 text-red-600',
              bar: 'bg-red-500',
              cta: 'Onayları Gör',
              ctaClass: 'text-red-600 hover:bg-red-50',
              Icon: XCircle,
            }
          : {
              ring: 'border-emerald-200 bg-white',
              iconWrap: 'bg-emerald-50 text-emerald-700',
              bar: 'bg-emerald-500',
              cta: 'Onayları Gör',
              ctaClass: 'text-emerald-700 hover:bg-emerald-50',
              Icon: CheckCircle2,
            }
        : toast.category === 'task'
          ? {
              ring: 'border-blue-200 bg-white',
              iconWrap: 'bg-blue-50 text-primary',
              bar: 'bg-primary',
              cta: 'Görevi Gör',
              ctaClass: 'text-primary hover:bg-blue-50',
              Icon: ClipboardList,
            }
          : {
              ring: 'border-slate-200 bg-white',
              iconWrap: 'bg-slate-100 text-slate-700',
              bar: 'bg-slate-500',
              cta: 'Hafızaya Git',
              ctaClass: 'text-slate-700 hover:bg-slate-100',
              Icon: AlertTriangle,
            }

  const { Icon } = style

  return (
    <div
      role="status"
      aria-live="polite"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      className={`toast-slide-in pointer-events-auto relative overflow-hidden rounded-xl border ${style.ring} shadow-[0_18px_40px_-14px_rgba(15,23,42,0.22)]`}
    >
      <div className="p-3.5 flex items-start gap-3">
        <div className={`h-9 w-9 rounded-lg flex items-center justify-center shrink-0 ${style.iconWrap}`}>
          <Icon size={17} />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <p className="text-xs font-semibold text-slate-900 leading-snug">{toast.title}</p>
            <button
              type="button"
              onClick={() => onDismiss(toast.eventId)}
              aria-label="Bildirimi kapat"
              className="p-0.5 -mr-1 -mt-0.5 rounded text-slate-400 hover:text-slate-700 hover:bg-slate-100 shrink-0"
            >
              <X size={14} />
            </button>
          </div>
          <p className="text-[11.5px] text-slate-600 leading-snug mt-0.5 line-clamp-2">
            {toast.detail}
          </p>
          <div className="mt-2 flex items-center justify-between gap-2">
            <span className="text-[10.5px] text-slate-400 truncate tabular-nums">
              {toast.actor} · {formatClock(toast.at)}
            </span>
            <button
              type="button"
              onClick={() => {
                onNavigate(toast.targetPage)
                onDismiss(toast.eventId)
              }}
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold transition-colors shrink-0 ${style.ctaClass}`}
            >
              {style.cta}
              <ArrowUpRight size={12} />
            </button>
          </div>
        </div>
      </div>
      <div className="h-[3px] w-full bg-slate-100 overflow-hidden">
        <div
          className={`h-full ${style.bar} toast-progress-bar`}
          style={{
            animationDuration: `${AUTO_DISMISS_MS}ms`,
            animationPlayState: paused ? 'paused' : 'running',
          }}
        />
      </div>
    </div>
  )
}

export function ToastViewport({ onNavigate }: { onNavigate: (page: AlertTargetPage) => void }) {
  const { activeToasts, dismissToast, markAsRead } = useNotifications()

  if (activeToasts.length === 0) return null

  return (
    <div
      className="fixed top-[72px] right-4 sm:right-6 z-50 w-[340px] max-w-[calc(100vw-2rem)] flex flex-col gap-2.5 pointer-events-none"
      aria-label="Anlık bildirimler"
    >
      {activeToasts.map((toast) => (
        <ToastCard
          key={toast.eventId}
          toast={toast}
          onNavigate={(page) => {
            markAsRead(toast.eventId)
            onNavigate(page)
          }}
          onDismiss={dismissToast}
        />
      ))}
    </div>
  )
}

export function NotificationBell({ onNavigate }: { onNavigate: (page: AlertTargetPage) => void }) {
  const { alerts, unreadCount, readSet, soundEnabled, markAsRead, markAllAsRead, toggleSound } =
    useNotifications()
  const [open, setOpen] = useState(false)
  const [tab, setTab] = useState<'all' | 'task' | 'approval'>('all')
  const wrapRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const onOutside = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', onOutside)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onOutside)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  const filtered = useMemo(() => {
    if (tab === 'all') return alerts
    return alerts.filter((e) => {
      const meta = classifyEvent(e)
      if (!meta) return false
      if (tab === 'task') return meta.category === 'task'
      return meta.category === 'approval' || meta.category === 'decision'
    })
  }, [alerts, tab])

  return (
    <div ref={wrapRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={`Bildirim merkezi${unreadCount > 0 ? `, ${unreadCount} okunmamış` : ''}`}
        aria-expanded={open}
        aria-haspopup="dialog"
        className="relative h-9 w-9 rounded-full border border-transparent hover:border-border hover:bg-muted flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <Bell size={18} />
        {unreadCount > 0 && (
          <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-amber-500 text-white text-[10px] font-bold flex items-center justify-center ring-2 ring-card tabular-nums">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Bildirim ve alarm merkezi"
          className="absolute right-0 mt-2 w-[340px] max-w-[calc(100vw-1.5rem)] rounded-2xl border border-border bg-white shadow-xl overflow-hidden z-50"
        >
          <div className="px-4 py-3 border-b border-border flex items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-foreground leading-tight">
                Bildirim Merkezi
              </h3>
              <p className="text-[11px] text-muted-foreground tabular-nums">
                {unreadCount > 0 ? `${unreadCount} okunmamış bildirim` : 'Tüm bildirimler okundu'}
              </p>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={toggleSound}
                title={soundEnabled ? 'Sesli alarmı kapat' : 'Sesli alarmı aç'}
                aria-label={soundEnabled ? 'Sesli alarmı kapat' : 'Sesli alarmı aç'}
                className={`h-8 w-8 rounded-lg flex items-center justify-center transition-colors ${
                  soundEnabled
                    ? 'bg-primary/10 text-primary'
                    : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                }`}
              >
                {soundEnabled ? <Volume2 size={15} /> : <VolumeX size={15} />}
              </button>
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={markAllAsRead}
                  title="Tümünü okundu işaretle"
                  aria-label="Tümünü okundu işaretle"
                  className="h-8 px-2 rounded-lg text-[11px] font-medium text-primary hover:bg-primary/10 inline-flex items-center gap-1"
                >
                  <CheckCheck size={14} />
                  Tümü
                </button>
              )}
            </div>
          </div>

          <div className="px-3 pt-2.5 pb-1.5 border-b border-slate-100 flex items-center gap-1">
            {(
              [
                { id: 'all', label: 'Tümü' },
                { id: 'task', label: 'Görevler' },
                { id: 'approval', label: 'Onaylar' },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors ${
                  tab === item.id
                    ? 'bg-primary text-white'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
            {filtered.length === 0 ? (
              <div className="px-4 py-8 text-center text-xs text-muted-foreground">
                Bu sekmede henüz bildirim yok.
              </div>
            ) : (
              filtered.map((evt) => {
                const meta = classifyEvent(evt)
                if (!meta) return null
                const isUnread = !readSet.has(evt.id)
                const Icon =
                  meta.category === 'approval'
                    ? ShieldAlert
                    : meta.category === 'decision'
                      ? evt.title.includes('reddedildi')
                        ? XCircle
                        : CheckCircle2
                      : meta.category === 'task'
                        ? ClipboardList
                        : AlertTriangle
                const iconClass =
                  meta.category === 'approval'
                    ? 'bg-amber-50 text-amber-700'
                    : meta.category === 'decision'
                      ? evt.title.includes('reddedildi')
                        ? 'bg-red-50 text-red-600'
                        : 'bg-emerald-50 text-emerald-700'
                      : meta.category === 'task'
                        ? 'bg-blue-50 text-primary'
                        : 'bg-slate-100 text-slate-600'
                return (
                  <button
                    key={evt.id}
                    type="button"
                    onClick={() => {
                      markAsRead(evt.id)
                      setOpen(false)
                      onNavigate(meta.targetPage)
                    }}
                    className={`w-full text-left px-4 py-3 flex items-start gap-3 hover:bg-slate-50 transition-colors ${
                      isUnread ? 'bg-primary/[0.03]' : ''
                    }`}
                  >
                    <div
                      className={`h-8 w-8 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${iconClass}`}
                    >
                      <Icon size={15} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <span
                          className={`text-xs leading-snug ${
                            isUnread ? 'font-semibold text-slate-900' : 'font-medium text-slate-700'
                          }`}
                        >
                          {evt.title}
                        </span>
                        {isUnread && (
                          <span className="h-2 w-2 rounded-full bg-primary shrink-0 mt-1" />
                        )}
                      </div>
                      <p className="text-[11px] text-slate-500 line-clamp-2 mt-0.5">
                        {evt.detail}
                      </p>
                      <span className="text-[10px] text-slate-400 tabular-nums mt-1 block">
                        {evt.actor} · {formatClock(evt.at)}
                      </span>
                    </div>
                  </button>
                )
              })
            )}
          </div>
        </div>
      )}
    </div>
  )
}
