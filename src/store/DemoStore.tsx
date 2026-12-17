import { createContext, useCallback, useContext, useMemo, useState } from 'react'
import {
  APPROVALS as SEED_APPROVALS,
  AUDIT_LOG as SEED_AUDIT_LOG,
  MEMORY_ITEMS as SEED_MEMORY,
  TASKS as SEED_TASKS,
  WORKERS as SEED_WORKERS,
  type Approval,
  type AuditEntry,
  type MemoryItem,
  type Task,
  type Worker,
} from '@/data/demoData'

interface DemoState {
  workers: Worker[]
  tasks: Task[]
  approvals: Approval[]
  memory: MemoryItem[]
  advisorStop: { reason: string; startedAt: string } | null
  auditLog: AuditEntry[]
}

const INITIAL: DemoState = {
  workers: SEED_WORKERS,
  tasks: SEED_TASKS,
  approvals: SEED_APPROVALS,
  memory: SEED_MEMORY,
  advisorStop: null,
  auditLog: SEED_AUDIT_LOG,
}

export type DemoRemovalRole = 'operator' | 'manager'

interface DemoStore extends DemoState {
  approve: (id: string) => void
  reject: (id: string) => void
  startAdvisorStop: () => void
  clearAdvisorStop: (role: DemoRemovalRole) => void
  reset: () => void
}

const DemoContext = createContext<DemoStore | null>(null)

const DECIDER = 'İşletme Yetkilisi'

export function DemoProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<DemoState>(INITIAL)

  const decide = useCallback((id: string, status: 'approved' | 'rejected') => {
    const stamp = new Date().toISOString()
    setState((prev) => {
      if (prev.advisorStop) return prev
      return {
        ...prev,
        approvals: prev.approvals.map((a) =>
          a.id === id ? { ...a, status, decidedAt: stamp, decidedBy: DECIDER } : a
        ),
      }
    })
  }, [])

  const approve = useCallback((id: string) => decide(id, 'approved'), [decide])
  const reject = useCallback((id: string) => decide(id, 'rejected'), [decide])
  const startAdvisorStop = useCallback(() => {
    const at = new Date().toISOString()
    setState((prev) => {
      if (prev.advisorStop) return prev
      return {
        ...prev,
        advisorStop: {
          reason: 'Demo senaryosu: Danışman, yetki sınırını aşan bir işlem tespit etti.',
          startedAt: at,
        },
        auditLog: [
          {
            id: `demo-advisor-stop-apply-${at}`,
            at,
            actor: 'Danışman (demo)',
            action: 'advisor_stop.apply (demo)',
            target: 'Güvenlik durdurması',
            result: 'Durdurma etkin; gerçek sistem etkilenmedi.',
          },
          ...prev.auditLog,
        ],
      }
    })
  }, [])

  const clearAdvisorStop = useCallback((role: DemoRemovalRole) => {
    const at = new Date().toISOString()
    setState((prev) => {
      if (!prev.advisorStop) return prev
      const actor = role === 'operator' ? 'Operatör (demo)' : 'Yönetici (demo)'
      return {
        ...prev,
        advisorStop: null,
        auditLog: [
          {
            id: `demo-advisor-stop-clear-${at}`,
            at,
            actor,
            action: 'advisor_stop.clear (demo)',
            target: 'Güvenlik durdurması',
            result: 'Durdurma kaldırıldı; gerçek yetki kontrolü yapılmadı.',
          },
          ...prev.auditLog,
        ],
      }
    })
  }, [])
  const reset = useCallback(() => setState(INITIAL), [])

  const value = useMemo(
    () => ({ ...state, approve, reject, startAdvisorStop, clearAdvisorStop, reset }),
    [state, approve, reject, startAdvisorStop, clearAdvisorStop, reset]
  )

  return <DemoContext.Provider value={value}>{children}</DemoContext.Provider>
}

export function useDemo(): DemoStore {
  const ctx = useContext(DemoContext)
  if (!ctx) throw new Error('useDemo must be used inside DemoProvider')
  return ctx
}
