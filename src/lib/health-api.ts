/**
 * Sağlık Kontrolü API'sı — MAI-01 entegrasyonu.
 *
 * Business Center'ın her müşterinin kendi sunucusundaki Mobi AI altyapısının
 * çalışır durumunu takip etmesini sağlar.
 *
 * Kurallar:
 *  - Yalnızca sağlık ve çalışma metaverileri paylaşılır.
 *  - Şirket dosyaları, ajan hafızası, mesaj içerikleri ve gizli bilgiler
 *    döndürülmez.
 *  - Tenant kimliği doğrulanır.
 *  - Sağlık uç noktası üzerinden hassas sistem bilgileri veya altyapı sırları
 *    açığa çıkarılmaz.
 *  - MAI-01 çalışmıyorsa sistem sağlıklı gösterilmez.
 *  - Sağlık kontrolü hiçbir ajan veya görev üzerinde işlem yapmaz.
 */

export type HealthStatusName = 'healthy' | 'degraded' | 'unhealthy'
export type ComponentStatus = 'online' | 'offline'
export type SecurityStatus = 'ok' | 'warning' | 'critical'

export interface ComponentHealth {
  status: ComponentStatus
  last_seen_at: string | null
}

export interface HealthStatus {
  tenant_id: string
  installation_id: string
  status: HealthStatusName
  hermes: ComponentHealth
  mai01: ComponentHealth
  api: ComponentHealth
  version: string
  critical_error: string | null
  security_status: SecurityStatus
  checked_at: string
}

const VERSION = '1.0.0'

interface HealthState {
  hermes: ComponentHealth
  mai01: ComponentHealth
  api: ComponentHealth
  criticalError: string | null
}

export class HealthApi {
  private pdpTenantId: string
  private installationId: string
  private state: HealthState

  constructor({
    tenantId,
    installationId,
  }: {
    tenantId: string
    installationId?: string
  }) {
    if (typeof tenantId !== 'string' || tenantId.length === 0) {
      throw new Error('Geçersiz tenant_id')
    }
    this.pdpTenantId = tenantId
    this.installationId = installationId ?? crypto.randomUUID()
    this.state = {
      hermes: { status: 'offline', last_seen_at: null },
      mai01: { status: 'offline', last_seen_at: null },
      api: { status: 'offline', last_seen_at: null },
      criticalError: null,
    }
  }

  /**
   * Hermes Agent ile son iletişim zamanını kaydeder.
   * Diğer modüller (ör. TaskApi, EventApi) başarılı iletişimden sonra çağırır.
   */
  recordHermesHeartbeat(): void {
    this.state.hermes = { status: 'online', last_seen_at: now() }
  }

  /**
   * MAI-01 PDP ile son başarılı iletişim zamanını kaydeder.
   */
  recordMai01Contact(): void {
    this.state.mai01 = { status: 'online', last_seen_at: now() }
  }

  /**
   * API ile son başarılı iletişim zamanını kaydeder.
   */
  recordApiContact(): void {
    this.state.api = { status: 'online', last_seen_at: now() }
  }

  /**
   * Kritik hata veya güvenlik durumu kaydeder.
   */
  setCriticalError(message: string | null): void {
    this.state.criticalError = message
  }

  /**
   * Hermes'i çevrimdışı olarak işaretler (test ve operasyonel kullanım).
   */
  setHermesOffline(): void {
    this.state.hermes = { status: 'offline', last_seen_at: null }
  }

  /**
   * MAI-01'i çevrimdışı olarak işaretler.
   */
  setMai01Offline(): void {
    this.state.mai01 = { status: 'offline', last_seen_at: null }
  }

  /**
   * API'yi çevrimdışı olarak işaretler.
   */
  setApiOffline(): void {
    this.state.api = { status: 'offline', last_seen_at: null }
  }

  /**
   * GET /v1/health — sağlık durumu döndürür.
   *
   * Hiçbir ajan veya görev üzerinde işlem yapmaz. Yalnızca kayıtlı durum
   * metaverisini döndürür.
   */
  checkHealth(tenantId: string): HealthStatus {
    // Tenant kimliği doğrulaması
    if (typeof tenantId !== 'string' || tenantId.length === 0) {
      throw new Error('Geçersiz tenant_id')
    }
    if (tenantId !== this.pdpTenantId) {
      throw new Error('Yetkisiz tenant_id')
    }

    const hermes = this.state.hermes
    const mai01 = this.state.mai01
    const api = this.state.api

    // MAI-01 çalışmıyorsa sistem sağlıklı gösterilmez (kural 5)
    const mai01Down = mai01.status === 'offline'
    const hermesDown = hermes.status === 'offline'
    const apiDown = api.status === 'offline'

    let status: HealthStatusName = 'healthy'
    let securityStatus: SecurityStatus = 'ok'

    if (mai01Down || hermesDown || apiDown) {
      status = 'degraded'
    }
    if (mai01Down && hermesDown) {
      status = 'unhealthy'
    }
    if (this.state.criticalError) {
      securityStatus = 'critical'
      status = 'unhealthy'
    }

    return {
      tenant_id: this.pdpTenantId,
      installation_id: this.installationId,
      status,
      hermes,
      mai01,
      api,
      version: VERSION,
      critical_error: this.state.criticalError,
      security_status: securityStatus,
      checked_at: now(),
    }
  }
}

function now(): string {
  return new Date().toISOString()
}
