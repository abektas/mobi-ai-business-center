/**
 * Görev yaşam döngüsü API'ları — MAI-01 entegrasyonu.
 *
 * Bu modül, Business Center üzerinden görev oluşturma, listeleme,
 * detay görüntüleme ve iptal işlemlerini yönetir. Her işlem
 * MAI-01 PDP (Politika Kararı Noktası) üzerinden doğrulanır.
 *
 * Kurallar:
 *  - Her görev doğrulanmış tenant_id ve agent_id ile ilişkilendirilir.
 *  - Bir tenant başka bir tenant'ın görevini göremez, değiştirmez veya iptal etmez.
 *  - Görev oluşturulmadan önce MAI-01 PDP kararı alınır.
 *  - DENY sonucu görev oluşturulmaz.
 *  - REQUIRE_APPROVAL sonucu insan onayı alınana kadar görev bekletilir.
 *  - İptal işlemi yetki kontrolünden geçer ve denetim kaydına yazılır.
 *  - MAI-01 erişilemiyorsa fail-closed uygulanır.
 *  - Keyfî uzaktan komut çalıştırma yoktur.
 */

import { PDPConnector, type PolicyDecisionResult } from './pdp-connector.ts'

export type TaskStatus = 'open' | 'done' | 'pending' | 'cancelled'
export type TaskPriority = 'low' | 'medium' | 'high' | 'critical'

export interface Task {
  id: string
  tenantId: string
  agentId: string
  title: string
  description: string
  status: TaskStatus
  priority: TaskPriority
  action: string      // MAI-01 eylem sözcüğü
  resource: string    // MAI-01 kaynak
  requestedBy: string // insan kimliği
  createdAt: string
  decidedAt: string | null
  decidedBy: string | null
  pdpDecision: 'ALLOW' | 'DENY' | 'REQUIRE_APPROVAL' | null
  pdpAuditReference: string | null
  approvalReference: string | null
  approvalStatus: 'pending' | 'approved' | 'rejected' | null
  approvalVotes: TaskVote[]
  cancelledAt: string | null
  cancelledBy: string | null
  auditLog: AuditEntry[]
}

export interface AuditEntry {
  at: string
  actor: string
  action: string
  result: string
}

/** Simülasyon modunda onay kaydı: kim, ne zaman, hangi karar verdi. */
export interface TaskVote {
  userId: string
  at: string
  decision: 'approved' | 'rejected'
}

export interface CreateTaskRequest {
  title: string
  description: string
  priority: TaskPriority
  action: string
  resource: string
  requestedBy: string
}

export interface TaskResult {
  task: Task | null
  error: string | null
  source: 'pdp' | 'fail-closed'
}

export interface CancelTaskResult {
  ok: boolean
  error: string | null
  source: 'pdp' | 'fail-closed' | 'local'
}

interface TaskStore {
  tasks: Map<string, Task>
}

function newTaskId(): string {
  return crypto.randomUUID()
}

function now(): string {
  return new Date().toISOString()
}

export class TaskApi {
  private pdp: PDPConnector
  private store: TaskStore
  private readonly simulationMode: boolean

  constructor(
    pdp: PDPConnector,
    options?: { simulationMode?: boolean },
  ) {
    this.pdp = pdp
    this.simulationMode = options?.simulationMode ?? false
    this.store = { tasks: new Map() }
  }

  // ---------- POST /v1/tasks ----------

