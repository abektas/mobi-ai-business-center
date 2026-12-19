import { describe, it, afterEach } from 'node:test'
import assert from 'node:assert'
import { PDPConnector } from './pdp-connector.ts'
import { EventApi, type BusinessEvent } from './event-api.ts'

const baseUrl = 'https://ma01.demo.example.com'
const tenantA = 'tenant-ornek-mobilya'
const tenantB = 'tenant-diger-isletme'
const agentA = 'agent-satis-asistan'

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

afterEach(() => {
  globalThis.fetch = undefined
})

function allowDecision(): Response {
  return jsonResponse({
    decision: 'ALLOW',
    reason_code: 'R01',
    approval_required: false,
    approval_reference: null,
    audit_reference: 'audit-allow',
  })
}

function baseEvent(overrides: Partial<BusinessEvent> = {}): BusinessEvent {
  return {
    event_id: 'evt-' + crypto.randomUUID(),
    tenant_id: tenantA,
    agent_id: agentA,
    event_type: 'task.created',
    severity: 'medium',
    occurred_at: new Date().toISOString(),
    source: 'hermes-agent',
    payload: { task_id: 'task-1', task_title: 'Test', action: 'read', resource: 'crm.deals' },
    signature: 'sig-abc123',
    ...overrides,
  }
}

