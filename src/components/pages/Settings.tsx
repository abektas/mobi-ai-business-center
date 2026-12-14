import { Button } from '@/components/ui/Button'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { Switch } from '@/components/ui/Switch'
import { Input } from '@/components/ui/Input'
import { Settings, Users, Shield, Bell, FileText } from 'lucide-react'

export function SettingsPage() {
  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Sistem ve Yetki Ayarları</h1>
          <p className="text-muted-foreground">
            Kullanıcılar, rolleri ve AI çalışan yetkileri
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Kullanıcılar ve roller</CardTitle>
            <CardDescription>İşletme yetkilisi ve erişim rolleri</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {[
                { name: 'Ayşe Demir', role: 'İşletme Yetkilisi', status: 'active' },
                { name: 'Mehmet Kaya', role: 'Müşteri Temsilcisi', status: 'active' },
              ].map((u) => (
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
            <CardDescription>Danışman dışında hiçbir ajana yetki genişletilemez</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {[
                { name: 'Satış: teklif oluşturma', granted: true },
                { name: 'Finans: ödeme onayı', granted: false },
                { name: 'Üretim: stok değişikliği', granted: true },
              ].map((p) => (
                <div key={p.name} className="flex items-center justify-between p-3 rounded-lg border border-border bg-card">
                  <div className="flex items-center gap-3">
                    <Shield size={14} className="mr-2" />
                    <span className="text-sm text-foreground">{p.name}</span>
                  </div>
                  <Badge variant={p.granted ? 'success' : 'destructive'}>
                    {p.granted ? 'İzin verildi' : 'Reddedildi'}
                  </Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Bildirimler</CardTitle>
            <CardDescription>İnsan onay istekleri ve uyarılar</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between p-3 rounded-lg border border-border bg-card">
              <div className="flex items-center gap-3">
                <Bell size={14} className="mr-2" />
                <div>
                  <div className="text-sm font-medium">İnsan onay istemeleri</div>
                  <div className="text-xs text-muted-foreground">Telegram ve arayüz üzerinden</div>
                </div>
              </div>
              <Switch checked onCheckedChange={() => {}} />
            </div>
            <div className="flex items-center justify-between p-3 rounded-lg border border-border bg-card">
              <div className="flex items-center gap-3">
                <FileText size={14} className="mr-2" />
                <div>
                  <div className="text-sm font-medium">Audit kayıtları</div>
                  <div className="text-xs text-muted-foreground">7 gün saklama</div>
                </div>
              </div>
              <Switch checked onCheckedChange={() => {}} />
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

