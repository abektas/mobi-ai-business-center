import { useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/Table'
import { Button } from '@/components/ui/Button'
import { useDemo } from '@/store/DemoStore'

const STATUS_LABELS: Record<string, string> = {
  all: 'Hepsi',
  open: 'Açık',
  done: 'Tamamlandı',
  pending: 'Beklemede',
}
const PRIORITY_LABELS: Record<string, string> = {
  low: 'Düşük',
  medium: 'Orta',
  high: 'Yüksek',
  critical: 'Kritik',
}

function fmt(iso: string | null): string {
  if (!iso) return '—'
  return iso.slice(0, 16).replace('T', ' ')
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
          Devam eden, tamamlanan ve bekleyen görevler — bir satıra tıklayarak detayı aç
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {(['all', 'open', 'done', 'pending'] as const).map((s) => (
          <Button
            key={s}
            variant={statusFilter === s ? 'primary' : 'outline'}
            size="sm"
            onClick={() => setStatusFilter(s)}
          >
            {STATUS_LABELS[s]}
          </Button>
        ))}
      </div>

      <Card>
        <CardContent className="pt-6">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Görev</TableHead>
                <TableHead className="text-right">Sorumlu</TableHead>
                <TableHead className="text-right">Öncelik</TableHead>
                <TableHead className="text-right">Başlangıç</TableHead>
                <TableHead className="text-right">Durum</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((t) => (
                <TableRow
                  key={t.id}
                  onClick={() => setOpenId(openId === t.id ? null : t.id)}
                  className="cursor-pointer"
                >
                  <TableCell className="font-medium">{t.title}</TableCell>
                  <TableCell className="text-right">{t.ownerName}</TableCell>
                  <TableCell className="text-right">
                    <Badge variant={t.priority === 'critical' ? 'destructive' : 'secondary'}>
                      {PRIORITY_LABELS[t.priority]}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right text-muted-foreground text-xs">
                    {fmt(t.startedAt)}
                  </TableCell>
                  <TableCell className="text-right">
                    <Badge variant={t.status === 'done' ? 'success' : t.status === 'open' ? 'warning' : 'default'}>
                      {STATUS_LABELS[t.status]}
                    </Badge>
                  </TableCell>
                </TableRow>
              ))}
              {filtered.length === 0 && (
                <TableRow>
                  <TableCell colSpan={5} className="text-center text-muted-foreground py-8">
                    Görev bulunamadı.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
        <CardFooter>
          <span className="text-xs text-muted-foreground">{filtered.length} görev gösteriliyor</span>
        </CardFooter>
      </Card>

      {selected && (
        <Card>
          <CardHeader>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <CardTitle>{selected.title}</CardTitle>
                <CardDescription>
                  {selected.ownerName} &middot; {PRIORITY_LABELS[selected.priority]} öncelik
                </CardDescription>
              </div>
              <Button variant="outline" size="sm" onClick={() => setOpenId(null)}>
                Kapat
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-4 text-sm">
            <div>
              <h4 className="font-medium text-foreground mb-1">Açıklama</h4>
              <p className="text-muted-foreground">{selected.description}</p>
            </div>
            <div>
              <h4 className="font-medium text-foreground mb-1">Sonuç</h4>
              <p className="text-muted-foreground">{selected.result ?? 'Henüz sonuçlanmadı.'}</p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div className="rounded-md border border-border p-2">
                <span className="block text-muted-foreground">Başlangıç</span>
                <span className="font-medium text-foreground">{fmt(selected.startedAt)}</span>
              </div>
              <div className="rounded-md border border-border p-2">
                <span className="block text-muted-foreground">Tamamlanma</span>
                <span className="font-medium text-foreground">{fmt(selected.completedAt)}</span>
              </div>
              <div className="rounded-md border border-border p-2">
                <span className="block text-muted-foreground">Durum</span>
                <span className="font-medium text-foreground">{STATUS_LABELS[selected.status]}</span>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
