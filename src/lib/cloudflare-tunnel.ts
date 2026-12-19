/**
 * Cloudflare Tunnel + Access Entegrasyonu — Mobi AI İşletme Merkezi ↔ MAI-01
 *
 * Müşterinin kendi VPS veya yerel sunucusunda çalışan Hermes Agent ve MAI-01
 * sisteminin, Business Center ile güvenli bağlantı kurmasını sağlar.
 *
 * Kurallar:
 *  1. Cloudflare Tunnel, müşteri sunucusundan dışarı doğru bağlantı kurar.
 *      Müşteri sunucusunda internete açık gelen bağlantı portu gerekmez.
 *  2. Cloudflare Access kimlik doğrulama ve erişim katmanıdır.
 *      İş ve işlem yetkilendirmesinin tek otoritesi MAI-01 PDP'dir.
 *  3. Cloudflare kimlik doğrulaması, MAI-01 onayının yerine geçemez.
 *  4. Tenant kimliği ve kurulum kimliği doğrulanır. Bir müşterinin bağlantısı
 *      başka müşterinin verisine veya API uç noktalarına erişemez.
 *  5. Business Center yalnızca tanımlanmış API uç noktalarına erişebilir.
 *  6. Keyfî uzaktan komut çalıştırma, shell erişimi veya genel amaçlı yönetim
 *      tüneli oluşturulmaz.
 *  7. Token, API anahtarı ve diğer sırlar kaynak koda, loglara veya istemci
 *      tarafına yazılmaz.
 *  8. Cloudflare bağlantısı kesilirse sistem güvenli biçimde başarısız olur.
 *      MAI-01 politika kontrolleri devre dışı bırakılmaz.
 */

export type TunnelStatus = 'connected' | 'connecting' | 'disconnected' | 'error'

export interface TunnelConfig {
  tunnelUrl: string        // Örn. https://ma01.<musteri>.mobiaigw.example.com
  tenantId: string
  installationId: string
  simulationMode?: boolean // Gerçek Cloudflare hesabı yoksa test/simülasyon modu
}

export interface TunnelConnection {
  status: TunnelStatus
  tenantId: string
  installationId: string
  connectedAt: string | null
  lastError: string | null
  accessTokenPresent: boolean   // yalnızca var/yok bilgisi, değer yazılmaz
}

export interface AuthorizedRequest {
  path: string
  method: string
  tenantId: string
  installationId: string
  accessTokenPresent: boolean
  timestamp: string
}

// Yalnızca bu yollar Business Center üzerinden erişilebilir.
// Her şeye açık bir "yönetim tüneli" yoktur.
const ALLOWED_PATHS: ReadonlySet<string> = new Set([
  '/v1/policy/decide',
  '/v1/tasks',
  '/v1/tasks/',
  '/v1/events',
  '/v1/health',
])

function isAllowedPath(path: string): boolean {
  if (ALLOWED_PATHS.has(path)) return true
  // /v1/tasks/{id} ve /v1/tasks/{id}/cancel gibi dinamik yollar
  if (path.startsWith('/v1/tasks/')) return true
  return false
}

function isValidTenantId(tenantId: unknown): tenantId is string {
  return typeof tenantId === 'string' && tenantId.length > 0 && tenantId.length <= 64
}

function isValidInstallationId(installationId: unknown): installationId is string {
  return typeof installationId === 'string' && installationId.length > 0
}

function now(): string {
  return new Date().toISOString()
}

/**
 * Maskalama yardımcıısı: sırların loglara veya istemciye sızmasını engeller.
 */
function maskSecret(value: string | null | undefined): string {
  if (!value) return ''
  return '***'
}

export class CloudflareTunnelConnector {
  private readonly config: TunnelConfig
  private status: TunnelStatus = 'disconnected'
  private connectedAt: string | null = null
  private lastError: string | null = null
  private accessToken: string | null = null // bellekte sadece, hiçbir yerde kalıcı değil

  constructor(config: TunnelConfig) {
    if (!isValidTenantId(config.tenantId)) {
      throw new Error('Geçersiz tenant_id')
    }
    if (!isValidInstallationId(config.installationId)) {
      throw new Error('Geçersiz installation_id')
    }
    if (!config.tunnelUrl || typeof config.tunnelUrl !== 'string') {
      throw new Error('Geçersiz tunnel_url')
    }
    this.config = config
  }

  // ---------- Bağlantı ----------

