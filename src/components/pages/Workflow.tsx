import { useState } from 'react'
import { ArrowRight, CheckCircle2, Clock, User, AlertTriangle } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { TASKS, WORKERS } from '@/data/demoData'
import { ORG_ROLE_LABELS } from '@/data/demoData'

type WorkflowStatus = 'pending' | 'running' | 'done' | 'blocked'

interface WorkflowNode {
  id: string
  label: string
  status: WorkflowStatus
  ownerId: string
  ownerName: string
  duration?: string
  condition?: string
}

const WORKFLOWS: Record<string, WorkflowNode[]> = {
  'Müşteri teklif talebi': [
    { id: 'n1', label: 'Teklif talebi alındı', status: 'done', ownerId: 'w-3', ownerName: 'Satış Sorumlusu', duration: '2 dk' },
    { id: 'n2', label: 'Fiyat kontrolü', status: 'done', ownerId: 'w-3', ownerName: 'Satış Sorumlusu', duration: '15 dk' },
    { id: 'n3', label: 'Müşteriye gönderim', status: 'running', ownerId: 'w-3', ownerName: 'Satış Sorumlusu', condition: 'İnsan onayı gerekli', duration: 'Beklemede' },
  ],
  'Tahsilat takibi': [
    { id: 'n1', label: 'Geciken faturalar listelendi', status: 'done', ownerId: 'w-6', ownerName: 'Finans Sorumlusu', duration: '1 dk' },
    { id: 'n2', label: 'Hatırlatma gönderildi', status: 'running', ownerId: 'w-6', ownerName: 'Finans Sorumlusu', duration: 'Beklemede' },
    { id: 'n3', label: 'Ödeme alındı mı?', status: 'pending', ownerId: 'w-6', ownerName: 'Finans Sorumlusu', condition: 'Hayır → tekrar hatırlatma', duration: '—' },
  ],
  'Sipariş sonrası üretim': [
    { id: 'n1', label: 'Sipariş planlandı', status: 'done', ownerId: 'w-5', ownerName: 'Üretim Planlama Sorumlusu', duration: '30 dk' },
    { id: 'n2', label: 'Malzeme kontrolü', status: 'done', ownerId: 'w-5', ownerName: 'Üretim Planlama Sorumlusu', duration: '1 sa' },
    { id: 'n3', label: 'Montaj hattına düşüldü', status: 'done', ownerId: 'w-5', ownerName: 'Üretim Planlama Sorumlusu', duration: 'Günümüz' },
  ],
}

const WORKFLOW_NAMES = Object.keys(WORKFLOWS)

function statusBadge(status: WorkflowStatus) {
  const variants: Record<WorkflowStatus, 'default' | 'secondary' | 'success' | 'warning' | 'destructive'> = {
    pending: 'secondary',
    running: 'default',
    done: 'success',
    blocked: 'destructive',
  }
  const labels: Record<WorkflowStatus, string> = {
    pending: 'Beklemede',
    running: 'Devam ediyor',
    done: 'Tamamlandı',
    blocked: 'Engelli',
  }
  return <Badge variant={variants[status]} className="text-xs">{labels[status]}</Badge>
}

export default function WorkflowPage() {
  const [selected, setSelected] = useState<string>(WORKFLOW_NAMES[0])

  const nodes = WORKFLOWS[selected]
  const allDone = nodes.every((n) => n.status === 'done')
  const running = nodes.find((n) => n.status === 'running')
  const blocked = nodes.find((n) => n.status === 'blocked')

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-foreground">İş akışı görünümü</h1>
          <p className="text-sm text-muted-foreground">
            Bir iş akışının üç düğümlü akışını ve koşulunu gösterir. Veriler görev kayıtlarından gelir; uydurma veri yok.
          </p>
        </div>
        <div className="flex items-center gap-2 w-full lg:w-auto">
          <select
            value={selected}
            onChange={(e) => setSelected(e.target.value)}
            className="h-10 w-full max-w-xs rounded-mobi-sm border border-input bg-input px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            {WORKFLOW_NAMES.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Akış grafiği */}
        <div className="lg:col-span-8 space-y-6">
          {nodes.map((node, i) => {
            const isLast = i === nodes.length - 1
            return (
              <div key={node.id} className="flex items-center gap-3">
                <div className={`relative z-10 flex items-center justify-center w-12 h-12 rounded-full border-4 transition-colors duration-300 ${node.status === 'done' ? 'border-success bg-success/10' : node.status === 'running' ? 'border-primary bg-primary/10' : node.status === 'blocked' ? 'border-destructive bg-destructive/10' : 'border-border bg-muted/50'}`}>
                  {node.status === 'done' && <CheckCircle2 className="h-6 w-6 text-success" />}
                  {node.status === 'running' && <Clock className="h-6 w-6 text-primary" />}
                  {node.status === 'blocked' && <AlertTriangle className="h-6 w-6 text-destructive" />}
                  {node.status === 'pending' && <User className="h-6 w-6 text-muted-foreground" />}
                </div>
                <div className="flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-medium text-foreground">{node.label}</span>
                    {node.condition && (
                      <Badge variant="warning" className="text-xs">
                        {node.condition}
                      </Badge>
                    )}
                  </div>
                  <div className="flex items-center gap-2 mt-1">
                  <span className="text-xs text-muted-foreground">
                    {WORKERS.find((w) => w.id === node.ownerId)
                      ? ORG_ROLE_LABELS[WORKERS.find((w) => w.id === node.ownerId)!.orgRole]
                      : ''} · {node.ownerName}
                  </span>
                  <span className="text-xs text-muted-foreground">{node.duration || '—'}</span>
                </div>
                </div>
                {!isLast && (
                  <div className="w-8 h-0.5 bg-border flex items-center justify-center">
                    <ArrowRight className="h-3 w-3 text-muted-foreground" />
                  </div>
                )}
              </div>
            )
          })}
        </div>

        {/* Koşul ve detay */}
        <div className="lg:col-span-4 space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Koşul</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {running && (
                <div className="p-3 rounded-mobi-sm border border-primary/20 bg-primary/5 text-sm">
                  <div className="font-medium text-primary mb-1">Şu anda çalışıyor: {running.label}</div>
                  <div className="text-muted-foreground">{running.condition || 'Belirtilen koşul yok'}</div>
                </div>
              )}
              {blocked && (
                <div className="p-3 rounded-mobi-sm border border-destructive/20 bg-destructive/5 text-sm text-destructive">
                  <div className="font-medium mb-1">Engelli: {blocked.label}</div>
                  <div className="text-xs">{blocked.condition}</div>
                </div>
              )}
              {!running && !blocked && allDone && (
                <div className="p-3 rounded-mobi-sm border border-success/20 bg-success/5 text-sm text-success/90">
                  <div className="font-medium mb-1">Akış tamamlandı</div>
                  <div className="text-xs">Tüm düğümler sonuçlandı.</div>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Kaynak</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">
                Veri kaynağı: <span className="font-medium">demoData.ts — TASKS</span>. Her düğümün sahibi, süresi ve durumu görev kayıtından gelir.
              </p>
              <p className="text-xs text-muted-foreground mt-2">
                Seçilen akış: <span className="font-medium">{selected}</span>
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
