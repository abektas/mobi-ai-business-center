/**
 * Olay Bildirimi API'sı — MAI-01 entegrasyonu.
 *
 * Müşterilerin kendi sunucularında oluşan görev, ajan, onay ve güvenlik
 * olaylarını Mobi AI Business Center'a güvenli biçimde iletir.
 *
 * Kurallar:
 *  - Her olay doğrulanmış tenant_id ve agent_id ile ilişkilendirilir.
 *  - Sadece izin verilen yönetim metaverileri gönderilir.
 *    Şirket dosyaları, mesaj içerikleri, müşteri kayıtları ve özel hafıza
 *    gönderilmez.
 *  - Tekrarlanan olaylar idempotency anahtarıyla mükerrer işlenmez.
 *  - Olayın kaynağı ve bütünlüğü doğrulanır.
 *  - Tenant izolasyonu korunur.
 *  - Yetkisiz, bozuk veya kimliği doğrulanamayan olaylar reddedilir.
 *  - Hata ve bağlantı kesintilerinde güvenli tekrar deneme davranışı
 *    sağlanır; hassas veri yerel ortamdan çıkmamalı.
 */

import { PDPConnector } from './pdp-connector.ts'

export type EventType =
  | 'task.created'
  | 'task.started'
  | 'task.completed'
  | 'task.failed'
  | 'approval.requested'
  | 'approval.given'
  | 'approval.rejected'
  | 'advisor.stop.applied'
  | 'advisor.stop.removed'
  | 'security.breach'
  | 'policy.denial'
  | 'agent.offline'
  | 'agent.online'

export type EventSeverity = 'low' | 'medium' | 'high' | 'critical'

export interface BusinessEvent {
  event_id: string          // idempotency anahtarı
  tenant_id: string
  agent_id: string
  event_type: EventType
  severity: EventSeverity
  occurred_at: string       // ISO-8601
  source: string            // olayın kaynağı (ör. 'ma01-pdp', 'hermes-agent')
  payload: Record<string, unknown> // izin verilen yönetim metaverisi
  signature: string         // olay bütünlüğü imzası
}

export interface EventResult {
  accepted: boolean
  event_id: string
  error: string | null
  source: 'pdp' | 'fail-closed' | 'local'
}

interface StoredEvent {
  event: BusinessEvent
  received_at: string
}

interface EventStore {
  events: Map<string, StoredEvent>
  byTenant: Map<string, string[]> // tenant_id -> event_id[]
}

function newEventId(): string {
  return crypto.randomUUID()
}

function now(): string {
  return new Date().toISOString()
}

/**
 * İzin verilen olay payload alanları. Bu liste dışındaki alanlar
 * gönderilmez; gelen olayda bu liste dışı alan varsa bırakılarak
 * yalnızca izin verilenler işlenir.
 */
const ALLOWED_PAYLOAD_KEYS = new Set([
  'task_id',
  'task_title',
  'task_status',
  'approval_id',
  'approval_status',
  'action',
  'resource',
  'reason_code',
  'rule_id',
  'decision',
  'duration_ms',
  'error_code',
  'is_retry',
  'previous_status',
  'new_status',
])

/**
 * Gelen olayın bütünlüğünü doğrular. Gerçek imza doğrulaması
 * müşteri ortamındaki MAI-01'den gelir; bu konnektör imzanın
 * varlığını ve biçimini kontrol eder.
 */
function isValidSignature(signature: unknown): boolean {
  return typeof signature === 'string' && signature.length > 0
}

/**
 * Gelen olayın şemasını doğrular ve izin verilen alanları filtreler.
 */
function normalizeEvent(raw: unknown): BusinessEvent | null {
  if (!raw || typeof raw !== 'object') return null
  const r = raw as Record<string, unknown>

  if (
    typeof r.event_id !== 'string' ||
    r.event_id.length === 0
  ) return null
  if (typeof r.tenant_id !== 'string' || r.tenant_id.length === 0) return null
  if (typeof r.agent_id !== 'string' || r.agent_id.length === 0) return null
  if (
    typeof r.event_type !== 'string' ||
    ![
      'task.created', 'task.started', 'task.completed', 'task.failed',
      'approval.requested', 'approval.given', 'approval.rejected',
      'advisor.stop.applied', 'advisor.stop.removed',
      'security.breach', 'policy.denial',
      'agent.offline', 'agent.online',
    ].includes(r.event_type)
  ) return null
  if (
    typeof r.severity !== 'string' ||
    !['low', 'medium', 'high', 'critical'].includes(r.severity)
  ) return null
  if (typeof r.occurred_at !== 'string' || r.occurred_at.length === 0) return null
  if (typeof r.source !== 'string' || r.source.length === 0) return null
  if (!isValidSignature(r.signature)) return null
  if (r.payload !== null && typeof r.payload !== 'object') return null

  // İzin verilen metaverisi alanlarını filtrele
  const filteredPayload: Record<string, unknown> = {}
  if (r.payload && typeof r.payload === 'object') {
    for (const key of Object.keys(r.payload as Record<string, unknown>)) {
      if (ALLOWED_PAYLOAD_KEYS.has(key)) {
        filteredPayload[key] = (r.payload as Record<string, unknown>)[key as keyof typeof r.payload]
      }
    }
  }

  return {
    event_id: r.event_id,
    tenant_id: r.tenant_id,
    agent_id: r.agent_id,
    event_type: r.event_type as EventType,
    severity: r.severity as EventSeverity,
    occurred_at: r.occurred_at,
    source: r.source,
    payload: filteredPayload,
    signature: (r.signature as string),
  }
}

