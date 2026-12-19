import {
  Card, CardContent, CardHeader, CardTitle, CardDescription,
} from '@/components/ui/Card'
import { Stat } from '@/components/ui/Stat'
import { Badge } from '@/components/ui/Badge'
import {
  CheckCircle2, Clock, Users2, TrendingUp, AlertTriangle, Banknote,
  FileText, Package, Timer, Info,
} from 'lucide-react'
import { PRIORITY_LABELS, SAMPLE_OPERATIONS } from '@/data/demoData'
import { useDemo } from '@/store/DemoStore'

/** Türetilmiş değer taşıyan kartların üstünde gösterilen kaynak etiketi. */
function SourceTag({ real }: { real: boolean }) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium ${
        real ? 'bg-green-100 text-green-900' : 'bg-amber-100 text-amber-900'
      }`}
    >
      <Info size={10} />
      {real ? 'kayıtlardan hesaplandı' : 'örnek işletme verisi'}
    </span>
  )
}

export function ReportsPage() {
  const { workers, tasks } = useDemo()

  const done = tasks.filter((t) => t.status === 'done').length
  const open = tasks.filter((t) => t.status === 'open').length
  const pending = tasks.filter((t) => t.status === 'pending').length
  const total = tasks.length
  const completionRate = total ? Math.round((done / total) * 100) : 0

  const activeWorkers = workers.filter((w) => w.status === 'active').length
  const idleWorkers = workers.filter((w) => w.status === 'idle').length
  const collections = SAMPLE_OPERATIONS.collections

  // Görev yükü — görev kayıtlarından türetilir, sabit yazılmaz.
  const workload = workers
    .map((w) => {
      const own = tasks.filter((t) => t.ownerId === w.id)
      return {
        name: w.name,
        open: own.filter((t) => t.status !== 'done').length,
        done: own.filter((t) => t.status === 'done').length,
      }
    })
    .filter((w) => w.open + w.done > 0)

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Raporlar ve Performans</h1>
        <p className="text-muted-foreground">
          Görev, çalışan ve onay değerleri kayıtlardan hesaplanır. Tahsilat, teklif, üretim ve
          stok kartları ayrı örnek işletme verisidir — her kartta kaynağı yazılıdır.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Stat
          value={done}
          label="Tamamlanan görev"
          trend={`${total} görevin ${done} tanesi`}
          icon={<CheckCircle2 className="h-4 w-4 text-green-600" />}
        />
        <Stat
          value={open}
          label="Açık görev"
          trend={`${pending} beklemede`}
          icon={<Clock className="h-4 w-4 text-muted-foreground" />}
        />
        <Stat
          value={`%${completionRate}`}
          label="Görev tamamlama oranı"
          trend={`${done}/${total} hesaplandı`}
          icon={<TrendingUp className="h-4 w-4 text-green-600" />}
        />
        <Stat
          value={`${activeWorkers}/${workers.length}`}
          label="Aktif çalışan"
          trend={`${idleWorkers} boşta`}
          icon={<Users2 className="h-4 w-4" />}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Görev durumu</CardTitle>
            <CardDescription className="flex flex-wrap items-center gap-2">
              Durum bazında görev sayısı ve oranı <SourceTag real />
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {[
              { label: 'Tamamlanan', count: done, Icon: CheckCircle2, tone: 'text-green-600' },
              { label: 'Açık', count: open, Icon: AlertTriangle, tone: 'text-amber-600' },
              { label: 'Beklemede', count: pending, Icon: Clock, tone: 'text-muted-foreground' },
            ].map(({ label, count, Icon, tone }) => {
              const pct = total ? Math.round((count / total) * 100) : 0
              return (
                <div key={label} className="space-y-1">
                  <div className="flex items-center justify-between text-sm">
                    <span className="flex items-center gap-2 text-muted-foreground">
                      <Icon size={14} className={tone} />
                      {label}
                    </span>
                    <span className="font-medium text-foreground">
                      {count} (%{pct})
                    </span>
                  </div>
                  <div className="h-2 w-full bg-muted rounded-full overflow-hidden">
                    <div className="h-full bg-primary" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              )
            })}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>İş yükü dağılımı</CardTitle>
            <CardDescription>Çalışan başına açık ve tamamlanan görev</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {workload.map((w) => {
              const span = Math.max(w.open + w.done, 1)
              return (
                <div key={w.name} className="space-y-1">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">{w.name}</span>
                    <span className="font-medium text-foreground whitespace-nowrap">
                      {w.open} açık · {w.done} bitti
                    </span>
                  </div>
                  <div className="flex h-2 w-full rounded-full overflow-hidden bg-muted">
                    <div className="bg-amber-500" style={{ width: `${(w.open / span) * 100}%` }} />
                    <div className="bg-primary" style={{ width: `${(w.done / span) * 100}%` }} />
                  </div>
                </div>
              )
            })}
            <p className="text-xs text-muted-foreground pt-2">
              Sarı: açık · Mavi: tamamlanan · <SourceTag real />
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Satış ve teklif takibi</CardTitle>
            <CardDescription className="flex flex-wrap items-center gap-2">
              Teklif yaşam döngüsü <SourceTag real={false} />
            </CardDescription>
          </CardHeader>
          <CardContent className="grid grid-cols-2 gap-3">
            {[
              { label: 'Gönderilen', value: SAMPLE_OPERATIONS.quotes.sent, tone: 'text-foreground' },
              { label: 'Kabul edilen', value: SAMPLE_OPERATIONS.quotes.accepted, tone: 'text-green-600' },
              { label: 'Bekleyen', value: SAMPLE_OPERATIONS.quotes.pending, tone: 'text-amber-600' },
              { label: 'Reddedilen', value: SAMPLE_OPERATIONS.quotes.rejected, tone: 'text-destructive' },
            ].map((q) => (
              <div key={q.label} className="rounded-lg border border-border p-3">
                <div className={`text-2xl font-bold ${q.tone}`}>{q.value}</div>
                <div className="text-xs text-muted-foreground">{q.label}</div>
              </div>
            ))}
            <p className="col-span-2 text-xs text-muted-foreground">
              Kabul oranı: %{Math.round((SAMPLE_OPERATIONS.quotes.accepted / SAMPLE_OPERATIONS.quotes.sent) * 100)}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Tahsilat takibi</CardTitle>
            <CardDescription className="flex flex-wrap items-center gap-2">
              Geciken ve yaklaşan vadeler <SourceTag real={false} />
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="rounded-lg border border-destructive/30 bg-destructive/5 p-3">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-sm font-medium text-destructive">
                  <Banknote size={14} /> Geciken
                </span>
                <span className="font-bold text-destructive whitespace-nowrap">
                  {collections.overdueAmount.toLocaleString('tr-TR')} TL
                </span>
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                {collections.overdueCount} fatura 15 gün üzeri
              </p>
            </div>
            <div className="rounded-lg border border-border p-3">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-foreground">Yaklaşan vade</span>
                <span className="font-bold text-foreground">{collections.upcomingCount} fatura</span>
              </div>
              <p className="text-xs text-muted-foreground mt-1">Önümüzdeki 15 gün</p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Üretim ve stok uyarıları</CardTitle>
            <CardDescription className="flex flex-wrap items-center gap-2">
              Aktif üretim emirleri ve kritik stok <SourceTag real={false} />
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-lg border border-border p-3">
                <div className="text-2xl font-bold text-foreground">
                  {SAMPLE_OPERATIONS.production.activeOrders}
                </div>
                <div className="text-xs text-muted-foreground">Aktif üretim emri</div>
              </div>
              <div className="rounded-lg border border-border p-3">
                <div className="text-2xl font-bold text-amber-600">
                  {SAMPLE_OPERATIONS.production.delayed}
                </div>
                <div className="text-xs text-muted-foreground">Geciken emir</div>
              </div>
            </div>
            <div className="space-y-2">
              {SAMPLE_OPERATIONS.production.lowStock.map((s) => (
                <div
                  key={s.item}
                  className="flex items-center justify-between gap-2 rounded-md border border-border p-2 text-sm"
                >
                  <span className="flex items-center gap-2 text-muted-foreground min-w-0">
                    <Package size={13} className="shrink-0" />
                    <span className="truncate">{s.item}</span>
                  </span>
                  <Badge variant={s.critical ? 'destructive' : 'warning'}>{s.level}</Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Müşteri talepleri</CardTitle>
            <CardDescription className="flex flex-wrap items-center gap-2">
              Talep karşılama durumu <SourceTag real={false} />
            </CardDescription>
          </CardHeader>
          <CardContent className="grid grid-cols-3 gap-3">
            {[
              { label: 'Açık', value: String(SAMPLE_OPERATIONS.customerRequests.open) },
              { label: 'Yanıtlanan', value: String(SAMPLE_OPERATIONS.customerRequests.answered) },
              { label: 'Ort. süre', value: `${SAMPLE_OPERATIONS.customerRequests.avgHours} sa` },
            ].map((r) => (
              <div key={r.label} className="rounded-lg border border-border p-3 text-center">
                <div className="text-xl font-bold text-foreground">{r.value}</div>
                <div className="text-xs text-muted-foreground">{r.label}</div>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Zaman tasarrufu</CardTitle>
            <CardDescription className="flex flex-wrap items-center gap-2">
              Kurgusal tahmin — gerçek ölçüm değildir <SourceTag real={false} />
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-center justify-between rounded-lg border border-border p-3">
              <span className="flex items-center gap-2 text-sm text-muted-foreground">
                <Timer size={14} /> Bu ay kazanılan
              </span>
              <span className="font-bold text-foreground">
                {SAMPLE_OPERATIONS.timeSaved.hoursThisMonth} saat
              </span>
            </div>
            <div className="flex items-center justify-between rounded-lg border border-border p-3">
              <span className="flex items-center gap-2 text-sm text-muted-foreground">
                <FileText size={14} /> Otomatikleşen görev
              </span>
              <span className="font-bold text-foreground">
                {SAMPLE_OPERATIONS.timeSaved.tasksAutomated}
              </span>
            </div>
            <p className="text-xs text-muted-foreground">Bu değerler örnek veridir.</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Çalışan performansı</CardTitle>
            <CardDescription className="flex flex-wrap items-center gap-2">
              Tamamlanan / toplam görev <SourceTag real />
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {workers.map((w) => (
              <div key={w.id} className="flex items-center justify-between gap-2 text-sm">
                <span className="text-muted-foreground truncate">{w.name}</span>
                <span className="font-medium text-foreground whitespace-nowrap">
                  {w.completed}/{w.tasks}
                </span>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Öncelik dağılımı</CardTitle>
          <CardDescription className="flex flex-wrap items-center gap-2">
            Tamamlanmamış görevlerin önceliği <SourceTag real />
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-3">
          {(['critical', 'high', 'medium', 'low'] as const).map((p) => {
            const count = tasks.filter((t) => t.priority === p && t.status !== 'done').length
            return (
              <div key={p} className="rounded-lg border border-border px-4 py-3">
                <div className="text-xl font-bold text-foreground">{count}</div>
                <div className="text-xs text-muted-foreground">{PRIORITY_LABELS[p]}</div>
              </div>
            )
          })}
        </CardContent>
      </Card>
    </div>
  )
}