  async createTask(req: CreateTaskRequest): Promise<TaskResult> {
    // 1. MAI-01 PDP kararı al (fail-closed: bağlantı yoksa DENY)
    const decision = await this.pdp.decide(req.action, req.resource, {
      requestedAt: now(),
    })

    // 2. DENY → görev oluşturulmaz
    if (decision.decision === 'DENY') {
      return {
        task: null,
        error: `MAI-01 RED: ${decision.reason_code}`,
        source: decision.source,
      }
    }

    // 3. REQUIRE_APPROVAL → insan onayı alınana kadar beklet
    if (decision.decision === 'REQUIRE_APPROVAL') {
      const task: Task = {
        id: newTaskId(),
        tenantId: this.pdp.tenantId,
        agentId: this.pdp.agentId,
        title: req.title,
        description: req.description,
        status: 'pending',
        priority: req.priority,
        action: req.action,
        resource: req.resource,
        requestedBy: req.requestedBy,
        createdAt: now(),
        decidedAt: null,
        decidedBy: null,
        pdpDecision: 'REQUIRE_APPROVAL',
        pdpAuditReference: decision.audit_reference,
        approvalReference: decision.approval_reference,
        approvalStatus: 'pending',
        approvalVotes: [],
        cancelledAt: null,
        cancelledBy: null,
        auditLog: [
          {
            at: now(),
            actor: 'sistem',
            action: 'task.create.requested',
            result: `P_REQUIRE_APPROVAL: ${decision.reason_code}`,
          },
        ],
      }
      this.store.tasks.set(task.id, task)
      return { task, error: null, source: decision.source }
    }

    // 4. ALLOW → görev oluşturulur
    const task: Task = {
      id: newTaskId(),
      tenantId: this.pdp.tenantId,
      agentId: this.pdp.agentId,
      title: req.title,
      description: req.description,
      status: 'open',
      priority: req.priority,
      action: req.action,
      resource: req.resource,
      requestedBy: req.requestedBy,
      createdAt: now(),
      decidedAt: now(),
      decidedBy: 'MAI-01 PDP',
      pdpDecision: 'ALLOW',
      pdpAuditReference: decision.audit_reference,
      approvalReference: null,
      approvalStatus: null,
      approvalVotes: [],
      cancelledAt: null,
      cancelledBy: null,
      auditLog: [
        {
          at: now(),
          actor: 'sistem',
          action: 'task.create.allowed',
          result: `P_ALLOW: ${decision.reason_code}`,
        },
      ],
    }
    this.store.tasks.set(task.id, task)
    return { task, error: null, source: 'pdp' }
  }

  // ---------- GET /v1/tasks ----------

  listTasks(): Task[] {
    // Tenant yalıtımı: sadece bu connector'ın tenantId'ne ait görevler döner
    return [...this.store.tasks.values()].filter(
      (t) => t.tenantId === this.pdp.tenantId
    )
  }

  // ---------- GET /v1/tasks/{id} ----------

  getTask(taskId: string, actor: string): Task | null {
    const task = this.store.tasks.get(taskId)
    if (!task) return null
    // Tenant yalıtımı: başka tenant'ın görevi erişilemez
    if (task.tenantId !== this.pdp.tenantId) return null
    this.store.tasks.set(taskId, {
      ...task,
      auditLog: [
        ...task.auditLog,
        { at: now(), actor, action: 'task.view', result: 'ok' },
      ],
    })
    return this.store.tasks.get(taskId) ?? null
  }

  // ---------- POST /v1/tasks/{id}/cancel ----------

  async cancelTask(taskId: string, actor: string): Promise<CancelTaskResult> {
    const task = this.store.tasks.get(taskId)
    if (!task) {
      return { ok: false, error: 'Görev bulunamadı', source: 'local' }
    }

    // Tenant yalıtımı: başka tenant'ın görevi iptal edilemez
    if (task.tenantId !== this.pdp.tenantId) {
      return {
        ok: false,
        error: 'Yetkisiz erişim: başka tenant\'a ait görev',
        source: 'local',
      }
    }

    // Zaten iptal edilmiş
    if (task.status === 'cancelled') {
      return {
        ok: false,
        error: 'Görev zaten iptal edilmiş',
        source: 'local',
      }
    }

    // Tamamlanmış görev iptal edilemez
    if (task.status === 'done') {
      return {
        ok: false,
        error: 'Tamamlanmış görev iptal edilemez',
        source: 'local',
      }
    }

    // İptal işlemi MAI-01 PDP üzerinden doğrulanır (i aged: 'task.cancel' eylemi)
    const cancelDecision = await this.pdp.decide('task.cancel', task.resource, {
      requestedAt: now(),
    })

    if (cancelDecision.decision === 'DENY') {
      this.store.tasks.set(taskId, {
        ...task,
        auditLog: [
          ...task.auditLog,
          {
            at: now(),
            actor,
            action: 'task.cancel.denied',
            result: `P_DENY: ${cancelDecision.reason_code}`,
          },
        ],
      })
      return {
        ok: false,
        error: `MAI-01 RED: ${cancelDecision.reason_code}`,
        source: cancelDecision.source,
      }
    }

    if (cancelDecision.decision === 'REQUIRE_APPROVAL') {
      this.store.tasks.set(taskId, {
        ...task,
        auditLog: [
          ...task.auditLog,
          {
            at: now(),
            actor,
            action: 'task.cancel.requested_approval',
            result: `P_REQUIRE_APPROVAL: ${cancelDecision.reason_code}`,
          },
        ],
      })
      return {
        ok: false,
        error: `İptal onayı bekleniyor: ${cancelDecision.reason_code}`,
        source: cancelDecision.source,
      }
    }

    // ALLOW → iptal edilir
    const cancelledTask: Task = {
      ...task,
      status: 'cancelled',
      decidedAt: now(),
      decidedBy: actor,
      cancelledAt: now(),
      cancelledBy: actor,
      auditLog: [
        ...task.auditLog,
        { at: now(), actor, action: 'task.cancel.allowed', result: 'ok' },
      ],
    }
    this.store.tasks.set(taskId, cancelledTask)
    return { ok: true, error: null, source: cancelDecision.source }
  }

