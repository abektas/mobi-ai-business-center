import { useEffect, useRef, useState } from 'react'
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
  TrendingUp,
  ChevronDown,
  KeyRound,
  ArrowLeftRight,
  UserPlus,
} from 'lucide-react'
import { DashboardPage } from '@/components/pages/Dashboard'
import { WorkersPage, WorkerProfilePage } from '@/components/pages/Workers'
import { TasksPage } from '@/components/pages/Tasks'
import { ApprovalsPage } from '@/components/pages/Approvals'
import { MemoryPage } from '@/components/pages/Memory'
import { ReportsPage } from '@/components/pages/Reports'
import { ChatPage } from '@/components/pages/Chat'
import { SettingsPage } from '@/components/pages/Settings'
import { LoginPage } from '@/components/auth/LoginPage'
import { AccountSwitcherModal } from '@/components/auth/AccountSwitcherModal'
import { GlobalSearch } from '@/components/GlobalSearch'
import { NotificationBell, NotificationProvider, ToastViewport } from '@/components/NotificationCenter'
import { getUserInitials, useAuth } from '@/store/AuthStore'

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
  const { ready, users, currentUser, signOut } = useAuth()
  const initial = readUrl()
  const [page, setPage] = useState<Page>(initial.page)
  const [workerId, setWorkerId] = useState<string | null>(initial.worker)
  // Masaüstünde açık, mobilde kapalı başlar.
  const [open, setOpen] = useState(() => window.innerWidth >= 1024)
  const [userMenuOpen, setUserMenuOpen] = useState(false)
  const [switcherState, setSwitcherState] = useState<{
    open: boolean
    tab: 'switch' | 'create'
    targetUserId: string | null
  }>({ open: false, tab: 'switch', targetUserId: null })
  const menuRef = useRef<HTMLDivElement>(null)

  const openSwitcher = (tab: 'switch' | 'create' = 'switch', targetUserId: string | null = null) => {
    setOpen(false)
    setUserMenuOpen(false)
    setSwitcherState({ open: true, tab, targetUserId })
  }

  useEffect(() => {
    if (!userMenuOpen) return
    const handleClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setUserMenuOpen(false)
      }
    }
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setUserMenuOpen(false)
    }
    document.addEventListener('mousedown', handleClick)
    document.addEventListener('keydown', handleKey)
    return () => {
      document.removeEventListener('mousedown', handleClick)
      document.removeEventListener('keydown', handleKey)
    }
  }, [userMenuOpen])

  const go = (next: Page, worker: string | null = null) => {
    setPage(next)
    setWorkerId(worker)
    writeUrl({ page: next, worker })
    setOpen(false)
    setUserMenuOpen(false)
  }

  const handleSignOut = () => {
    setOpen(false)
    setUserMenuOpen(false)
    signOut()
  }

  if (!ready) {
    return (
      <div className="min-h-screen tasks-orbit-bg flex items-center justify-center">
        <div className="text-sm text-muted-foreground">Yükleniyor…</div>
      </div>
    )
  }

  if (!currentUser) {
    return <LoginPage />
  }

  const initials = getUserInitials(currentUser.name)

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
    <NotificationProvider>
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
        <div className="flex items-center gap-2">
          <NotificationBell onNavigate={(targetPage) => go(targetPage)} />
          <button
            onClick={() => openSwitcher('switch')}
            title={`${currentUser.name} · Hesap Değiştir`}
            className="h-7 w-7 rounded-full bg-primary text-white flex items-center justify-center text-[11px] font-bold"
          >
            {initials}
          </button>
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
            onClick={() => openSwitcher('switch')}
            className="w-full flex items-center justify-between gap-2 px-3 py-2 text-sm text-foreground hover:bg-muted rounded-lg transition-colors"
          >
            <span className="flex items-center gap-3">
              <ArrowLeftRight size={16} className="text-muted-foreground" />
              Hesap Değiştir
            </span>
            <span className="text-[11px] font-medium text-muted-foreground tabular-nums">
              {users.length}
            </span>
          </button>
          <button
            onClick={handleSignOut}
            className="w-full flex items-center gap-3 px-3 py-2.5 text-sm text-destructive hover:bg-destructive/10 rounded-lg transition-colors"
          >
            <LogOut size={16} /> Çıkış ({currentUser.name.split(' ')[0]})
          </button>
        </div>
      </aside>

      {/* İçerik */}
      <div className="lg:pl-64 flex flex-col min-h-screen">
        <header className="hidden lg:flex h-16 border-b border-border bg-card/95 backdrop-blur items-center justify-between gap-6 px-6 sticky top-0 z-20">
          <GlobalSearch onNavigate={(targetPage, targetWorkerId) => go(targetPage, targetWorkerId ?? null)} />
          <div className="flex items-center gap-3 shrink-0">
            <span className="hidden xl:inline text-xs font-medium text-muted-foreground">İşletme Merkezi · Demo</span>
            <NotificationBell onNavigate={(targetPage) => go(targetPage)} />
            <div className="relative" ref={menuRef}>
              <button
                type="button"
                onClick={() => setUserMenuOpen((v) => !v)}
                aria-expanded={userMenuOpen}
                aria-haspopup="menu"
                className="flex items-center gap-2.5 rounded-full pl-1 pr-2.5 py-1 hover:bg-muted transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <div className="h-8 w-8 rounded-full bg-primary text-white flex items-center justify-center text-xs font-bold shadow-sm">
                  {initials}
                </div>
                <div className="text-left leading-tight">
                  <div className="text-xs font-semibold text-foreground">{currentUser.name}</div>
                  <div className="text-[10px] text-muted-foreground">{currentUser.role}</div>
                </div>
                <ChevronDown size={14} className="text-muted-foreground" />
              </button>

              {userMenuOpen && (
                <div
                  role="menu"
                  className="absolute right-0 mt-2 w-72 rounded-xl border border-border bg-card shadow-lg py-1.5 z-50"
                >
                  <div className="px-3.5 py-2.5 border-b border-border flex items-center gap-2.5">
                    <div className="h-8 w-8 rounded-full bg-primary text-white flex items-center justify-center text-[11px] font-bold shrink-0">
                      {initials}
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-foreground truncate">
                        {currentUser.name}
                      </div>
                      <div className="text-[11px] text-muted-foreground truncate">
                        {currentUser.username} · {currentUser.role}
                      </div>
                    </div>
                  </div>

                  {users.length > 1 && (
                    <div className="py-1.5 border-b border-border">
                      <div className="px-3.5 pb-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                        Kayıtlı Hesaplar
                      </div>
                      {users
                        .filter((u) => u.id !== currentUser.id)
                        .slice(0, 4)
                        .map((u) => (
                          <button
                            key={u.id}
                            type="button"
                            role="menuitem"
                            onClick={() => openSwitcher('switch', u.id)}
                            className="w-full flex items-center justify-between gap-2 px-3.5 py-1.5 text-left hover:bg-muted transition-colors"
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <div className="h-6 w-6 rounded-full bg-slate-100 text-slate-700 flex items-center justify-center text-[10px] font-bold shrink-0">
                                {getUserInitials(u.name)}
                              </div>
                              <div className="min-w-0">
                                <div className="text-xs font-medium text-foreground truncate">
                                  {u.name}
                                </div>
                                <div className="text-[10px] text-muted-foreground truncate">
                                  {u.role}
                                </div>
                              </div>
                            </div>
                            <ArrowLeftRight size={12} className="text-muted-foreground shrink-0" />
                          </button>
                        ))}
                    </div>
                  )}

                  <div className="py-1">
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => openSwitcher('switch')}
                      className="w-full flex items-center justify-between gap-2 px-3.5 py-2 text-xs text-foreground hover:bg-muted transition-colors"
                    >
                      <span className="flex items-center gap-2.5">
                        <ArrowLeftRight size={14} className="text-muted-foreground" />
                        Hesap Değiştir
                      </span>
                      <span className="text-[10px] text-muted-foreground tabular-nums">
                        {users.length} kayıtlı
                      </span>
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => openSwitcher('create')}
                      className="w-full flex items-center gap-2.5 px-3.5 py-2 text-xs text-foreground hover:bg-muted transition-colors"
                    >
                      <UserPlus size={14} className="text-muted-foreground" />
                      Yeni Hesap Oluştur
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => go('settings')}
                      className="w-full flex items-center gap-2.5 px-3.5 py-2 text-xs text-foreground hover:bg-muted transition-colors"
                    >
                      <KeyRound size={14} className="text-muted-foreground" />
                      Kullanıcılar ve Şifre
                    </button>
                  </div>

                  <div className="border-t border-border pt-1">
                    <button
                      type="button"
                      role="menuitem"
                      onClick={handleSignOut}
                      className="w-full flex items-center gap-2.5 px-3.5 py-2 text-xs text-destructive hover:bg-destructive/10 transition-colors"
                    >
                      <LogOut size={14} />
                      Oturumu Kapat
                    </button>
                  </div>
                </div>
              )}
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

      <AccountSwitcherModal
        open={switcherState.open}
        initialTab={switcherState.tab}
        initialTargetUserId={switcherState.targetUserId}
        onClose={() => setSwitcherState((s) => ({ ...s, open: false }))}
      />
      <ToastViewport onNavigate={(targetPage) => go(targetPage)} />
    </div>
    </NotificationProvider>
  )
}
