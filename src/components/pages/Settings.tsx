import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { Switch } from '@/components/ui/Switch'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/Table'
import { Shield, Bell, FileText, Plug, Lock } from 'lucide-react'
import { APPROVAL_LIMITS, AUDIT_LOG, INTEGRATIONS } from '@/data/demoData'

const USERS = [
  { name: 'Ayşe Demir', role: 'İşletme Yetkilisi', status: 'Aktif' },
  { name: 'Mehmet Kaya', role: 'Müşteri Temsilcisi', status: 'Aktif' },
]

const PERMISSIONS = [
  { name: 'Satış Sorumlusu — teklif oluşturma', granted: true },
  { name: 'Finans Sorumlusu — ödeme onayı', granted: false },
  { name: 'Üretim Planlama — stok değişikliği', granted: true },
  { name: 'Danışman — güvenlik durdurması', granted: true },
]

export function SettingsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Sistem ve Yetki Ayarları</h1>
        <p className="text-muted-foreground">
          Kullanıcılar, yetkiler, onay sınırları, entegrasyonlar ve işlem kayıtları
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Kullanıcılar ve işletme rolleri</CardTitle>
            <CardDescription>
              Panele erişebilen insan kullanıcılar — kurgusal örnek liste (gerçek kimlik
              doğrulama yoktur)
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {USERS.map((u) => (
                <div key={u.name} className="flex items-center justify-between p-3 rounded-lg border border-border bg-card">
                  <div className="flex items-center gap-3">
                    <div className="h-8 w-8 rounded-full bg-muted flex items-center justify-center font-bold text-muted-foreground">
                      {u.name.charAt(0)}
                    </div>
                    <div>
                      <div className="text-sm font-medium">{u.name}</div>
                      <div className="text-xs text-muted-foreground">{u.role}</div>
                    </div>
                  </div>
                  <Badge variant="success">{u.status}</Badge>
                </div>
              ))}
            </div>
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
          <CardDescription>
            Denetim izi — kurgusal örnek kayıtlar. Gerçek kayıt tutma yoktur.
          </CardDescription>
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
