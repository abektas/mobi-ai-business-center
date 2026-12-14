import {
  Card, CardContent, CardHeader, CardTitle, CardDescription,
} from '@/components/ui/Card'
import { Stat } from '@/components/ui/Stat'
import { Badge } from '@/components/ui/Badge'
import {
  CheckCircle2, Clock, Users2, TrendingUp, AlertTriangle, Banknote,
  FileText, Package, Timer,
} from 'lucide-react'
import { PRIORITY_LABELS, REPORT_DATA } from '@/data/demoData'
import { useDemo } from '@/store/DemoStore'

export function ReportsPage() {
  const { workers, tasks } = useDemo()

  const done = tasks.filter((t) => t.status === 'done').length
  const open = tasks.filter((t) => t.status === 'open').length
  const pending = tasks.filter((t) => t.status === 'pending').length
  const total = tasks.length
  const completionRate = total ? Math.round((done / total) * 100) : 0

  const activeWorkers = workers.filter((w) => w.status === 'active').length
  const idleWorkers = workers.filter((w) => w.status === 'idle').length
  const collections = REPORT_DATA.collections

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Raporlar ve Performans</h1>
        <p className="text-muted-foreground">
          Değerler kurgusal demo verisinden hesaplanır; gerçek işletme performansı değildir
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
            <CardDescription>Durum bazında görev sayısı ve oranı</CardDescription>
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
            {REPORT_DATA.workload.map((w) => {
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
            <p className="text-xs text-muted-foreground pt-2">Sarı: açık · Mavi: tamamlanan</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Satış ve teklif takibi</CardTitle>
            <CardDescription>Teklif yaşam döngüsü</CardDescription>
          </CardHeader>
          <CardContent className="grid grid-cols-2 gap-3">
            {[
              { label: 'Gönderilen', value: REPORT_DATA.quotes.sent, tone: 'text-foreground' },
              { label: 'Kabul edilen', value: REPORT_DATA.quotes.accepted, tone: 'text-green-600' },
              { label: 'Bekleyen', value: REPORT_DATA.quotes.pending, tone: 'text-amber-600' },
              { label: 'Reddedilen', value: REPORT_DATA.quotes.rejected, tone: 'text-destructive' },
            ].map((q) => (
              <div key={q.label} className="rounded-lg border border-border p-3">
                <div className={`text-2xl font-bold ${q.tone}`}>{q.value}</div>
                <div className="text-xs text-muted-foreground">{q.label}</div>
              </div>
            ))}
            <p className="col-span-2 text-xs text-muted-foreground">
              Kabul oranı: %{Math.round((REPORT_DATA.quotes.accepted / REPORT_DATA.quotes.sent) * 100)}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Tahsilat takibi</CardTitle>
            <CardDescription>Geciken ve yaklaşan vadeler</CardDescription>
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
            <CardDescription>Aktif üretim emirleri ve kritik stok</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-lg border border-border p-3">
                <div className="text-2xl font-bold text-foreground">
                  {REPORT_DATA.production.activeOrders}
                </div>
                <div className="text-xs text-muted-foreground">Aktif üretim emri</div>
              </div>
              <div className="rounded-lg border border-border p-3">
                <div className="text-2xl font-bold text-amber-600">
                  {REPORT_DATA.production.delayed}
                </div>
                <div className="text-xs text-muted-foreground">Geciken emir</div>
              </div>
            </div>
            <div className="space-y-2">
              {REPORT_DATA.production.lowStock.map((s) => (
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
            <CardDescription>Talep karşılama durumu</CardDescription>
          </CardHeader>
          <CardContent className="grid grid-cols-3 gap-3">
            {[
              { label: 'Açık', value: String(REPORT_DATA.customerRequests.open) },
              { label: 'Yanıtlanan', value: String(REPORT_DATA.customerRequests.answered) },
              { label: 'Ort. süre', value: `${REPORT_DATA.customerRequests.avgHours} sa` },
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
            <CardDescription>Kurgusal tahmin — gerçek ölçüm değildir</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-center justify-between rounded-lg border border-border p-3">
              <span className="flex items-center gap-2 text-sm text-muted-foreground">
                <Timer size={14} /> Bu ay kazanılan
              </span>
              <span className="font-bold text-foreground">
                {REPORT_DATA.timeSaved.hoursThisMonth} saat
              </span>
            </div>
            <div className="flex items-center justify-between rounded-lg border border-border p-3">
              <span className="flex items-center gap-2 text-sm text-muted-foreground">
                <FileText size={14} /> Otomatikleşen görev
              </span>
              <span className="font-bold text-foreground">
                {REPORT_DATA.timeSaved.tasksAutomated}
              </span>
            </div>
            <p className="text-xs text-muted-foreground">Bu değerler örnek veridir.</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Çalışan performansı</CardTitle>
            <CardDescription>Tamamlanan / toplam görev</CardDescription>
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
          <CardDescription>Tamamlanmamış görevlerin önceliği</CardDescription>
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
