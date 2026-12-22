import { useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { Switch } from '@/components/ui/Switch'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/Table'
import { Shield, Bell, FileText, Plug, Lock, UserPlus, KeyRound, Trash2, Check, AlertCircle } from 'lucide-react'
import { APPROVAL_LIMITS, AUDIT_LOG, INTEGRATIONS } from '@/data/demoData'
import { getUserInitials, useAuth, type UserRole } from '@/store/AuthStore'

const ROLES: UserRole[] = ['Yönetici', 'Operasyon', 'İzleyici']

const PERMISSIONS = [
  { name: 'Satış Sorumlusu — teklif oluşturma', granted: true },
  { name: 'Finans Sorumlusu — ödeme onayı', granted: false },
  { name: 'Üretim Planlama — stok değişikliği', granted: true },
  { name: 'Danışman — güvenlik durdurması', granted: true },
]

export function SettingsPage() {
  const {
    users,
    currentUser,
    createUser,
    updateUserRole,
    resetUserPassword,
    changeOwnPassword,
    removeUser,
  } = useAuth()

  const isAdmin = currentUser?.role === 'Yönetici'

  // Yeni kullanıcı formu
  const [showAddForm, setShowAddForm] = useState(false)
  const [newName, setNewName] = useState('')
  const [newUsername, setNewUsername] = useState('')
  const [newRole, setNewRole] = useState<UserRole>('Operasyon')
  const [newPassword, setNewPassword] = useState('')
  const [userFeedback, setUserFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null)
  const [resetTargetId, setResetTargetId] = useState<string | null>(null)
  const [resetPasswordValue, setResetPasswordValue] = useState('')
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null)

  // Kendi şifremi değiştirme formu
  const [currentPwd, setCurrentPwd] = useState('')
  const [nextPwd, setNextPwd] = useState('')
  const [nextPwdConfirm, setNextPwdConfirm] = useState('')
  const [pwdFeedback, setPwdFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null)

  const handleAddUser = async (e: React.FormEvent) => {
    e.preventDefault()
    setUserFeedback(null)
    const res = await createUser({
      name: newName,
      username: newUsername,
      role: newRole,
      password: newPassword,
    })
    if (!res.ok) {
      setUserFeedback({ type: 'err', text: res.error ?? 'Kullanıcı eklenemedi.' })
      return
    }
    setNewName('')
    setNewUsername('')
    setNewPassword('')
    setNewRole('Operasyon')
    setShowAddForm(false)
    setUserFeedback({ type: 'ok', text: 'Yeni kullanıcı hesabı oluşturuldu.' })
  }

  const handleResetPassword = async (id: string) => {
    setUserFeedback(null)
    const res = await resetUserPassword(id, resetPasswordValue)
    if (!res.ok) {
      setUserFeedback({ type: 'err', text: res.error ?? 'Şifre sıfırlanamadı.' })
      return
    }
    setResetTargetId(null)
    setResetPasswordValue('')
    setUserFeedback({ type: 'ok', text: 'Kullanıcı şifresi güncellendi.' })
  }

  const handleRoleChange = (id: string, role: UserRole) => {
    setUserFeedback(null)
    const res = updateUserRole(id, role)
    if (!res.ok) {
      setUserFeedback({ type: 'err', text: res.error ?? 'Rol güncellenemedi.' })
      return
    }
    setUserFeedback({ type: 'ok', text: 'Kullanıcı rolü güncellendi.' })
  }

  const handleRemoveUser = (id: string) => {
    setUserFeedback(null)
    const res = removeUser(id)
    setConfirmDeleteId(null)
    if (!res.ok) {
      setUserFeedback({ type: 'err', text: res.error ?? 'Kullanıcı silinemedi.' })
      return
    }
    setUserFeedback({ type: 'ok', text: 'Kullanıcı hesabı silindi.' })
  }

  const handleChangeOwnPassword = async (e: React.FormEvent) => {
    e.preventDefault()
    setPwdFeedback(null)
    if (nextPwd !== nextPwdConfirm) {
      setPwdFeedback({ type: 'err', text: 'Yeni şifreler birbiriyle eşleşmiyor.' })
      return
    }
    const res = await changeOwnPassword(currentPwd, nextPwd)
    if (!res.ok) {
      setPwdFeedback({ type: 'err', text: res.error ?? 'Şifre güncellenemedi.' })
      return
    }
    setCurrentPwd('')
    setNextPwd('')
    setNextPwdConfirm('')
    setPwdFeedback({ type: 'ok', text: 'Şifreniz başarıyla değiştirildi.' })
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Sistem ve Yetki Ayarları</h1>
        <p className="text-muted-foreground">
          Kullanıcılar, şifre yönetimi, yetkiler, onay sınırları ve işlem kayıtları
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <CardTitle>Kullanıcılar ve şifreli erişim</CardTitle>
              <CardDescription>
                Bu tarayıcıda tanımlı hesaplar ({users.length} kullanıcı) — bulut senkronizasyonu kapalı
              </CardDescription>
            </div>
            {isAdmin && (
              <Button
                type="button"
                size="sm"
                onClick={() => {
                  setShowAddForm((v) => !v)
                  setUserFeedback(null)
                }}
                className="gap-1.5 self-start sm:self-auto"
              >
                <UserPlus size={14} />
                {showAddForm ? 'Formu Kapat' : 'Yeni Kullanıcı Ekle'}
              </Button>
            )}
          </CardHeader>
          <CardContent className="space-y-4">
            {userFeedback && (
              <div
                className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-xs ${
                  userFeedback.type === 'ok'
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                    : 'border-red-200 bg-red-50 text-red-700'
                }`}
              >
                {userFeedback.type === 'ok' ? <Check size={14} /> : <AlertCircle size={14} />}
                <span>{userFeedback.text}</span>
              </div>
            )}

            {isAdmin && showAddForm && (
              <form
                onSubmit={handleAddUser}
                className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 p-4 rounded-xl border border-slate-200 bg-slate-50/70"
              >
                <Input
                  type="text"
                  placeholder="Ad Soyad"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  required
                />
                <Input
                  type="text"
                  placeholder="Kullanıcı adı / e-posta"
                  value={newUsername}
                  onChange={(e) => setNewUsername(e.target.value)}
                  required
                />
                <select
                  value={newRole}
                  onChange={(e) => setNewRole(e.target.value as UserRole)}
                  aria-label="Kullanıcı rolü"
                  className="h-10 rounded-md border border-input bg-background px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {ROLES.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
                <Input
                  type="password"
                  placeholder="Başlangıç şifresi (6+)"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  autoComplete="new-password"
                  required
                />
                <Button type="submit" className="h-10">
                  Hesabı Oluştur
                </Button>
              </form>
            )}

            <div className="space-y-2.5">
              {users.map((u) => {
                const isSelf = currentUser?.id === u.id
                const isResetting = resetTargetId === u.id
                const isDeleting = confirmDeleteId === u.id
                return (
                  <div
                    key={u.id}
                    className="p-3 rounded-xl border border-border bg-card space-y-3"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="h-9 w-9 rounded-full bg-primary/10 text-primary flex items-center justify-center text-xs font-bold shrink-0">
                          {getUserInitials(u.name)}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-semibold text-foreground truncate">
                              {u.name}
                            </span>
                            {isSelf && <Badge variant="default">Siz</Badge>}
                          </div>
                          <div className="text-xs text-muted-foreground truncate">
                            {u.username}
                            {u.lastLoginAt
                              ? ` · Son giriş: ${u.lastLoginAt.slice(0, 16).replace('T', ' ')}`
                              : ' · Henüz giriş yapmadı'}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 flex-wrap">
                        {isAdmin ? (
                          <select
                            value={u.role}
                            onChange={(e) => handleRoleChange(u.id, e.target.value as UserRole)}
                            aria-label={`${u.name} rolü`}
                            className="h-8 rounded-md border border-input bg-background px-2.5 text-xs font-medium text-foreground"
                          >
                            {ROLES.map((r) => (
                              <option key={r} value={r}>
                                {r}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <Badge variant="secondary">{u.role}</Badge>
                        )}

                        {isAdmin && (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            className="h-8 px-2.5 gap-1.5 text-xs"
                            onClick={() => {
                              setResetTargetId(isResetting ? null : u.id)
                              setResetPasswordValue('')
                              setConfirmDeleteId(null)
                            }}
                          >
                            <KeyRound size={13} />
                            Şifre Sıfırla
                          </Button>
                        )}

                        {isAdmin && !isSelf && (
                          isDeleting ? (
                            <div className="flex items-center gap-1.5">
                              <Button
                                type="button"
                                variant="destructive"
                                size="sm"
                                className="h-8 px-2.5 text-xs"
                                onClick={() => handleRemoveUser(u.id)}
                              >
                                Silmeyi Onayla
                              </Button>
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                className="h-8 px-2 text-xs"
                                onClick={() => setConfirmDeleteId(null)}
                              >
                                Vazgeç
                              </Button>
                            </div>
                          ) : (
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              aria-label={`${u.name} hesabını sil`}
                              className="h-8 w-8 p-0 text-destructive hover:bg-destructive/10"
                              onClick={() => {
                                setConfirmDeleteId(u.id)
                                setResetTargetId(null)
                              }}
                            >
                              <Trash2 size={14} />
                            </Button>
                          )
                        )}
                      </div>
                    </div>

                    {isAdmin && isResetting && (
                      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 pt-2 border-t border-border">
                        <Input
                          type="password"
                          placeholder={`${u.name} için yeni şifre (en az 6 karakter)`}
                          value={resetPasswordValue}
                          onChange={(e) => setResetPasswordValue(e.target.value)}
                          autoComplete="new-password"
                          className="h-9 text-xs"
                        />
                        <div className="flex items-center gap-2">
                          <Button
                            type="button"
                            size="sm"
                            className="h-9 px-3 text-xs"
                            onClick={() => handleResetPassword(u.id)}
                          >
                            Kaydet
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="h-9 px-2.5 text-xs"
                            onClick={() => setResetTargetId(null)}
                          >
                            İptal
                          </Button>
                        </div>
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Şifremi değiştir</CardTitle>
            <CardDescription>
              Aktif hesabınız ({currentUser?.username}) için giriş şifresini güncelleyin
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleChangeOwnPassword} className="space-y-3">
              {pwdFeedback && (
                <div
                  className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-xs ${
                    pwdFeedback.type === 'ok'
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                      : 'border-red-200 bg-red-50 text-red-700'
                  }`}
                >
                  {pwdFeedback.type === 'ok' ? <Check size={14} /> : <AlertCircle size={14} />}
                  <span>{pwdFeedback.text}</span>
                </div>
              )}
              <Input
                type="password"
                placeholder="Mevcut şifreniz"
                value={currentPwd}
                onChange={(e) => setCurrentPwd(e.target.value)}
                autoComplete="current-password"
                required
              />
              <Input
                type="password"
                placeholder="Yeni şifre (en az 6 karakter)"
                value={nextPwd}
                onChange={(e) => setNextPwd(e.target.value)}
                autoComplete="new-password"
                required
              />
              <Input
                type="password"
                placeholder="Yeni şifre tekrar"
                value={nextPwdConfirm}
                onChange={(e) => setNextPwdConfirm(e.target.value)}
                autoComplete="new-password"
                required
              />
              <Button type="submit" className="w-full">
                Şifreyi Güncelle
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>AI çalışan yetkileri</CardTitle>
            <CardDescription>Hiçbir ajan kendi yetkisini genişletemez</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {PERMISSIONS.map((p) => (
                <div key={p.name} className="flex items-center justify-between p-3 rounded-lg border border-border bg-card">
                  <div className="flex items-center gap-3">
                    <Shield size={14} className="shrink-0" />
                    <span className="text-sm text-foreground">{p.name}</span>
                  </div>
                  <Badge variant={p.granted ? 'success' : 'destructive'}>
                    {p.granted ? 'İzinli' : 'Yasak'}
                  </Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>İnsan onay sınırları</CardTitle>
            <CardDescription>Hangi işlem, hangi eşikte onay gerektirir</CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>İşlem</TableHead>
                  <TableHead className="text-right">Eşik</TableHead>
                  <TableHead className="text-right">Onaylayan</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {APPROVAL_LIMITS.map((l) => (
                  <TableRow key={l.id}>
                    <TableCell className="font-medium">{l.label}</TableCell>
                    <TableCell className="text-right text-muted-foreground">{l.threshold}</TableCell>
                    <TableCell className="text-right">{l.approver}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Bildirim tercihleri</CardTitle>
            <CardDescription>
              Demo — değişiklikler kaydedilmez, gerçek bildirim gönderilmez
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {[
              { icon: Bell, title: 'İnsan onay istekleri', note: 'Arayüz ve Telegram' },
              { icon: FileText, title: 'Günlük özet', note: 'Her sabah 08:00' },
              { icon: Shield, title: 'Kritik uyarılar', note: 'Anında bildirim' },
            ].map((row) => {
              const Icon = row.icon
              return (
                <div key={row.title} className="flex items-center justify-between p-3 rounded-lg border border-border bg-card">
                  <div className="flex items-center gap-3">
                    <Icon size={14} className="shrink-0" />
                    <div>
                      <div className="text-sm font-medium">{row.title}</div>
                      <div className="text-xs text-muted-foreground">{row.note}</div>
                    </div>
                  </div>
                  <Switch checked onCheckedChange={() => {}} label={row.title} />
                </div>
              )
            })}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Entegrasyonlar</CardTitle>
            <CardDescription>
              Demo modunda hiçbir sistem bağlı değildir; gerçek bağlantı kurulmaz
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {INTEGRATIONS.map((i) => (
                <div key={i.id} className="flex items-center justify-between p-3 rounded-lg border border-border bg-card">
                  <div className="flex items-center gap-3">
                    <Plug size={14} className="shrink-0" />
                    <div>
                      <div className="text-sm font-medium">{i.name}</div>
                      <div className="text-xs text-muted-foreground">{i.kind} · {i.note}</div>
                    </div>
                  </div>
                  <Badge variant="secondary">Bağlı değil</Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>İşletme verisi ve gizlilik</CardTitle>
            <CardDescription>Her işletme kendi izole ortamında çalışır</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {[
              { title: 'Müşteri verisi izolasyonu', note: 'İşletmeler arası veri paylaşımı yok' },
              { title: 'Şirket hafızası erişimi', note: 'Rol ve yetkiye göre sınırlı' },
              { title: 'Denetim kaydı saklama', note: '7 gün (demo değeri)' },
            ].map((row) => (
              <div key={row.title} className="flex items-start gap-3 p-3 rounded-lg border border-border bg-card">
                <Lock size={14} className="mt-0.5 shrink-0" />
                <div>
                  <div className="text-sm font-medium">{row.title}</div>
                  <div className="text-xs text-muted-foreground">{row.note}</div>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>İşlem kayıtları</CardTitle>
          <CardDescription>Denetim izi — her kritik işlem kaydedilir</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Zaman</TableHead>
                <TableHead>Aktör</TableHead>
                <TableHead>İşlem</TableHead>
                <TableHead>Hedef</TableHead>
                <TableHead className="text-right">Sonuç</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {AUDIT_LOG.map((e) => (
                <TableRow key={e.id}>
                  <TableCell className="text-muted-foreground text-xs">
                    {e.at.slice(0, 16).replace('T', ' ')}
                  </TableCell>
                  <TableCell className="font-medium">{e.actor}</TableCell>
                  <TableCell className="font-mono text-xs">{e.action}</TableCell>
                  <TableCell className="text-muted-foreground">{e.target}</TableCell>
                  <TableCell className="text-right">{e.result}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}
