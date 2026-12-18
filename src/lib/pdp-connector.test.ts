import { describe, it, afterEach } from 'node:test'
import assert from 'node:assert'
import {
  PDPConnector,
  type PolicyDecisionRequest,
  PDP_RULES,
} from './pdp-connector.ts'

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

const originalFetch = globalThis.fetch

afterEach(() => {
  globalThis.fetch = originalFetch
})

describe('PDPConnector', () => {
  const baseUrl = 'https://ma01.demo.example.com'
  const tenantId = 'tenant-ornek-mobilya'
  const agentId = 'agent-satis-asistan'

  it('Oluşturulur ve PDP_RULES kataloğunu içerir', () => {
    const connector = new PDPConnector({ baseUrl, tenantId, agentId })
    assert.ok(connector instanceof PDPConnector)
    assert.strictEqual(PDP_RULES.R01, 'manifest_gate')
    assert.strictEqual(PDP_RULES.R09, 'advisor_stop')
    assert.strictEqual(PDP_RULES.R14, 'critical_approval')
    assert.strictEqual(PDP_RULES.R16, 'budget')
  })

  it('Geçersiz tenant_id ile hata fırlatır', () => {
    assert.throws(
      () => new PDPConnector({ baseUrl, tenantId: '', agentId }),
      /Geçersiz tenant_id/
    )
  })

  it('Geçersiz agent_id ile hata fırlatır', () => {
    assert.throws(
      () => new PDPConnector({ baseUrl, tenantId, agentId: '' }),
      /Geçersiz agent_id/
    )
  })

  function stubFetch(response: Response): void {
    globalThis.fetch = () => Promise.resolve(response)
  }

  function stubFetchReject(error: unknown): void {
    globalThis.fetch = () => Promise.reject(error)
  }

  function stubFetchNever(): void {
    globalThis.fetch = (_url: string, init?: RequestInit) => {
      return new Promise<Response>((_resolve, reject) => {
        const signal = init?.signal
        if (signal?.aborted) {
          reject(new Error('fetch iptal edildi'))
          return
        }
        signal?.addEventListener(
          'abort',
          () => reject(new Error('fetch iptal edildi')),
          { once: true }
        )
        // MAI-01 yanıt vermez; konnektör zaman aşımına uğradıktan sonra fail-closed döner
      })
    }
  }

  it('ALLOW kararını doğru işler', async () => {
    stubFetch(
      jsonResponse({
        decision: 'ALLOW',
        reason_code: 'R01',
        approval_required: false,
        approval_reference: null,
        audit_reference: 'audit-123',
      })
    )
    const connector = new PDPConnector({ baseUrl, tenantId, agentId })
    const result = await connector.decide('read', 'crm.deals')
    assert.strictEqual(result.decision, 'ALLOW')
    assert.strictEqual(result.source, 'pdp')
    assert.strictEqual(result.audit_reference, 'audit-123')
  })

  it('DENY kararını doğru işler', async () => {
    stubFetch(
      jsonResponse({
        decision: 'DENY',
        reason_code: 'R04',
        approval_required: false,
        approval_reference: null,
        audit_reference: 'audit-456',
      })
    )
    const connector = new PDPConnector({ baseUrl, tenantId, agentId })
    const result = await connector.decide('write', 'erp.budget')
    assert.strictEqual(result.decision, 'DENY')
    assert.strictEqual(result.reason_code, 'R04')
    assert.strictEqual(result.source, 'pdp')
  })

  it('REQUIRE_APPROVAL kararını doğru işler', async () => {
    stubFetch(
      jsonResponse({
        decision: 'REQUIRE_APPROVAL',
        reason_code: 'R14',
        approval_required: true,
        approval_reference: 'approval-789',
        audit_reference: 'audit-789',
      })
    )
    const connector = new PDPConnector({ baseUrl, tenantId, agentId })
    const result = await connector.decide('payment', 'invoice.1000')
    assert.strictEqual(result.decision, 'REQUIRE_APPROVAL')
    assert.strictEqual(result.approval_required, true)
    assert.strictEqual(result.approval_reference, 'approval-789')
    assert.strictEqual(result.source, 'pdp')
  })

  it('MAI-01 ulaşılamadığında fail-closed ile DENY döner', async () => {
    stubFetchReject(new TypeError('Failed to fetch'))
    const connector = new PDPConnector({ baseUrl, tenantId, agentId })
    const result = await connector.decide('read', 'crm.deals')
    assert.strictEqual(result.decision, 'DENY')
    assert.strictEqual(result.source, 'fail-closed')
    assert.strictEqual(result.reason_code, 'pdp_unreachable')
  })

  it('Zaman aşımında fail-closed ile DENY döner', async () => {
    stubFetchNever()
    const connector = new PDPConnector({ baseUrl, tenantId, agentId })
    const result = await connector.decide('read', 'crm.deals')
    assert.strictEqual(result.decision, 'DENY')
    assert.strictEqual(result.source, 'fail-closed')
  })

  it('Geçersiz yanıt gövdesinde fail-closed ile DENY döner', async () => {
    stubFetch(jsonResponse({ decision: 'INVALID' }))
    const connector = new PDPConnector({ baseUrl, tenantId, agentId })
    const result = await connector.decide('read', 'crm.deals')
    assert.strictEqual(result.decision, 'DENY')
    assert.strictEqual(result.source, 'fail-closed')
    assert.strictEqual(result.reason_code, 'pdp_invalid_response')
  })

  it('MAI-01 hata yanıtında fail-closed ile DENY döner', async () => {
    stubFetch(jsonResponse({ error: 'internal error' }, 500))
    const connector = new PDPConnector({ baseUrl, tenantId, agentId })
    const result = await connector.decide('read', 'crm.deals')
    assert.strictEqual(result.decision, 'DENY')
    assert.strictEqual(result.source, 'fail-closed')
  })

  it('İstek gövdesinde tenant_id ve agent_id gönderir', async () => {
    let capturedBody: PolicyDecisionRequest | null = null
    const fetchStub: typeof fetch = (input: RequestInfo | URL, init?: RequestInit) => {
      capturedBody = JSON.parse((init?.body as string) ?? '{}') as PolicyDecisionRequest
      return Promise.resolve(
        jsonResponse({
          decision: 'ALLOW',
          reason_code: 'R01',
          approval_required: false,
          approval_reference: null,
          audit_reference: 'audit-x',
        })
      )
    }
    globalThis.fetch = fetchStub
    const connector = new PDPConnector({ baseUrl, tenantId, agentId })
    await connector.decide('read', 'crm.deals')
    assert.ok(capturedBody)
    if (!capturedBody) assert.fail('İstek gövdesi yakalanamadı')
    assert.strictEqual(capturedBody.tenant_id, tenantId)
    assert.strictEqual(capturedBody.agent_id, agentId)
    assert.strictEqual(capturedBody.action, 'read')
    assert.strictEqual(capturedBody.resource, 'crm.deals')
    assert.ok(capturedBody.request_id)
    assert.strictEqual(capturedBody.policy_version, '1.0.0')
  })

  it('Boş eylem ile fail-closed ile DENY döner', async () => {
    const connector = new PDPConnector({ baseUrl, tenantId, agentId })
    const result = await connector.decide('', 'crm.deals')
    assert.strictEqual(result.decision, 'DENY')
    assert.strictEqual(result.source, 'fail-closed')
    assert.strictEqual(result.reason_code, 'unknown_action')
  })
})
