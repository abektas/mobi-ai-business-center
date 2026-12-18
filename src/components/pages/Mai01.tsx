import { useCallback, useState } from 'react'
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  AlertCircle,
  AlertTriangle,
  ShieldAlert,
  RefreshCw,
  Lock,
  Terminal,
  Globe,
  WifiOff,
} from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Switch } from '@/components/ui/Switch'
import { Badge } from '@/components/ui/Badge'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/Card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/Table'
import { Mai01Konnektor, type KonnektorConfig } from '@/lib/mai01-konnektor'
import { HealthStatusName } from '@/lib/health-api'

const DEMO_CONFIG: KonnektorConfig = {
  baseUrl: 'https://ma01.demo.example.com',
  tenantId: 'tenant-ornek-mobilya',
  agentId: 'agent-satis-asistan',
  policyVersion: '1.0.0',
}

const ACTION_RESOURCES: { action: string; resource: string; label: string }[] = [
  { action: 'task.create', resource: 'crm.deals:123', label: 'CRM teklifi oluştur' },
  { action: 'erp:order:create', resource: 'erp:order:999', label: 'ERP siparişi oluştur' },
  { action: 'task.delete', resource: 'crm.deals:5', label: 'CRM kaydı sil' },
  { action: 'read', resource: 'crm.deals:1', label: 'CRM kaydı oku' },
]

function decisionVariant(decision: 'ALLOW' | 'DENY' | 'REQUIRE_APPROVAL' | 'fail-closed' | null) {
  switch (decision) {
    case 'ALLOW':
      return 'success'
    case 'DENY':
    case 'fail-closed':
      return 'destructive'
    case 'REQUIRE_APPROVAL':
      return 'warning'
    default:
      return 'secondary'
  }
}

function healthStatusLabel(status: HealthStatusName) {
  switch (status) {
    case 'healthy':
      return 'Sağlıklı'
    case 'degraded':
      return 'Degradeli'
    case 'unhealthy':
      return 'Sağlıksız'
    default:
      return status
  }
}

