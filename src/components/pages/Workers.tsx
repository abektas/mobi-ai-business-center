import { Card, CardContent, CardHeader, CardTitle, CardFooter, CardDescription } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/Table'
import { ArrowLeft } from 'lucide-react'
import { PRIORITY_LABELS, STATUS_LABELS } from '@/data/demoData'
import { useDemo } from '@/store/DemoStore'

const STATUS_LABEL: Record<string, string> = {
  active: 'Aktif',
  idle: 'Boşta',
  stopped: 'Durduruldu',
}

export function WorkersPage({ onOpenWorker }: { onOpenWorker: (id: string) => void }) {
  const { workers } = useDemo()

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">AI Çalışanlar</h1>
        <p className="text-muted-foreground">
          Bu işletmeye özel kurulmuş dijital çalışan ekibi ve yetki sınırları
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {workers.map((w) => (
          <Card key={w.id} className="flex flex-col">
            <CardHeader className="pb-3">
              <div className="flex items-start gap-3 mb-2">
                <div className="h-10 w-10 shrink-0 rounded-full bg-muted flex items-center justify-center font-bold text-muted-foreground">
                  {w.avatar}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="font-bold text-foreground truncate">{w.name}</div>
                  <div className="text-xs text-muted-foreground">{w.role}</div>
                </div>
                <Badge variant={w.status === 'active' ? 'success' : 'warning'}>
                  {STATUS_LABEL[w.status]}
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-3 flex-1">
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
                <p className="text-xs text-muted-foreground break-words">
                  Veri erişimi: {w.dataAccess.join(', ')}
                </p>
              </div>
            </CardContent>
            <CardFooter>
              <Button variant="outline" size="sm" className="w-full" onClick={() => onOpenWorker(w.id)}>
                Profili görüntüle
              </Button>
            </CardFooter>
          </Card>
        ))}
      </div>
    </div>
  )
}

export function WorkerProfilePage({
  workerId,
  onBack,
}: {
  workerId: string
  onBack: () => void
}) {
  const { workers, tasks } = useDemo()
  const w = workers.find((x) => x.id === workerId)

  if (!w) {
    return (
      <div className="space-y-4">
        <Button variant="outline" size="sm" onClick={onBack}>
          <ArrowLeft size={14} className="mr-1" /> Geri
        </Button>
        <p className="text-muted-foreground">Çalışan bulunamadı.</p>
      </div>
    )
  }

  const ownTasks = tasks.filter((t) => t.ownerId === w.id)
  const ownDone = ownTasks.filter((t) => t.status === 'done').length
  const isManager = w.role === 'Ana koordinatör'
  const isAdvisor = w.role === 'Bağımsız güvenlik ve kural denetçisi'

  return (
    <div className="space-y-6">
      <Button variant="outline" size="sm" onClick={onBack}>
        <ArrowLeft size={14} className="mr-1" /> AI Çalışanlar
      </Button>

      <div className="flex flex-col md:flex-row md:items-center gap-5">
        <div className="h-14 w-14 shrink-0 rounded-full bg-muted flex items-center justify-center font-bold text-muted-foreground text-2xl">
          {w.avatar}
        </div>
        <div>
          <h1 className="text-2xl font-bold">{w.name}</h1>
          <p className="text-muted-foreground">{w.role}</p>
          <div className="flex items-center gap-2 mt-2">
            <Badge variant={w.status === 'active' ? 'success' : 'warning'}>
              {STATUS_LABEL[w.status]}
            </Badge>
            {isManager && <Badge variant="secondary">Ana koordinatör</Badge>}
            {isAdvisor && <Badge variant="secondary">Bağımsız denetçi</Badge>}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Görev tanımı ve sorumluluklar</CardTitle>
            <CardDescription>Şirket analizine göre belirlenmiş rol</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 text-sm text-muted-foreground">
            <p>
              <span className="font-medium text-foreground">{w.name}</span>, bu işletmede
              &ldquo;{w.role}&rdquo; rolünde tanımlıdır. Bu çalışana atanmış {ownTasks.length} görev var
              ({ownDone} tamamlandı).
            </p>
            {isManager && (
              <p className="rounded-md border border-border bg-muted/50 p-3">
                Yönetici görevleri dağıtır; kendisi yalnızca koordinasyon görevlerini yürütür.
                Bu yüzden doğrudan atanmış görev sayısı düşüktür.
              </p>
            )}
            <div>
              <h4 className="font-medium text-foreground mb-2">Yetkiler ve araçlar</h4>
              <ul className="space-y-1 list-disc pl-5">
                {w.tools.map((t) => (
                  <li key={t}>{t}</li>
                ))}
              </ul>
            </div>
            <div>
              <h4 className="font-medium text-foreground mb-2">Erişebildiği işletme verileri</h4>
              <ul className="space-y-1 list-disc pl-5">
                {w.dataAccess.map((d) => (
                  <li key={d}>{d}</li>
                ))}
              </ul>
            </div>
            {isAdvisor && (
              <p className="rounded-md border border-amber-200 bg-amber-50 p-3 text-amber-800">
                Danışman, Yönetici&apos;den bağımsız çalışır. Güvenlik durdurmasını Yönetici
                tek başına kaldıramaz; yalnızca önceden yetkilendirilmiş insan kaldırabilir.
              </p>
            )}
            {isManager && (
              <p className="rounded-md border border-border bg-muted/50 p-3">
                Yönetici koordinatördür; sınırsız yetki anlamına gelmez. Kendi yetkisini
                genişletemez, başka ajana kendinde olmayan yetki veremez.
              </p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Performans göstergeleri</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <div className="flex justify-between text-sm mb-1">
                <span>Tamamlanan</span>
                <span>{ownDone} / {ownTasks.length}</span>
              </div>
              <div className="h-2 w-full bg-muted rounded-full overflow-hidden">
                <div
                  className="h-full bg-primary"
                  style={{
                    width: `${ownTasks.length ? Math.round((ownDone / ownTasks.length) * 100) : 0}%`,
                  }}
                />
              </div>
            </div>
            <div className="text-xs text-muted-foreground">
              Görev geçmişi aşağıda listelenir. Bu değerler kurgusal demo verisidir.
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Görev geçmişi</CardTitle>
          <CardDescription>Bu çalışana atanmış görevler</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Görev</TableHead>
                <TableHead className="text-right">Öncelik</TableHead>
                <TableHead className="text-right">Durum</TableHead>
                <TableHead className="text-right">Sonuç</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {ownTasks.length === 0 && (
                <TableRow>
                  <TableCell colSpan={4} className="text-center text-muted-foreground py-6">
                    Bu çalışana atanmış görev yok.
                  </TableCell>
                </TableRow>
              )}
              {ownTasks.map((t) => (
                <TableRow key={t.id}>
                  <TableCell className="font-medium">{t.title}</TableCell>
                  <TableCell className="text-right">
                    <Badge variant={t.priority === 'critical' ? 'destructive' : 'secondary'}>
                      {PRIORITY_LABELS[t.priority]}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <Badge variant={t.status === 'done' ? 'success' : 'warning'}>
                      {STATUS_LABELS[t.status]}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right text-xs text-muted-foreground">
                    {t.result ?? '—'}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}