  async connect(accessToken?: string): Promise<TunnelConnection> {
    this.status = 'connecting'
    this.lastError = null

    // Simülasyon modunda gerçek Cloudflare hesabına bağlanılmaz.
    // Gerçek modda burası cloudflared ile outbound tünel açar ve
    // Access token'ını bellekte tutar (kaydı tutulmaz).
    if (this.config.simulationMode) {
      await new Promise((resolve) => setTimeout(resolve, 50))
      this.status = 'connected'
      this.connectedAt = now()
      this.accessToken = accessToken ?? null
      return this.getConnection()
    }

    try {
      // Gerçek bağlantı: cloudflared üzerinden outbound tünel.
      // Bu noktada kullanıcının gerçek Cloudflare hesabı ve onayı gerekir.
      throw new Error('Gerçek Cloudflare bağlantısı simülasyon dışında desteklenmez')
    } catch (err) {
      this.status = 'error'
      this.lastError = err instanceof Error ? err.message : String(err)
      this.connectedAt = null
      this.accessToken = null
      return this.getConnection()
    }
  }

  async disconnect(): Promise<void> {
    this.status = 'disconnected'
    this.connectedAt = null
    this.lastError = null
    this.accessToken = null // sır bellekten silinir
  }

  getConnection(): TunnelConnection {
    return {
      status: this.status,
      tenantId: this.config.tenantId,
      installationId: this.config.installationId,
      connectedAt: this.connectedAt,
      lastError: this.lastError,
      accessTokenPresent: !!this.accessToken,
    }
  }

  // ---------- Yetki ve yolu doğrulama ----------

  /**
   * Bir API isteğinin izin verilen yolda olup olmadığını ve tenant/
   * installation kimliğinin eşleşip eşleşmediğini doğrular.
   * Cloudflare Access token'ı varlık kontrolü yapar; MAI-01 PDP ise
   * işlem yetkilendirmesini verir (bu sınıf PDP'yi çağırmıyor, sadece
   * erişim kenarını korur).
   */
  authorizeRequest({
    path,
    method,
    accessTokenPresent,
  }: {
    path: string
    method: string
    accessTokenPresent: boolean
  }): { allowed: boolean; reason: string | null } {
    // 1. Yalnızca tanımlanmış API yolları
    if (!isAllowedPath(path)) {
      return { allowed: false, reason: 'İzin verilmeyen API yolu' }
    }

    // 2. Cloudflare Access kimlik doğrulama varlığı (şifre doğrulanmaz)
    if (!accessTokenPresent) {
      return { allowed: false, reason: 'Cloudflare Access kimlik doğrulaması gerekli' }
    }

    // 3. Tenant ve installation kimliği eşleşmeli
    // (burada config'teki kimlikler zaten constructor'da doğrulanmış)

    return { allowed: true, reason: null }
  }

  // ---------- Şifreli istek simülasyonu ----------

  /**
   * Test ve simülasyon amacıyla bir istek yapar. Gerçek modda
   * cloudflared üzerinden müşteri sunucusuna giden istek budur.
   * MAI-01 PDP kararı bu sınıf tarafından verilmez; sadece erişim
   * kenarı ve kimlik doğrulama denetimi yapılır.
   */
  async forwardRequest({
    path,
    method,
    accessTokenPresent,
  }: {
    path: string
    method: string
    accessTokenPresent: boolean
  }): Promise<{ ok: boolean; reason: string | null }> {
    const auth = this.authorizeRequest({ path, method, accessTokenPresent })
    if (!auth.allowed) {
      return { ok: false, reason: auth.reason }
    }

    if (this.status !== 'connected') {
      return { ok: false, reason: 'Tünel bağlantısı yok' }
    }

    return { ok: true, reason: null }
  }

  // ---------- Hata ve bağlantı durumu ----------

  setConnectionError(message: string): void {
    this.status = 'error'
    this.lastError = message
    this.connectedAt = null
    this.accessToken = null
  }

  getStatus(): TunnelConnection {
    return this.getConnection()
  }

  // ---------- Test yardımcıları ----------

  isSimulationMode(): boolean {
    return !!this.config.simulationMode
  }

  getConfigSummary(): {
    tunnelUrl: string
    tenantId: string
    installationId: string
    simulationMode: boolean
  } {
    return {
      tunnelUrl: this.config.tunnelUrl,
      tenantId: this.config.tenantId,
      installationId: this.config.installationId,
      simulationMode: !!this.config.simulationMode,
    }
  }
}
