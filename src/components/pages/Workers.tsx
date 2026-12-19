import { Card, CardContent, CardHeader, CardTitle, CardFooter, CardDescription } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/Table'
import { ArrowLeft, ShieldCheck, Workflow, Users2, Lock, UserCheck, Info } from 'lucide-react'
import { ORG_ROLE_LABELS, PRIORITY_LABELS, STATUS_LABELS } from '@/data/demoData'
import { useDemo } from '@/store/DemoStore'

const STATUS_LABEL: Record<string, string> = {
  active: 'Çalışıyor',
  idle: 'Boşta',
  stopped: 'Durduruldu',
}

const ROLE_STYLE: Record<string, { border: string; badge: 'secondary' | 'warning' | 'success'; icon: React.ElementType }> = {
  manager: { border: 'border-primary/30', badge: 'secondary', icon: Workflow },
  advisor: { border: 'border-amber-300', badge: 'warning', icon: ShieldCheck },
  specialist: { border: 'border-border', badge: 'secondary', icon: Users2 },
}

export function WorkersPage({ onOpenWorker }: { onOpenWorker: (id: string) => void }) {
  const { workers } = useDemo()

  const managers = workers.filter((w) => w.orgRole === 'manager')
  const advisors = workers.filter((w) => w.orgRole === 'advisor')
  const specialists = workers.filter((w) => w.orgRole === 'specialist')

  const Section = ({
    title,
    desc,
    list,
  }: {
    title: string
    desc: string
    list: typeof workers
  }) => (
    <section>
      <div className="mb-3">
        <h2 className="text-base font-bold text-foreground">{title}</h2>
        <p className="text-sm text-muted-foreground">{desc}</p>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {list.map((w) => {
          const style = ROLE_STYLE[w.orgRole]
          const Icon = style.icon
          return (
            <Card key={w.id} className={`flex flex-col ${style.border}`}>
              <CardHeader className="pb-2">
                <div className="flex items-start gap-3">
                  <div className="h-9 w-9 shrink-0 rounded-lg bg-muted flex items-center justify-center text-muted-foreground">
                    <Icon size={17} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="font-bold text-foreground leading-tight">{w.name}</div>
                    <div className="text-xs text-muted-foreground mt-0.5">{w.role}</div>
                  </div>
                  <Badge variant={w.status === 'active' ? 'success' : 'warning'} className="shrink-0">
                    {STATUS_LABEL[w.status]}
                  </Badge>
                </div>
              </CardHeader>

              <CardContent className="space-y-3 flex-1 pt-1">
                <p className="text-sm text-foreground/80 leading-relaxed">{w.purpose}</p>

                <div>
                  <div className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground mb-1">
                    Ne yapar
                  </div>
                  <ul className="space-y-1 text-xs text-muted-foreground">
                    {w.does.slice(0, 2).map((d) => (
                      <li key={d} className="flex gap-1.5">
                        <span className="text-primary/60 shrink-0">•</span>
                        <span>{d}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="rounded-md border border-border bg-muted/40 p-2.5">
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold text-foreground mb-1">
                    <Lock size={11} /> Yetki sınırı
                  </div>
                  <p className="text-xs text-muted-foreground leading-relaxed">{w.authorityLimit}</p>
                </div>

                <div className="rounded-md border border-primary/20 bg-primary/5 p-2.5">
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold text-foreground mb-1">
                    <UserCheck size={11} /> İnsana devrettiği nokta
                  </div>
                  <p className="text-xs text-muted-foreground leading-relaxed">{w.handoff}</p>
                </div>
              </CardContent>

              <CardFooter className="pt-2">
                <Button variant="outline" size="sm" className="w-full" onClick={() => onOpenWorker(w.id)}>
                  Detayı gör
                </Button>
              </CardFooter>
            </Card>
          )
        })}
      </div>
    </section>
  )

  return (
    <div className="space-y-7">
      <div>
        <h1 className="text-2xl font-bold text-foreground">AI Çalışanlar</h1>
        <p className="text-muted-foreground">
          Bu işletmeye özel kurulmuş dijital çalışan ekibi. Her rolün görevi, yetki sınırı ve
          insana devrettiği nokta tanımlıdır.
        </p>
      </div>

      <div className="rounded-lg border border-amber-200 bg-amber-50/70 px-4 py-3 flex items-start gap-2.5">
        <Info size={15} className="mt-0.5 shrink-0 text-amber-700" />
        <p className="text-xs sm:text-sm text-amber-900 leading-relaxed">
          <strong>Örnek yapılandırma.</strong> Buradaki çalışanlar kurgusal demo işletmesi için
          hazırlanmış örnek rollerdir. Gerçek bir Hermes ortamına bağlı değildirler ve iş
          yürütmezler. Gerçek kurulumda roller işletmenin kendi süreç analizine göre yazılır.
        </p>
      </div>

      <Section
        title="Yönetim"
        desc="Koordinasyon ve bağımsız denetim ayrı iki roldür."
        list={[...managers, ...advisors]}
      />
      <Section
        title={`Uzman çalışanlar (${specialists.length})`}
        desc="Her biri tek bir alanda çalışır; kapsamı dışına çıkamaz."
        list={specialists}
      />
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
  const isManager = w.orgRole === 'manager'
  const isAdvisor = w.orgRole === 'advisor'

  return (
    <div className="space-y-6">
      <Button variant="outline" size="sm" onClick={onBack}>
        <ArrowLeft size={14} className="mr-1" /> AI Çalışanlar
      </Button>

      <div className="flex flex-col md:flex-row md:items-center gap-5">
        <div className="h-14 w-14 shrink-0 rounded-xl bg-muted flex items-center justify-center font-bold text-muted-foreground text-xl">
          {w.avatar}
        </div>
        <div>
          <h1 className="text-2xl font-bold">{w.name}</h1>
          <p className="text-muted-foreground">{w.role}</p>
          <div className="flex flex-wrap items-center gap-2 mt-2">
            <Badge variant={w.status === 'active' ? 'success' : 'warning'}>
              {STATUS_LABEL[w.status]}
            </Badge>
            <Badge variant="secondary">{ORG_ROLE_LABELS[w.orgRole]}</Badge>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Görev tanımı</CardTitle>
            <CardDescription>Şirket analizine göre belirlenmiş rol</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 text-sm">
            <p className="text-foreground/85 leading-relaxed">{w.purpose}</p>

            <div>
              <h4 className="font-medium text-foreground mb-2">Yaptığı işler</h4>
              <ul className="space-y-1.5 list-disc pl-5 text-muted-foreground">
                {w.does.map((d) => (
                  <li key={d}>{d}</li>
                ))}
              </ul>
            </div>

            <div className="rounded-md border border-border bg-muted/40 p-3">
              <h4 className="font-medium text-foreground mb-1 flex items-center gap-1.5">
                <Lock size={13} /> Yetki sınırı
              </h4>
              <p className="text-muted-foreground leading-relaxed">{w.authorityLimit}</p>
            </div>

            <div className="rounded-md border border-primary/20 bg-primary/5 p-3">
              <h4 className="font-medium text-foreground mb-1 flex items-center gap-1.5">
                <UserCheck size={13} /> İnsana devrettiği nokta
              </h4>
              <p className="text-muted-foreground leading-relaxed">{w.handoff}</p>
            </div>

            {isAdvisor && (
              <p className="rounded-md border border-amber-200 bg-amber-50 p-3 text-amber-900 leading-relaxed">
                Danışman, Yönetici’den bağımsız çalışır. Güvenlik durdurmasını Yönetici tek başına
                kaldıramaz; yalnızca önceden yetkilendirilmiş insan kaldırabilir. Her iki işlem de
                denetim kaydına yazılır.
              </p>
            )}
            {isManager && (
              <p className="rounded-md border border-border bg-muted/40 p-3 text-muted-foreground leading-relaxed">
                Yönetici koordinatördür; sınırsız yetki anlamına gelmez. Kendi yetkisini
                genişletemez ve başka bir çalışana kendisinde olmayan yetkiyi veremez.
              </p>
            )}
          </CardContent>
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Kullandığı bilgi ve araçlar</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div>
                <div className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground mb-1">
                  Araçlar
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {w.tools.map((t) => (
                    <span key={t} className="px-2 py-1 rounded border border-border text-xs text-muted-foreground">
                      {t}
                    </span>
                  ))}
                </div>
              </div>
              <div>
                <div className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground mb-1">
                  Erişebildiği veriler
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {w.dataAccess.map((d) => (
                    <span key={d} className="px-2 py-1 rounded border border-border text-xs text-muted-foreground">
                      {d}
                    </span>
                  ))}
                </div>
              </div>
              <p className="text-xs text-muted-foreground pt-1 border-t border-border">
                Erişim, o veriyi değiştirme yetkisi anlamına gelmez.
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Görev yükü</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div>
                <div className="flex justify-between text-sm mb-1">
                  <span className="text-muted-foreground">Tamamlanan</span>
                  <span className="font-medium">{ownDone} / {ownTasks.length}</span>
                </div>
                <div className="h-2 w-full bg-muted rounded-full overflow-hidden">
                  <div
                    className="h-full w-full bg-primary origin-left"
                    style={{
                      transform: `scaleX(${ownTasks.length ? ownDone / ownTasks.length : 0})`,
                    }}
                  />
                </div>
              </div>
              <p className="text-xs text-muted-foreground">
                Değerler bu çalışana atanmış görevlerden hesaplanır.
              </p>
            </CardContent>
          </Card>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Görev geçmişi</CardTitle>
          <CardDescription>Bu çalışana atanmış görevler</CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Görev</TableHead>
                <TableHead>Sonraki adım</TableHead>
                <TableHead className="text-right">Öncelik</TableHead>
                <TableHead className="text-right">Durum</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {ownTasks.length === 0 && (
                <TableRow>
                  <TableCell colSpan={4} className="text-center text-muted-foreground py-6">
                    Bu çalışana atanmış görev yok. Yönetici koordinasyon yapar; işi uzmanlara dağıtır.
                  </TableCell>
                </TableRow>
              )}
              {ownTasks.map((t) => (
                <TableRow key={t.id}>
                  <TableCell className="font-medium">{t.title}</TableCell>
                  <TableCell className="text-xs text-muted-foreground">{t.nextStep}</TableCell>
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
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}
