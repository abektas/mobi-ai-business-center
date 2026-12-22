import { useEffect, useRef, useState } from 'react'
import {
  AlertCircle,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  ShieldCheck,
  UserPlus,
  Users,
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

export function LoginPage() {
  const { hasUsers, users, registerFirstAdmin, registerAccount, signIn, lockedUntil } = useAuth()

  const [mode, setMode] = useState<'login' | 'register'>('login')
  const [name, setName] = useState('')
  const [username, setUsername] = useState('')
  const [role, setRole] = useState<Exclude<UserRole, 'Yönetici'>>('Operasyon')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [remember, setRemember] = useState(true)
  const [showPassword, setShowPassword] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [cooldownSeconds, setCooldownSeconds] = useState(0)
  const passwordInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!lockedUntil) {
      setCooldownSeconds(0)
      return
    }
    const tick = () => {
      const left = Math.max(0, Math.ceil((lockedUntil - Date.now()) / 1000))
      setCooldownSeconds(left)
    }
    tick()
    const id = window.setInterval(tick, 500)
    return () => window.clearInterval(id)
  }, [lockedUntil])

  const strength = evaluatePasswordStrength(password)
  const isLocked = cooldownSeconds > 0

  const switchMode = (next: 'login' | 'register') => {
    setMode(next)
    setError(null)
    setPassword('')
    setConfirmPassword('')
    setShowPassword(false)
  }

  const handleSelectSavedUser = (savedUsername: string) => {
    setUsername(savedUsername)
    setPassword('')
    setError(null)
    window.setTimeout(() => passwordInputRef.current?.focus(), 0)
  }

  const handleSetup = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    if (password !== confirmPassword) {
      setError('Girdiğiniz şifreler birbiriyle eşleşmiyor.')
      return
    }
    setSubmitting(true)
    const res = await registerFirstAdmin({ name, username, password })
    setSubmitting(false)
    if (!res.ok) setError(res.error ?? 'Hesap oluşturulamadı.')
  }

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    if (password !== confirmPassword) {
      setError('Girdiğiniz şifreler birbiriyle eşleşmiyor.')
      return
    }
    setSubmitting(true)
    const res = await registerAccount({ name, username, role, password, autoSignIn: true })
    setSubmitting(false)
    if (!res.ok) setError(res.error ?? 'Hesap oluşturulamadı.')
  }

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setSubmitting(true)
    const res = await signIn(username, password, remember)
    setSubmitting(false)
    if (!res.ok) {
      setError(res.error ?? 'Giriş yapılamadı.')
    }
  }

  const isRegisterView = hasUsers && mode === 'register'

  return (
    <div className="min-h-screen tasks-orbit-bg flex flex-col">
      <header className="w-full max-w-6xl mx-auto px-6 py-6 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="h-9 w-9 rounded-xl bg-primary flex items-center justify-center text-sm font-bold text-white shadow-sm">
            M
          </div>
          <div>
            <span className="font-semibold tracking-tight text-foreground text-base block leading-tight">
              Mobi AI
            </span>
            <span className="text-[11px] text-muted-foreground leading-none">
              İşletme Merkezi
            </span>
          </div>
        </div>
        <span className="text-xs font-medium text-muted-foreground">
          Çok Kullanıcılı Giriş
        </span>
      </header>

      <main className="flex-1 w-full max-w-6xl mx-auto px-6 pb-12 flex items-center">
        <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
          {/* Sol editoryal tanıtım alanı */}
          <section className="lg:col-span-6 space-y-7">
            <div className="space-y-4">
              <p className="text-xs font-semibold tracking-[0.18em] uppercase text-primary">
                {!hasUsers ? 'İlk Kurulum' : isRegisterView ? 'Yeni Hesap' : 'Yetkili Erişim'}
              </p>
              <h1 className="font-editorial text-4xl sm:text-5xl lg:text-[54px] font-medium text-slate-900 leading-[1.06] tracking-tight">
                {!hasUsers
                  ? 'İlk yönetici hesabınızı oluşturun.'
                  : isRegisterView
                    ? 'Ekibinize yeni bir hesap ekleyin.'
                    : 'Ekibiniz için güvenli, şifreli yönetim alanı.'}
              </h1>
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-md">
                {!hasUsers
                  ? 'Birden fazla kullanıcının ayrı şifrelerle giriş yapabilmesi için önce ana yönetici hesabını belirleyin. Ekip hesaplarını giriş yaptıktan sonra Ayarlar sayfasından ekleyebilirsiniz.'
                  : isRegisterView
                    ? 'Kendi kullanıcı adınız ve şifrenizle yeni bir hesap oluşturun; giriş yaptıktan sonra kayıtlı hesaplar arasında istediğiniz zaman geçiş yapabilirsiniz.'
                    : 'Kayıtlı hesaplardan birini seçin ya da kullanıcı adı ve şifrenizi girerek panele devam edin.'}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 max-w-xl">
              <div className="rounded-xl border border-slate-200/90 bg-white/80 backdrop-blur-sm p-4 space-y-1.5">
                <Users size={16} className="text-primary" />
                <p className="text-xs font-semibold text-slate-900">Ayrı Hesaplar</p>
                <p className="text-[11px] text-slate-500 leading-relaxed">
                  Her kullanıcı kendi şifresi ve rolüyle panele erişir.
                </p>
              </div>
              <div className="rounded-xl border border-slate-200/90 bg-white/80 backdrop-blur-sm p-4 space-y-1.5">
                <ShieldCheck size={16} className="text-primary" />
                <p className="text-xs font-semibold text-slate-900">Rol Kontrolü</p>
                <p className="text-[11px] text-slate-500 leading-relaxed">
                  Yönetici, Operasyon ve İzleyici yetki düzeyleri.
                </p>
              </div>
              <div className="rounded-xl border border-slate-200/90 bg-white/80 backdrop-blur-sm p-4 space-y-1.5">
                <KeyRound size={16} className="text-primary" />
                <p className="text-xs font-semibold text-slate-900">Şifre Özeti</p>
                <p className="text-[11px] text-slate-500 leading-relaxed">
                  Şifreler düz metin olarak tutulmaz; PBKDF2 ile özetlenir.
                </p>
              </div>
            </div>
          </section>

          {/* Sağ giriş / kayıt / ilk kurulum kartı */}
          <section className="lg:col-span-6 flex lg:justify-end">
            <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-7 sm:p-8 shadow-sm">
              {hasUsers && (
                <div className="grid grid-cols-2 p-1 rounded-xl bg-slate-100 text-xs font-medium mb-6">
                  <button
                    type="button"
                    onClick={() => switchMode('login')}
                    className={`py-2 rounded-lg transition-all ${
                      mode === 'login'
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-500 hover:text-slate-700'
                    }`}
                  >
                    Giriş Yap
                  </button>
                  <button
                    type="button"
                    onClick={() => switchMode('register')}
                    className={`py-2 rounded-lg transition-all ${
                      mode === 'register'
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-500 hover:text-slate-700'
                    }`}
                  >
                    Yeni Hesap Oluştur
                  </button>
                </div>
              )}

              <div className="flex items-center gap-3 mb-5">
                <div className="h-10 w-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                  {!hasUsers || isRegisterView ? <UserPlus size={18} /> : <Lock size={18} />}
                </div>
                <div>
                  <h2 className="text-lg font-semibold text-slate-900 leading-tight">
                    {!hasUsers
                      ? 'Yönetici Hesabı Kur'
                      : isRegisterView
                        ? 'Yeni Hesap Oluştur'
                        : 'Panele Giriş Yap'}
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {!hasUsers
                      ? 'Bu hesap diğer kullanıcıları yönetebilir'
                      : isRegisterView
                        ? 'Yeni kullanıcı kaydı bu tarayıcıya eklenir'
                        : 'Kayıtlı bir hesap seçin veya bilgilerinizi girin'}
                  </p>
                </div>
              </div>

              {error && (
                <div
                  role="alert"
                  className="mb-5 flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700"
                >
                  <AlertCircle size={15} className="mt-0.5 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              {!hasUsers ? (
                <form onSubmit={handleSetup} className="space-y-4">
                  <div className="space-y-1.5">
                    <label
                      htmlFor="setup-name"
                      className="text-xs font-medium text-slate-700 block"
                    >
                      Ad Soyad
                    </label>
                    <Input
                      id="setup-name"
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Örn. Ayşe Demir"
                      autoComplete="name"
                      required
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="setup-username"
                      className="text-xs font-medium text-slate-700 block"
                    >
                      Kullanıcı Adı veya E-posta
                    </label>
                    <Input
                      id="setup-username"
                      type="text"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      placeholder="Örn. ayse@firma.com"
                      autoComplete="username"
                      required
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="setup-password"
                      className="text-xs font-medium text-slate-700 block"
                    >
                      Şifre
                    </label>
                    <div className="relative">
                      <Input
                        id="setup-password"
                        type={showPassword ? 'text' : 'password'}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="En az 6 karakter"
                        autoComplete="new-password"
                        className="pr-10"
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((v) => !v)}
                        aria-label={showPassword ? 'Şifreyi gizle' : 'Şifreyi göster'}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1"
                      >
                        {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                      </button>
                    </div>
                    {password && (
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
                      htmlFor="setup-confirm"
                      className="text-xs font-medium text-slate-700 block"
                    >
                      Şifre Tekrar
                    </label>
                    <Input
                      id="setup-confirm"
                      type={showPassword ? 'text' : 'password'}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Şifreyi tekrar girin"
                      autoComplete="new-password"
                      required
                    />
                  </div>

                  <Button type="submit" className="w-full h-11 mt-2" disabled={submitting}>
                    {submitting ? 'Hesap oluşturuluyor…' : 'Yönetici Hesabını Oluştur ve Gir'}
                  </Button>
                </form>
              ) : isRegisterView ? (
                <form onSubmit={handleRegister} className="space-y-4">
                  <div className="space-y-1.5">
                    <label
                      htmlFor="reg-name"
                      className="text-xs font-medium text-slate-700 block"
                    >
                      Ad Soyad
                    </label>
                    <Input
                      id="reg-name"
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Örn. Mehmet Kaya"
                      autoComplete="name"
                      required
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <label
                        htmlFor="reg-username"
                        className="text-xs font-medium text-slate-700 block"
                      >
                        Kullanıcı Adı / E-posta
                      </label>
                      <Input
                        id="reg-username"
                        type="text"
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        placeholder="mehmet@firma.com"
                        autoComplete="username"
                        required
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label
                        htmlFor="reg-role"
                        className="text-xs font-medium text-slate-700 block"
                      >
                        Rol
                      </label>
                      <select
                        id="reg-role"
                        value={role}
                        onChange={(e) =>
                          setRole(e.target.value as Exclude<UserRole, 'Yönetici'>)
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
                      htmlFor="reg-password"
                      className="text-xs font-medium text-slate-700 block"
                    >
                      Şifre
                    </label>
                    <div className="relative">
                      <Input
                        id="reg-password"
                        type={showPassword ? 'text' : 'password'}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="En az 6 karakter"
                        autoComplete="new-password"
                        className="pr-10"
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((v) => !v)}
                        aria-label={showPassword ? 'Şifreyi gizle' : 'Şifreyi göster'}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1"
                      >
                        {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                      </button>
                    </div>
                    {password && (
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
                      htmlFor="reg-confirm"
                      className="text-xs font-medium text-slate-700 block"
                    >
                      Şifre Tekrar
                    </label>
                    <Input
                      id="reg-confirm"
                      type={showPassword ? 'text' : 'password'}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Şifreyi tekrar girin"
                      autoComplete="new-password"
                      required
                    />
                  </div>

                  <Button type="submit" className="w-full h-11 mt-2" disabled={submitting}>
                    {submitting ? 'Hesap oluşturuluyor…' : 'Hesap Oluştur ve Giriş Yap'}
                  </Button>
                </form>
              ) : (
                <div className="space-y-5">
                  {/* Kayıtlı hesaplar hızlı seçim listesi */}
                  {users.length > 0 && (
                    <div className="space-y-2">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                        Kayıtlı Hesaplar ({users.length})
                      </p>
                      <div className="space-y-1.5 max-h-40 overflow-y-auto pr-0.5">
                        {users.map((u) => {
                          const selected =
                            username.trim().toLocaleLowerCase('tr-TR') === u.username
                          return (
                            <button
                              key={u.id}
                              type="button"
                              onClick={() => handleSelectSavedUser(u.username)}
                              className={`w-full flex items-center justify-between gap-2.5 px-3 py-2 rounded-xl border text-left transition-all ${
                                selected
                                  ? 'border-primary bg-primary/[0.04] ring-1 ring-primary/20'
                                  : 'border-slate-200 bg-slate-50/60 hover:bg-slate-100/80 hover:border-slate-300'
                              }`}
                            >
                              <div className="flex items-center gap-2.5 min-w-0">
                                <div
                                  className={`h-8 w-8 rounded-full flex items-center justify-center text-[11px] font-bold shrink-0 ${
                                    selected
                                      ? 'bg-primary text-white'
                                      : 'bg-slate-200/80 text-slate-700'
                                  }`}
                                >
                                  {getUserInitials(u.name)}
                                </div>
                                <div className="min-w-0">
                                  <div className="text-xs font-semibold text-slate-900 truncate">
                                    {u.name}
                                  </div>
                                  <div className="text-[11px] text-slate-500 truncate">
                                    {u.username}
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
                    </div>
                  )}

                  <form onSubmit={handleSignIn} className="space-y-4">
                    <div className="space-y-1.5">
                      <label
                        htmlFor="login-username"
                        className="text-xs font-medium text-slate-700 block"
                      >
                        Kullanıcı Adı veya E-posta
                      </label>
                      <Input
                        id="login-username"
                        type="text"
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        placeholder="kullanici@firma.com"
                        autoComplete="username"
                        required
                        disabled={isLocked}
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label
                        htmlFor="login-password"
                        className="text-xs font-medium text-slate-700 block"
                      >
                        Şifre
                      </label>
                      <div className="relative">
                        <Input
                          ref={passwordInputRef}
                          id="login-password"
                          type={showPassword ? 'text' : 'password'}
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder="Şifreniz"
                          autoComplete="current-password"
                          className="pr-10"
                          required
                          disabled={isLocked}
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword((v) => !v)}
                          aria-label={showPassword ? 'Şifreyi gizle' : 'Şifreyi göster'}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1"
                        >
                          {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                        </button>
                      </div>
                    </div>

                    <label className="flex items-center gap-2 text-xs text-slate-600 select-none cursor-pointer">
                      <input
                        type="checkbox"
                        checked={remember}
                        onChange={(e) => setRemember(e.target.checked)}
                        className="h-4 w-4 rounded border-slate-300 text-primary focus:ring-primary"
                      />
                      Bu cihazda oturumu açık tut
                    </label>

                    <Button
                      type="submit"
                      className="w-full h-11 mt-1"
                      disabled={submitting || isLocked}
                    >
                      {isLocked
                        ? `Bekleyin (${cooldownSeconds} sn)`
                        : submitting
                          ? 'Kontrol ediliyor…'
                          : 'Giriş Yap'}
                    </Button>
                  </form>
                </div>
              )}

              <div className="mt-6 pt-5 border-t border-slate-100 text-[11px] leading-relaxed text-slate-500">
                Hesaplar yalnızca bu tarayıcıda saklanır. Farklı cihazlardan ortak giriş ve bulut
                senkronizasyonu için bir sunucu veya Firebase bağlantısı gerekir.
              </div>
            </div>
          </section>
        </div>
      </main>
    </div>
  )
}
