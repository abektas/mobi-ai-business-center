import { Card, CardContent, CardHeader, CardTitle, CardFooter } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/Table'
import { WORKERS } from '@/data/demoData'

const ROLE_LABELS: Record<string, string> = {
  'Ana koordinatör': 'Yönetim',
  'Bağımsız güvenlik ve kural denetçisi': 'Güvenlik',
  'Teklif ve satış takibi': 'Satış',
  'Müşteri deneyimi ve support': 'Müşteri',
  'Üretim akışı ve stok': 'Üretim',
  'Tahsilat ve geciken alacak': 'Finans',
  'Tedarikçi ve sipariş': 'Satın Alma',
  'Kampanya ve lead': 'Pazarlama',
  'Yönetim raporları ve KPI': 'Raporlama',
}

export function WorkersPage() {
  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">AI Çalışanlar</h1>
          <p className="text-muted-foreground">
            Kuruluşunuzdaki dijital çalışan ekibi ve yetkileri
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm">Çalışan ekle</Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {WORKERS.map((w) => (
          <Card key={w.id}>
            <CardHeader className="pb-3">
              <div className="flex items-center gap-3 mb-2">
                <div className="h-10 w-10 rounded-full bg-muted flex items-center justify-center font-bold text-muted-foreground">
                  {w.avatar}
                </div>
                <div>
                  <div className="font-bold text-foreground">{w.name}</div>
                  <div className="text-xs text-muted-foreground">{w.role}</div>
                </div>
                <Badge variant={w.status === 'active' ? 'success' : 'warning'}>
                  {w.status === 'active' ? 'Aktif' : w.status === 'idle' ? 'Boşta' : 'Durduruldu'}
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="flex flex-col">
                  <span className="text-muted-foreground">Görev</span>
                  <span className="font-medium">{w.tasks}</span>
                </div>
                <div className="flex flex-col">
                  <span className="text-muted-foreground">Tamamlandı</span>
                  <span className="font-medium text-green-600">{w.completed}</span>
                </div>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {w.tools.slice(0, 3).map((t) => (
                  <span key={t} className="px-2 py-1 rounded border border-border text-xs text-muted-foreground">
                    {t}
                  </span>
                ))}
              </div>
              <div className="mt-3 pt-3 border-t border-border">
                <p className="text-xs text-muted-foreground">Erişim: {w.dataAccess.join(', ')}</p>
              </div>
            </CardContent>
            <CardFooter>
              <Button variant="outline" size="sm" className="w-full">
                Profili görüntüle
              </Button>
            </CardFooter>
          </Card>
        ))}
      </div>
    </div>
  )
}

export function WorkerProfilePage({ workerId }: { workerId: string }) {
  const w = WORKERS.find((x) => x.id === workerId)
  if (!w) return <div className="p-6">Çalışan bulunamadı.</div>

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center gap-6">
        <div className="h-14 w-14 rounded-full bg-muted flex items-center justify-center font-bold text-muted-foreground text-2xl">
          {w.avatar}
        </div>
        <div>
          <h1 className="text-2xl font-bold">{w.name}</h1>
          <p className="text-muted-foreground">{w.role}</p>
          <div className="flex items-center gap-2 mt-2">
            <Badge variant={w.status === 'active' ? 'success' : 'warning'}>
              {w.status === 'active' ? 'Aktif' : w.status === 'idle' ? 'Boşta' : 'Durduruldu'}
            </Badge>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="md:col-span-2">
          <CardHeader>
            <CardTitle>Görev tanımı ve sorumluluklar</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-muted-foreground">
              {w.name}, {w.role} pozisyonunda {w.tasks} görevle görevlidir. Bu pozisyondaki
              sorumluluklar işletme analizine göre belirlenmiştir.
            </p>
            <ul className="mt-4 space-y-2 text-sm text-muted-foreground list-disc pl-5">
              {w.tools.map((t) => (
                <li key={t}>Araç erişimi: {t}</li>
              ))}
              <li key="access">Veri erişimi: {w.dataAccess.join(', ')}</li>
            </ul>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Performans</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div>
                <div className="flex justify-between text-sm mb-1">
                  <span>Tamamlanan görev</span>
                  <span>{w.completed}</span>
                </div>
                <div className="h-2 w-full bg-muted rounded-full overflow-hidden">
                  <div
                    className="h-full bg-primary"
                    style={{ width: `${Math.round((w.completed / Math.max(w.tasks, 1)) * 100)}%` }}
                  ></div>
                </div>
              </div>
              <div>
                <div className="flex justify-between text-sm mb-1">
                  <span>Toplam görev</span>
                  <span>{w.tasks}</span>
                </div>
                <div className="h-2 w-full bg-muted rounded-full overflow-hidden">
                  <div className="h-full bg-secondary" style={{ width: '100%' }}></div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
