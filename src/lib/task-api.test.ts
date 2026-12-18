import { describe, it, afterEach } from 'node:test'
import assert from 'node:assert'
import { PDPConnector } from './pdp-connector.ts'
import { TaskApi, type CreateTaskRequest } from './task-api.ts'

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

function denyDecision(reason = 'R04'): Response {
  return jsonResponse({
    decision: 'DENY',
    reason_code: reason,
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

describe('TaskApi', () => {
  const baseReq: Omit<CreateTaskRequest, 'requestedBy'> = {
    title: 'Test görevi',
    description: 'Test açıklaması',
    priority: 'medium',
    action: 'read',
    resource: 'crm.deals',
  }

  it('Normal görev oluşturma — ALLOW → open durumunda', async () => {
    globalThis.fetch = () => Promise.resolve(allowDecision())
    const pdp = new PDPConnector({ baseUrl, tenantId: tenantA, agentId: agentA })
    const api = new TaskApi(pdp)

    const result = await api.createTask({
      ...baseReq,
      requestedBy: 'kullanici-1',
    })

    assert.ok(result.task)
    assert.strictEqual(result.error, null)
    assert.strictEqual(result.source, 'pdp')
    assert.strictEqual(result.task!.status, 'open')
    assert.strictEqual(result.task!.tenantId, tenantA)
    assert.strictEqual(result.task!.agentId, agentA)
    assert.strictEqual(result.task!.pdpDecision, 'ALLOW')
  })

  it('Yetkisiz görev oluşturma — DENY → görev oluşturulmaz', async () => {
    globalThis.fetch = () => Promise.resolve(denyDecision())
    const pdp = new PDPConnector({ baseUrl, tenantId: tenantA, agentId: agentA })
    const api = new TaskApi(pdp)

    const result = await api.createTask({
      ...baseReq,
      requestedBy: 'kullanici-1',
    })

    assert.strictEqual(result.task, null)
    assert.ok(result.error)
    assert.strictEqual(result.source, 'pdp')
    assert.strictEqual(api.getStoreSnapshot().length, 0)
  })

  it('REQUIRE_APPROVAL → pending durumunda, onay bekler', async () => {
    globalThis.fetch = () => Promise.resolve(requireApprovalDecision())
    const pdp = new PDPConnector({ baseUrl, tenantId: tenantA, agentId: agentA })
    const api = new TaskApi(pdp)

    const result = await api.createTask({
      ...baseReq,
      requestedBy: 'kullanici-1',
    })

    assert.ok(result.task)
    assert.strictEqual(result.task!.status, 'pending')
    assert.strictEqual(result.task!.approvalStatus, 'pending')
    assert.strictEqual(result.task!.approvalReference, 'approval-123')
    assert.strictEqual(api.getStoreSnapshot().length, 1)
  })

  it('Tenant izolasyonu — tenant B task A\'ya erişemez', async () => {
    globalThis.fetch = () => Promise.resolve(allowDecision())
    const pdpA = new PDPConnector({ baseUrl, tenantId: tenantA, agentId: agentA })
    const apiA = new TaskApi(pdpA)
    const pdpB = new PDPConnector({ baseUrl, tenantId: tenantB, agentId: agentA })
    const apiB = new TaskApi(pdpB)

    await apiA.createTask({ ...baseReq, requestedBy: 'kullanici-1' })
    assert.strictEqual(apiA.getStoreSnapshot().length, 1)
    assert.strictEqual(apiB.getStoreSnapshot().length, 0)

    const task = apiA.getStoreSnapshot()[0]
    const fetchedByB = apiB.getTask(task.id, 'kullanici-1')
    assert.strictEqual(fetchedByB, null)
  })

  it('Başka tenant\'ın görevini iptal etme girişimi → reddedilir', async () => {
    globalThis.fetch = () => Promise.resolve(allowDecision())
    const pdpA = new PDPConnector({ baseUrl, tenantId: tenantA, agentId: agentA })
    const apiA = new TaskApi(pdpA)
    const pdpB = new PDPConnector({ baseUrl, tenantId: tenantB, agentId: agentA })
    const apiB = new TaskApi(pdpB)

    const task = (await apiA.createTask({ ...baseReq, requestedBy: 'kullanici-1' })).task!
    const cancelResult = await apiB.cancelTask(task.id, 'kullanici-b')

    assert.strictEqual(cancelResult.ok, false)
    assert.ok(cancelResult.error)
    assert.strictEqual(cancelResult.source, 'local')

    const stillOpen = apiA.getTask(task.id, 'kullanici-1')
    assert.strictEqual(stillOpen?.status, 'open')
  })

  it('MAI-01 bağlantı hatası → fail-closed DENY, görev oluşturulmaz', async () => {
    globalThis.fetch = () => Promise.reject(new TypeError('Failed to fetch'))
    const pdp = new PDPConnector({ baseUrl, tenantId: tenantA, agentId: agentA })
    const api = new TaskApi(pdp)

    const result = await api.createTask({ ...baseReq, requestedBy: 'kullanici-1' })

    assert.strictEqual(result.task, null)
    assert.strictEqual(result.source, 'fail-closed')
    assert.strictEqual(api.getStoreSnapshot().length, 0)
  })

  it('Yetkisiz iptal — olmayan görev', async () => {
    globalThis.fetch = () => Promise.resolve(allowDecision())
    const pdp = new PDPConnector({ baseUrl, tenantId: tenantA, agentId: agentA })
    const api = new TaskApi(pdp)

    const result = await api.cancelTask('non-existent-id', 'kullanici-1')
    assert.strictEqual(result.ok, false)
    assert.strictEqual(result.error, 'Görev bulunamadı')
  })

  it('Görev durum geçişleri — open → cancelled', async () => {
    globalThis.fetch = () => Promise.resolve(allowDecision())
    const pdp = new PDPConnector({ baseUrl, tenantId: tenantA, agentId: agentA })
    const api = new TaskApi(pdp)

    const task = (await api.createTask({ ...baseReq, requestedBy: 'kullanici-1' })).task!
    assert.strictEqual(task.status, 'open')

    const cancelResult = await api.cancelTask(task.id, 'kullanici-1')
    assert.strictEqual(cancelResult.ok, true)
    assert.strictEqual(cancelResult.source, 'pdp')

    const cancelled = api.getTask(task.id, 'kullanici-1')
    assert.strictEqual(cancelled?.status, 'cancelled')
    assert.strictEqual(cancelled?.cancelledBy, 'kullanici-1')
    assert.ok(cancelled?.cancelledAt)
  })

  it('İptal edilmiş görev tekrar iptal edilemez', async () => {
    globalThis.fetch = () => Promise.resolve(allowDecision())
    const pdp = new PDPConnector({ baseUrl, tenantId: tenantA, agentId: agentA })
    const api = new TaskApi(pdp)

    const task = (await api.createTask({ ...baseReq, requestedBy: 'kullanici-1' })).task!
    await api.cancelTask(task.id, 'kullanici-1')
    const result2 = await api.cancelTask(task.id, 'kullanici-1')
    assert.strictEqual(result2.ok, false)
    assert.strictEqual(result2.error, 'Görev zaten iptal edilmiş')
  })

  it('Tamamlanmış görev iptal edilemez', async () => {
    globalThis.fetch = () => Promise.resolve(allowDecision())
    const pdp = new PDPConnector({ baseUrl, tenantId: tenantA, agentId: agentA })
    const api = new TaskApi(pdp)

    const task = (await api.createTask({ ...baseReq, requestedBy: 'kullanici-1' })).task!
    const doneTask = { ...task, status: 'done' as const }
    api['store'].tasks.set(task.id, doneTask)

    const result = await api.cancelTask(task.id, 'kullanici-1')
    assert.strictEqual(result.ok, false)
    assert.strictEqual(result.error, 'Tamamlanmış görev iptal edilemez')
  })

  it('Denetim kaydına yazılır — her işlem audited', async () => {
    globalThis.fetch = () => Promise.resolve(allowDecision())
    const pdp = new PDPConnector({ baseUrl, tenantId: tenantA, agentId: agentA })
    const api = new TaskApi(pdp)

    await api.createTask({ ...baseReq, requestedBy: 'kullanici-1' })
    const task = api.getStoreSnapshot()[0]
    assert.ok(task!.auditLog.length > 0)
    assert.ok(task!.auditLog.some((e) => e.action === 'task.create.allowed'))

    await api.cancelTask(task!.id, 'kullanici-1')
    const cancelled = api.getTask(task!.id, 'kullanici-1')
    assert.ok(cancelled!.auditLog.some((e) => e.action === 'task.cancel.allowed'))
  })

  it('Listeleme sadece aynı tenant\'ın görevlerini döner', async () => {
    globalThis.fetch = () => Promise.resolve(allowDecision())
    const pdpA = new PDPConnector({ baseUrl, tenantId: tenantA, agentId: agentA })
    const apiA = new TaskApi(pdpA)
    const pdpB = new PDPConnector({ baseUrl, tenantId: tenantB, agentId: agentA })
    const apiB = new TaskApi(pdpB)

    await apiA.createTask({ ...baseReq, requestedBy: 'k-1' })
    await apiB.createTask({ ...baseReq, requestedBy: 'k-2' })

    assert.strictEqual(apiA.getStoreSnapshot().length, 1)
    assert.strictEqual(apiB.getStoreSnapshot().length, 1)
  })

  describe('Owner iki-kişi kuralı — simülasyon modu (TaskApi.voteOnApproval)', () => {
    function requireApprovalTask(api: TaskApi) {
      globalThis.fetch = () => Promise.resolve(requireApprovalDecision())
      return api.createTask({ ...baseReq, requestedBy: 'kullanici-1' })
    }

    it('İki farklı kullanıcı onayı → görev approved olur', async () => {
      const pdp = new PDPConnector({ baseUrl, tenantId: tenantA, agentId: agentA })
      const api = new TaskApi(pdp, { simulationMode: true })
      const task = (await requireApprovalTask(api)).task!
      assert.strictEqual(task.approvalStatus, 'pending')

      const first = api.approveTask(task.id, 'owner-a')
      assert.strictEqual(first.ok, true)
      assert.strictEqual(api.getTask(task.id, 'owner-a')!.approvalStatus, 'pending')

      const second = api.approveTask(task.id, 'owner-b')
      assert.strictEqual(second.ok, true)

      const updated = api.getTask(task.id, 'owner-a')!
      assert.strictEqual(updated.approvalStatus, 'approved')
      assert.strictEqual(updated.approvalVotes.length, 2)
      assert.ok(updated.approvalVotes.some((v) => v.userId === 'owner-a' && v.decision === 'approved'))
      assert.ok(updated.approvalVotes.some((v) => v.userId === 'owner-b' && v.decision === 'approved'))
    })

    it('Aynı kullanıcı aynı görevi iki kez onaylayamaz → hata, görev pending kalır', async () => {
      const pdp = new PDPConnector({ baseUrl, tenantId: tenantA, agentId: agentA })
      const api = new TaskApi(pdp, { simulationMode: true })
      const task = (await requireApprovalTask(api)).task!

      assert.strictEqual(api.approveTask(task.id, 'owner-a').ok, true)
      assert.strictEqual(api.getTask(task.id, 'x')!.approvalStatus, 'pending')

      const second = api.approveTask(task.id, 'owner-a')
      assert.strictEqual(second.ok, false)
      assert.ok(second.error)
      assert.strictEqual(second.error, 'Aynı kullanıcı aynı görevi iki kez onaylayamaz')
      assert.strictEqual(api.getTask(task.id, 'x')!.approvalStatus, 'pending')
      assert.strictEqual(api.getTask(task.id, 'x')!.approvalVotes.length, 1)
    })

    it('Tek bir onay yeterli değildir → görev pending olarak bekler', async () => {
      const pdp = new PDPConnector({ baseUrl, tenantId: tenantA, agentId: agentA })
      const api = new TaskApi(pdp, { simulationMode: true })
      const task = (await requireApprovalTask(api)).task!

      assert.strictEqual(api.approveTask(task.id, 'owner-a').ok, true)
      assert.strictEqual(api.getTask(task.id, 'x')!.approvalStatus, 'pending')
    })

    it('Tek bir ret yeterlidir → görev rejected olur', async () => {
      const pdp = new PDPConnector({ baseUrl, tenantId: tenantA, agentId: agentA })
      const api = new TaskApi(pdp, { simulationMode: true })
      const task = (await requireApprovalTask(api)).task!

      assert.strictEqual(api.rejectTask(task.id, 'owner-a').ok, true)
      assert.strictEqual(api.getTask(task.id, 'x')!.approvalStatus, 'rejected')
    })

    it('Karar verildikten sonra yeni oy kabul edilmez', async () => {
      const pdp = new PDPConnector({ baseUrl, tenantId: tenantA, agentId: agentA })
      const api = new TaskApi(pdp, { simulationMode: true })
      const task = (await requireApprovalTask(api)).task!

      assert.strictEqual(api.rejectTask(task.id, 'owner-a').ok, true)
      const late = api.approveTask(task.id, 'owner-b')
      assert.strictEqual(late.ok, false)
      assert.ok(late.error)
      assert.strictEqual(api.getTask(task.id, 'x')!.approvalStatus, 'rejected')
    })

    it('Başka tenant’ın görevi bu tenant’ın API’sında görünmez', async () => {
      globalThis.fetch = () => Promise.resolve(requireApprovalDecision())
      const pdpA = new PDPConnector({ baseUrl, tenantId: tenantA, agentId: agentA })
      const apiA = new TaskApi(pdpA, { simulationMode: true })
      const pdpB = new PDPConnector({ baseUrl, tenantId: tenantB, agentId: agentA })
      const apiB = new TaskApi(pdpB, { simulationMode: true })

      const task = (await apiA.createTask({ ...baseReq, requestedBy: 'kullanici-1' })).task!
      assert.strictEqual(apiB.getTask(task.id, 'owner-b'), null)
      assert.strictEqual(apiB.getStoreSnapshot().length, 0)

      // apiB'nin kendi tenant'ına ait bekleyen görevi onay akışına girer
      const ownTask = (await apiB.createTask({ ...baseReq, requestedBy: 'kullanici-1' })).task!
      assert.strictEqual(apiB.approveTask(ownTask.id, 'owner-b').ok, true)
      assert.strictEqual(apiB.getTask(ownTask.id, 'owner-b')!.approvalStatus, 'pending')
    })

    it('REQUIRE_APPROVAL dışı görev onay akışına girmez', async () => {
      globalThis.fetch = () => Promise.resolve(allowDecision())
      const pdp = new PDPConnector({ baseUrl, tenantId: tenantA, agentId: agentA })
      const api = new TaskApi(pdp, { simulationMode: true })
      const task = (await api.createTask({ ...baseReq, requestedBy: 'kullanici-1' })).task!
      assert.strictEqual(task.pdpDecision, 'ALLOW')

      const result = api.approveTask(task.id, 'owner-a')
      assert.strictEqual(result.ok, false)
      assert.ok(result.error)
    })

    it('Simülasyon modu dışında tek onay yeterlidir', async () => {
      globalThis.fetch = () => Promise.resolve(requireApprovalDecision())
      const pdp = new PDPConnector({ baseUrl, tenantId: tenantA, agentId: agentA })
      const api = new TaskApi(pdp) // simulationMode: false
      const task = (await requireApprovalTask(api)).task!

      assert.strictEqual(api.approveTask(task.id, 'owner-a').ok, true)
      assert.strictEqual(api.getTask(task.id, 'x')!.approvalStatus, 'approved')
    })
  })
})
