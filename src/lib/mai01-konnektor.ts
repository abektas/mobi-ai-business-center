/**
 * MAI-01 konnektör orkestratörü — Business Center UI katmanı için tek giriş noktası.
 *
 * PDPConnector, TaskApi, EventApi ve HealthApi'yi bir araya getirir, böylece
 * Business Center ekranlarından MAI-01 iş akışı (politika kararı → görev → olay → sağlık)
 * tek bir nesne üzerinden sürdürülebilir.
 *
 * SIMÜLASYON MODU:
 *  - Bu demoda gerçek Cloudflare hesabı/API anahtarı yok.
 *  - Gerçek cloudflared tüneli ve Cloudflare Access token kullanılmıyor; kurulumu
 *    yalnızca kullanıcı onayıyla yapılabilir.
 *  - Gerçek bir müşteri ortamında MAI-01 PDP çalıştırılmamıştır.
 *  - Bağlantı yoksa PDPConnector fail-closed ile DENY döner; hiçbir gerçek işlem
 *    yürütülmez.
 */

import { PDPConnector, type PolicyDecisionResult } from './pdp-connector.ts'
import {
  TaskApi,
  type Task,
  type TaskResult,
  type CreateTaskRequest,
  type CancelTaskResult,
} from './task-api.ts'
import { EventApi, type BusinessEvent, type EventResult } from './event-api.ts'
import { HealthApi, type HealthStatus } from './health-api.ts'

export interface KonnektorConfig {
  baseUrl: string
  tenantId: string
  agentId: string
  policyVersion?: string
}

export interface KonnektorModu {
  online: boolean
  source: 'simülasyon' | 'gerçek'
  note: string
}

const SIMULASYON_NOTU =
  'SIMÜLASYON MODU — gerçek Cloudflare hesabı/API anahtarı yok; cloudflared tüneli ve ' +
  'Cloudflare Access token kullanıcı onayıyla kurulur. MAI-01 PDP gerçek müşteri ortamında ' +
  'çalıştırılmamış. Bağlantı yoksa fail-closed DENY uygulanır.'

export class Mai01Konnektor {
  readonly config: KonnektorConfig
  private readonly pdp: PDPConnector
  private readonly tasks: TaskApi
  private readonly events: EventApi
  private readonly health: HealthApi
  private decisionGeçmişi: Array<{
    at: string
    action: string
    resource: string
    result: PolicyDecisionResult
  }> = []

  constructor(config: KonnektorConfig) {
    this.config = config
    this.pdp = new PDPConnector(config)
    this.tasks = new TaskApi(this.pdp)
    this.events = new EventApi(this.pdp)
    this.health = new HealthApi({ tenantId: config.tenantId, installationId: config.agentId })
  }

  /** Konnektör modu: bu demoda her zaman simülasyon, gerçek bağlantı yok. */
  mod(): KonnektorModu {
    return { online: false, source: 'simülasyon', note: SIMULASYON_NOTU }
  }

  checkHealth(): HealthStatus {
    return this.health.checkHealth(this.config.tenantId)
  }

  /** Yalnızca demo ekranında MAI-01 iletişimini simüle eder — gerçek test değildir. */
  setMai01Online(): void {
    this.health.recordMai01Contact()
  }

  /** Yalnızca demo ekranında MAI-01'i çevrimdışı simüle eder — gerçek test değildir. */
  setMai01Offline(): void {
    this.health.setMai01Offline()
  }

  async policyDecide(action: string, resource: string): Promise<PolicyDecisionResult> {
    const result = await this.pdp.decide(action, resource)
    this.decisionGeçmişi.unshift({
      at: new Date().toISOString(),
      action,
      resource,
      result,
    })
    return result
  }

  getDecisionGeçmişi() {
    return [...this.decisionGeçmişi]
  }

  createTask(req: CreateTaskRequest): Promise<TaskResult> {
    return this.tasks.createTask(req)
  }

  cancelTask(taskId: string, actor: string): Promise<CancelTaskResult> {
    return this.tasks.cancelTask(taskId, actor)
  }

  getTasks(): Task[] {
    return this.tasks.listTasks()
  }

  getTask(taskId: string, actor: string) {
    return this.tasks.getTask(taskId, actor)
  }

  reportEvent(event: BusinessEvent): Promise<EventResult> {
    return this.events.reportEvent(event)
  }

  getEvents(): BusinessEvent[] {
    return this.events.getStoreSnapshot()
  }

  clear(): void {
    this.tasks.clearStore()
    this.events.clearStore()
    this.decisionGeçmişi = []
  }
}
