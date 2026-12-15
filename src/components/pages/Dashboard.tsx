import { useState } from 'react'
import {
  Card, CardContent, CardHeader, CardTitle, CardDescription,
} from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/Table'
import { Button } from '@/components/ui/Button'
import {
  CheckCircle2, Clock, AlertTriangle, Users2, UserCheck, ArrowRight,
} from 'lucide-react'
import { BUSINESS, PRIORITY_LABELS, STATUS_LABELS } from '@/data/demoData'
import { useDemo } from '@/store/DemoStore'

export function DashboardPage() {
  const { workers, tasks, approvals, approve, reject } = useDemo()
  const [notice, setNotice] = useState('')

  const activeWorkers = workers.filter((w) => w.status === 'active').length
  const idleWorkers = workers.filter((w) => w.status === 'idle').length
  const doneTasks = tasks.filter((t) => t.status === 'done').length
  const openTasks = tasks.filter((t) => t.status === 'open').length
  const pendingTasks = tasks.filter((t) => t.status === 'pending').length
  const pending = approvals.filter((a) => a.status === 'open')
  const needsApproval = tasks.filter((t) => t.needsApproval && t.status !== 'done').length

  const handle = (id: string, kind: 'approve' | 'reject') => {
    const item = approvals.find((a) => a.id === id)
    if (kind === 'approve') approve(id)
    else reject(id)
    setNotice(
      `${item?.title ?? id} — ${kind === 'approve' ? 'onaylandı' : 'reddedildi'} (demo). Gerçek işlem yapılmadı.`
    )
  }

  const statusRows = [
    { label: STATUS_LABELS.done, count: doneTasks, tone: 'bg-green-500' },
    { label: STATUS_LABELS.open, count: openTasks, tone: 'bg-amber-500' },
    { label: STATUS_LABELS.pending, count: pendingTasks, tone: 'bg-slate-400' },
  ]

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Genel Bakış</h1>
          <p className="text-muted-foreground">
            {BUSINESS.name} · {BUSINESS.sector} · {BUSINESS.city} · {BUSINESS.employees} çalışan
          </p>
        </div>
      </div>

      {notice && (
        <div className="rounded-lg border border-primary/30 bg-primary/5 px-4 py-2 text-sm text-foreground" role="status">
          {notice}
        </div>
      )}

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-5">
            <div className="flex items-center gap-2 text-muted-foreground text-xs mb-1">
              <Users2 size={13} /> AI çalışanı
            </div>
            <div className="text-2xl font-bold text-foreground">{workers.length}</div>
            <div className="text-xs text-muted-foreground mt-0.5">
              {activeWorkers} çalışıyor · {idleWorkers} boşta
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-5">
            <div className="flex items-center gap-2 text-muted-foreground text-xs mb-1">
              <Clock size={13} /> Devam eden iş
            </div>
            <div className="text-2xl font-bold text-foreground">{openTasks + pendingTasks}</div>
            <div className="text-xs text-muted-foreground mt-0.5">
              {openTasks} açık · {pendingTasks} beklemede
            </div>
          </CardContent>
        </Card>
        <Card className={pending.length ? 'border-amber-300' : undefined}>
          <CardContent className="pt-5">
            <div className="flex items-center gap-2 text-muted-foreground text-xs mb-1">
              <AlertTriangle size={13} /> Onayınızı bekleyen
            </div>
            <div className={`text-2xl font-bold ${pending.length ? 'text-amber-600' : 'text-foreground'}`}>
              {pending.length}
            </div>
            <div className="text-xs text-muted-foreground mt-0.5">
              {pending.length ? 'karar bekliyor' : 'bekleyen yok'}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-5">
            <div className="flex items-center gap-2 text-muted-foreground text-xs mb-1">
              <CheckCircle2 size={13} /> Tamamlanan
            </div>
            <div className="text-2xl font-bold text-green-600">{doneTasks}</div>
            <div className="text-xs text-muted-foreground mt-0.5">{tasks.length} görevin içinde</div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Bugünün özeti</CardTitle>
          <CardDescription>Yönetici tarafından hazırlanan özet — kurgusal demo verisi</CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground leading-relaxed">
            Bugün <strong className="text-foreground">{doneTasks} görev tamamlandı</strong>,{' '}
            <strong className="text-foreground">{openTasks + pendingTasks} iş sürüyor</strong> ve{' '}
            <strong className="text-foreground">{pending.length} işlem</strong> sizin onayınızı bekliyor.
            Öne çıkan konu: vadesi geçen 3 fatura. Üretim emri #4821 planlandı, terminde gidiyor.
            {needsApproval > 0 && (
              <> Toplam {needsApproval} iş, sonuçlanmadan önce insan onayı gerektiriyor.</>
            )}
          </p>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-base">Öncelikli işler</CardTitle>
            <CardDescription>Önceliğe göre sıralanmış görevler ve sıradaki adımları</CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Görev</TableHead>
                    <TableHead>Sorumlu</TableHead>
                    <TableHead className="text-right">Öncelik</TableHead>
                    <TableHead className="text-right">Durum</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {[...tasks]
                    .sort((a, b) => {
                      const order = { critical: 0, high: 1, medium: 2, low: 3 }
                      return order[a.priority] - order[b.priority]
                    })
                    .slice(0, 6)
                    .map((t) => (
                      <TableRow key={t.id}>
                        <TableCell className="font-medium min-w-[200px]">
                          {t.title}
                          {t.needsApproval && t.status !== 'done' && (
                            <Badge variant="warning" className="ml-2 align-middle">
                              <UserCheck size={10} className="mr-1" /> Onay
                            </Badge>
                          )}
                        </TableCell>
                        <TableCell className="whitespace-nowrap text-muted-foreground text-xs">
                          {t.ownerName}
                        </TableCell>
                        <TableCell className="text-right">
                          <Badge variant={t.priority === 'critical' ? 'destructive' : t.priority === 'high' ? 'warning' : 'secondary'}>
                            {PRIORITY_LABELS[t.priority]}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          <Badge variant={t.status === 'done' ? 'success' : 'warning'}>
                            {STATUS_LABELS[t.status]}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    ))}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Onayınızı bekleyen</CardTitle>
              <CardDescription>Karar verene kadar işlem durur</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {pending.length === 0 && (
                  <p className="text-sm text-muted-foreground py-6 text-center">
                    Bekleyen onay yok.
                    <span className="block mt-1 text-xs">
                      Karar verdiğiniz işlemler Onay Merkezi’nin geçmişinde.
                    </span>
                  </p>
                )}
                {pending.map((a) => (
                  <div key={a.id} className="p-3 rounded-lg border border-border bg-card space-y-2">
                    <p className="font-medium text-foreground text-sm leading-snug">{a.title}</p>
                    <p className="text-xs text-muted-foreground">
                      {a.requestedBy}
                      {a.amount ? ` · ${a.amount.toLocaleString('tr-TR')} TL` : ''}
                    </p>
                    <div className="flex gap-2">
                      <Button size="sm" onClick={() => handle(a.id, 'approve')}>Onayla</Button>
                      <Button
                        size="sm"
                        variant="outline"
                        className="text-destructive"
                        onClick={() => handle(a.id, 'reject')}
                      >
                        Reddet
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Operasyon durumu</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2.5">
              {statusRows.map((r) => {
                const pct = tasks.length ? Math.round((r.count / tasks.length) * 100) : 0
                return (
                  <div key={r.label}>
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="text-muted-foreground">{r.label}</span>
                      <span className="font-medium text-foreground">{r.count} (%{pct})</span>
                    </div>
                    <div className="h-1.5 w-full bg-muted rounded-full overflow-hidden">
                      <div
                        className={`h-full w-full ${r.tone} origin-left`}
                        style={{ transform: `scaleX(${pct / 100})` }}
                      />
                    </div>
                  </div>
                )
              })}
              <p className="text-[11px] text-muted-foreground pt-2 border-t border-border">
                {tasks.length} görevin durum dağılımı.
              </p>
            </CardContent>
          </Card>
        </div>
      </div>

      <Card className="bg-muted/40">
        <CardContent className="pt-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="text-sm text-muted-foreground">
              Kim ne yapıyor, yetkisi nerede bitiyor? AI Çalışanlar ekranı bunu tek sayfada gösterir.
            </p>
            <span className="text-xs text-muted-foreground inline-flex items-center gap-1">
              <ArrowRight size={13} /> Menüden “AI Çalışanlar”
            </span>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
