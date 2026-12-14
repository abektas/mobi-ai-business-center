import { createElement } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Stat } from '@/components/ui/Stat'
import { Badge } from '@/components/ui/Badge'
import {
  CheckCircle2, AlertCircle, Clock, Users2, Banknote, TrendingUp,
} from 'lucide-react'
import { WORKERS, TASKS } from '@/data/demoData'

const STATUS_ROWS: [string, string, React.FC<any>, string][] = [
  ['done', 'Tamamlanan', CheckCircle2, 'text-green-600'],
  ['open', 'Açık', AlertCircle, 'text-amber-600'],
  ['pending', 'Beklemede', Clock, 'text-muted-foreground'],
]

export function ReportsPage() {
  const doneTasks = TASKS.filter((t) => t.status === 'done').length
  const openTasks = TASKS.filter((t) => t.status === 'open').length

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Raporlar ve Performans</h1>
          <p className="text-muted-foreground">
            Örnek veriler — gerçek işletme performansı değildir
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Stat value={doneTasks} label="Tamamlanan görev" trend="12 bu ay" icon={<CheckCircle2 className="h-4 w-4 text-green-600" />} />
        <Stat value={openTasks} label="Açık görev" trend="2 yüksek" icon={<Clock className="h-4 w-4 text-muted-foreground" />} />
        <Stat value={WORKERS.length} label="Çalışan" trend="tümü aktif" icon={<Users2 className="h-4 w-4" />} />
        <Stat value="%84" label="Görev tamamlama oranı" trend="+5%" icon={<TrendingUp className="h-4 w-4 text-green-600" />} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Görev durumu</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {STATUS_ROWS.map(([status, label, Icon, color]: [string, string, React.ComponentType, string]) => {
              const count = TASKS.filter((t) => t.status === status).length
              return (
                <div key={status} className="flex items-center justify-between p-3 rounded-lg border border-border bg-card">
                  <div className="flex items-center gap-2">
                    {createElement(Icon as any, {
                      size: 14,
                      style: {
                        color:
                          color === 'text-green-600'
                            ? '#059669'
                            : color === 'text-amber-600'
                              ? '#d97706'
                              : '#6b7280',
                      },
                    })}
                    <span className="text-sm text-muted-foreground">{label}</span>
                  </div>
                  <div className="text-lg font-bold text-foreground">{count}</div>
                </div>
              )
            })}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Çalışan performansı</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {WORKERS.map((w) => (
                <div key={w.id} className="flex items-center justify-between p-3 rounded-lg border border-border bg-card">
                  <div className="flex items-center gap-3">
                    <div className="h-8 w-8 rounded-full bg-muted flex items-center justify-center font-bold text-muted-foreground text-sm">
                      {w.avatar}
                    </div>
                    <div>
                      <div className="text-sm font-medium">{w.name}</div>
                      <div className="text-xs text-muted-foreground">{w.role}</div>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-sm font-bold">{w.completed} / {w.tasks}</div>
                    <div className="w-24 h-1.5 bg-muted rounded-full overflow-hidden">
                      <div
                        className="h-full bg-primary"
                        style={{ width: `${Math.round((w.completed / Math.max(w.tasks, 1)) * 100)}%` }}
                      ></div>
                    </div>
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
