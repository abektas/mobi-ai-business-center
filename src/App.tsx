import { Suspense, useRef, useState } from 'react'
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
import { WorkersPage } from '@/components/pages/Workers'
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

const DEMO_BANNER = (
  <div className="bg-amber-50 border border-amber-200 text-amber-800 px-4 py-2 text-sm font-medium flex items-center gap-2">
    <AlertCircle size={14} className="mr-1" />
    DEMO MODU &mdash; Örnek veriler, gerçek işlem yok
  </div>
)

export default function App() {
  const [page, setPage] = useState<Page>('dashboard')
  const [open, setOpen] = useState(true)
  const searchRef = useRef<HTMLInputElement>(null)

  const pages = {
    dashboard: <DashboardPage />,
    workers: <WorkersPage />,
    tasks: <TasksPage />,
    approvals: <ApprovalsPage />,
    memory: <MemoryPage />,
    reports: <ReportsPage />,
    chat: <ChatPage />,
    settings: <SettingsPage />,
  }

  const PageComponent = pages[page] as unknown as React.ComponentType

  return (
    <div className="flex h-screen overflow-hidden">
      <div
        className={`
          fixed inset-y-0 left-0 z-20 transition-all duration-300 w-64 border-r border-border bg-card
          ${open ? 'translate-x-0' : '-translate-x-full'}
        `}
      >
        <div className="flex items-center justify-between h-14 px-4 border-b border-border">
          <div className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-xl bg-primary flex items-center justify-center text-xs font-bold text-white">
              M
            </div>
            <span className="font-semibold tracking-tight hidden sm:block">Mobi AI</span>
          </div>
          <button
            onClick={() => setOpen(false)}
            className="p-2 rounded-md text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
            aria-label="Menüyü kapat"
          >
            <X size={18} />
          </button>
        </div>
        <nav className="mt-4 space-y-1 px-3">
          {NAV.map((item) => {
            const Icon = item.icon
            const active = page === item.id
            return (
              <button
                key={item.id}
                onClick={() => setPage(item.id)}
                className={`flex items-center gap-3 px-3 py-2.5 text-sm rounded-lg transition-colors ${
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
        <div className="mt-auto border-t border-border pt-4 px-3 space-y-1">
          <div className="flex items-center gap-3 px-2 text-xs text-muted-foreground">
            <ShieldAlert size={14} className="mr-1" />
            <span>MAI-01 Politikası etkin</span>
          </div>
          <button
            onClick={() => setOpen(false)}
            className="w-full flex items-center gap-3 px-3 py-2.5 text-sm text-destructive hover:bg-destructive/10 rounded-lg transition-colors"
          >
            <LogOut size={16} /> Çıkış
          </button>
        </div>
      </div>

      <div className="flex-1 flex flex-col overflow-hidden relative">
        {!open && (
          <button
            onClick={() => setOpen(true)}
            className="absolute left-4 top-4 z-30 p-2 rounded-md bg-card border border-border shadow-sm"
            aria-label="Menüyü aç"
          >
            <Menu size={18} />
          </button>
        )}
        <header className="h-16 border-b border-border bg-card/95 backdrop-blur flex items-center justify-between px-6 sticky top-0 z-10">
          <div className="flex items-center gap-3">
            <Search className="h-4 w-4 text-muted-foreground" />
            <input
              ref={searchRef}
              type="text"
              placeholder="Ara&hellip;"
              className="border-none bg-transparent focus:ring-0 text-sm text-foreground placeholder:text-muted-foreground w-48 sm:w-64"
              autoComplete="off"
            />
          </div>
          <div className="flex items-center gap-4">
            <span className="text-xs font-medium text-muted-foreground hidden sm:inline">İşletme Merkezi &middot; Demo</span>
            <div className="h-8 w-8 rounded-full bg-primary text-white flex items-center justify-center text-xs font-bold shadow-sm">
              A
            </div>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto bg-background p-6 md:p-8">
          {DEMO_BANNER}
          <Suspense fallback={<div className="animate-pulse h-40 w-full rounded-lg bg-muted/50" />}>
            <PageComponent />
          </Suspense>
        </main>

        <footer className="h-10 border-t border-border bg-card/80 text-[10px] text-muted-foreground flex items-center px-6">
          Mobi AI İşletme Merkezi &middot; Demo prototip &middot; Gerçek veri yok
        </footer>
      </div>
    </div>
  )
}
