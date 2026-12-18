import { useCallback, useRef, useState } from 'react'
import {
  LayoutDashboard,
  Users,
  ClipboardList,
  CheckCircle2,
  Activity,
  MessageCircle,
  Settings,
  LogOut,
  Menu,
  X,
  Search,
  TrendingUp,
  ShieldCheck,
  ShieldAlert,
  Home,
  PlayCircle,
  RefreshCw,
  AlertCircle,
  AlertTriangle,
  Cpu,
} from 'lucide-react'
import { OverviewPage } from '@/components/pages/Overview'
import { DashboardPage } from '@/components/pages/Dashboard'
import { WorkersPage, WorkerProfilePage } from '@/components/pages/Workers'
import { TasksPage } from '@/components/pages/Tasks'
import { ApprovalsPage } from '@/components/pages/Approvals'
import { MemoryPage } from '@/components/pages/Memory'
import { ReportsPage } from '@/components/pages/Reports'
import { Mai01Page } from '@/components/pages/Mai01'
import { ChatPage } from '@/components/pages/Chat'
import { SettingsPage } from '@/components/pages/Settings'
import { SecurityPage } from '@/components/pages/Security'
import LoginPage from '@/components/pages/Login'
import WorkflowPage from '@/components/pages/Workflow'
import StudioPage from '@/components/pages/Studio'
import HealthPage from '@/components/pages/Health'
import EventSecurityPage from '@/components/pages/EventSecurity'
import { TourOverlay, TOUR_STEPS } from '@/components/Tour'
import { useDemo } from '@/store/DemoStore'

type Page =
  | 'overview' | 'dashboard' | 'workers' | 'tasks' | 'approvals'
  | 'memory' | 'reports' | 'chat' | 'security' | 'settings' | 'studio' | 'workflow' | 'health' | 'event-security' | 'mai01'

const NAV: { id: Page; label: string; icon: React.ElementType; group: string }[] = [
  { id: 'overview', label: 'Başlangıç', icon: Home, group: 'Genel' },
  { id: 'dashboard', label: 'Genel Bakış', icon: LayoutDashboard, group: 'Genel' },
  { id: 'workers', label: 'AI Çalışanlar', icon: Users, group: 'Operasyon' },
  { id: 'tasks', label: 'Görev Merkezi', icon: ClipboardList, group: 'Operasyon' },
  { id: 'approvals', label: 'Onay Merkezi', icon: CheckCircle2, group: 'Operasyon' },
  { id: 'memory', label: 'Şirket Hafızası', icon: Activity, group: 'Operasyon' },
  { id: 'reports', label: 'Raporlar', icon: TrendingUp, group: 'Yönetim' },
  { id: 'security', label: 'Güvenlik ve Kontrol', icon: ShieldCheck, group: 'Yönetim' },
  { id: 'chat', label: 'İletişim', icon: MessageCircle, group: 'Yönetim' },
  { id: 'settings', label: 'Ayarlar', icon: Settings, group: 'Yönetim' },
  { id: 'studio', label: 'Ajan Stüdyosu', icon: Cpu, group: 'Yönetim' },
  { id: 'workflow', label: 'İş Akışları', icon: Activity, group: 'Operasyon' },
  { id: 'health', label: 'Sistem Sağlığı', icon: ShieldCheck, group: 'Yönetim' },
  { id: 'event-security', label: 'Olay ve Güvenlik', icon: AlertTriangle, group: 'Yönetim' },
  { id: 'mai01', label: 'MAI-01 Kontrol', icon: AlertCircle, group: 'Yönetim' },
]

const PAGE_IDS = NAV.map((n) => n.id)
const GROUP_ORDER = ['Genel', 'Operasyon', 'Yönetim']

function readUrl(): { page: Page; worker: string | null } {
  const params = new URLSearchParams(window.location.search)
  const raw = params.get('page')
  return {
    page: PAGE_IDS.includes(raw as Page) ? (raw as Page) : 'overview',
    worker: params.get('worker'),
  }
}

function writeUrl(next: { page: Page; worker: string | null }) {
  const url = new URL(window.location.href)
  url.searchParams.set('page', next.page)
  if (next.worker) url.searchParams.set('worker', next.worker)
  else url.searchParams.delete('worker')
  window.history.replaceState({}, '', url)
}

