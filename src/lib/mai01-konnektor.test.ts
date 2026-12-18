import { describe, it, afterEach } from 'node:test'
import assert from 'node:assert'
import { Mai01Konnektor } from './mai01-konnektor.ts'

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

function denyDecision(): Response {
  return jsonResponse({
    decision: 'DENY',
    reason_code: 'R04',
    approval_required: false,
    approval_reference: null,
    audit_reference: 'audit-deny',
  })
}

function requireApprovalDecision(): Response {
  return jsonResponse({
    decision: 'REQUIRE_APPROVAL',
    reason_code: 'R14',
    approval_required: true,
    approval_reference: 'approval-123',
    audit_reference: 'audit-req',
  })
}

function baseEvent(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    event_id: 'evt-' + crypto.randomUUID(),
    tenant_id: tenantA,
    agent_id: agentA,
    event_type: 'task.created',
    severity: 'medium',
    occurred_at: new Date().toISOString(),
    source: 'demo-konnektor',
    payload: { task_id: 'task-1', action: 'task.create', resource: 'crm.deals:123' },
    signature: 'sig-demo',
    ...overrides,
  }
}

describe('Mai01Konnektor', () => {
  it('Simülasyon varsayılanı — mod simülasyon, bağlantı yoksa fail-closed DENY', async () => {
    globalThis.fetch = () => Promise.reject(new TypeError('Failed to fetch'))
    const k = new Mai01Konnektor({ baseUrl, tenantId: tenantA, agentId: agentA })

    assert.strictEqual(k.mod().source, 'simülasyon')
    assert.strictEqual(k.mod().online, false)
    assert.ok(k.mod().note.includes('SIMÜLASYON MODU'))

    const decision = await k.policyDecide('task.create', 'crm.deals:123')
    assert.strictEqual(decision.decision, 'DENY')
    assert.strictEqual(decision.source, 'fail-closed')

    const task = await k.createTask({
      title: 'Test',
      description: 'd',
      priority: 'medium',
      action: 'task.create',
      resource: 'crm.deals:123',
      requestedBy: 'k-1',
    })
    assert.strictEqual(task.task, null)
    assert.strictEqual(task.source, 'fail-closed')
    assert.strictEqual(k.getTasks().length, 0)

    const event = await k.reportEvent(baseEvent() as never)
    assert.strictEqual(event.accepted, false)
    assert.strictEqual(event.source, 'fail-closed')
    assert.strictEqual(k.getEvents().length, 0)

    const health = k.checkHealth()
    assert.strictEqual(health.mai01.status, 'offline')
    assert.notStrictEqual(health.status, 'healthy')
  })

  it('MAI-01 ALLOW — görev oluşturulur, olay kabul edilir, kaynak pdp', async () => {
    globalThis.fetch = () => Promise.resolve(allowDecision())
    const k = new Mai01Konnektor({ baseUrl, tenantId: tenantA, agentId: agentA })

    const decision = await k.policyDecide('task.create', 'crm.deals:123')
    assert.strictEqual(decision.decision, 'ALLOW')
    assert.strictEqual(decision.source, 'pdp')
    assert.strictEqual(k.getDecisionGeçmişi().length, 1)

    const task = await k.createTask({
      title: 'Test',
      description: 'd',
      priority: 'medium',
      action: 'task.create',
      resource: 'crm.deals:123',
      requestedBy: 'k-1',
    })
    assert.ok(task.task)
    assert.strictEqual(task.task!.status, 'open')
    assert.strictEqual(task.source, 'pdp')
    assert.strictEqual(k.getTasks().length, 1)

    const event = await k.reportEvent(baseEvent() as never)
    assert.strictEqual(event.accepted, true)
    assert.strictEqual(event.source, 'pdp')
    assert.strictEqual(k.getEvents().length, 1)

    k.setMai01Online()
    const health = k.checkHealth()
    assert.strictEqual(health.mai01.status, 'online')
  })

  it('REQUIRE_APPROVAL — görev beklemede, onay kaydı ile', async () => {
    globalThis.fetch = () => Promise.resolve(requireApprovalDecision())
    const k = new Mai01Konnektor({ baseUrl, tenantId: tenantA, agentId: agentA })

    const task = await k.createTask({
      title: 'Kritik',
      description: 'd',
      priority: 'critical',
      action: 'erp:order:create',
      resource: 'erp:order:999',
      requestedBy: 'k-1',
    })
    assert.ok(task.task)
    assert.strictEqual(task.task!.status, 'pending')
    assert.strictEqual(task.task!.approvalStatus, 'pending')
    assert.strictEqual(task.task!.approvalReference, 'approval-123')
  })

  it('Tenant izolasyonu — A kiracısının görevi B’ye görünmez', async () => {
    globalThis.fetch = () => Promise.resolve(allowDecision())
    const a = new Mai01Konnektor({ baseUrl, tenantId: tenantA, agentId: agentA })
    const b = new Mai01Konnektor({ baseUrl, tenantId: tenantB, agentId: agentA })

    await a.createTask({
      title: 'A görevi',
      description: 'd',
      priority: 'low',
      action: 'read',
      resource: 'crm.deals:1',
      requestedBy: 'k-1',
    })
    assert.strictEqual(a.getTasks().length, 1)
    assert.strictEqual(b.getTasks().length, 0)

    const task = a.getTasks()[0]
    assert.strictEqual(b.getTask(task.id, 'k-1'), null)
  })

  it('İptal akışı — PDP DENY ile iptal reddedilir, kayıt kalır', async () => {
    // Görev oluşturma için PDP ALLOW; görev iptali için PDP DENY döner.
    globalThis.fetch = ((_input: any, init?: any) => {
      const body = init && init.body ? JSON.parse(String(init.body)) : {}
      if (body && body.action === 'task.cancel') {
        return denyDecision()
      }
      return allowDecision()
    }) as any
    const k = new Mai01Konnektor({ baseUrl, tenantId: tenantA, agentId: agentA })

    const task = await k.createTask({
      title: 'Silinecek',
      description: 'd',
      priority: 'low',
      action: 'task.delete',
      resource: 'crm.deals:5',
      requestedBy: 'k-1',
    })
    assert.ok(task.task)
    assert.strictEqual(task.task!.status, 'open')

    const cancel = await k.cancelTask(task.task!.id, 'k-1')
    assert.strictEqual(cancel.ok, false)
    assert.ok(cancel.error)
    const gelen = k.getTask(task.task!.id, 'k-1')
    assert.strictEqual(gelen?.status, 'open')
    assert.ok(gelen?.auditLog.some((e) => e.action === 'task.cancel.denied'))
  })
})
