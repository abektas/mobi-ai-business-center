import { createContext, useCallback, useContext, useMemo, useState } from 'react'
import {
  APPROVALS as SEED_APPROVALS,
  MEMORY_ITEMS as SEED_MEMORY,
  TASKS as SEED_TASKS,
  WORKERS as SEED_WORKERS,
  type Approval,
  type MemoryItem,
  type Task,
  type Worker,
} from '@/data/demoData'

interface DemoState {
  workers: Worker[]
  tasks: Task[]
  approvals: Approval[]
  memory: MemoryItem[]
}

const INITIAL: DemoState = {
  workers: SEED_WORKERS,
  tasks: SEED_TASKS,
  approvals: SEED_APPROVALS,
  memory: SEED_MEMORY,
}

interface DemoStore extends DemoState {
  approve: (id: string) => void
  reject: (id: string) => void
  reset: () => void
  changed: boolean
}

const DemoContext = createContext<DemoStore | null>(null)

const DECIDER = 'İşletme Yetkilisi'

export function DemoProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<DemoState>(INITIAL)
  const [changed, setChanged] = useState(false)

  const decide = useCallback((id: string, status: 'approved' | 'rejected') => {
    const stamp = new Date().toISOString()
    setState((prev) => ({
      ...prev,
      approvals: prev.approvals.map((a) =>
        a.id === id ? { ...a, status, decidedAt: stamp, decidedBy: DECIDER } : a
      ),
    }))
    setChanged(true)
  }, [])

  const approve = useCallback((id: string) => decide(id, 'approved'), [decide])
  const reject = useCallback((id: string) => decide(id, 'rejected'), [decide])

  const reset = useCallback(() => {
    setState(INITIAL)
    setChanged(false)
  }, [])

  const value = useMemo(
    () => ({ ...state, approve, reject, reset, changed }),
    [state, approve, reject, reset, changed]
  )

  return <DemoContext.Provider value={value}>{children}</DemoContext.Provider>
}

export function useDemo(): DemoStore {
  const ctx = useContext(DemoContext)
  if (!ctx) throw new Error('useDemo must be used inside DemoProvider')
  return ctx
}