  // ---------- İnsan onayı — owner iki-kişi kuralı (simülasyon modu) ----------

  /**
   * Bekleyen bir REQUIRE_APPROVAL görevi üzerine oylama yapar.
   * Kural (simülasyon modunda zorunlu):
   *  - Aynı kullanıcı aynı görevi iki kez oylayamaz.
   *  - Tek bir 'rejected' oyu görevi reddeder.
   *  - 'approved' sadece iki farklı kullanıcının onayında olur;
   *    tek onay durumunda görev 'pending' olarak bekler.
   */
  voteOnApproval(
    taskId: string,
    approverUserId: string,
    decision: 'approved' | 'rejected',
  ): { ok: boolean; error: string | null; source: 'local' } {
    const task = this.store.tasks.get(taskId)
    if (!task) {
      return { ok: false, error: 'Görev bulunamadı', source: 'local' }
    }
    // Tenant yalıtımı: başka tenant'ın görevi onaylanamaz
    if (task.tenantId !== this.pdp.tenantId) {
      return {
        ok: false,
        error: 'Yetkisiz erişim: başka tenant\'a ait görev',
        source: 'local',
      }
    }
    // Yalnızca bekleyen insan-onaylı görevler oylenebilir
    if (task.pdpDecision !== 'REQUIRE_APPROVAL' || task.approvalStatus !== 'pending') {
      return {
        ok: false,
        error: 'Bu görev için onay beklenmiyor veya zaten karar verilmiştir',
        source: 'local',
      }
    }
    if (!approverUserId || approverUserId.length === 0) {
      return { ok: false, error: 'Onaylayan kullanıcı kimliği gerekli', source: 'local' }
    }
    // Aynı kullanıcı aynı görevi iki kez oylayamaz
    if (task.approvalVotes.some((v) => v.userId === approverUserId)) {
      return {
        ok: false,
        error: 'Aynı kullanıcı aynı görevi iki kez onaylayamaz',
        source: 'local',
      }
    }

    const stamp = now()
    const vote: TaskVote = { userId: approverUserId, at: stamp, decision }
    const votes = [...task.approvalVotes, vote]

    const uniqueApprovers = new Set(
      votes.filter((v) => v.decision === 'approved').map((v) => v.userId),
    )

    let newStatus: Task['approvalStatus'] = 'pending'
    if (decision === 'rejected') {
      // Tek bir ret yeterlidir: onay akışı durdurulur.
      newStatus = 'rejected'
    } else if (this.simulationMode) {
      // Owner iki-kişi kuralı: iki farklı kullanıcının onayı gerekir.
      if (uniqueApprovers.size >= 2) newStatus = 'approved'
    } else {
      newStatus = 'approved'
    }

    const updated: Task = {
      ...task,
      approvalVotes: votes,
      approvalStatus: newStatus,
      decidedAt: newStatus !== 'pending' ? stamp : task.decidedAt,
      decidedBy: newStatus !== 'pending' ? approverUserId : task.decidedBy,
      auditLog: [
        ...task.auditLog,
        {
          at: stamp,
          actor: approverUserId,
          action: `task.approval.${decision}`,
          result: `P_APPROVAL_${decision.toUpperCase()}: ${uniqueApprovers.size}/2 onay`,
        },
      ],
    }
    this.store.tasks.set(taskId, updated)
    return { ok: true, error: null, source: 'local' }
  }

  approveTask(
    taskId: string,
    approverUserId: string,
  ): { ok: boolean; error: string | null; source: 'local' } {
    return this.voteOnApproval(taskId, approverUserId, 'approved')
  }

  rejectTask(
    taskId: string,
    approverUserId: string,
  ): { ok: boolean; error: string | null; source: 'local' } {
    return this.voteOnApproval(taskId, approverUserId, 'rejected')
  }

  // ---------- Test / sıfırlama yardımcıları ----------

  getStoreSnapshot(): Task[] {
    return [...this.store.tasks.values()].filter(
      (t) => t.tenantId === this.pdp.tenantId
    )
  }

  clearStore(): void {
    this.store.tasks.clear()
  }
}
