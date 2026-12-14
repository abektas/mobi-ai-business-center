import { useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/Table'
import { Button } from '@/components/ui/Button'
import { useDemo } from '@/store/DemoStore'

const STATUS_LABELS: Record<string, string> = {
  open: 'Beklemede',
  approved: 'Onaylandı',
  rejected: 'Reddedildi',
}

export function ApprovalsPage() {
  const { approvals, approve, reject } = useDemo()
  const [notice, setNotice] = useState('')

  const pending = approvals.filter((a) => a.status === 'open')
  const decided = approvals.filter((a) => a.status !== 'open')

  const handle = (id: string, title: string, kind: 'approve' | 'reject') => {
    if (kind === 'approve') approve(id)
    else reject(id)
    setNotice(
      `${title} — ${kind === 'approve' ? 'onaylandı' : 'reddedildi'}. ` +
        'Bu demo kaydıdır; sipariş, ödeme veya mesaj gönderilmedi.'
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Onay Merkezi</h1>
          <p className="text-muted-foreground">
            İşletme yetkilisi onayı bekleyen işlemler — gerçek işlem yapılmaz
          </p>
        </div>
      </div>

      {notice && (
        <div className="rounded-lg border border-primary/30 bg-primary/5 px-4 py-2 text-sm" role="status">
          {notice}
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Bekleyen işlemler</CardTitle>
          <CardDescription>
            Demo modunda onayla/reddet yalnızca bu ekranın verisini günceller.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {pending.length === 0 && (
              <p className="text-sm text-muted-foreground py-8 text-center">
                Bekleyen işlem yok. Geçmiş bölümünden kararları görebilirsin.
              </p>
            )}
            {pending.map((a) => (
              <div key={a.id} className="flex flex-col gap-3 p-4 rounded-xl border border-border bg-card">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="font-medium text-foreground">{a.title}</div>
                    <p className="text-xs text-muted-foreground">
                      {a.requestedBy} ({a.requestedByRole}) &middot; {a.requestedAt.slice(0, 16).replace('T', ' ')}
                    </p>
                  </div>
                  <Badge variant="warning">{STATUS_LABELS[a.status]}</Badge>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-3 gap-3 text-xs text-muted-foreground">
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
                  <div>
                    <span className="block text-foreground font-medium">Danışman: ihlal yok</span>
                    <span className="text-[10px] opacity-60">Güvenlik kontrolü</span>
                  </div>
                </div>

                <div className="text-xs text-muted-foreground bg-muted/50 rounded-md p-2">
                  <span className="font-medium text-foreground">Gerekçe: </span>
                  {a.requestedBy} bu işlemi işletme politikası gereği insan onayına sundu.
                  Onaylanmadan hiçbir dış işlem yapılmaz.
                </div>

                <div className="flex items-center gap-2 pt-2 border-t border-border">
                  <Button onClick={() => handle(a.id, a.title, 'approve')}>Onayla</Button>
                  <Button variant="outline" className="text-destructive" onClick={() => handle(a.id, a.title, 'reject')}>
                    Reddet
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Karar geçmişi</CardTitle>
          <CardDescription>Onaylanan ve reddedilen işlemler</CardDescription>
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
              {decided.length === 0 && (
                <TableRow>
                  <TableCell colSpan={5} className="text-center text-muted-foreground py-6">
                    Henüz karar verilmedi.
                  </TableCell>
                </TableRow>
              )}
              {decided.map((a) => (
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
                    {a.decidedBy ?? '—'}
                    {a.decidedAt ? ` · ${a.decidedAt.slice(0, 16).replace('T', ' ')}` : ''}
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
