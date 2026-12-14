import { useRef, useState } from 'react'
import {
  LayoutDashboard,
  Users,
  ClipboardList,
  CheckCircle2,
  AlertCircle,
  Activity,
  MessageCircle,
  ShieldAlert,
  Settings,
  LogOut,
  Menu,
  X,
  Search,
  TrendingUp,
} from 'lucide-react'
import { DashboardPage } from '@/components/pages/Dashboard'
import { WorkersPage, WorkerProfilePage } from '@/components/pages/Workers'
import { TasksPage } from '@/components/pages/Tasks'
import { ApprovalsPage } from '@/components/pages/Approvals'
import { MemoryPage } from '@/components/pages/Memory'
import { ReportsPage } from '@/components/pages/Reports'
import { ChatPage } from '@/components/pages/Chat'
import { SettingsPage } from '@/components/pages/Settings'

type Page = 'dashboard' | 'workers' | 'tasks' | 'approvals' | 'memory' | 'reports' | 'chat' | 'settings'

const NAV: { id: Page; label: string; icon: React.ElementType }[] = [
  { id: 'dashboard', label: 'Genel Bakış', icon: LayoutDashboard },
  { id: 'workers', label: 'AI Çalışanlar', icon: Users },
  { id: 'tasks', label: 'Görev Merkezi', icon: ClipboardList },
  { id: 'approvals', label: 'Onay Merkezi', icon: CheckCircle2 },
  { id: 'memory', label: 'Şirket Hafızası', icon: Activity },
  { id: 'reports', label: 'Raporlar', icon: TrendingUp },
  { id: 'chat', label: 'İletişim', icon: MessageCircle },
  { id: 'settings', label: 'Ayarlar', icon: Settings },
]

const PAGE_IDS = NAV.map((n) => n.id)

function readUrl(): { page: Page; worker: string | null } {
  const params = new URLSearchParams(window.location.search)
  const raw = params.get('page')
  return {
    page: PAGE_IDS.includes(raw as Page) ? (raw as Page) : 'dashboard',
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
  const [page, setPage] = useState<Page>(initial.page)
  const [workerId, setWorkerId] = useState<string | null>(initial.worker)
  // Masaüstünde açık, mobilde kapalı başlar.
  const [open, setOpen] = useState(() => window.innerWidth >= 1024)
  const searchRef = useRef<HTMLInputElement>(null)

  const go = (next: Page, worker: string | null = null) => {
    setPage(next)
    setWorkerId(worker)
    writeUrl({ page: next, worker })
    setOpen(false)
  }

  const content = (() => {
    if (page === 'workers' && workerId) {
      return <WorkerProfilePage workerId={workerId} onBack={() => go('workers')} />
    }
    switch (page) {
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
      case 'chat':
        return <ChatPage />
      case 'settings':
        return <SettingsPage />
      default:
        return <DashboardPage />
    }
  })()

  return (
    <div className="min-h-screen bg-background">
      {/* Mobil üst bar */}
      <div className="lg:hidden sticky top-0 z-30 flex items-center justify-between h-14 px-4 border-b border-border bg-card">
        <button
          onClick={() => setOpen((v) => !v)}
          className="p-2 -ml-2 rounded-md text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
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
            className="lg:hidden p-2 rounded-md text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
            aria-label="Menüyü kapat"
          >
            <X size={18} />
          </button>
        </div>

        <nav className="mt-4 space-y-1 px-3 flex-1 overflow-y-auto">
          {NAV.map((item) => {
            const Icon = item.icon
            const active = page === item.id
            return (
              <button
                key={item.id}
                onClick={() => go(item.id)}
                aria-current={active ? 'page' : undefined}
                className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm rounded-lg transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                  active
                    ? 'bg-primary text-white shadow-sm'
                    : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                }`}
              >
                <Icon size={18} strokeWidth={2} />
                <span className={active ? 'font-medium' : 'font-normal'}>{item.label}</span>
              </button>
            )
          })}
        </nav>

        <div className="border-t border-border p-3 space-y-1">
          <div className="flex items-start gap-2 px-2 py-1 text-xs text-muted-foreground">
            <ShieldAlert size={14} className="mt-0.5 shrink-0" />
            <span>
              MAI-01 politikası etkin
              <span className="block text-[10px] opacity-70">Yetki ve onay kuralları (demo)</span>
            </span>
          </div>
          <button
            onClick={() => setOpen(false)}
            className="w-full flex items-center gap-3 px-3 py-2.5 text-sm text-destructive hover:bg-destructive/10 rounded-lg transition-colors"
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
          <div className="flex items-center gap-4">
            <span className="text-xs font-medium text-muted-foreground">İşletme Merkezi · Demo</span>
            <div className="h-8 w-8 rounded-full bg-primary text-white flex items-center justify-center text-xs font-bold shadow-sm">
              A
            </div>
          </div>
        </header>

        <div className="bg-amber-50 border-b border-amber-200 text-amber-800 px-4 lg:px-8 py-2 text-xs sm:text-sm font-medium flex items-center gap-2">
          <AlertCircle size={14} className="shrink-0" />
          DEMO MODU — kurgusal örnek veriler. Gerçek ödeme, sipariş, mesaj veya Hermes bağlantısı yoktur.
        </div>

        <main className="flex-1 bg-background p-4 sm:p-6 lg:p-8">
          <div className="max-w-[1400px] mx-auto">{content}</div>
        </main>

        <footer className="border-t border-border bg-card/80 text-[11px] text-muted-foreground px-4 lg:px-8 py-3">
          Mobi AI İşletme Merkezi · Demo prototip · Gerçek müşteri verisi içermez
        </footer>
      </div>
    </div>
  )
}
