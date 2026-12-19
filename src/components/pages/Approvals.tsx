import { useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/Table'
import { Button } from '@/components/ui/Button'
import { useDemo } from '@/store/DemoStore'
import { RISK_LABELS, STATUS_LABELS } from '@/data/demoData'
import { ShieldCheck, ArrowRight, Info } from 'lucide-react'

const RISK_VARIANT: Record<string, 'secondary' | 'warning' | 'destructive'> = {
  low: 'secondary',
  medium: 'warning',
  high: 'destructive',
}

function waitTime(requestedAt: string): string {
  const diff = Date.now() - new Date(requestedAt).getTime()
  const minutes = Math.floor(diff / 60000)
  if (minutes < 1) return 'Şimdi'
  if (minutes < 60) return `${minutes} dk önce`
  const hours = Math.floor(minutes / 60)
  return `${hours} saat önce`
}

function processTime(requestedAt: string, decidedAt: string | null): string {
  if (!decidedAt) return '—'
  const diff = new Date(decidedAt).getTime() - new Date(requestedAt).getTime()
  const minutes = Math.floor(diff / 60000)
  if (minutes < 1) return '<1 dk'
  if (minutes < 60) return `${minutes} dk`
  return `${Math.floor(minutes / 60)} sa`
}

export function ApprovalsPage() {
  const { approvals, approve, reject, advisorStop } = useDemo()
  const [notice, setNotice] = useState('')

  const pending = approvals.filter((a) => a.status === 'open')
  const decided = approvals.filter((a) => a.status !== 'open')

  const handle = (id: string, title: string, kind: 'approve' | 'reject') => {
    if (advisorStop) return
    if (kind === 'approve') approve(id)
    else reject(id)
    setNotice(
      `${title} — ${kind === 'approve' ? 'onaylandı' : 'reddedildi'} (demo kaydı). ` +
        'Bu bir demo kaydıdır; sipariş, ödeme veya mesaj gönderilmedi.'
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Onay Merkezi</h1>
        <p className="text-muted-foreground">
          Karar sizde olan işlemler. Siz onaylamadan hiçbir dış işlem yapılmaz.
        </p>
      </div>

      <div className="rounded-lg border border-border bg-muted/40 px-4 py-3 flex items-start gap-2.5">
        <Info size={15} className="mt-0.5 shrink-0 text-muted-foreground" />
        <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
          <strong className="text-foreground">Demo davranışı:</strong> Onayla/Reddet yalnızca bu
          ekrandaki demo durumunu değiştirir ve sayfa yenilenince başlangıç durumuna döner.
          Gerçek ödeme, sipariş veya dış mesaj gönderilmez.
        </p>
      </div>

      {advisorStop && (
        <div className="rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-3" role="alert">
          <p className="text-sm font-semibold text-destructive">Danışman durdurması açık (demo)</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Onayla ve Reddet kararları durdurma kaldırılana kadar devre dışıdır. Bu demo, gerçek bir sistemi veya işlemi durdurmaz.
          </p>
        </div>
      )}

      {notice && (
        <div className="rounded-lg border border-primary/30 bg-primary/5 px-4 py-2 text-sm" role="status">
          {notice}
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Bekleyen işlemler ({pending.length})</CardTitle>
          <CardDescription>
            Her kayıtta gerekçe, risk seviyesi, Danışman değerlendirmesi ve sonucu yazar
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {pending.length === 0 && (
              <p className="text-sm text-muted-foreground py-8 text-center">
                Bekleyen işlem yok. Karar verilenler aşağıdaki geçmiş bölümünde.
              </p>
            )}
            {pending.map((a) => (
              <div key={a.id} className="rounded-xl border border-border bg-card overflow-hidden">
                <div className="flex flex-wrap items-start justify-between gap-2 p-4 pb-3 border-b border-border bg-muted/30">
                  <div className="min-w-0">
                    <div className="font-semibold text-foreground">{a.title}</div>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      İsteyen: {a.requestedBy} · {a.requestedByRole} ·{' '}
                      {new Date(a.requestedAt).toLocaleString('tr-TR', {
                        day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit',
                      })}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <Badge variant={RISK_VARIANT[a.risk]}>{RISK_LABELS[a.risk]}</Badge>
                    <Badge variant="warning">{STATUS_LABELS[a.status]}</Badge>
                    <Badge variant="secondary" className="text-xs">
                      {waitTime(a.requestedAt)}
                    </Badge>
                  </div>
                </div>

                <div className="p-4 space-y-3">
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    <div>
                      <div className="text-[11px] uppercase tracking-wide text-muted-foreground">Kapsam</div>
                      <div className="text-sm font-medium text-foreground">{a.scope}</div>
                    </div>
                    <div>
                      <div className="text-[11px] uppercase tracking-wide text-muted-foreground">Tutar</div>
                      <div className="text-sm font-medium text-foreground">
                        {a.amount ? a.amount.toLocaleString('tr-TR') + ' TL' : '—'}
                      </div>
                    </div>
                    <div className="col-span-2 sm:col-span-1">
                      <div className="text-[11px] uppercase tracking-wide text-muted-foreground">Onaylayan</div>
                      <div className="text-sm font-medium text-foreground">İşletme Yetkilisi (siz)</div>
                    </div>
                  </div>

                  <div className="rounded-md bg-muted/50 p-3">
                    <div className="text-xs font-semibold text-foreground mb-1">Neden onayınıza geldi</div>
                    <p className="text-xs text-muted-foreground leading-relaxed">{a.reason}</p>
                  </div>

                  <div className="rounded-md border border-amber-200 bg-amber-50 p-3">
                    <div className="text-xs font-semibold text-amber-900 mb-1 flex items-center gap-1.5">
                      <ShieldCheck size={12} /> Danışman değerlendirmesi
                    </div>
                    <p className="text-xs text-amber-900/90 leading-relaxed">{a.advisorNote}</p>
                  </div>

                  <div className="rounded-md border border-border p-3">
                    <div className="text-xs font-semibold text-foreground mb-1 flex items-center gap-1.5">
                      <ArrowRight size={12} /> Kararınızın sonucu
                    </div>
                    <p className="text-xs text-muted-foreground leading-relaxed">{a.effect}</p>
                  </div>

                  <div className="flex items-center gap-2 pt-1">
                    <Button disabled={Boolean(advisorStop)} onClick={() => handle(a.id, a.title, 'approve')}>Onayla</Button>
                    <Button
                      variant="outline"
                      className="text-destructive"
                      disabled={Boolean(advisorStop)}
                      onClick={() => handle(a.id, a.title, 'reject')}
                    >
                      Reddet
                    </Button>
                  </div>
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
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>İşlem</TableHead>
                <TableHead className="text-right">İsteyen</TableHead>
                <TableHead className="text-right">Tutar</TableHead>
                <TableHead className="text-right">Durum</TableHead>
                <TableHead className="text-right">Karar</TableHead>
                <TableHead className="text-right">Süre</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {decided.length === 0 && (
                <TableRow>
                  <TableCell colSpan={6} className="text-center text-muted-foreground py-6">
                    Henüz karar verilmedi.
                  </TableCell>
                </TableRow>
              )}
              {decided.map((a) => (
                <TableRow key={a.id}>
                  <TableCell className="font-medium">{a.title}</TableCell>
                  <TableCell className="text-right">{a.requestedBy}</TableCell>
                  <TableCell className="text-right whitespace-nowrap">
                    {a.amount ? a.amount.toLocaleString('tr-TR') + ' TL' : '—'}
                  </TableCell>
                  <TableCell className="text-right">
                    <Badge variant={a.status === 'approved' ? 'success' : 'destructive'}>
                      {STATUS_LABELS[a.status]}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right text-muted-foreground text-xs whitespace-nowrap">
                    {a.decidedBy ?? '—'}
                    {a.decidedAt
                      ? ` · ${new Date(a.decidedAt).toLocaleString('tr-TR', {
                          day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit',
                        })}`
                      : ''}
                  </TableCell>
                  <TableCell className="text-right text-muted-foreground text-xs whitespace-nowrap">
                    {processTime(a.requestedAt, a.decidedAt)}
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
