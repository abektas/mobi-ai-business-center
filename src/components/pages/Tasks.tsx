import { useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/Table'
import { Button } from '@/components/ui/Button'
import { TASKS } from '@/data/demoData'

const STATUS_LABELS: Record<string, string> = {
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

export function TasksPage() {
  const [statusFilter, setStatusFilter] = useState<string>('all')

  const filtered = TASKS.filter(
    (t) => statusFilter === 'all' || t.status === statusFilter
  )

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Görev Merkezi</h1>
          <p className="text-muted-foreground">
            Devam eden, tamamlanan ve bekleyen görevler
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm">Yeni görev</Button>
        </div>
      </div>

      <div className="flex gap-2">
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
        <CardContent>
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
                <TableRow key={t.id}>
                  <TableCell className="font-medium">{t.title}</TableCell>
                  <TableCell className="text-right">{t.ownerName}</TableCell>
                  <TableCell className="text-right">
                    <Badge variant={t.priority === 'critical' ? 'destructive' : 'secondary'}>
                      {PRIORITY_LABELS[t.priority]}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right text-muted-foreground text-xs">
                    {new Date(t.startedAt).toLocaleDateString('tr-TR')}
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
          <div className="flex items-center justify-between">
            <span className="text-xs text-muted-foreground">
              {filtered.length} görev gösteriliyor
            </span>
            <div className="flex items-center gap-2">
              <span className="text-xs text-muted-foreground">Filtre:</span>
              <select
                className="border border-input bg-background rounded-md px-2 py-1 text-xs focus:ring-2 focus:ring-primary outline-none"
                defaultValue="all"
                onChange={(e) => setStatusFilter(e.target.value as any)}
              >
                <option value="all">Hepsi</option>
                <option value="open">Açık</option>
                <option value="done">Tamamlandı</option>
                <option value="pending">Beklemede</option>
              </select>
            </div>
          </div>
        </CardFooter>
      </Card>
    </div>
  )
}
