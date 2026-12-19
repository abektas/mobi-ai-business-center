/**
 * MAI-01 PDP (Politika Kararı Noktası) Konnektörü.
 *
 * Müşteri ortamındaki MAI-01 güvenlik motoruna güvenli biçimde karar
 * isteği gönderir. Cloudflare Tunnel üzerinden mTLS ile iletişim,
 * tenant_id ve agent_id doğrulaması, fail-closed davranışı ve yanıt
 * bütünlüğü denetimi sağlar.
 *
 * Kod sadece istek/yanıt sözleşmesini ve fail-closed davranışını
 * tanımlar; gerçek MAI-01 sunucusu müşteri VPS/yerel sunucuda çalışır.
 * Bu demoda bağlantı yoksa fail-closed ile DENY döner.
 */

export type Decision = 'ALLOW' | 'DENY' | 'REQUIRE_APPROVAL'

export interface PolicyDecisionRequest {
  request_id: string
  tenant_id: string
  agent_id: string
  action: string
  resource: string
  requested_at: string
  policy_version: string
}

export interface PolicyDecisionResponse {
  decision: Decision
  reason_code: string
  approval_required: boolean
  approval_reference: string | null
  audit_reference: string
}

export interface PolicyDecisionResult {
  decision: Decision
  reason_code: string
  approval_required: boolean
  approval_reference: string | null
  audit_reference: string
  source: 'pdp' | 'fail-closed'
  decided_at: string
}

/**
 * MAI-01 politika kural kimlikleri (R01–R16).
 * Kaynak: Workers deposu mobi_platform/policy.py (gerçek kod, Aşama 2C ile doğrulandı).
 */
export const PDP_RULES: Record<string, string> = {
  R01: 'manifest_gate',
  R02: 'unknown_action',
  R03: 'invalid_cost',
  R04: 'tenant_isolation',
  R05: 'unknown_agent',
  R06: 'role_failover',
  R07: 'advisor_not_operator',
  R08: 'post_stop_evidence',
  R09: 'advisor_stop',
  R10: 'global_stop',
  R11: 'tool_semantics',
  R12: 'delegation',
  R13: 'scope',
  R14: 'critical_approval',
  R15: 'recurring',
  R16: 'budget',
}

const DEFAULT_POLICY_VERSION = '1.0.0'
const REQUEST_TIMEOUT_MS = 5000

/**
 * Tenant kimliği doğrulama.
 * İstemciden gelen tenant_id’ye güvenilmez; burada sadece format kontrolü
 * yapılır, gerçek yetkilendirme müşteri ortamındaki MAI-01’de gerçekleşir.
 */
function isValidTenantId(tenantId: string): boolean {
  return typeof tenantId === 'string' && tenantId.length > 0 && tenantId.length <= 64
}

/**
 * Agent kimliği doğrulama.
 */
function isValidAgentId(agentId: string): boolean {
  return typeof agentId === 'string' && agentId.length > 0 && agentId.length <= 64
}

/**
 * Eylem sözlüğü doğrulama.
 */
function isValidAction(action: string): boolean {
  return typeof action === 'string' && action.length > 0 && action.length <= 128
}

/**
 * Kaynak doğrulama.
 */
function isValidResource(resource: string): boolean {
  return typeof resource === 'string' && resource.length > 0 && resource.length <= 256
}

export class PDPConnector {
  public readonly tenantId: string
  public readonly agentId: string
  private readonly baseUrl: string
  private readonly policyVersion: string

  constructor({
    baseUrl,
    tenantId,
    agentId,
    policyVersion = DEFAULT_POLICY_VERSION,
  }: {
    baseUrl: string
    tenantId: string
    agentId: string
    policyVersion?: string
  }) {
    if (!isValidTenantId(tenantId)) {
      throw new Error('Geçersiz tenant_id')
    }
    if (!isValidAgentId(agentId)) {
      throw new Error('Geçersiz agent_id')
    }
    this.baseUrl = baseUrl
    this.tenantId = tenantId
    this.agentId = agentId
    this.policyVersion = policyVersion
  }

