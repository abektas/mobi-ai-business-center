import { useEffect, useState } from 'react'
import {
  AlertCircle,
  ArrowLeftRight,
  Check,
  Eye,
  EyeOff,
  LogOut,
  UserPlus,
  X,
} from 'lucide-react'
import {
  evaluatePasswordStrength,
  getUserInitials,
  useAuth,
  type UserRole,
} from '@/store/AuthStore'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'

interface AccountSwitcherModalProps {
  open: boolean
  initialTab?: 'switch' | 'create'
  initialTargetUserId?: string | null
  onClose: () => void
}

export function AccountSwitcherModal({
  open,
  initialTab = 'switch',
  initialTargetUserId = null,
  onClose,
}: AccountSwitcherModalProps) {
  const { users, currentUser, switchAccount, registerAccount, signOut, lockedUntil } = useAuth()

  const [tab, setTab] = useState<'switch' | 'create'>(initialTab)
  const [selectedUserId, setSelectedUserId] = useState<string | null>(initialTargetUserId)
  const [switchPassword, setSwitchPassword] = useState('')
  const [showSwitchPassword, setShowSwitchPassword] = useState(false)

  // Yeni hesap alanları
  const [newName, setNewName] = useState('')
  const [newUsername, setNewUsername] = useState('')
  const [newRole, setNewRole] = useState<Exclude<UserRole, 'Yönetici'>>('Operasyon')
  const [newPassword, setNewPassword] = useState('')
  const [newConfirm, setNewConfirm] = useState('')
  const [showNewPassword, setShowNewPassword] = useState(false)

  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [cooldownSeconds, setCooldownSeconds] = useState(0)

  useEffect(() => {
    if (!open) return
    setTab(initialTab)
    const fallbackTarget =
      initialTargetUserId && initialTargetUserId !== currentUser?.id
        ? initialTargetUserId
        : users.find((u) => u.id !== currentUser?.id)?.id ?? null
    setSelectedUserId(fallbackTarget)
    setSwitchPassword('')
    setShowSwitchPassword(false)
    setNewName('')
    setNewUsername('')
    setNewRole('Operasyon')
    setNewPassword('')
    setNewConfirm('')
    setShowNewPassword(false)
    setError(null)
  }, [open, initialTab, initialTargetUserId, currentUser?.id, users])

  useEffect(() => {
    if (!open) return
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', handleKey)
    return () => document.removeEventListener('keydown', handleKey)
  }, [open, onClose])

  useEffect(() => {
    if (!lockedUntil) {
      setCooldownSeconds(0)
      return
    }
    const tick = () => {
      setCooldownSeconds(Math.max(0, Math.ceil((lockedUntil - Date.now()) / 1000)))
    }
    tick()
    const id = window.setInterval(tick, 500)
    return () => window.clearInterval(id)
  }, [lockedUntil])

  if (!open) return null

  const isLocked = cooldownSeconds > 0
  const strength = evaluatePasswordStrength(newPassword)
  const targetUser = users.find((u) => u.id === selectedUserId) ?? null

  const handleSwitch = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedUserId) return
    setError(null)
    setSubmitting(true)
    const res = await switchAccount(selectedUserId, switchPassword, true)
    setSubmitting(false)
    if (!res.ok) {
      setError(res.error ?? 'Hesap değiştirilemedi.')
      return
    }
    onClose()
  }

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    if (newPassword !== newConfirm) {
      setError('Girdiğiniz şifreler birbiriyle eşleşmiyor.')
      return
    }
    setSubmitting(true)
    const res = await registerAccount({
      name: newName,
      username: newUsername,
      role: newRole,
      password: newPassword,
      autoSignIn: true,
    })
    setSubmitting(false)
    if (!res.ok) {
      setError(res.error ?? 'Hesap oluşturulamadı.')
      return
    }
    onClose()
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/45 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="account-switcher-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white shadow-xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between px-6 pt-5 pb-4 border-b border-slate-100">
          <div>
            <h2
              id="account-switcher-title"
              className="text-lg font-semibold text-slate-900 leading-tight"
            >
              Hesap Değiştir
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              Kayıtlı hesaplar arasında geçiş yapın veya yeni hesap oluşturun
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Pencereyi kapat"
            className="p-1.5 -mr-1.5 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        {/* Sekmeler */}
        <div className="px-6 pt-4">
          <div className="grid grid-cols-2 p-1 rounded-xl bg-slate-100 text-xs font-medium">
            <button
              type="button"
              onClick={() => {
                setTab('switch')
                setError(null)
              }}
              className={`flex items-center justify-center gap-1.5 py-2 rounded-lg transition-all ${
                tab === 'switch'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              <ArrowLeftRight size={14} />
              Kayıtlı Hesaplar ({users.length})
            </button>
            <button
              type="button"
              onClick={() => {
                setTab('create')
                setError(null)
              }}
              className={`flex items-center justify-center gap-1.5 py-2 rounded-lg transition-all ${
                tab === 'create'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              <UserPlus size={14} />
              Yeni Hesap Oluştur
            </button>
          </div>
        </div>

        <div className="px-6 py-5 max-h-[70vh] overflow-y-auto space-y-4">
          {error && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700"
            >
              <AlertCircle size={15} className="mt-0.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {tab === 'switch' ? (
            <>
              <div className="space-y-2">
                {users.map((u) => {
                  const isActive = currentUser?.id === u.id
                  const isSelected = selectedUserId === u.id
                  return (
                    <button
                      key={u.id}
                      type="button"
                      disabled={isActive}
                      onClick={() => {
                        setSelectedUserId(u.id)
                        setSwitchPassword('')
                        setError(null)
                      }}
                      className={`w-full flex items-center justify-between gap-3 p-3 rounded-xl border text-left transition-all ${
                        isActive
                          ? 'border-primary/25 bg-primary/5 cursor-default'
                          : isSelected
                            ? 'border-primary bg-primary/[0.03] ring-1 ring-primary/20'
                            : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className={`h-9 w-9 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${
                            isActive
                              ? 'bg-primary text-white'
                              : 'bg-slate-100 text-slate-700'
                          }`}
                        >
                          {getUserInitials(u.name)}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-semibold text-slate-900 truncate">
                              {u.name}
                            </span>
                            {isActive && (
                              <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-primary">
                                <Check size={11} /> Aktif
                              </span>
                            )}
                          </div>
                          <div className="text-xs text-slate-500 truncate">
                            {u.username}
                            {u.lastLoginAt
                              ? ` · ${u.lastLoginAt.slice(0, 16).replace('T', ' ')}`
                              : ''}
                          </div>
                        </div>
                      </div>
                      <Badge variant={u.role === 'Yönetici' ? 'default' : 'secondary'}>
                        {u.role}
                      </Badge>
                    </button>
                  )
                })}
              </div>

              {users.length <= 1 ? (
                <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 p-4 text-center space-y-2.5">
                  <p className="text-xs text-slate-600">
                    Henüz başka bir kayıtlı hesap yok. Farklı bir kullanıcıyla geçiş yapmak için yeni hesap oluşturabilirsiniz.
                  </p>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => setTab('create')}
                    className="gap-1.5"
                  >
                    <UserPlus size={14} />
                    Yeni Hesap Oluştur
                  </Button>
                </div>
              ) : targetUser ? (
                <form
                  onSubmit={handleSwitch}
                  className="pt-4 border-t border-slate-100 space-y-3"
                >
                  <label
                    htmlFor="switch-password"
                    className="text-xs font-medium text-slate-700 block"
                  >
                    <span className="font-semibold text-slate-900">{targetUser.name}</span> hesabına
                    geçmek için şifre girin
                  </label>
                  <div className="relative">
                    <Input
                      id="switch-password"
                      type={showSwitchPassword ? 'text' : 'password'}
                      value={switchPassword}
                      onChange={(e) => setSwitchPassword(e.target.value)}
                      placeholder="Hedef hesabın şifresi"
                      autoComplete="current-password"
                      className="pr-10"
                      autoFocus
                      required
                      disabled={isLocked}
                    />
                    <button
                      type="button"
                      onClick={() => setShowSwitchPassword((v) => !v)}
                      aria-label={showSwitchPassword ? 'Şifreyi gizle' : 'Şifreyi göster'}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1"
                    >
                      {showSwitchPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                  <div className="flex items-center justify-end gap-2">
                    <Button type="button" variant="ghost" onClick={onClose}>
                      Vazgeç
                    </Button>
                    <Button type="submit" disabled={submitting || isLocked} className="gap-1.5">
                      <ArrowLeftRight size={14} />
                      {isLocked
                        ? `Bekleyin (${cooldownSeconds} sn)`
                        : submitting
                          ? 'Doğrulanıyor…'
                          : 'Bu Hesaba Geç'}
                    </Button>
                  </div>
                </form>
              ) : null}
            </>
          ) : (
            <form onSubmit={handleCreate} className="space-y-3.5">
              <div className="space-y-1.5">
                <label htmlFor="modal-new-name" className="text-xs font-medium text-slate-700 block">
                  Ad Soyad
                </label>
                <Input
                  id="modal-new-name"
                  type="text"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="Örn. Mehmet Kaya"
                  autoComplete="name"
                  required
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label
                    htmlFor="modal-new-username"
                    className="text-xs font-medium text-slate-700 block"
                  >
                    Kullanıcı Adı veya E-posta
                  </label>
                  <Input
                    id="modal-new-username"
                    type="text"
                    value={newUsername}
                    onChange={(e) => setNewUsername(e.target.value)}
                    placeholder="mehmet@firma.com"
                    autoComplete="username"
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <label
                    htmlFor="modal-new-role"
                    className="text-xs font-medium text-slate-700 block"
                  >
                    Hesap Rolü
                  </label>
                  <select
                    id="modal-new-role"
                    value={newRole}
                    onChange={(e) =>
                      setNewRole(e.target.value as Exclude<UserRole, 'Yönetici'>)
                    }
                    className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <option value="Operasyon">Operasyon</option>
                    <option value="İzleyici">İzleyici</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="modal-new-password"
                  className="text-xs font-medium text-slate-700 block"
                >
                  Şifre
                </label>
                <div className="relative">
                  <Input
                    id="modal-new-password"
                    type={showNewPassword ? 'text' : 'password'}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="En az 6 karakter"
                    autoComplete="new-password"
                    className="pr-10"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPassword((v) => !v)}
                    aria-label={showNewPassword ? 'Şifreyi gizle' : 'Şifreyi göster'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1"
                  >
                    {showNewPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
                {newPassword && (
                  <div className="flex items-center justify-between pt-1">
                    <div className="flex gap-1 flex-1 max-w-[140px]">
                      {[1, 2, 3].map((step) => (
                        <span
                          key={step}
                          className={`h-1 flex-1 rounded-full transition-colors ${
                            strength.score >= step
                              ? strength.score === 1
                                ? 'bg-red-500'
                                : strength.score === 2
                                  ? 'bg-amber-500'
                                  : 'bg-emerald-500'
                              : 'bg-slate-200'
                          }`}
                        />
                      ))}
                    </div>
                    <span className="text-[11px] font-medium text-slate-500">
                      {strength.label}
                    </span>
                  </div>
                )}
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="modal-new-confirm"
                  className="text-xs font-medium text-slate-700 block"
                >
                  Şifre Tekrar
                </label>
                <Input
                  id="modal-new-confirm"
                  type={showNewPassword ? 'text' : 'password'}
                  value={newConfirm}
                  onChange={(e) => setNewConfirm(e.target.value)}
                  placeholder="Şifreyi tekrar girin"
                  autoComplete="new-password"
                  required
                />
              </div>

              <p className="text-[11px] text-slate-500 leading-relaxed">
                Yeni hesap oluşturulduğunda bu hesaba otomatik geçilir. Yönetici yetkisi yalnızca mevcut bir yönetici tarafından Ayarlar’dan verilebilir.
              </p>

              <div className="flex items-center justify-end gap-2 pt-2">
                <Button type="button" variant="ghost" onClick={onClose}>
                  Vazgeç
                </Button>
                <Button type="submit" disabled={submitting} className="gap-1.5">
                  <UserPlus size={14} />
                  {submitting ? 'Oluşturuluyor…' : 'Hesap Oluştur ve Geç'}
                </Button>
              </div>
            </form>
          )}
        </div>

        <div className="px-6 py-3 border-t border-slate-100 bg-slate-50/70 flex items-center justify-between text-xs">
          <span className="text-slate-500 truncate">
            Aktif: <span className="font-medium text-slate-700">{currentUser?.name}</span>
          </span>
          <button
            type="button"
            onClick={() => {
              onClose()
              signOut()
            }}
            className="inline-flex items-center gap-1.5 text-destructive hover:underline font-medium shrink-0"
          >
            <LogOut size={13} />
            Giriş Ekranına Dön
          </button>
        </div>
      </div>
    </div>
  )
}
