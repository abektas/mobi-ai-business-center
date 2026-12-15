import { useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/Table'
import { Button } from '@/components/ui/Button'
import { PRIORITY_LABELS, STATUS_LABELS } from '@/data/demoData'
import { useDemo } from '@/store/DemoStore'
import { Workflow, ArrowRight, UserCheck } from 'lucide-react'

const FILTER_LABELS: Record<string, string> = {
  all: 'Hepsi',
  open: STATUS_LABELS.open,
  done: STATUS_LABELS.done,
  pending: STATUS_LABELS.pending,
}

function fmt(iso: string | null): string {
  if (!iso) return '—'
  return new Date(iso).toLocaleString('tr-TR', {
    day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit',
  })
}

export function TasksPage() {
  const { tasks } = useDemo()
  const [statusFilter, setStatusFilter] = useState<string>('all')
  const [openId, setOpenId] = useState<string | null>(null)

  const filtered = tasks.filter((t) => statusFilter === 'all' || t.status === statusFilter)
  const selected = tasks.find((t) => t.id === openId) ?? null

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Görev Merkezi</h1>
        <p className="text-muted-foreground">
          Her görevin sorumlusu, aşaması ve bir sonraki adımı görünür. Ayrıntı için satıra tıklayın.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {(['all', 'open', 'done', 'pending'] as const).map((s) => (
          <Button
            key={s}
            variant={statusFilter === s ? 'primary' : 'outline'}
            size="sm"
            onClick={() => setStatusFilter(s)}
            aria-pressed={statusFilter === s}
          >
            {FILTER_LABELS[s]}
          </Button>
        ))}
      </div>

      <Card>
        <CardContent className="pt-6 p-0 sm:p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Görev</TableHead>
                  <TableHead>Sorumlu</TableHead>
                  <TableHead>Sonraki adım</TableHead>
                  <TableHead className="text-right">Öncelik</TableHead>
                  <TableHead className="text-right">Durum</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((t) => (
                  <TableRow
                    key={t.id}
                    onClick={() => setOpenId(openId === t.id ? null : t.id)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault()
                        setOpenId(openId === t.id ? null : t.id)
                      }
                    }}
                    tabIndex={0}
                    role="button"
                    aria-expanded={openId === t.id}
                    className="cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <TableCell className="font-medium min-w-[220px]">
                      {t.title}
                      {t.needsApproval && (
                        <Badge variant="warning" className="ml-2 align-middle">
                          <UserCheck size={10} className="mr-1" /> Onay gerekir
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell className="whitespace-nowrap">{t.ownerName}</TableCell>
                    <TableCell className="text-xs text-muted-foreground min-w-[200px]">
                      {t.nextStep}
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
                {filtered.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center text-muted-foreground py-8">
                      Bu filtrede görev yok.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
        <CardFooter>
          <span className="text-xs text-muted-foreground">
            {filtered.length} görev gösteriliyor · {tasks.length} toplam
          </span>
        </CardFooter>
      </Card>

      {selected && (
        <Card>
          <CardHeader>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <CardTitle>{selected.title}</CardTitle>
                <CardDescription>
                  {selected.ownerName} · {PRIORITY_LABELS[selected.priority]} öncelik
                  {selected.workflow ? ` · ${selected.workflow}` : ''}
                </CardDescription>
              </div>
              <Button variant="outline" size="sm" onClick={() => setOpenId(null)}>
                Kapat
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-4 text-sm">
            {selected.workflow && (
              <div className="flex items-center gap-2 rounded-md border border-border bg-muted/40 px-3 py-2 text-xs">
                <Workflow size={13} className="text-muted-foreground shrink-0" />
                <span className="text-muted-foreground">İş akışı:</span>
                <span className="font-medium text-foreground">{selected.workflow}</span>
              </div>
            )}

            <div>
              <h4 className="font-medium text-foreground mb-1">Bu görev ne yapıyor</h4>
              <p className="text-muted-foreground leading-relaxed">{selected.description}</p>
            </div>

            <div>
              <h4 className="font-medium text-foreground mb-1">Sonuç</h4>
              <p className="text-muted-foreground leading-relaxed">
                {selected.result ?? 'Henüz sonuçlanmadı.'}
              </p>
            </div>

            <div className="rounded-md border border-primary/20 bg-primary/5 p-3">
              <h4 className="font-medium text-foreground mb-1 flex items-center gap-1.5">
                <ArrowRight size={13} /> Sıradaki adım
              </h4>
              <p className="text-muted-foreground leading-relaxed">{selected.nextStep}</p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div className="rounded-md border border-border p-2">
                <span className="block text-muted-foreground">Başlangıç</span>
                <span className="font-medium text-foreground">{fmt(selected.startedAt)}</span>
              </div>
              <div className="rounded-md border border-border p-2">
                <span className="block text-muted-foreground">Bitiş</span>
                <span className="font-medium text-foreground">{fmt(selected.completedAt)}</span>
              </div>
              <div className="rounded-md border border-border p-2">
                <span className="block text-muted-foreground">Durum</span>
                <span className="font-medium text-foreground">{STATUS_LABELS[selected.status]}</span>
              </div>
              <div className="rounded-md border border-border p-2">
                <span className="block text-muted-foreground">İnsan onayı</span>
                <span className="font-medium text-foreground">
                  {selected.needsApproval ? 'Gerekli' : 'Gerekmiyor'}
                </span>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