export default function App() {
  const initial = readUrl()
  const [isAuthenticated, setIsAuthenticated] = useState(() => {
    if (typeof window === 'undefined') return false
    return localStorage.getItem('mobi-auth') === '1'
  })
  const [selectedBusiness, setSelectedBusiness] = useState<string | null>(() => {
    if (typeof window === 'undefined') return null
    return localStorage.getItem('mobi-business') || null
  })
  const [page, setPage] = useState<Page>(initial.page)
  const [workerId, setWorkerId] = useState<string | null>(initial.worker)
  const [open, setOpen] = useState(() => window.innerWidth >= 1024)
  const [tour, setTour] = useState<number | null>(null)
  const [resetNotice, setResetNotice] = useState('')
  const searchRef = useRef<HTMLInputElement>(null)
  const { reset, approvals } = useDemo()

  const pendingCount = approvals.filter((a) => a.status === 'open').length

  const go = useCallback((next: Page, worker: string | null = null) => {
    setPage(next)
    setWorkerId(worker)
    writeUrl({ page: next, worker })
    setOpen(false)
    window.scrollTo({ top: 0 })
  }, [])

  if (!isAuthenticated) {
    return (
      <LoginPage
        onLogin={(businessId) => {
          localStorage.setItem('mobi-auth', '1')
          localStorage.setItem('mobi-business', businessId)
          setSelectedBusiness(businessId)
          setIsAuthenticated(true)
        }}
      />
    )
  }

  const startTour = () => {
    setTour(0)
    go(TOUR_STEPS[0].page as Page)
  }

  const tourNext = () => {
    if (tour === null) return
    if (tour >= TOUR_STEPS.length - 1) {
      setTour(null)
      return
    }
    const next = tour + 1
    setTour(next)
    go(TOUR_STEPS[next].page as Page)
  }

  const tourPrev = () => {
    if (tour === null || tour === 0) return
    const prev = tour - 1
    setTour(prev)
    go(TOUR_STEPS[prev].page as Page)
  }

  const handleReset = () => {
    reset()
    setResetNotice('Demo verisi başlangıç durumuna döndürüldü.')
    window.setTimeout(() => setResetNotice(''), 4000)
  }

  const content = (() => {
    if (page === 'workers' && workerId) {
      return <WorkerProfilePage workerId={workerId} onBack={() => go('workers')} />
    }
    switch (page) {
      case 'overview':
        return <OverviewPage onStart={startTour} onGo={go} />
      case 'dashboard':
        return <DashboardPage />
      case 'workers':
        return <WorkersPage onOpenWorker={(id) => go('workers', id)} />
      case 'tasks':
        return <TasksPage />
      case 'approvals':
        return <ApprovalsPage />
      case 'memory':
        return <MemoryPage />
      case 'reports':
        return <ReportsPage />
      case 'security':
        return <SecurityPage />
      case 'chat':
        return <ChatPage />
      case 'settings':
        return <SettingsPage />
      case 'studio':
        return <StudioPage />
      case 'workflow':
        return <WorkflowPage />
      case 'health':
        return <HealthPage />
      case 'event-security':
        return <EventSecurityPage />
      case 'mai01':
        return <Mai01Page />
      default:
        return <OverviewPage onStart={startTour} onGo={go} />
    }
  })()

  return (
    <div className="min-h-screen bg-background">
      {/* Mobil üst bar */}
      <div className="lg:hidden sticky top-0 z-30 flex items-center justify-between h-14 px-4 border-b border-border bg-card">
        <button
          onClick={() => setOpen((v) => !v)}
          className="p-2 -ml-2 rounded-md text-muted-foreground hover:bg-muted hover:text-foreground transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          aria-label={open ? 'Menüyü kapat' : 'Menüyü aç'}
          aria-expanded={open}
        >
          {open ? <X size={20} /> : <Menu size={20} />}
        </button>
        <div className="flex items-center gap-2">
          <div className="h-7 w-7 rounded-lg bg-primary flex items-center justify-center text-xs font-bold text-white">
            M
          </div>
          <span className="font-semibold tracking-tight text-sm">Mobi AI</span>
        </div>
        <div className="h-7 w-7 rounded-full bg-primary text-white flex items-center justify-center text-[11px] font-bold">
          A
        </div>
      </div>

      {open && (
        <div
          className="lg:hidden fixed inset-0 bg-black/40 z-30"
          onClick={() => setOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Sol gezinme */}
      <aside
        className={`
          fixed inset-y-0 left-0 z-40 w-64 border-r border-border bg-card flex flex-col
          transition-transform duration-300
          ${open ? 'translate-x-0' : '-translate-x-full'} lg:translate-x-0
        `}
        aria-label="Ana gezinme"
      >
        <div className="flex items-center justify-between h-14 px-4 border-b border-border">
          <div className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-xl bg-primary flex items-center justify-center text-xs font-bold text-white">
              M
            </div>
            <span className="font-semibold tracking-tight">Mobi AI</span>
          </div>
          <button
            onClick={() => setOpen(false)}
            className="lg:hidden p-2 rounded-md text-muted-foreground hover:bg-muted hover:text-foreground transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            aria-label="Menüyü kapat"
          >
            <X size={18} />
          </button>
        </div>

        <nav className="mt-3 space-y-4 px-3 flex-1 overflow-y-auto pb-3">
          {GROUP_ORDER.map((group) => (
            <div key={group}>
              <div className="px-2 mb-1 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                {group}
              </div>
              <div className="space-y-0.5">
                {NAV.filter((n) => n.group === group).map((item) => {
                  const Icon = item.icon
                  const active = page === item.id
                  return (
                    <button
                      key={item.id}
                      onClick={() => go(item.id)}
                      aria-current={active ? 'page' : undefined}
                      className={`w-full flex items-center gap-3 px-3 py-2 text-sm rounded-lg transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                        active
                          ? 'bg-primary text-white shadow-sm'
                          : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                      }`}
                    >
                      <Icon size={17} strokeWidth={2} className="shrink-0" />
                      <span className={`truncate ${active ? 'font-medium' : 'font-normal'}`}>
                        {item.label}
                        {item.id === 'approvals' && pendingCount > 0 && (
                          <span className="sr-only">, {pendingCount} onay bekliyor</span>
                        )}
                      </span>
                      {item.id === 'approvals' && pendingCount > 0 && (
                        <span
                          aria-hidden="true"
                          className={`ml-auto text-[11px] font-bold rounded-full min-w-5 h-5 px-1.5 flex items-center justify-center ${
                            active ? 'bg-white/20 text-white' : 'bg-amber-100 text-amber-900'
                          }`}
                        >
                          {pendingCount}
                        </span>
                      )}
                    </button>
                  )
                })}
              </div>
            </div>
          ))}
        </nav>

        <div className="border-t border-border p-3 space-y-1">
          <button
            onClick={startTour}
            className="w-full flex items-center gap-2 px-2 py-2 text-xs font-medium text-primary hover:bg-primary/5 rounded-lg transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <PlayCircle size={14} /> Demo turunu başlat
          </button>
          <div className="flex items-start gap-2 px-2 py-1 text-xs text-muted-foreground">
            <ShieldCheck size={14} className="mt-0.5 shrink-0" />
            <span>
              MAI-01 politikası etkin
              <span className="block text-[11px] opacity-80">Yetki ve onay kuralları (demo)</span>
            </span>
          </div>
          <button
            onClick={() => {
              localStorage.removeItem('mobi-auth')
              localStorage.removeItem('mobi-business')
              setIsAuthenticated(false)
              setSelectedBusiness(null)
              setOpen(false)
            }}
            className="w-full flex items-center gap-3 px-3 py-2 text-sm text-muted-foreground hover:bg-muted rounded-lg transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <LogOut size={16} /> Çıkış
          </button>
        </div>
      </aside>

      {/* İçerik */}
      <div className="lg:pl-64 flex flex-col min-h-screen">
        <header className="hidden lg:flex h-16 border-b border-border bg-card/95 backdrop-blur items-center justify-between px-6 sticky top-0 z-20">
          <label className="flex items-center gap-3">
            <Search className="h-4 w-4 text-muted-foreground" />
            <input
              ref={searchRef}
              type="search"
              placeholder="Ara…"
              aria-label="Uygulamada ara"
              className="border-none bg-transparent focus:ring-0 text-sm text-foreground placeholder:text-muted-foreground w-48 sm:w-64"
              autoComplete="off"
            />
          </label>
          <div className="flex items-center gap-3">
            <button
              onClick={startTour}
              className="inline-flex items-center gap-1.5 h-8 px-3 rounded-md border border-border text-xs font-medium text-foreground hover:bg-muted transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <PlayCircle size={14} /> Demo turu
            </button>
            <button
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 h-8 px-3 rounded-md border border-border text-xs font-medium text-muted-foreground hover:bg-muted hover:text-foreground transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <RefreshCw size={13} /> Demoyu sıfırla
            </button>
            <div className="h-8 w-8 rounded-full bg-primary text-white flex items-center justify-center text-xs font-bold shadow-sm">
              A
            </div>
          </div>
        </header>

        <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 lg:px-8 py-1.5 text-[11px] sm:text-xs font-medium flex items-center gap-2">
          <AlertCircle size={13} className="shrink-0" />
          <span>
            DEMO ORTAMI — kurgusal örnek veriler. Gerçek ödeme, sipariş, mesaj veya Hermes bağlantısı yoktur.
          </span>
        </div>

        {resetNotice && (
          <div
            className="bg-primary/5 border-b border-primary/20 text-foreground px-4 lg:px-8 py-2 text-xs"
            role="status"
          >
            {resetNotice}
          </div>
        )}

        <main className="flex-1 bg-background p-4 sm:p-6 lg:p-8">
          <div className="max-w-[1400px] mx-auto">{content}</div>
        </main>

        <footer className="border-t border-border bg-card/80 text-[11px] text-muted-foreground px-4 lg:px-8 py-3">
          Mobi AI İşletme Merkezi · Demo prototip · Gerçek müşteri verisi içermez
        </footer>
      </div>

      {tour !== null && (
        <TourOverlay
          index={tour}
          onNext={tourNext}
          onPrev={tourPrev}
          onClose={() => setTour(null)}
        />
      )}
    </div>
  )
}
