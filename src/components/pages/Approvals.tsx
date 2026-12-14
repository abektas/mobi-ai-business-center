import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/Table'
import { Button } from '@/components/ui/Button'
import { APPROVALS } from '@/data/demoData'

const STATUS_LABELS: Record<string, string> = {
  open: 'Beklemede',
  approved: 'Onaylandı',
  rejected: 'Reddedildi',
}

export function ApprovalsPage() {
  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Onay Merkezi</h1>
          <p className="text-muted-foreground">
            İşletme yetkilisi onayı bekleyen işlemler
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm">Geçmiş onaylar</Button>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Bekleyen işlemler</CardTitle>
          <CardDescription>Demo modunda onayla/reddet butonları örnek veriyi günceller.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {APPROVALS.filter((a) => a.status === 'open').map((a) => (
              <div key={a.id} className="flex flex-col gap-3 p-4 rounded-xl border border-border bg-card">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="font-medium text-foreground">{a.title}</div>
                    <p className="text-xs text-muted-foreground">
                      {a.requestedBy} ({a.requestedByRole}) &middot; {a.requestedAt.slice(0, 16)}
                    </p>
                  </div>
                  <Badge variant="warning">{STATUS_LABELS[a.status]}</Badge>
                </div>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs text-muted-foreground">
                  <div>
                    <span className="block text-foreground font-medium">{a.scope}</span>
                    <span className="text-[10px] opacity-60">Kapsam</span>
                  </div>
                  <div>
                    <span className="block text-foreground font-medium">
                      {a.amount ? a.amount.toLocaleString('tr-TR') + ' TL' : '—'}
                    </span>
                    <span className="text-[10px] opacity-60">Tutar</span>
                  </div>
                </div>
                <div className="flex items-center gap-2 pt-2 border-t border-border">
                  <Button onClick={() => alert(`${a.title} onaylandı (demo)`)}>Onayla</Button>
                  <Button variant="outline" onClick={() => alert(`${a.title} reddedildi (demo)`)}>Reddet</Button>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Geçmiş</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>İşlem</TableHead>
                <TableHead className="text-right">Sorumlu</TableHead>
                <TableHead className="text-right">Tutar</TableHead>
                <TableHead className="text-right">Durum</TableHead>
                <TableHead className="text-right">Karar</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {APPROVALS.filter((a) => a.status !== 'open').map((a) => (
                <TableRow key={a.id}>
                  <TableCell className="font-medium">{a.title}</TableCell>
                  <TableCell className="text-right">{a.requestedBy}</TableCell>
                  <TableCell className="text-right">
                    {a.amount ? a.amount.toLocaleString('tr-TR') + ' TL' : '—'}
                  </TableCell>
                  <TableCell className="text-right">
                    <Badge variant={a.status === 'approved' ? 'success' : 'destructive'}>
                      {STATUS_LABELS[a.status]}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right text-muted-foreground text-xs">
                    {a.decidedBy} &middot; {a.decidedAt?.slice(0, 16)}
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
