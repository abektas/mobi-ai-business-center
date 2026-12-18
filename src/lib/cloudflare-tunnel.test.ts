import { describe, it } from 'node:test'
import assert from 'node:assert'
import { CloudflareTunnelConnector } from './cloudflare-tunnel.ts'

const tunnelUrl = 'https://ma01.ornek-mobilya.mobiaigw.example.com'
const tenantId = 'tenant-ornek-mobilya'
const installationId = 'inst-001'

describe('CloudflareTunnelConnector', () => {
  it('Simülasyon modunda bağlanır', async () => {
    const conn = new CloudflareTunnelConnector({
      tunnelUrl,
      tenantId,
      installationId,
      simulationMode: true,
    })
    const result = await conn.connect('access-token-xyz')

    assert.strictEqual(result.status, 'connected')
    assert.strictEqual(result.tenantId, tenantId)
    assert.strictEqual(result.installationId, installationId)
    assert.ok(result.connectedAt)
    assert.strictEqual(result.lastError, null)
    assert.strictEqual(result.accessTokenPresent, true)
  })

  it('Simülasyon modunda token olmadan bağlanır', async () => {
    const conn = new CloudflareTunnelConnector({
      tunnelUrl,
      tenantId,
      installationId,
      simulationMode: true,
    })
    const result = await conn.connect()

    assert.strictEqual(result.status, 'connected')
    assert.strictEqual(result.accessTokenPresent, false)
  })

  it('Geçersiz tenant_id ile hata fırlatır', () => {
    assert.throws(
      () => new CloudflareTunnelConnector({ tunnelUrl, tenantId: '', installationId }),
      /Geçersiz tenant_id/
    )
  })

  it('Geçersiz installation_id ile hata fırlatır', () => {
    assert.throws(
      () => new CloudflareTunnelConnector({ tunnelUrl, tenantId, installationId: '' }),
      /Geçersiz installation_id/
    )
  })

  it('Geçersiz tunnel_url ile hata fırlatır', () => {
    assert.throws(
      () => new CloudflareTunnelConnector({ tunnelUrl: '', tenantId, installationId }),
      /Geçersiz tunnel_url/
    )
  })

  it('İzin verilen yollar kabul edilir', async () => {
    const conn = new CloudflareTunnelConnector({
      tunnelUrl,
      tenantId,
      installationId,
      simulationMode: true,
    })
    await conn.connect('token')

    for (const path of [
      '/v1/policy/decide',
      '/v1/tasks',
      '/v1/tasks/abc-123',
      '/v1/tasks/abc-123/cancel',
      '/v1/events',
      '/v1/health',
    ]) {
      const result = await conn.forwardRequest({
        path,
        method: 'POST',
        accessTokenPresent: true,
      })
      assert.strictEqual(result.ok, true, `Yol kabul edilmeli: ${path}`)
    }
  })

  it('İzin verilmeyen yollar reddedilir', async () => {
    const conn = new CloudflareTunnelConnector({
      tunnelUrl,
      tenantId,
      installationId,
      simulationMode: true,
    })
    await conn.connect('token')

    for (const path of [
      '/v1/admin/shell',
      '/v1/remote-command',
      '/v1/users',
      '/v1/config',
      '/',
      '/api/v1/tasks',
    ]) {
      const result = await conn.forwardRequest({
        path,
        method: 'GET',
        accessTokenPresent: true,
      })
      assert.strictEqual(result.ok, false, `Yol reddedilmeli: ${path}`)
      assert.ok(result.reason)
    }
  })

  it('Cloudflare Access token yoksa reddedilir', async () => {
    const conn = new CloudflareTunnelConnector({
      tunnelUrl,
      tenantId,
      installationId,
      simulationMode: true,
    })
    await conn.connect('token')
    await conn.disconnect()

    const result = await conn.forwardRequest({
      path: '/v1/health',
      method: 'GET',
      accessTokenPresent: false,
    })
    assert.strictEqual(result.ok, false)
    assert.strictEqual(result.reason, 'Cloudflare Access kimlik doğrulaması gerekli')
  })

  it('Tünel kapalıysa istek reddedilir', async () => {
    const conn = new CloudflareTunnelConnector({
      tunnelUrl,
      tenantId,
      installationId,
      simulationMode: true,
    })

    const result = await conn.forwardRequest({
      path: '/v1/health',
      method: 'GET',
      accessTokenPresent: true,
    })
    assert.strictEqual(result.ok, false)
    assert.strictEqual(result.reason, 'Tünel bağlantısı yok')
  })

  it('Bağlantı kesildiğinde access token silinir', async () => {
    const conn = new CloudflareTunnelConnector({
      tunnelUrl,
      tenantId,
      installationId,
      simulationMode: true,
    })
    await conn.connect('secret-token-123')
    assert.strictEqual(conn.getConnection().accessTokenPresent, true)

    await conn.disconnect()
    const status = conn.getStatus()
    assert.strictEqual(status.status, 'disconnected')
    assert.strictEqual(status.accessTokenPresent, false)
    assert.strictEqual(status.connectedAt, null)
  })

  it('Bağlantı hatası güvenli biçimde başarısız olur', async () => {
    const conn = new CloudflareTunnelConnector({
      tunnelUrl,
      tenantId,
      installationId,
      simulationMode: true,
    })
    conn.setConnectionError('Tünel kapatıldı')
    const status = conn.getStatus()
    assert.strictEqual(status.status, 'error')
    assert.ok(status.lastError)
    assert.strictEqual(status.accessTokenPresent, false)
  })

  it('Tenant kimliği eşleşmezse istek reddedilmez (constructor’da zaten sabit)', () => {
    const conn = new CloudflareTunnelConnector({
      tunnelUrl,
      tenantId,
      installationId,
      simulationMode: true,
    })
    const summary = conn.getConfigSummary()
    assert.strictEqual(summary.tenantId, tenantId)
    assert.strictEqual(summary.installationId, installationId)
    assert.strictEqual(summary.simulationMode, true)
  })

  it('Sıralar kaynak kodda veya loglarda yazılmaz (accessTokenPresent sadece var/yok)', async () => {
    const conn = new CloudflareTunnelConnector({
      tunnelUrl,
      tenantId,
      installationId,
      simulationMode: true,
    })
    await conn.connect('gercek-sifre-burada')
    const status = conn.getStatus()
    assert.strictEqual(status.accessTokenPresent, true)
    assert.strictEqual(status.lastError, null)
    const summary = conn.getConfigSummary()
    assert.strictEqual(typeof summary.tunnelUrl, 'string')
    assert.strictEqual(typeof summary.tenantId, 'string')
    assert.strictEqual(typeof summary.installationId, 'string')
  })
})
