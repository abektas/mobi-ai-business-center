import { useState } from 'react'
import {
  Card, CardContent, CardHeader, CardTitle, CardDescription,
} from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { Stat } from '@/components/ui/Stat'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/Table'
import { Button } from '@/components/ui/Button'
import {
  CheckCircle2, Clock, AlertTriangle, Users2, RefreshCw,
} from 'lucide-react'
import { BUSINESS } from '@/data/demoData'
import { useDemo } from '@/store/DemoStore'

export function DashboardPage() {
  const { workers, tasks, approvals, approve, reject, reset } = useDemo()
  const [notice, setNotice] = useState('')

  const activeWorkers = workers.filter((w) => w.status === 'active').length
  const openTasks = tasks.filter((t) => t.status === 'open').length
  const pending = approvals.filter((a) => a.status === 'open')

  const handle = (id: string, kind: 'approve' | 'reject') => {
    const item = approvals.find((a) => a.id === id)
    if (kind === 'approve') approve(id)
    else reject(id)
    setNotice(
      `${item?.title ?? id} — ${kind === 'approve' ? 'onaylandı' : 'reddedildi'} (demo). Gerçek işlem yapılmadı.`
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">{BUSINESS.name}</h1>
          <p className="text-muted-foreground">
            {BUSINESS.sector} &middot; {BUSINESS.city} &middot; {BUSINESS.employees} çalışan
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => { reset(); setNotice('Demo verisi sıfırlandı.') }}
          >
            <RefreshCw size={14} className="mr-1" /> Demoyu sıfırla
          </Button>
        </div>
      </div>

      {notice && (
        <div className="rounded-lg border border-primary/30 bg-primary/5 px-4 py-2 text-sm text-foreground" role="status">
          {notice}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Stat value={workers.length} label="AI çalışanı" trend="tanımlı" icon={<Users2 className="h-4 w-4" />} />
        <Stat value={activeWorkers} label="Aktif" trend="çalışıyor" icon={<CheckCircle2 className="h-4 w-4 text-green-600" />} />
        <Stat value={openTasks} label="Açık görev" trend={`${tasks.filter((t) => t.priority === 'critical' || t.priority === 'high').length} yüksek`} icon={<Clock className="h-4 w-4 text-muted-foreground" />} />
        <Stat value={pending.length} label="Bekleyen onay" trend={pending.length ? 'karar bekliyor' : 'temiz'} icon={<AlertTriangle className="h-4 w-4 text-amber-600" />} />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Günlük işletme özeti</CardTitle>
          <CardDescription>Yönetici AI tarafından hazırlanmış örnek özet</CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground leading-relaxed">
            Bugün <strong className="text-foreground">{tasks.filter((t) => t.status === 'done').length} görev</strong> tamamlandı,
            {' '}<strong className="text-foreground">{openTasks} görev</strong> açık,
            {' '}<strong className="text-foreground">{pending.length} işlem</strong> insan onayı bekliyor.
            En kritik konu: geciken tahsilatlar. Üretim emri #4821 planlandı ve montaja indirildi.
          </p>
          <p className="mt-3 text-xs text-muted-foreground">
            Bu metin kurgusal demo verisinden üretilmiştir; gerçek işletme performansı değildir.
          </p>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="col-span-1 lg:col-span-2">
          <CardHeader>
            <CardTitle>Günün öncelikli işleri</CardTitle>
            <CardDescription>Önceliğe göre sıralanmış görevler</CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Görev</TableHead>
                  <TableHead className="text-right">Sorumlu</TableHead>
                  <TableHead className="text-right">Öncelik</TableHead>
                  <TableHead className="text-right">Durum</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {tasks.slice(0, 6).map((t) => (
                  <TableRow key={t.id}>
                    <TableCell className="font-medium">{t.title}</TableCell>
                    <TableCell className="text-right">{t.ownerName}</TableCell>
                    <TableCell className="text-right">
                      <Badge variant={t.priority === 'critical' ? 'destructive' : t.priority === 'high' ? 'warning' : 'secondary'}>
                        {t.priority}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <Badge variant={t.status === 'done' ? 'success' : 'warning'}>
                        {t.status === 'done' ? 'Tamamlandı' : t.status === 'open' ? 'Açık' : 'Beklemede'}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Bekleyen onaylar</CardTitle>
            <CardDescription>Yetkili karar verene kadar işlem yapılmaz</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {pending.length === 0 && (
                <p className="text-sm text-muted-foreground py-6 text-center">
                  Bekleyen onay yok.
                  <span className="block mt-1 text-xs">
                    Kararlar kaydedildi. Sıfırlamak için yukarıdaki butonu kullan.
                  </span>
                </p>
              )}
              {pending.map((a) => (
                <div key={a.id} className="p-3 rounded-lg border border-border bg-card space-y-2">
                  <p className="font-medium text-foreground text-sm">{a.title}</p>
                  <p className="text-xs text-muted-foreground">
                    {a.requestedBy} &middot; {a.scope}
                    {a.amount ? ` · ${a.amount.toLocaleString('tr-TR')} TL` : ''}
                  </p>
                  <div className="flex gap-2">
                    <Button size="sm" onClick={() => handle(a.id, 'approve')}>Onayla</Button>
                    <Button size="sm" variant="outline" className="text-destructive" onClick={() => handle(a.id, 'reject')}>
                      Reddet
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