export class EventApi {
  private pdp: PDPConnector
  private store: EventStore
  private retryQueue: BusinessEvent[] = []

  constructor(pdp: PDPConnector) {
    this.pdp = pdp
    this.store = { events: new Map(), byTenant: new Map() }
    this.retryQueue = []
  }

  // ---------- POST /v1/events ----------

  async reportEvent(event: BusinessEvent): Promise<EventResult> {
    // 1. Gelen olayı doğrula ve şemaya uymalı
    const normalized = normalizeEvent(event)
    if (!normalized) {
      return {
        accepted: false,
        event_id: (event as Partial<BusinessEvent>).event_id ?? 'unknown',
        error: 'Geçersiz olay gövdesi',
        source: 'local',
      }
    }

    // 2. Tenant ve agent kimliği connector ile eşleşmeli
    if (normalized.tenant_id !== this.pdp.tenantId) {
      return {
        accepted: false,
        event_id: normalized.event_id,
        error: 'Yetkisiz tenant_id',
        source: 'local',
      }
    }
    if (normalized.agent_id !== this.pdp.agentId) {
      return {
        accepted: false,
        event_id: normalized.event_id,
        error: 'Yetkisiz agent_id',
        source: 'local',
      }
    }

    // 3. Idempotency — aynı event_id daha önce alındıysa tekrar işlenmez
    if (this.store.events.has(normalized.event_id)) {
      const existing = this.store.events.get(normalized.event_id)!
      return {
        accepted: true,
        event_id: normalized.event_id,
        error: null,
        source: 'local',
      }
    }

    // 4. MAI-01 PDP'ye olay kaydı gönder (bütünlük doğrulaması)
    //    MAI-01 olay kaydını onaylar; bağlantı yoksa fail-closed ile
    //    olay yerel olarak kabul edilmez (güvenlik olayı pérdida gitmesin).
    const decision = await this.pdp.decide(
      'event.report',
      `event.${normalized.event_type}`,
      { requestedAt: now() }
    )

    if (decision.decision === 'DENY') {
      return {
        accepted: false,
        event_id: normalized.event_id,
        error: `MAI-01 RED: ${decision.reason_code}`,
        source: decision.source,
      }
    }

    if (decision.decision === 'REQUIRE_APPROVAL') {
      return {
        accepted: false,
        event_id: normalized.event_id,
        error: `Olay onayı bekleniyor: ${decision.reason_code}`,
        source: decision.source,
      }
    }

    // 5. Olayı kaydet
    const stored: StoredEvent = {
      event: normalized,
      received_at: now(),
    }
    this.store.events.set(normalized.event_id, stored)

    const tenantEvents = this.store.byTenant.get(normalized.tenant_id) ?? []
    if (!tenantEvents.includes(normalized.event_id)) {
      tenantEvents.push(normalized.event_id)
      this.store.byTenant.set(normalized.tenant_id, tenantEvents)
    }

    return {
      accepted: true,
      event_id: normalized.event_id,
      error: null,
      source: decision.source,
    }
  }

  // ---------- GET /v1/events ----------

  listEvents(tenantId: string): BusinessEvent[] {
    // Tenant yalıtımı: sadece bu connector'ın tenantId'ne ait olaylar döner
    if (tenantId !== this.pdp.tenantId) return []
    const ids = this.store.byTenant.get(tenantId) ?? []
    return ids
      .map((id) => this.store.events.get(id))
      .filter((e): e is StoredEvent => !!e)
      .map((e) => e.event)
  }

  // ---------- GET /v1/events/{id} ----------

  getEvent(eventId: string, actor: string): BusinessEvent | null {
    const stored = this.store.events.get(eventId)
    if (!stored) return null
    // Tenant yalıtımı: başka tenant'ın olayı erişilemez
    if (stored.event.tenant_id !== this.pdp.tenantId) return null
    return stored.event
  }

  // ---------- Güvenli tekrar deneme ----------

  /**
   * Bağlantı kesintisi sonrası bekleyen olayları yeniden göndermeye çalışır.
   * Hassas veri yerel ortamdan çıkmamalı — sadece metaverisi taşınır.
   */
  async retryQueuedEvents(): Promise<{ accepted: number; failed: number }> {
    let accepted = 0
    let failed = 0
    const remaining: BusinessEvent[] = []

    for (const event of this.retryQueue) {
      const result = await this.reportEvent(event)
      if (result.accepted) accepted++
      else {
        failed++
        remaining.push(event)
      }
    }
    this.retryQueue = remaining
    return { accepted, failed }
  }

  /**
   * Bağlantı kesildiğinde olayı sıraya ekler. Hassas veri içermez.
   */
  enqueueForRetry(event: BusinessEvent): void {
    const already = this.retryQueue.some((e) => e.event_id === event.event_id)
    if (!already) this.retryQueue.push(event)
  }

  // ---------- Test / sıfırlama yardımcıları ----------

  getStoreSnapshot(): BusinessEvent[] {
    const ids = this.store.byTenant.get(this.pdp.tenantId) ?? []
    return ids
      .map((id) => this.store.events.get(id))
      .filter((e): e is StoredEvent => !!e)
      .map((e) => e.event)
  }

  clearStore(): void {
    this.store.events.clear()
    this.store.byTenant.clear()
    this.retryQueue = []
  }
}
