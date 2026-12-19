import { describe, it, afterEach } from 'node:test'
import assert from 'node:assert'
import { HealthApi, type HealthStatus } from './health-api.ts'

const tenantA = 'tenant-ornek-mobilya'

function makeApi() {
  return new HealthApi({ tenantId: tenantA, installationId: 'inst-001' })
}

describe('HealthApi', () => {
  afterEach(() => {
    // no global fetch to reset for this module
  })

  it('Normal çalışma — tüm bileşenler online', () => {
    const api = makeApi()
    api.recordHermesHeartbeat()
    api.recordMai01Contact()
    api.recordApiContact()

    const health = api.checkHealth(tenantA)

    assert.strictEqual(health.tenant_id, tenantA)
    assert.strictEqual(health.installation_id, 'inst-001')
    assert.strictEqual(health.status, 'healthy')
    assert.strictEqual(health.hermes.status, 'online')
    assert.strictEqual(health.mai01.status, 'online')
    assert.strictEqual(health.api.status, 'online')
    assert.strictEqual(health.version, '1.0.0')
    assert.strictEqual(health.critical_error, null)
    assert.strictEqual(health.security_status, 'ok')
    assert.ok(health.checked_at)
  })

  it('Hermes çevrimdışı — degraded', () => {
    const api = makeApi()
    api.recordMai01Contact()
    api.recordApiContact()
    api.setHermesOffline()

    const health = api.checkHealth(tenantA)
    assert.strictEqual(health.status, 'degraded')
    assert.strictEqual(health.hermes.status, 'offline')
  })

  it('MAI-01 çevrimdışı — sistem sağlıklı gösterilmez', () => {
    const api = makeApi()
    api.recordHermesHeartbeat()
    api.recordApiContact()
    api.setMai01Offline()

    const health = api.checkHealth(tenantA)
    assert.strictEqual(health.status, 'degraded')
    assert.strictEqual(health.mai01.status, 'offline')
  })

  it('MAI-01 ve Hermes ikisi de çevrimdışı — unhealthy', () => {
    const api = makeApi()
    api.recordApiContact()
    api.setHermesOffline()
    api.setMai01Offline()

    const health = api.checkHealth(tenantA)
    assert.strictEqual(health.status, 'unhealthy')
  })

  it('Eksik tenant kimliği — hata', () => {
    const api = makeApi()
    assert.throws(() => api.checkHealth(''), /Geçersiz tenant_id/)
    assert.throws(() => api.checkHealth(null as unknown as string), /Geçersiz tenant_id/)
  })

  it('Hatalı tenant kimliği — yetkisiz', () => {
    const api = makeApi()
    assert.throws(() => api.checkHealth('tenant-diger'), /Yetkisiz tenant_id/)
  })

  it('Hassas bilgi sızıntısı yok — sağlık yanıtında şirket dosyası, mesaj, gizli bilgi yok', () => {
    const api = makeApi()
    api.recordHermesHeartbeat()
    api.recordMai01Contact()
    api.recordApiContact()

    const health = api.checkHealth(tenantA)
    const serialized = JSON.stringify(health)

    assert.strictEqual(serialized.includes('customer_name'), false)
    assert.strictEqual(serialized.includes('credit_card'), false)
    assert.strictEqual(serialized.includes('message_content'), false)
    assert.strictEqual(serialized.includes('company_file'), false)
    assert.strictEqual(serialized.includes('secret'), false)
    assert.strictEqual(serialized.includes('password'), false)
    assert.strictEqual(serialized.includes('token'), false)

    assert.ok(health.tenant_id)
    assert.ok(health.installation_id)
    assert.ok(health.status)
    assert.ok(health.version)
    assert.ok(health.checked_at)
  })

  it('Eski iletişim zamanı — last_seen_at eski olabilir ama sistem çalışır', () => {
    const api = makeApi()
    api.recordHermesHeartbeat()
    api.recordMai01Contact()
    api.recordApiContact()

    const health = api.checkHealth(tenantA)
    assert.ok(health.hermes.last_seen_at)
    assert.ok(health.mai01.last_seen_at)
    assert.ok(health.api.last_seen_at)

    api.state.hermes.last_seen_at = '2026-01-01T00:00:00Z'
    const health2 = api.checkHealth(tenantA)
    assert.strictEqual(health2.hermes.last_seen_at, '2026-01-01T00:00:00Z')
    assert.strictEqual(health2.status, 'healthy')
  })

  it('API hatası — critical_error set edilirse unhealthy', () => {
    const api = makeApi()
    api.recordHermesHeartbeat()
    api.recordMai01Contact()
    api.recordApiContact()
    api.setCriticalError('Veritabanı bağlantısı kurulamadı')

    const health = api.checkHealth(tenantA)
    assert.strictEqual(health.status, 'unhealthy')
    assert.strictEqual(health.security_status, 'critical')
    assert.strictEqual(health.critical_error, 'Veritabanı bağlantısı kurulamadı')
  })

  it('SAĞLIK KONTROLÜ Hiçbir ajan veya görev üzerinde işlem yapmaz', () => {
    const api = makeApi()
    api.recordHermesHeartbeat()
    api.recordMai01Contact()
    api.recordApiContact()

    const before = JSON.stringify(api.checkHealth(tenantA))
    const after = JSON.stringify(api.checkHealth(tenantA))
    assert.strictEqual(before, after)
  })

  it('Sürüm bilgisi döner', () => {
    const api = makeApi()
    const health = api.checkHealth(tenantA)
    assert.strictEqual(health.version, '1.0.0')
  })
})
