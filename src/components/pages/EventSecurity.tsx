import { useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/Table'
import { Button } from '@/components/ui/Button'
import { ShieldCheck, AlertTriangle, Clock, Cloud, Activity, Search } from 'lucide-react'
import { AUDIT_LOG } from '@/data/demoData'

const EVENT_LABELS: Record<string, string> = {
  'task.create.allowed': 'Görev oluşturuldu',
  'task.create.requested': 'Görev oluşturma onayı bekleniyor',
  'task.cancel.allowed': 'Görev iptal edildi',
  'task.cancel.denied': 'Görev iptali reddedildi',
  'task.cancel.requested_approval': 'Görev iptal onayı bekleniyor',
  'advisor_stop.apply': 'Danışman durdurma uygulandı',
  'advisor_stop.clear': 'Danışman durdurma kaldırıldı',
  'security.breach': 'Güvenlik ihlali',
  'policy.denial': 'Politika reddi',
  'agent.offline': 'Ajan çevrimdışı',
  'agent.online': 'Ajan çevrimiçi',
}

const EVENT_TYPE_LABELS: Record<string, string> = {
  'task.create.allowed': 'Görev',
  'task.create.requested': 'Görev',
  'task.cancel.allowed': 'Görev',
  'task.cancel.denied': 'Görev',
  'task.cancel.requested_approval': 'Görev',
  'advisor_stop.apply': 'Güvenlik',
  'advisor_stop.clear': 'Güvenlik',
  'security.breach': 'Güvenlik',
  'policy.denial': 'Politika',
  'agent.offline': 'Ajan',
  'agent.online': 'Ajan',
}

const SEVERITY_LABELS: Record<string, string> = {
  low: 'Düşük',
  medium: 'Orta',
  high: 'Yüksek',
  critical: 'Kritik',
}

const SEVERITY_VARIANT: Record<string, 'secondary' | 'warning' | 'destructive'> = {
  low: 'secondary',
  medium: 'warning',
  high: 'destructive',
  critical: 'destructive',
}

export default function EventSecurityPage() {
  const [typeFilter, setTypeFilter] = useState<string>('all')
  const [severityFilter, setSeverityFilter] = useState<string>('all')

  const events = AUDIT_LOG.map((e) => ({
    id: e.id,
    type: e.action,
    typeLabel: EVENT_LABELS[e.action] ?? e.action,
    typeGroup: EVENT_TYPE_LABELS[e.action] ?? 'Diğer',
    severity: mapSeverity(e.action),
    source: e.actor,
    time: new Date(e.at).toLocaleString('tr-TR', {
      day: '2-digit',
      month: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    }),
    result: e.result,
    target: e.target,
  }))

  const filtered = events.filter((e) => {
    if (typeFilter !== 'all' && e.typeGroup !== typeFilter) return false
    if (severityFilter !== 'all' && e.severity !== severityFilter) return false
    return true
  })

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Olay ve Güvenlik Merkezi</h1>
          <p className="text-muted-foreground">
            Danışman durdurma, politika reddi, güvenlik ihlali ve agent olayları.
            Veriler demo denetim kaydından gelir; gerçek sistem bağlantısı yoktur.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={typeFilter}
            onChange={(ev) => setTypeFilter(ev.target.value)}
            className="h-10 rounded-mobi-sm border border-input bg-input px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <option value="all">Tüm türler</option>
            <option value="Görev">Görev</option>
            <option value="Güvenlik">Güvenlik</option>
            <option value="Politika">Politika</option>
            <option value="Ajan">Ajan</option>
          </select>
          <select
            value={severityFilter}
            onChange={(ev) => setSeverityFilter(ev.target.value)}
            className="h-10 rounded-mobi-sm border border-input bg-input px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <option value="all">Tüm önemler</option>
            <option value="low">Düşük</option>
            <option value="medium">Orta</option>
            <option value="high">Yüksek</option>
            <option value="critical">Kritik</option>
          </select>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Olay akışı</CardTitle>
          <CardDescription>
            Danışman durdurma, politika reddi ve güvenlik olayları zaman sırasıyla.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-24">Zaman</TableHead>
                  <TableHead>Tür</TableHead>
                  <TableHead className="text-right">Önem</TableHead>
                  <TableHead>Kaynak</TableHead>
                  <TableHead className="text-right">İşlem</TableHead>
                  <TableHead className="text-right">Hedef</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center text-muted-foreground py-8">
                      Eşleşen olay yok.
                    </TableCell>
                  </TableRow>
                )}
                {filtered.map((e) => (
                  <TableRow key={e.id}>
                    <TableCell className="text-muted-foreground text-xs whitespace-nowrap">
                      {e.time}
                    </TableCell>
                    <TableCell className="font-medium text-foreground">
                      {e.typeLabel}
                      <Badge variant="secondary" className="ml-2 text-xs">
                        {e.typeGroup}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <Badge variant={SEVERITY_VARIANT[e.severity]} className="text-xs">
                        {SEVERITY_LABELS[e.severity]}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-muted-foreground text-xs whitespace-nowrap">
                      {e.source}
                    </TableCell>
                    <TableCell className="text-right whitespace-nowrap">
                      {e.result.length > 60 ? `${e.result.slice(0, 60)}…` : e.result}
                    </TableCell>
                    <TableCell className="text-right text-muted-foreground text-xs whitespace-nowrap">
                      {e.target}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      <Card className="rounded-lg border border-destructive/20 bg-destructive/5 p-4">
        <CardHeader>
          <CardTitle className="text-base">Danışman durdurma kuralı (MAI-01 R09)</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          <p className="text-sm text-muted-foreground">
            Danışman, riskli veya yetkisiz işlemi durdurabilir. Yönetici bu durdurmayı
            tek başına kaldıramaz; yalnızca önceden yetkilendirilmiş insan kaldırabilir.
            Her iki işlem de denetim kaydına yazılır.
          </p>
          <div className="flex flex-wrap gap-2 pt-2">
            <Badge variant="destructive" className="text-xs">
              Danışman durdurması: Onay gerektirmez, çağrı anında uygulanır
            </Badge>
            <Badge variant="warning" className="text-xs">
              Durdurma kaldırma: Yalnızca yetkili insan onayıyla
            </Badge>
          </div>
        </CardContent>
      </Card>

      <Card className="bg-muted/40 p-4">
        <CardContent className="pt-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="text-sm text-muted-foreground">
              Kim ne yapıyor, yetkisi nerede bitiyor? AI Çalışanlar ekranında
              çalışanların yetki sınırları gösterilir.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

function mapSeverity(action: string): 'low' | 'medium' | 'high' | 'critical' {
  switch (action) {
    case 'advisor_stop.apply':
    case 'security.breach':
      return 'critical'
    case 'advisor_stop.clear':
    case 'policy.denial':
      return 'high'
    case 'task.cancel.denied':
    case 'task.cancel.requested_approval':
      return 'medium'
    default:
      return 'low'
  }
}
