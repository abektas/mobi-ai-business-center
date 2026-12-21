import { createContext, useCallback, useContext, useMemo, useState } from 'react'
import {
  APPROVALS as SEED_APPROVALS,
  AUDIT_LOG,
  MEMORY_ITEMS as SEED_MEMORY,
  TASKS as SEED_TASKS,
  WORKERS as SEED_WORKERS,
  type Approval,
  type MemoryItem,
  type Task,
  type Worker,
} from '@/data/demoData'

export type ActivityKind = 'agent' | 'company' | 'approval'
export type ActivityTone = 'ok' | 'pending' | 'rejected' | 'info'

export interface ActivityEvent {
  id: string
  at: string
  kind: ActivityKind
  actor: string
  workerId?: string
  title: string
  detail: string
  tone: ActivityTone
  targetRef?: { kind: 'approval' | 'task'; id: string }
  isNew?: boolean
}

function buildSeedEvents(): ActivityEvent[] {
  const workerIdByName = new Map(SEED_WORKERS.map((w) => [w.name, w.id]))
  const fromAudit: ActivityEvent[] = AUDIT_LOG.map((entry) => {
    const wId = workerIdByName.get(entry.actor)
    const isApprovalAction = entry.action.startsWith('approval.')
    const tone: ActivityTone =
      entry.result === 'Onaylandı'
        ? 'ok'
        : entry.result === 'Reddedildi'
          ? 'rejected'
          : entry.result.includes('bekliyor')
            ? 'pending'
            : 'ok'
    const kind: ActivityKind = isApprovalAction
      ? 'approval'
      : wId
        ? 'agent'
        : 'company'
    const targetRef =
      entry.target.startsWith('a-')
        ? { kind: 'approval' as const, id: entry.target }
        : entry.target.startsWith('t-')
          ? { kind: 'task' as const, id: entry.target }
          : undefined

    const labelMap: Record<string, string> = {
      'approval.request': 'İnsan onayı talep edildi',
      'approval.approve': 'Onay talebi kabul edildi',
      'approval.reject': 'Onay talebi reddedildi',
      'rule.check': 'Kural ve yetki denetimi tamamlandı',
    }

    return {
      id: `seed-${entry.id}`,
      at: entry.at,
      kind,
      actor: entry.actor,
      workerId: wId,
      title: labelMap[entry.action] ?? entry.action,
      detail: `${entry.target.toUpperCase()} · ${entry.result}`,
      tone,
      targetRef,
    }
  })

  return fromAudit.sort((a, b) => (a.at < b.at ? 1 : -1))
}

interface DemoState {
  workers: Worker[]
  tasks: Task[]
  approvals: Approval[]
  memory: MemoryItem[]
  activityEvents: ActivityEvent[]
}

const INITIAL: DemoState = {
  workers: SEED_WORKERS,
  tasks: SEED_TASKS,
  approvals: SEED_APPROVALS,
  memory: SEED_MEMORY,
  activityEvents: buildSeedEvents(),
}

interface DemoStore extends DemoState {
  approve: (id: string, note?: string) => void
  reject: (id: string, note?: string) => void
  reopenApproval: (id: string) => void
  reset: () => void
  pushEvent: (event: Omit<ActivityEvent, 'id' | 'at'>) => void
}

const DemoContext = createContext<DemoStore | null>(null)

const DECIDER = 'İşletme Yetkilisi'

export function DemoProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<DemoState>(INITIAL)

  const decide = useCallback((id: string, status: 'approved' | 'rejected', note?: string) => {
    const stamp = new Date().toISOString()
    setState((prev) => {
      const target = prev.approvals.find((a) => a.id === id)
      const cleanedNote = note?.trim()
      const nextEvent: ActivityEvent = {
        id: `evt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        at: stamp,
        kind: 'approval',
        actor: DECIDER,
        title: status === 'approved' ? 'Onay talebi kabul edildi' : 'Onay talebi reddedildi',
        detail: `${target ? target.title : id.toUpperCase()} · ${status === 'approved' ? 'Onaylandı' : 'Reddedildi'}${cleanedNote ? ` — "${cleanedNote}"` : ''}`,
        tone: status === 'approved' ? 'ok' : 'rejected',
        targetRef: { kind: 'approval', id },
        isNew: true,
      }
      return {
        ...prev,
        approvals: prev.approvals.map((a) =>
          a.id === id ? { ...a, status, decidedAt: stamp, decidedBy: DECIDER } : a
        ),
        activityEvents: [nextEvent, ...prev.activityEvents].slice(0, 40),
      }
    })
  }, [])

  const reopenApproval = useCallback((id: string) => {
    const stamp = new Date().toISOString()
    setState((prev) => {
      const target = prev.approvals.find((a) => a.id === id)
      const nextEvent: ActivityEvent = {
        id: `evt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        at: stamp,
        kind: 'approval',
        actor: DECIDER,
        title: 'Onay kararı geri alındı',
        detail: `${target ? target.title : id.toUpperCase()} · Tekrar bekliyor`,
        tone: 'pending',
        targetRef: { kind: 'approval', id },
        isNew: true,
      }
      return {
        ...prev,
        approvals: prev.approvals.map((a) =>
          a.id === id ? { ...a, status: 'open', decidedAt: null, decidedBy: null } : a
        ),
        activityEvents: [nextEvent, ...prev.activityEvents].slice(0, 40),
      }
    })
  }, [])

  const pushEvent = useCallback((event: Omit<ActivityEvent, 'id' | 'at'>) => {
    const nextEvent: ActivityEvent = {
      ...event,
      id: `evt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      at: new Date().toISOString(),
      isNew: true,
    }
    setState((prev) => ({
      ...prev,
      activityEvents: [nextEvent, ...prev.activityEvents].slice(0, 40),
    }))
  }, [])

  const approve = useCallback((id: string, note?: string) => decide(id, 'approved', note), [decide])
  const reject = useCallback((id: string, note?: string) => decide(id, 'rejected', note), [decide])
  const reset = useCallback(() => {
    const resetEvent: ActivityEvent = {
      id: `evt-reset-${Date.now()}`,
      at: new Date().toISOString(),
      kind: 'company',
      actor: DECIDER,
      title: 'Demo verileri başlangıç durumuna döndürüldü',
      detail: 'Görev ve onay kayıtları sıfırlandı',
      tone: 'info',
      isNew: true,
    }
    setState({ ...INITIAL, activityEvents: [resetEvent, ...buildSeedEvents()] })
  }, [])

  const value = useMemo(
    () => ({ ...state, approve, reject, reopenApproval, reset, pushEvent }),
    [state, approve, reject, reopenApproval, reset, pushEvent]
  )

  return <DemoContext.Provider value={value}>{children}</DemoContext.Provider>
}

export function useDemo(): DemoStore {
  const ctx = useContext(DemoContext)
  if (!ctx) throw new Error('useDemo must be used inside DemoProvider')
  return ctx
}