describe('EventApi', () => {
  it('Normal olay bildirimi — MAI-01 ALLOW ile kabul edilir', async () => {
    globalThis.fetch = () => Promise.resolve(allowDecision())
    const pdp = new PDPConnector({ baseUrl, tenantId: tenantA, agentId: agentA })
    const api = new EventApi(pdp)

    const result = await api.reportEvent(baseEvent())

    assert.strictEqual(result.accepted, true)
    assert.strictEqual(result.error, null)
    assert.strictEqual(result.source, 'pdp')
    assert.strictEqual(api.getStoreSnapshot().length, 1)
  })

  it('Tenant ve agent doğrulaması — farklı tenant reddedilir', async () => {
    globalThis.fetch = () => Promise.resolve(allowDecision())
    const pdp = new PDPConnector({ baseUrl, tenantId: tenantA, agentId: agentA })
    const api = new EventApi(pdp)

    const event = baseEvent({ tenant_id: tenantB })
    const result = await api.reportEvent(event)

    assert.strictEqual(result.accepted, false)
    assert.strictEqual(result.error, 'Yetkisiz tenant_id')
    assert.strictEqual(result.source, 'local')
    assert.strictEqual(api.getStoreSnapshot().length, 0)
  })

  it('Agent doğrulaması — farklı agent reddedilir', async () => {
    globalThis.fetch = () => Promise.resolve(allowDecision())
    const pdp = new PDPConnector({ baseUrl, tenantId: tenantA, agentId: agentA })
    const api = new EventApi(pdp)

    const event = baseEvent({ agent_id: 'agent-diger' })
    const result = await api.reportEvent(event)

    assert.strictEqual(result.accepted, false)
    assert.strictEqual(result.error, 'Yetkisiz agent_id')
    assert.strictEqual(api.getStoreSnapshot().length, 0)
  })

  it('Mükerrer olay — aynı event_id ikinci kez gönderilmez', async () => {
    globalThis.fetch = () => Promise.resolve(allowDecision())
    const pdp = new PDPConnector({ baseUrl, tenantId: tenantA, agentId: agentA })
    const api = new EventApi(pdp)

    const event = baseEvent()
    await api.reportEvent(event)
    const result2 = await api.reportEvent(event)

    assert.strictEqual(result2.accepted, true)
    assert.strictEqual(result2.error, null)
    assert.strictEqual(api.getStoreSnapshot().length, 1)
  })

  it('Bozuk olay gövdesi — eksik alanlar reddedilir', async () => {
    globalThis.fetch = () => Promise.resolve(allowDecision())
    const pdp = new PDPConnector({ baseUrl, tenantId: tenantA, agentId: agentA })
    const api = new EventApi(pdp)

    const result = await api.reportEvent({ event_id: 'evt-1' } as any)

    assert.strictEqual(result.accepted, false)
    assert.strictEqual(result.error, 'Geçersiz olay gövdesi')
    assert.strictEqual(api.getStoreSnapshot().length, 0)
  })

  it('Yetkisiz kaynak — source alanı boş ise reddedilir', async () => {
    globalThis.fetch = () => Promise.resolve(allowDecision())
    const pdp = new PDPConnector({ baseUrl, tenantId: tenantA, agentId: agentA })
    const api = new EventApi(pdp)

    const event = baseEvent({ source: '' })
    const result = await api.reportEvent(event)

    assert.strictEqual(result.accepted, false)
    assert.strictEqual(result.error, 'Geçersiz olay gövdesi')
  })

  it('Hassas veri sızıntısı kontrolü — izin verilmeyen payload alanları filtrelenir', async () => {
    globalThis.fetch = () => Promise.resolve(allowDecision())
    const pdp = new PDPConnector({ baseUrl, tenantId: tenantA, agentId: agentA })
    const api = new EventApi(pdp)

    const event = baseEvent({
      payload: {
        task_id: 'task-1',
        customer_name: 'John Doe',
        credit_card: '1234-5678',
        action: 'read',
        resource: 'crm.deals',
      },
    })
    const result = await api.reportEvent(event)

    assert.strictEqual(result.accepted, true)
    const stored = api.getStoreSnapshot()[0]
    assert.ok(stored)
    assert.strictEqual(stored.payload.task_id, 'task-1')
    assert.strictEqual((stored.payload as Record<string, unknown>).customer_name, undefined)
    assert.strictEqual((stored.payload as Record<string, unknown>).credit_card, undefined)
    assert.ok(stored.payload.action)
  })

  it('Bağlantı kesintisi — MAI-01 ulaşılamazsa olay kabul edilmez', async () => {
    globalThis.fetch = () => Promise.reject(new TypeError('Failed to fetch'))
    const pdp = new PDPConnector({ baseUrl, tenantId: tenantA, agentId: agentA })
    const api = new EventApi(pdp)

    const result = await api.reportEvent(baseEvent())

    assert.strictEqual(result.accepted, false)
    assert.strictEqual(result.source, 'fail-closed')
    assert.strictEqual(api.getStoreSnapshot().length, 0)
  })

  it('Danışman durdurma olayı — kabul edilir', async () => {
    globalThis.fetch = () => Promise.resolve(allowDecision())
    const pdp = new PDPConnector({ baseUrl, tenantId: tenantA, agentId: agentA })
    const api = new EventApi(pdp)

    const result = await api.reportEvent(
      baseEvent({ event_type: 'advisor.stop.applied', severity: 'high' })
    )

    assert.strictEqual(result.accepted, true)
    assert.strictEqual(api.getStoreSnapshot()[0]!.event_type, 'advisor.stop.applied')
  })

  it('Cross-tenant erişim — listeleme sadece kendi tenant\'ın olaylarını döner', async () => {
    globalThis.fetch = () => Promise.resolve(allowDecision())
    const pdpA = new PDPConnector({ baseUrl, tenantId: tenantA, agentId: agentA })
    const apiA = new EventApi(pdpA)
    const pdpB = new PDPConnector({ baseUrl, tenantId: tenantB, agentId: agentA })
    const apiB = new EventApi(pdpB)

    await apiA.reportEvent(baseEvent())
    await apiB.reportEvent(baseEvent({ tenant_id: tenantB }))

    assert.strictEqual(apiA.listEvents(tenantA).length, 1)
    assert.strictEqual(apiA.listEvents(tenantB).length, 0)
    assert.strictEqual(apiB.listEvents(tenantB).length, 1)
    assert.strictEqual(apiB.listEvents(tenantA).length, 0)
  })

  it('Güvenlik ihlali olayı — kritik seviyede kabul edilir', async () => {
    globalThis.fetch = () => Promise.resolve(allowDecision())
    const pdp = new PDPConnector({ baseUrl, tenantId: tenantA, agentId: agentA })
    const api = new EventApi(pdp)

    const result = await api.reportEvent(
      baseEvent({
        event_type: 'security.breach',
        severity: 'critical',
        payload: { reason_code: 'R04', error_code: 'unauthorized_access' },
      })
    )

    assert.strictEqual(result.accepted, true)
    assert.strictEqual(api.getStoreSnapshot()[0]!.event_type, 'security.breach')
    assert.strictEqual(api.getStoreSnapshot()[0]!.severity, 'critical')
  })

  it('Politika reddi olayı — policy.denial kabul edilir', async () => {
    globalThis.fetch = () => Promise.resolve(allowDecision())
    const pdp = new PDPConnector({ baseUrl, tenantId: tenantA, agentId: agentA })
    const api = new EventApi(pdp)

    const result = await api.reportEvent(
      baseEvent({
        event_type: 'policy.denial',
        severity: 'high',
        payload: { reason_code: 'R14', decision: 'DENY' },
      })
    )

    assert.strictEqual(result.accepted, true)
    assert.strictEqual(api.getStoreSnapshot()[0]!.event_type, 'policy.denial')
  })
})
