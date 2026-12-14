import {
  Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter,
} from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { Stat } from '@/components/ui/Stat'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/Table'
import { Button } from '@/components/ui/Button'
import {
  TrendingUp, CheckCircle2, Clock, AlertTriangle, Users2,
} from 'lucide-react'
import { WORKERS, TASKS, APPROVALS } from '@/data/demoData'

export function DashboardPage() {
  const activeWorkers = WORKERS.filter((w) => w.status === 'active').length
  const openTasks = TASKS.filter((t) => t.status === 'open').length
  const pendingApprovals = APPROVALS.filter((a) => a.status === 'open').length
  const totalTasks = TASKS.length
  const doneTasks = TASKS.filter((t) => t.status === 'done').length

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Genel Bakış</h1>
          <p className="text-muted-foreground">
            İşletmenizin günlük durum özeti — 14 Aralık 2026
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm">Rapor indir</Button>
          <Button>Yeni görev oluştur</Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Stat value={WORKERS.length} label="AI çalışanı" trend="+2 bu ay" icon={<Users2 className="h-4 w-4" />} />
        <Stat value={activeWorkers} label="Aktif" trend="tümü çalışıyor" icon={<CheckCircle2 className="h-4 w-4 text-green-600" />} />
        <Stat value={openTasks} label="Açık görev" trend="3 yüksek öncelikli" icon={<Clock className="h-4 w-4 text-muted-foreground" />} />
        <Stat value={pendingApprovals} label="Bekleyen onay" trend="2 kritik" icon={<AlertTriangle className="h-4 w-4 text-amber-600" />} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="col-span-1 lg:col-span-2">
          <CardHeader>
            <CardTitle>Son görevler</CardTitle>
            <CardDescription>Görev merkezindeki son 5 kayıt</CardDescription>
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
                {TASKS.slice(0, 5).map((t) => (
                  <TableRow key={t.id}>
                    <TableCell className="font-medium">{t.title}</TableCell>
                    <TableCell className="text-right">{t.ownerName}</TableCell>
                    <TableCell className="text-right">
                      <Badge variant={t.priority === 'critical' ? 'destructive' : 'warning'}>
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
          <CardFooter>
            <Button variant="outline" size="sm" className="w-full">
              Tüm görevleri görüntüle
            </Button>
          </CardFooter>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Bekleyen onaylar</CardTitle>
            <CardDescription>İşletme yetkilisi onayı bekleyen işlemler</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {APPROVALS.filter((a) => a.status === 'open').map((a) => (
                <div key={a.id} className="flex items-center justify-between p-3 rounded-lg border border-border bg-card">
                  <div>
                    <p className="font-medium text-foreground">{a.title}</p>
                    <p className="text-xs text-muted-foreground">
                      {a.requestedBy} &middot; {a.requestedAt.slice(0, 16)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {a.amount && <span className="font-mono text-sm">{a.amount.toLocaleString('tr-TR')} TL</span>}
                    <Button variant="outline" size="sm">Onayla</Button>
                    <Button variant="outline" size="sm" className="text-destructive">Reddet</Button>
                  </div>
                </div>
              ))}
              {APPROVALS.filter((a) => a.status === 'open').length === 0 && (
                <p className="text-sm text-muted-foreground text-center py-4">Bekleyen onay yok.</p>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
