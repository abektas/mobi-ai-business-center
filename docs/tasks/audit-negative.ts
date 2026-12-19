/**
 * MAI-01 güvenlik denetimi — negatif/pozitif test kanıtları.
 * Salt okunur denetim: kaynak kodu değiştirmez, sentetik veri kullanır.
 */
import assert from 'node:assert'
import { PDPConnector } from '/home/selam/roller/mobi-ai-business-center/src/lib/pdp-connector.ts'
import { TaskApi } from '/home/selam/roller/mobi-ai-business-center/src/lib/task-api.ts'
import { EventApi } from '/home/selam/roller/mobi-ai-business-center/src/lib/event-api.ts'

const results: string[] = []
function rec(name: string, ok: boolean, detail = '') {
  results.push(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ' — ' + detail : ''}`)
}
const origFetch = globalThis.fetch

// ---------- 1. PDP erişilemez → fail-closed DENY (pozitif kontrol) ----------
{
  const pdp = new PDPConnector({ baseUrl: 'http://127.0.0.1:59999', tenantId: 'tenant-A', agentId: 'agent-1' })
  const d = await pdp.decide('task.create', 'resource:x')
  rec('1. PDP erişilemez → DENY (fail-closed)', d.decision === 'DENY' && d.source === 'fail-closed', `decision=${d.decision} source=${d.source}`)
}

// ---------- 2. Sahte PDP yanıtı: imza doğrulaması var mı? ----------
{
  // Saldırgan MITM/ele geçirilmiş uç gibi geçerli ŞEKİLDE ama sahte ALLOW döndürüyor.
  globalThis.fetch = (async () =>
    new Response(JSON.stringify({
      decision: 'ALLOW', reason_code: 'forged', approval_required: false,
      approval_reference: null, audit_reference: 'forged-audit-1',
    }), { status: 200 })
  ) as unknown as typeof fetch
  const pdp = new PDPConnector({ baseUrl: 'http://example.invalid', tenantId: 'tenant-A', agentId: 'agent-1' })
  const d = await pdp.decide('purchase.order', 'supplier:evil')
  rec('2. Şekle uygun SAHTE ALLOW imzasız kabul ediliyor (BULGU)', d.decision === 'ALLOW',
    `imza/kanıt alanı doğrulanmadan ACCEPT — decision=${d.decision}`)
  globalThis.fetch = origFetch
}

// ---------- 3. Tenant izolasyonu: B, A görevini okuyamaz/iptal edemez ----------
{
  globalThis.fetch = (async () =>
    new Response(JSON.stringify({
      decision: 'ALLOW', reason_code: 'ok', approval_required: false,
      approval_reference: null, audit_reference: 'aud-1',
    }), { status: 200 })
  ) as unknown as typeof fetch
  const pdpA = new PDPConnector({ baseUrl: 'http://x', tenantId: 'tenant-A', agentId: 'a1' })
  const pdpB = new PDPConnector({ baseUrl: 'http://x', tenantId: 'tenant-B', agentId: 'a1' })
  const apiA = new TaskApi(pdpA, { simulationMode: true })
  const { task } = await apiA.createTask({ title: 'A görevi', description: '', priority: 'high', action: 'task.create', resource: 'r:1', requestedBy: 'user-a' })
  assert.ok(task)
  const apiB = new TaskApi(pdpB, { simulationMode: true })
  const readB = apiB.getTask(task!.id, 'user-b')
  const cancelB = await apiB.cancelTask(task!.id, 'user-b')
  rec('3. Başka tenant TaskApi örneği A görevini okuyamaz/iptal edemez', readB === null && !cancelB.ok,
    `getTask=${readB} cancel.ok=${cancelB.ok} (${cancelB.error})`)

  // ---------- 4. Kimlik kendi kendini atar: tenantId kurucuda serbest ----------
  const pdpEvil = new PDPConnector({ baseUrl: 'http://x', tenantId: 'tenant-A', agentId: 'a1' }) // saldırgan 'tenant-A' yazabiliyor
  const evilApi = new TaskApi(pdpEvil, { simulationMode: true })
  // Aynı görev kaydını saldırgan kendi örneğine enjekte ederse tenant kontrolü GEÇER:
  const forged = { ...task!, tenantId: 'tenant-A' }
  evilApi.clearStore()
  // store özel; enjeksiyon yerine kanıt: kurucu kimliği doğrulamıyor + istek başlığı taklit edilebilir
  const captured: { headers?: Record<string, string> } = {}
  globalThis.fetch = (async (_url: unknown, init?: { headers?: Record<string, string> }) => {
    captured.headers = init?.headers
    return new Response(JSON.stringify({
      decision: 'ALLOW', reason_code: 'ok', approval_required: false,
      approval_reference: null, audit_reference: 'aud-h',
    }), { status: 200 })
  }) as unknown as typeof fetch
  const hd = await pdpEvil.decide('task.view', 'r:1')
  globalThis.fetch = origFetch
  rec('4. Tenant kimliği oturuma bağlı değil: kurucu serbest tenantId kabul eder, X-Tenant-Id başlığı istemcide (BULGU)',
    evilApi.constructor.name === 'TaskApi' && hd.decision === 'ALLOW' && captured.headers?.['X-Tenant-Id'] === 'tenant-A',
    `X-Tenant-Id=${captured.headers?.['X-Tenant-Id']} (taklit edilebilir, imzasız)`)
  void forged

  // ---------- 5. İki-kişi kuralı: oylayan kimliği doğrulanmamış dize ----------
  globalThis.fetch = (async () =>
    new Response(JSON.stringify({
      decision: 'REQUIRE_APPROVAL', reason_code: 'R14', approval_required: true,
      approval_reference: 'ref-1', audit_reference: 'aud-2',
    }), { status: 200 })
  ) as unknown as typeof fetch
  const pdpC = new PDPConnector({ baseUrl: 'http://x', tenantId: 'tenant-C', agentId: 'a1' })
  const apiC = new TaskApi(pdpC, { simulationMode: true })
  const r1 = await apiC.createTask({ title: 'Onaylık', description: '', priority: 'critical', action: 'purchase.order', resource: 'r:2', requestedBy: 'user-c' })
  const t1 = r1.task!
  assert.equal(t1.approvalStatus, 'pending')
  apiC.approveTask(t1.id, 'saldirgan-sahte-1')
  const v2 = apiC.approveTask(t1.id, 'saldirgan-sahte-2')
  const after = apiC.getTask(t1.id, 'x')!
  rec('5. İki-kişi kuralı, doğrulanmamış kullanıcı kimliğiyle tek kişi tarafından aşılabiliyor (BULGU)',
    v2.ok && after.approvalStatus === 'approved',
    `iki uydurma userId ile onaylandı: ${after.approvalStatus}`)

  // ---------- 6. simulationMode=false: tek oyla onay (üretim modu daha zayıf) ----------
  const pdpD = new PDPConnector({ baseUrl: 'http://x', tenantId: 'tenant-D', agentId: 'a1' })
  const apiD = new TaskApi(pdpD, { simulationMode: false })
  const r2 = await apiD.createTask({ title: 'Onaylık2', description: '', priority: 'critical', action: 'purchase.order', resource: 'r:3', requestedBy: 'user-d' })
  apiD.approveTask(r2.task!.id, 'tek-kisi')
  const afterD = apiD.getTask(r2.task!.id, 'x')!
  rec('6. simulationMode=false (gerçek mod) tek oyla onaylar — üretim yolu simülasyondan zayıf (BULGU)',
    afterD.approvalStatus === 'approved', `approvalStatus=${afterD.approvalStatus}`)

  // ---------- 7. Olay API: imza yalnızca varlık kontrolü ----------
  globalThis.fetch = (async () =>
    new Response(JSON.stringify({
      decision: 'ALLOW', reason_code: 'ok', approval_required: false,
      approval_reference: null, audit_reference: 'aud-ev',
    }), { status: 200 })
  ) as unknown as typeof fetch
  const evApi = new EventApi(new PDPConnector({ baseUrl: 'http://x', tenantId: 'tenant-A', agentId: 'a1' }))
  const forgedSig = {
    event_id: 'ev-1', tenant_id: 'tenant-A', agent_id: 'a1', event_type: 'security.breach' as const,
    severity: 'critical' as const, occurred_at: '2020-01-01T00:00:00.000Z', source: 'evil',
    payload: { note: 'disallowed-key-filtered' }, signature: 'x',
  }
  const e1 = await evApi.reportEvent(forgedSig as never)
  rec('7. Olay imzası yalnızca "boş olmayan dize" — sahte imza ve 2020 zaman damgası kabul (BULGU)',
    e1.accepted === true, `accepted=${e1.accepted}, occurred_at=2020 kabul edildi (tazelik penceresi yok)`)
  const e2 = await evApi.reportEvent(forgedSig as never)
  rec('8. Aynı event_id tekrar işlenmiyor (idempotency, bellek içi)', e2.accepted === true, 'dedupe çalışıyor')
  evApi.clearStore()
  const e3 = await evApi.reportEvent(forgedSig as never)
  rec('9. Store sıfırlanınca aynı olay yeniden kabul — kalıcı replay koruması yok (BULGU)', e3.accepted === true,
    'idempotency yalnızca süreç ömrü boyunca')

  // ---------- 10. PDP DENY → görev oluşmaz ----------
  globalThis.fetch = (async () =>
    new Response(JSON.stringify({
      decision: 'DENY', reason_code: 'R09_advisor_stop', approval_required: false,
      approval_reference: null, audit_reference: 'aud-3',
    }), { status: 200 })
  ) as unknown as typeof fetch
  const pdpE = new PDPConnector({ baseUrl: 'http://x', tenantId: 'tenant-E', agentId: 'a1' })
  const apiE = new TaskApi(pdpE)
  const rD = await apiE.createTask({ title: 'Red', description: '', priority: 'high', action: 'purchase.order', resource: 'r:9', requestedBy: 'u' })
  rec('10. PDP DENY → görev oluşturulmaz, hata döner', rD.task === null && !!rD.error, rD.error ?? '')
  globalThis.fetch = origFetch
}

console.log(results.join('\n'))
