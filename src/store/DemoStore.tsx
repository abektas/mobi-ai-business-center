import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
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

const DEMO_STORAGE_KEY = 'mobi_ai_demo_state_v1'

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

function hydrateMemory(items: MemoryItem[]): MemoryItem[] {
  const seedById = new Map(SEED_MEMORY.map((m) => [m.id, m]))
  return items.map((m) => {
    const seed = seedById.get(m.id)
    if (!seed) {
      return {
        ...m,
        status: m.status ?? 'active',
        pinned: m.pinned ?? false,
      }
    }
    return {
      ...seed,
      ...m,
      summary: m.summary ?? seed.summary,
      usage: m.usage ?? seed.usage,
      goldenRule: m.goldenRule ?? seed.goldenRule,
      exampleScenario: m.exampleScenario ?? seed.exampleScenario,
      status: m.status ?? seed.status ?? 'active',
      pinned: m.pinned ?? seed.pinned ?? false,
      title: m.title || seed.title,
    }
  })
}

function loadDemoState(): DemoState {
  try {
    const raw = window.localStorage.getItem(DEMO_STORAGE_KEY)
    if (!raw) return INITIAL
    const parsed = JSON.parse(raw) as Partial<DemoState>
    const workers = Array.isArray(parsed.workers) && parsed.workers.length ? parsed.workers : SEED_WORKERS
    const tasks = Array.isArray(parsed.tasks) ? parsed.tasks : SEED_TASKS
    const approvals = Array.isArray(parsed.approvals) ? parsed.approvals : SEED_APPROVALS
    const memory = Array.isArray(parsed.memory) ? hydrateMemory(parsed.memory) : SEED_MEMORY
    const activityEvents = Array.isArray(parsed.activityEvents)
      ? parsed.activityEvents.slice(0, 40)
      : buildSeedEvents()
    return { workers, tasks, approvals, memory, activityEvents }
  } catch {
    return INITIAL
  }
}

interface DemoStore extends DemoState {
  approve: (id: string, note?: string) => void
  reject: (id: string, note?: string) => void
  reopenApproval: (id: string) => void
  reset: () => void
  pushEvent: (event: Omit<ActivityEvent, 'id' | 'at'>) => void
  addMemory: (item: Omit<MemoryItem, 'id' | 'date' | 'isCustom'>) => void
  updateMemory: (id: string, patch: Partial<Omit<MemoryItem, 'id' | 'isCustom'>>) => void
  togglePinMemory: (id: string) => void
  removeMemory: (id: string) => void
}

const DemoContext = createContext<DemoStore | null>(null)

const DECIDER = 'İşletme Yetkilisi'

export function DemoProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<DemoState>(() => loadDemoState())

  useEffect(() => {
    try {
      window.localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(state))
    } catch {
      // Depolama kotası dolarsa veya gizli moddaysa sessizce devam et.
    }
  }, [state])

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

  const addMemory = useCallback((item: Omit<MemoryItem, 'id' | 'date' | 'isCustom'>) => {
    const today = new Date().toISOString().slice(0, 10)
    const id = `m-${Date.now().toString(36)}`
    const newItem: MemoryItem = {
      ...item,
      id,
      date: today,
      status: item.status ?? 'active',
      pinned: item.pinned ?? false,
      isCustom: true,
    }
    const nextEvent: ActivityEvent = {
      id: `evt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      at: new Date().toISOString(),
      kind: 'company',
      actor: item.source || DECIDER,
      title: 'Şirket hafızasına yeni kayıt eklendi',
      detail: item.title,
      tone: 'info',
      isNew: true,
    }
    setState((prev) => ({
      ...prev,
      memory: [newItem, ...prev.memory],
      activityEvents: [nextEvent, ...prev.activityEvents].slice(0, 40),
    }))
  }, [])

  const updateMemory = useCallback((id: string, patch: Partial<Omit<MemoryItem, 'id' | 'isCustom'>>) => {
    const today = new Date().toISOString().slice(0, 10)
    setState((prev) => {
      const target = prev.memory.find((m) => m.id === id)
      const nextEvent: ActivityEvent = {
        id: `evt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        at: new Date().toISOString(),
        kind: 'company',
        actor: DECIDER,
        title: 'Şirket hafızası kaydı güncellendi',
        detail: patch.title ?? target?.title ?? id.toUpperCase(),
        tone: 'info',
        isNew: true,
      }
      return {
        ...prev,
        memory: prev.memory.map((m) =>
          m.id === id ? { ...m, ...patch, date: patch.date ?? today } : m,
        ),
        activityEvents: [nextEvent, ...prev.activityEvents].slice(0, 40),
      }
    })
  }, [])

  const togglePinMemory = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      memory: prev.memory.map((m) => (m.id === id ? { ...m, pinned: !m.pinned } : m)),
    }))
  }, [])

  const removeMemory = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      memory: prev.memory.filter((m) => m.id !== id),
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
    try {
      window.localStorage.removeItem(DEMO_STORAGE_KEY)
    } catch {
      // ignore
    }
    setState({ ...INITIAL, activityEvents: [resetEvent, ...buildSeedEvents()] })
  }, [])

  const value = useMemo(
    () => ({
      ...state,
      approve,
      reject,
      reopenApproval,
      reset,
      pushEvent,
      addMemory,
      updateMemory,
      togglePinMemory,
      removeMemory,
    }),
    [state, approve, reject, reopenApproval, reset, pushEvent, addMemory, updateMemory, togglePinMemory, removeMemory]
  )

  return <DemoContext.Provider value={value}>{children}</DemoContext.Provider>
}

export function useDemo(): DemoStore {
  const ctx = useContext(DemoContext)
  if (!ctx) throw new Error('useDemo must be used inside DemoProvider')
  return ctx
}