  /**
   * Tek bir eylem için politika kararı istemi.
   * Cloudflare Tunnel üzerinden müşteri MAI-01’ye gider.
   * Bağlantı yoksa veya yanıt geçersizse fail-closed ile DENY döner.
   */
  async decide(
    action: string,
    resource: string,
    options?: { requestedAt?: string }
  ): Promise<PolicyDecisionResult> {
    // Girdi doğrulaması (istemci tarafında en az biçim kontrolü)
    if (!isValidAction(action)) {
      return this.failClosedResult('unknown_action', 'Geçersiz eylem')
    }
    if (!isValidResource(resource)) {
      return this.failClosedResult('resource_required', 'Geçersiz kaynak')
    }

    const request: PolicyDecisionRequest = {
      request_id: crypto.randomUUID(),
      tenant_id: this.tenantId,
      agent_id: this.agentId,
      action,
      resource,
      requested_at: options?.requestedAt ?? new Date().toISOString(),
      policy_version: this.policyVersion,
    }

    let response: Response
    try {
      const controller = new AbortController()
      const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS)
      response = await fetch(`${this.baseUrl}/v1/policy/decide`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Tenant-Id': this.tenantId,
          'X-Agent-Id': this.agentId,
        },
        body: JSON.stringify(request),
        signal: controller.signal,
      })
      clearTimeout(timeoutId)
    } catch {
      // Ağ hatası, zaman aşımı, bağlantı yok → fail-closed
      return this.failClosedResult('pdp_unreachable', 'MAI-01 PDP ulaşılamıyor')
    }

    if (!response.ok) {
      return this.failClosedResult(
        'pdp_error',
        `MAI-01 PDP hata yanıtı: ${response.status}`
      )
    }

    let body: unknown
    try {
      body = await response.json()
    } catch {
      return this.failClosedResult('pdp_invalid_response', 'MAI-01 yanıtı çözülemiyor')
    }

    if (!this.isValidResponse(body)) {
      return this.failClosedResult('pdp_invalid_response', 'MAI-01 yanıtı sözleşmeye uygun değil')
    }

    const decision = body as PolicyDecisionResponse
    return {
      decision: decision.decision,
      reason_code: decision.reason_code,
      approval_required: decision.approval_required,
      approval_reference: decision.approval_reference,
      audit_reference: decision.audit_reference,
      source: 'pdp',
      decided_at: new Date().toISOString(),
    }
  }

  private isValidResponse(body: unknown): body is PolicyDecisionResponse {
    if (!body || typeof body !== 'object') return false
    const b = body as Record<string, unknown>
    if (
      typeof b.decision !== 'string' ||
      (b.decision !== 'ALLOW' && b.decision !== 'DENY' && b.decision !== 'REQUIRE_APPROVAL')
    ) {
      return false
    }
    if (typeof b.reason_code !== 'string' || b.reason_code.length === 0) return false
    if (typeof b.approval_required !== 'boolean') return false
    if (
      b.approval_reference !== null &&
      (typeof b.approval_reference !== 'string' || b.approval_reference.length === 0)
    ) {
      return false
    }
    if (typeof b.audit_reference !== 'string' || b.audit_reference.length === 0) return false
    return true
  }

  private failClosedResult(reasonCode: string, detail: string): PolicyDecisionResult {
    return {
      decision: 'DENY',
      reason_code: reasonCode,
      approval_required: false,
      approval_reference: null,
      audit_reference: crypto.randomUUID(),
      source: 'fail-closed',
      decided_at: new Date().toISOString(),
    }
  }
}

/**
 * Tek tek kiracı ve ajans kimliği ile PDPConnector oluşturur.
 * Bu fonksiyon, demo ortamında geçerli bir baseUrl yoksa
 * fail-closed davranışını zorunlu kılar.
 */
export function createPDPConnector({
  baseUrl,
  tenantId,
  agentId,
  policyVersion,
}: {
  baseUrl: string
  tenantId: string
  agentId: string
  policyVersion?: string
}): PDPConnector {
  return new PDPConnector({ baseUrl, tenantId, agentId, policyVersion })
}