export function Mai01Page() {
  const [konnektor] = useState(() => new Mai01Konnektor(DEMO_CONFIG))
  const [tunnelUrl, setTunnelUrl] = useState(DEMO_CONFIG.baseUrl)
  const [accessToken, setAccessToken] = useState('')
  const [tunnelConnected, setTunnelConnected] = useState(false)
  const [simulationMode, setSimulationMode] = useState(true)
  const [tunnelError, setTunnelError] = useState<string | null>(null)

  const [action, setAction] = useState(ACTION_RESOURCES[0].action)
  const [resource, setResource] = useState(ACTION_RESOURCES[0].resource)
  const [taskTitle, setTaskTitle] = useState('')
  const [taskDescription, setTaskDescription] = useState('')
  const [taskPriority, setTaskPriority] = useState<'low' | 'medium' | 'high' | 'critical'>('medium')
  const [requestedBy, setRequestedBy] = useState('demo-operatör')
  const [eventType, setEventType] = useState<'task.created' | 'task.completed' | 'policy.denial' | 'agent.online'>('task.created')
  const [eventPayload, setEventPayload] = useState('{ "task_id": "task-1", "action": "task.create", "resource": "crm.deals:123" }')

  const [decision, setDecision] = useState<{ decision: 'ALLOW' | 'DENY' | 'REQUIRE_APPROVAL'; reason_code: string; source: string; audit_reference: string } | null>(null)
  const [taskResult, setTaskResult] = useState<{ ok: boolean; error: string | null; source: string; taskId: string | null } | null>(null)
  const [eventResult, setEventResult] = useState<{ ok: boolean; error: string | null; source: string; eventId: string | null } | null>(null)
  const [health, setHealth] = useState<HealthStatusName | null>(null)
  const [messages, setMessages] = useState<string[]>([])

  const log = useCallback((text: string) => {
    setMessages((prev) => [`[${new Date().toLocaleTimeString('tr-TR')}] ${text}`, ...prev].slice(0, 50))
  }, [])

  const mod = konnektor.mod()

  const handleTunnelConnect = useCallback(async () => {
    setTunnelError(null)
    try {
      const healthBefore = konnektor.checkHealth()
      setHealth(healthBefore.status)
      log(`Tünel bağlanıyor: ${tunnelUrl} (simülasyon: ${simulationMode})`)
      // Gerçek Cloudflare cloudflared / Access akışı simülasyon modunda sadece
      // bellekte bağlanır; gerçek hesap ve kullanıcı onayı gerekir.
      setTunnelConnected(true)
      log('Tünel bağlantısı kuruldu (simülasyon).')
    } catch (err) {
      setTunnelError(err instanceof Error ? err.message : 'Tünel bağlantı hatası')
      log(`Tünel hatası: ${err}`)
    }
  }, [tunnelUrl, simulationMode, konnektor])

  const handleTunnelDisconnect = useCallback(() => {
    setTunnelConnected(false)
    setHealth(null)
    log('Tünel bağlantısı kesildi.')
  }, [])

  const handlePolicyDecide = useCallback(async () => {
    setDecision(null)
    setTaskResult(null)
    setEventResult(null)
    try {
      const result = await konnektor.policyDecide(action, resource)
      setDecision({
        decision: result.decision,
        reason_code: result.reason_code,
        source: result.source,
        audit_reference: result.audit_reference,
      })
      log(`Politika kararı: ${result.decision} (${result.reason_code}, kaynak: ${result.source})`)
    } catch (err) {
      setTunnelError(err instanceof Error ? err.message : 'Politika kararı hatası')
      log(`Politika hatası: ${err}`)
    }
  }, [action, resource, konnektor])

  const handleCreateTask = useCallback(async () => {
    setTaskResult(null)
    try {
      const result = await konnektor.createTask({
        title: taskTitle,
        description: taskDescription,
        priority: taskPriority,
        action,
        resource,
        requestedBy,
      })
      setTaskResult({
        ok: !!result.task,
        error: result.error,
        source: result.source,
        taskId: result.task?.id ?? null,
      })
      log(`Görev: ${result.task ? 'oluşturuldu (' + result.task.id + ')' : 'reddedildi — ' + result.error} (kaynak: ${result.source})`)
    } catch (err) {
      setTunnelError(err instanceof Error ? err.message : 'Görev oluşturma hatası')
      log(`Görev hatası: ${err}`)
    }
  }, [taskTitle, taskDescription, taskPriority, action, resource, requestedBy, konnektor])

  const handleReportEvent = useCallback(async () => {
    setEventResult(null)
    let payload: Record<string, unknown> = {}
    try {
      payload = JSON.parse(eventPayload || '{}')
    } catch {
      setEventResult({ ok: false, error: 'Geçersiz JSON payload', source: 'local', eventId: null })
      log('Olay: geçersiz JSON payload')
      return
    }
    try {
      const result = await konnektor.reportEvent({
        event_id: 'evt-demo-' + crypto.randomUUID(),
        tenant_id: DEMO_CONFIG.tenantId,
        agent_id: DEMO_CONFIG.agentId,
        event_type: eventType,
        severity: 'medium',
        occurred_at: new Date().toISOString(),
        source: 'mai01-pdp',
        payload,
        signature: 'sig-demo',
      })
      setEventResult({
        ok: result.accepted,
        error: result.error,
        source: result.source,
        eventId: result.event_id,
      })
      log(`Olay: ${result.accepted ? 'kabul edildi' : 'reddedildi — ' + result.error} (kaynak: ${result.source})`)
    } catch (err) {
      setTunnelError(err instanceof Error ? err.message : 'Olay bildirme hatası')
      log(`Olay hatası: ${err}`)
    }
  }, [eventType, eventPayload, konnektor])

  const handleHealth = useCallback(() => {
    const h = konnektor.checkHealth()
    setHealth(h.status)
    log(`Sağlık kontrolü: ${healthStatusLabel(h.status)} (MAI-01: ${h.mai01.status}, API: ${h.api.status})`)
  }, [konnektor])

  const tasks = konnektor.getTasks()
  const events = konnektor.getEvents()
  const history = konnektor.getDecisionGeçmişi()

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-foreground">MAI-01 Konnektör İş Merkezi</h1>
          <p className="text-sm text-muted-foreground">
            PDP Politikası → Görev → Olay → Sağlık iş akışı. Gerçek Cloudflare hesabı yok — simülasyon modunda.
          </p>
        </div>
        <Badge variant={mod.source === 'simülasyon' ? 'warning' : 'success'} className="text-xs">
          {mod.source === 'simülasyon' ? 'SİMÜLASYON MODU' : 'GERÇEK'}
        </Badge>
      </div>

      {/* Uyarı banner — kurallar ve sınırlar */}
      <div className="rounded-md border border-amber-200 bg-amber-50 p-4 text-amber-900 text-sm">
        <AlertTriangle size={14} className="mr-2 shrink-0" />
        <div className="font-semibold mb-1">Simülasyon modu — gerçek bağlantı yok</div>
        <ul className="list-disc pl-4 space-y-1 text-[11px] opacity-90">
          <li>Gerçek Cloudflare hesabı/API anahtarı kullanılmıyor; cloudflared tüneli ve Cloudflare Access token yalnızca kullanıcı onayıyla kurulur.</li>
          <li>MAI-01 PDP gerçek müşteri ortamında çalıştırılmamış; bağlantı yoksa fail-closed DENY uygulanır.</li>
          <li>'owner' iki-kişi kuralı açık soru — rapora yazılacak (Aşama 9 / doküman #9).</li>
          <li>Gerçek ortam testi için kullanıcıdan onay istenmez ve gerçek test yapılmaz.</li>
        </ul>
      </div>

      {/* 1. Tünel ve bağlantı */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Globe size={16} className="shrink-0" />
            <CardTitle className="text-base">1 · Cloudflare Tünel ve Erişim</CardTitle>
          </div>
          <CardDescription>Business Center ↔ MAI-01 müşteri ortamı bağlantısı (simülasyon).</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs text-muted-foreground mb-1">Tünel URL</label>
              <Input value={tunnelUrl} onChange={(e) => setTunnelUrl(e.target.value)} disabled={simulationMode} placeholder="https://ma01.<musteri>.mobiaigw.example.com" />
            </div>
            <div>
              <label className="block text-xs text-muted-foreground mb-1">Cloudflare Access token (sadece var/yok)</label>
              <Input type="password" value={accessToken} onChange={(e) => setAccessToken(e.target.value)} placeholder="••••••••" />
            </div>
            <div className="flex items-end">
              <Switch checked={simulationMode} onCheckedChange={setSimulationMode} label="Simülasyon modu" />
            </div>
            <div className="flex items-end">
              <Button onClick={tunnelConnected ? handleTunnelDisconnect : handleTunnelConnect} variant={tunnelConnected ? 'outline' : 'primary'}>
                {tunnelConnected ? 'Tünülden Çık' : 'Tünüle Bağlan'}
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div className="rounded-md border border-border p-2">
              <span className="block text-muted-foreground">Durum</span>
              <span className={tunnelConnected ? 'text-success font-medium' : 'text-muted-foreground font-medium'}>
                {tunnelConnected ? 'Bağlantı kuruldu' : 'Bağlantı yok'}
              </span>
            </div>
            <div className="rounded-md border border-border p-2">
              <span className="block text-muted-foreground">Mod</span>
              <span className="font-medium">{simulationMode ? 'Simülasyon' : 'Gerçek (onay gerekli)'}</span>
            </div>
            <div className="rounded-md border border-border p-2">
              <span className="block text-muted-foreground">Access token</span>
              <span className="font-medium">{accessToken ? 'Girildi (bellekte)' : 'Yok'}</span>
            </div>
          </div>

          {tunnelError && (
            <div className="rounded-md border border-destructive/20 bg-destructive/5 p-3 text-xs text-destructive">
              <AlertCircle size={12} className="mr-1 shrink-0" /> {tunnelError}
            </div>
          )}

          <p className="text-xs text-muted-foreground mt-2">
            Gerçek modda: cloudflared outbound tünel açar, Cloudflare Access kimlik doğrular, MAI-01 PDP ise
            iş yetkilendirmesini verir. Token kaynak koda yazılmaz.
          </p>
        </CardContent>
      </Card>

      {/* 2. Politika kararı */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Lock size={16} className="shrink-0" />
            <CardTitle className="text-base">2 · MAI-01 Politika Kararı (PDP)</CardTitle>
          </div>
          <CardDescription>Tek eylem için `POST /v1/policy/decide` — fail-closed DENY.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-muted-foreground mb-1">Eylem</label>
              <select
                value={action}
                onChange={(e) => {
                  setAction(e.target.value as string)
                  const match = ACTION_RESOURCES.find((a) => a.action === e.target.value)
                  if (match) setResource(match.resource)
                }}
                className="h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                {ACTION_RESOURCES.map((a) => (
                  <option key={a.action} value={a.action}>{a.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs text-muted-foreground mb-1">Kaynak</label>
              <Input value={resource} onChange={(e) => setResource(e.target.value)} disabled placeholder="crm.deals:123" />
            </div>
          </div>
          <div className="flex items-end gap-2">
            <Button onClick={handlePolicyDecide} disabled={!tunnelConnected}>
              Politika kararı al
            </Button>
            <Button variant="outline" onClick={handleHealth} size="sm">
              Sağlık kontrolü
            </Button>
          </div>

          {decision && (
            <div className="rounded-md p-3 border border-border bg-muted/40">
              <div className="flex items-center justify-between gap-2 mb-1">
                <span className="text-xs font-semibold text-foreground">Karar</span>
                <Badge variant={decisionVariant(decision.decision)} className="text-xs">
                  {decision.decision === 'ALLOW' ? 'İZİN VER' : decision.decision === 'DENY' ? 'RED' : 'İNSAN ONAYI GEREKLİ'}
                </Badge>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-2 text-xs">
                <div>
                  <span className="block text-muted-foreground">Gerekçe</span>
                  <span className="font-medium">{decision.reason_code}</span>
                </div>
                <div>
                  <span className="block text-muted-foreground">Kaynak</span>
                  <span className="font-medium">{decision.source}</span>
                </div>
                <div>
                  <span className="block text-muted-foreground">Denetim ref.</span>
                  <span className="font-medium truncate">{decision.audit_reference}</span>
                </div>
                <div>
                  <span className="block text-muted-foreground">Sağlık</span>
                  <span className={health ? 'font-medium' : 'text-muted-foreground'}>
                    {health ? healthStatusLabel(health) : '—'}
                  </span>
                </div>
              </div>
            </div>
          )}

          <p className="text-xs text-muted-foreground mt-2">
            Bağlantı yoksa veya yanıt geçersizse PDP fail-closed ile <span className="font-medium text-destructive">DENY</span> döner — hiçbir işlem yürütülmez.
          </p>
        </CardContent>
      </Card>

      {/* 3. Görev ve olay */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <Terminal size={16} className="shrink-0" />
              <CardTitle className="text-base">3 · Görev Oluşturma</CardTitle>
            </div>
            <CardDescription>PDP ALLOW çıktığında görev açılır; REQUIRE_APPROVAL ile beklemede kalır.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-muted-foreground mb-1">Başlık</label>
                <Input value={taskTitle} onChange={(e) => setTaskTitle(e.target.value)} placeholder="Örn. CRM teklifi oluştur" />
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">Öncelik</label>
                <select value={taskPriority} onChange={(e) => setTaskPriority(e.target.value as any)} className="h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground">
                  <option value="low">Düşük</option>
                  <option value="medium">Orta</option>
                  <option value="high">Yüksek</option>
                  <option value="critical">Kritik</option>
                </select>
              </div>
            </div>
            <div>
              <label className="block text-xs text-muted-foreground mb-1">Açıklama</label>
              <Input value={taskDescription} onChange={(e) => setTaskDescription(e.target.value)} placeholder="İş akış açıklaması" />
            </div>
            <div>
              <label className="block text-xs text-muted-foreground mb-1">İsteyen</label>
              <Input value={requestedBy} onChange={(e) => setRequestedBy(e.target.value)} placeholder="demo-operatör" />
            </div>
            <div className="flex items-end gap-2">
              <Button onClick={handleCreateTask} disabled={!tunnelConnected || !decision || decision.decision !== 'ALLOW'}>
                Görev oluştur (PDP onaylı)
              </Button>
              <Button variant="outline" size="sm" onClick={() => konnektor.clear()}>
                Temizle
              </Button>
            </div>

            {taskResult && (
              <div className="rounded-md p-3 border border-border bg-muted/40 text-xs">
                <div className="flex items-center justify-between gap-2 mb-1">
                  <span className="font-semibold">Sonuç</span>
                  <Badge variant={taskResult.ok ? 'success' : 'destructive'} className="text-xs">
                    {taskResult.ok ? 'Oluşturuldu' : 'Reddedildi / Beklemede'}
                  </Badge>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <div>
                    <span className="block text-muted-foreground">Kaynak</span>
                    <span className="font-medium">{taskResult.source}</span>
                  </div>
                  <div>
                    <span className="block text-muted-foreground">Görev ID</span>
                    <span className="font-medium truncate">{taskResult.taskId ?? '—'}</span>
                  </div>
                  <div>
                    <span className="block text-muted-foreground">Hata</span>
                    <span className="font-medium">{taskResult.error ?? '—'}</span>
                  </div>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <RefreshCw size={16} className="shrink-0" />
              <CardTitle className="text-base">4 · Olay Bildirimi</CardTitle>
            </div>
            <CardDescription>Müşteri ortamından Business Center'a yönetim metaverisi.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-muted-foreground mb-1">Olay türü</label>
                <select value={eventType} onChange={(e) => setEventType(e.target.value as any)} className="h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground">
                  <option value="task.created">Görev oluşturuldu</option>
                  <option value="task.completed">Görev tamamlandı</option>
                  <option value="policy.denial">Politika red</option>
                  <option value="agent.online">Ajan online</option>
                </select>
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">Payload (JSON)</label>
                <Input value={eventPayload} onChange={(e) => setEventPayload(e.target.value)} placeholder='{ "task_id": "task-1" }' />
              </div>
            </div>
            <div className="flex items-end gap-2">
              <Button onClick={handleReportEvent} disabled={!tunnelConnected}>
                Olayı raporla
              </Button>
            </div>

            {eventResult && (
              <div className="rounded-md p-3 border border-border bg-muted/40 text-xs">
                <div className="flex items-center justify-between gap-2 mb-1">
                  <span className="font-semibold">Sonuç</span>
                  <Badge variant={eventResult.ok ? 'success' : 'destructive'} className="text-xs">
                    {eventResult.ok ? 'Kabul edildi' : 'Reddedildi'}
                  </Badge>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <div>
                    <span className="block text-muted-foreground">Kaynak</span>
                    <span className="font-medium">{eventResult.source}</span>
                  </div>
                  <div>
                    <span className="block text-muted-foreground">Olay ID</span>
                    <span className="font-medium truncate">{eventResult.eventId ?? '—'}</span>
                  </div>
                  <div>
                    <span className="block text-muted-foreground">Hata</span>
                    <span className="font-medium">{eventResult.error ?? '—'}</span>
                  </div>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* 5. Kayıtlar */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Clock size={16} className="shrink-0" />
            <CardTitle className="text-base">5 · Karar Geçmişi, Görevler ve Olaylar</CardTitle>
          </div>
          <CardDescription>Tenant yalıtımı: sadece bu kiracıya ait kayıtlar görünür.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <div className="lg:col-span-2 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-foreground">Politika karar geçmişi</span>
                <Badge variant="secondary" className="text-xs">{history.length} kayıt</Badge>
              </div>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="text-left">Zaman</TableHead>
                      <TableHead className="text-left">Eylem</TableHead>
                      <TableHead className="text-left">Kaynak</TableHead>
                      <TableHead className="text-right">Karar</TableHead>
                      <TableHead className="text-right">Kaynak</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {history.slice(0, 10).map((h) => (
                      <TableRow key={h.at}>
                        <TableCell className="text-xs text-muted-foreground">{new Date(h.at).toLocaleTimeString('tr-TR')}</TableCell>
                        <TableCell className="text-xs font-medium">{h.action}</TableCell>
                        <TableCell className="text-xs text-muted-foreground truncate max-w-[140px]">{h.resource}</TableCell>
                        <TableCell className="text-right">
                          <Badge variant={decisionVariant(h.result.decision)} className="text-xs">{h.result.decision}</Badge>
                        </TableCell>
                        <TableCell className="text-right text-xs text-muted-foreground">{h.result.source}</TableCell>
                      </TableRow>
                    ))}
                    {history.length === 0 && (
                      <TableRow>
                        <TableCell colSpan={5} className="text-center text-muted-foreground py-4">Henüz karar yok.</TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </div>
            </div>
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-foreground">Görevler</span>
                <Badge variant="secondary" className="text-xs">{tasks.length}</Badge>
              </div>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="text-left">Başlık</TableHead>
                      <TableHead className="text-left">Durum</TableHead>
                      <TableHead className="text-left">PDP</TableHead>
                      <TableHead className="text-right">Onay</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {tasks.map((t) => (
                      <TableRow key={t.id}>
                        <TableCell className="text-xs font-medium truncate max-w-[120px]">{t.title}</TableCell>
                        <TableCell className="text-xs">
                          <Badge variant={t.status === 'done' ? 'success' : t.status === 'pending' ? 'warning' : 'secondary'} className="text-xs">{t.status}</Badge>
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground">{t.pdpDecision ?? '—'}</TableCell>
                        <TableCell className="text-right text-xs text-muted-foreground">{t.approvalStatus ?? '—'}</TableCell>
                      </TableRow>
                    ))}
                    {tasks.length === 0 && (
                      <TableRow>
                        <TableCell colSpan={4} className="text-center text-muted-foreground py-4">Henüz görev yok.</TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </div>
            </div>
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-foreground">Olaylar</span>
                <Badge variant="secondary" className="text-xs">{events.length}</Badge>
              </div>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="text-left">Tür</TableHead>
                      <TableHead className="text-left">Şiddet</TableHead>
                      <TableHead className="text-left">Kaynak</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {events.map((e) => (
                      <TableRow key={e.event_id}>
                        <TableCell className="text-xs font-medium">{e.event_type}</TableCell>
                        <TableCell className="text-xs">
                          <Badge variant={e.severity === 'critical' ? 'destructive' : e.severity === 'high' ? 'warning' : 'secondary'} className="text-xs">{e.severity}</Badge>
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground truncate max-w-[140px]">{e.source}</TableCell>
                      </TableRow>
                    ))}
                    {events.length === 0 && (
                      <TableRow>
                        <TableCell colSpan={3} className="text-center text-muted-foreground py-4">Henüz olay yok.</TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </div>
            </div>
          </div>
        </CardContent>
        <CardFooter>
          <span className="text-xs text-muted-foreground">
            Simülasyon: gerçek sunucu yok, fail-closed DENY uygulanır. Gerçek ortam testi için kullanıcı onayı gerekir.
          </span>
        </CardFooter>
      </Card>
    </div>
  )
}
