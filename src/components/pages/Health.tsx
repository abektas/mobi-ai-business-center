import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/Table'
import { Button } from '@/components/ui/Button'
import { ShieldCheck, Cloud, Clock, Activity, RefreshCw, AlertTriangle } from 'lucide-react'
import { HealthApi } from '@/lib/health-api'

const STATUS_LABELS: Record<string, string> = {
  online: 'Çevrimiçi',
  offline: 'Çevrimdışı',
}

const STATUS_VARIANT: Record<string, 'success' | 'warning' | 'destructive' | 'secondary'> = {
  online: 'success',
  offline: 'destructive',
}

const HEALTH_STATUS_LABELS: Record<string, string> = {
  healthy: 'Sağlıklı',
  degraded: 'Degraded',
  unhealthy: 'Sağlıksız',
}

export default function HealthPage() {
  const healthApi = new HealthApi({
    tenantId: 'demo-tenant',
    installationId: 'inst-demo-001',
  })

  healthApi.recordHermesHeartbeat()
  healthApi.recordMai01Contact()
  healthApi.recordApiContact()

  const health = healthApi.checkHealth('demo-tenant')

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Sistem Sağlığı</h1>
          <p className="text-muted-foreground">
            Hermes Agent, MAI-01 PDP ve Cloudflare bağlantısı durumu. Bu ekran sadece
            yönetim metaverisi gösterir; şirket verisi, mesaj veya dosya içeriği içermiyor.
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            healthApi.recordHermesHeartbeat()
            healthApi.recordMai01Contact()
            healthApi.recordApiContact()
          }}
        >
          <RefreshCw size={14} className="mr-2" /> Yenile
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Genel durum</CardTitle>
          <CardDescription>
            Tüm bileşenlerin toplamı bu etikete yansıtır. MAI-01 veya Hermes çevrimdışıysa
            sistem sağlıklı gösterilmez.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-4 py-4">
            <div className="text-center">
              <div className={`text-2xl font-bold ${statusColor(health.status)}`}>
                {health.status}
              </div>
              <div className="text-xs text-muted-foreground">Genel durum</div>
            </div>
            <div className="h-px w-1 bg-border mx-2" />
            <div className="text-center">
              <div className={`text-2xl font-bold ${statusColor(health.security_status)}`}>
                {health.security_status}
              </div>
              <div className="text-xs text-muted-foreground">Güvenlik</div>
            </div>
            <div className="h-px w-1 bg-border mx-2" />
            <div className="text-center">
              <div className="text-2xl font-bold text-foreground">{health.version}</div>
              <div className="text-xs text-muted-foreground">Sürüm</div>
            </div>
          </div>
          {health.critical_error && (
            <div className="mt-3 rounded-md border border-destructive/20 bg-destructive/5 p-3 text-destructive text-sm">
              <div className="flex items-center gap-2">
                <AlertTriangle size={14} className="text-destructive shrink-0" />
                <span className="font-semibold">{health.critical_error}</span>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Bileşenler</CardTitle>
          <CardDescription>
            Hermes Agent, MAI-01 PDP ve API bağlantısının son durumu.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-1/3">Bileşen</TableHead>
                <TableHead className="text-right w-1/3">Durum</TableHead>
                <TableHead className="text-right w-1/3">Son iletişim</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              <TableRow>
                <TableCell className="font-medium">Hermes Agent</TableCell>
                <TableCell className="text-right">
                  <Badge variant={STATUS_VARIANT[health.hermes.status]}>
                    {STATUS_LABELS[health.hermes.status]}
                  </Badge>
                </TableCell>
                <TableCell className="text-right text-muted-foreground text-xs whitespace-nowrap">
                  {health.hermes.last_seen_at ?? '—'}
                </TableCell>
              </TableRow>
              <TableRow>
                <TableCell className="font-medium">MAI-01 PDP</TableCell>
                <TableCell className="text-right">
                  <Badge variant={STATUS_VARIANT[health.mai01.status]}>
                    {STATUS_LABELS[health.mai01.status]}
                  </Badge>
                </TableCell>
                <TableCell className="text-right text-muted-foreground text-xs whitespace-nowrap">
                  {health.mai01.last_seen_at ?? '—'}
                </TableCell>
              </TableRow>
              <TableRow>
                <TableCell className="font-medium">API bağlantısı</TableCell>
                <TableCell className="text-right">
                  <Badge variant={STATUS_VARIANT[health.api.status]}>
                    {STATUS_LABELS[health.api.status]}
                  </Badge>
                </TableCell>
                <TableCell className="text-right text-muted-foreground text-xs whitespace-nowrap">
                  {health.api.last_seen_at ?? '—'}
                </TableCell>
              </TableRow>
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Card className="rounded-lg border border-border bg-muted/40 p-4">
        <CardContent className="pt-5">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3 text-xs">
            <div className="flex flex-col items-center text-center">
              <ShieldCheck size={16} className="mb-1 shrink-0 text-muted-foreground" />
              <span className="font-medium text-foreground">{health.installation_id}</span>
              <span className="text-muted-foreground">Kurulum kimliği</span>
            </div>
            <div className="flex flex-col items-center text-center">
              <Cloud size={16} className="mb-1 shrink-0 text-muted-foreground" />
              <span className="font-medium text-foreground">{health.tenant_id}</span>
              <span className="text-muted-foreground">Tenant kimliği</span>
            </div>
            <div className="flex flex-col items-center text-center">
              <Clock size={16} className="mb-1 shrink-0 text-muted-foreground" />
              <span className="font-medium text-foreground">{health.checked_at}</span>
              <span className="text-muted-foreground">Kontrol zamanı</span>
            </div>
            <div className="flex flex-col items-center text-center">
              <Activity size={16} className="mb-1 shrink-0 text-muted-foreground" />
              <span className="font-medium text-foreground">{health.version}</span>
              <span className="text-muted-foreground">API sürümü</span>
            </div>
          </div>
          <p className="mt-4 text-xs text-muted-foreground">
            Bu ekran yalnızca sağlık metaverisi gösterir. Şirket dosyası, mesaj içeriği,
            müşteri kaydı ve gizli bilgi burada görünmez.
          </p>
        </CardContent>
      </Card>
    </div>
  )
}

function statusColor(status: string): string {
  switch (status) {
    case 'healthy':
    case 'ok':
      return 'text-green-600'
    case 'degraded':
    case 'warning':
      return 'text-amber-600'
    case 'unhealthy':
    case 'critical':
      return 'text-destructive'
    default:
      return 'text-foreground'
  }
}
