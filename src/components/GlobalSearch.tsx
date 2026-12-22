import { useEffect, useMemo, useRef, useState } from 'react'
import {
  Activity,
  ArrowUpRight,
  CheckCircle2,
  ClipboardList,
  Search,
  Users,
  X,
} from 'lucide-react'
import { MEMORY_CATEGORY_LABELS, PRIORITY_LABELS, STATUS_LABELS } from '@/data/demoData'
import { useDemo } from '@/store/DemoStore'

export type SearchTargetPage = 'tasks' | 'approvals' | 'workers' | 'memory'

interface SearchResult {
  id: string
  group: 'Görevler' | 'Onaylar' | 'AI Çalışanlar' | 'Şirket Hafızası'
  title: string
  subtitle: string
  page: SearchTargetPage
  workerId?: string
}

interface GlobalSearchProps {
  onNavigate: (page: SearchTargetPage, workerId?: string | null) => void
}

const GROUP_ICON: Record<SearchResult['group'], React.ElementType> = {
  Görevler: ClipboardList,
  Onaylar: CheckCircle2,
  'AI Çalışanlar': Users,
  'Şirket Hafızası': Activity,
}

export function GlobalSearch({ onNavigate }: GlobalSearchProps) {
  const { tasks, approvals, workers, memory } = useDemo()
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const [activeIndex, setActiveIndex] = useState(0)
  const containerRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        inputRef.current?.focus()
        setOpen(true)
      } else if (
        e.key === '/' &&
        document.activeElement?.tagName !== 'INPUT' &&
        document.activeElement?.tagName !== 'TEXTAREA' &&
        document.activeElement?.tagName !== 'SELECT'
      ) {
        e.preventDefault()
        inputRef.current?.focus()
        setOpen(true)
      } else if (e.key === 'Escape' && open) {
        setOpen(false)
        inputRef.current?.blur()
      }
    }
    const onClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    document.addEventListener('keydown', onKeyDown)
    document.addEventListener('mousedown', onClickOutside)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.removeEventListener('mousedown', onClickOutside)
    }
  }, [open])

  const results = useMemo<SearchResult[]>(() => {
    const needle = query.trim().toLocaleLowerCase('tr-TR')
    if (!needle) return []

    const hits: SearchResult[] = []

    for (const t of tasks) {
      const hay = `${t.id} ${t.title} ${t.ownerName} ${t.description} ${STATUS_LABELS[t.status] ?? ''} ${PRIORITY_LABELS[t.priority] ?? ''}`.toLocaleLowerCase('tr-TR')
      if (hay.includes(needle)) {
        hits.push({
          id: `task-${t.id}`,
          group: 'Görevler',
          title: t.title,
          subtitle: `${t.ownerName} · ${STATUS_LABELS[t.status] ?? t.status}`,
          page: 'tasks',
        })
      }
    }

    for (const a of approvals) {
      const hay = `${a.id} ${a.title} ${a.requestedBy} ${a.scope} ${STATUS_LABELS[a.status] ?? ''}`.toLocaleLowerCase('tr-TR')
      if (hay.includes(needle)) {
        hits.push({
          id: `approval-${a.id}`,
          group: 'Onaylar',
          title: a.title,
          subtitle: `${a.requestedBy} · ${a.amount ? `${a.amount.toLocaleString('tr-TR')} TL · ` : ''}${STATUS_LABELS[a.status] ?? a.status}`,
          page: 'approvals',
        })
      }
    }

    for (const w of workers) {
      const hay = `${w.name} ${w.role} ${w.tools.join(' ')} ${w.dataAccess.join(' ')}`.toLocaleLowerCase('tr-TR')
      if (hay.includes(needle)) {
        hits.push({
          id: `worker-${w.id}`,
          group: 'AI Çalışanlar',
          title: w.name,
          subtitle: `${w.role} · ${w.completed}/${w.tasks} görev`,
          page: 'workers',
          workerId: w.id,
        })
      }
    }

    for (const m of memory) {
      const hay = `${m.title} ${m.summary ?? ''} ${m.usage ?? ''} ${m.source} ${MEMORY_CATEGORY_LABELS[m.category] ?? m.category} ${m.access}`.toLocaleLowerCase('tr-TR')
      if (hay.includes(needle)) {
        hits.push({
          id: `mem-${m.id}`,
          group: 'Şirket Hafızası',
          title: m.title,
          subtitle: `${MEMORY_CATEGORY_LABELS[m.category] ?? m.category} · ${m.source}`,
          page: 'memory',
        })
      }
    }

    return hits.slice(0, 12)
  }, [query, tasks, approvals, workers, memory])

  useEffect(() => {
    setActiveIndex(0)
  }, [query])

  const handleSelect = (item: SearchResult) => {
    onNavigate(item.page, item.workerId ?? null)
    setOpen(false)
    setQuery('')
    inputRef.current?.blur()
  }

  const handleInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!open || results.length === 0) return
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setActiveIndex((prev) => (prev + 1) % results.length)
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActiveIndex((prev) => (prev - 1 + results.length) % results.length)
    } else if (e.key === 'Enter') {
      e.preventDefault()
      const selected = results[activeIndex]
      if (selected) handleSelect(selected)
    }
  }

  const grouped = useMemo(() => {
    const map = new Map<SearchResult['group'], { item: SearchResult; idx: number }[]>()
    results.forEach((item, idx) => {
      const list = map.get(item.group) ?? []
      list.push({ item, idx })
      map.set(item.group, list)
    })
    return Array.from(map.entries())
  }, [results])

  return (
    <div ref={containerRef} className="relative flex-1 max-w-md">
      <div className="flex items-center gap-2.5 h-9 px-3 rounded-lg border border-border/80 bg-muted/45 focus-within:bg-white focus-within:border-primary/50 focus-within:ring-2 focus-within:ring-primary/15 transition-all">
        <Search className="h-4 w-4 text-muted-foreground shrink-0" />
        <input
          ref={inputRef}
          type="search"
          value={query}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            setQuery(e.target.value)
            setOpen(true)
          }}
          onKeyDown={handleInputKeyDown}
          placeholder="Görev, onay, çalışan veya hafıza ara…"
          aria-label="Uygulamada anında ara"
          aria-expanded={open && query.trim().length > 0}
          className="w-full border-none bg-transparent focus:outline-none text-xs sm:text-sm text-foreground placeholder:text-muted-foreground"
          autoComplete="off"
        />
        {query ? (
          <button
            type="button"
            onClick={() => {
              setQuery('')
              inputRef.current?.focus()
            }}
            aria-label="Aramayı temizle"
            className="text-muted-foreground hover:text-foreground p-0.5"
          >
            <X size={13} />
          </button>
        ) : (
          <kbd className="hidden xl:inline-flex items-center px-1.5 py-0.5 rounded border border-border bg-white text-[10px] font-medium text-muted-foreground shrink-0">
            Ctrl K
          </kbd>
        )}
      </div>

      {open && query.trim().length > 0 && (
        <div
          role="listbox"
          className="absolute left-0 right-0 mt-2 rounded-xl border border-border bg-white shadow-xl overflow-hidden z-50"
        >
          {results.length === 0 ? (
            <div className="px-4 py-6 text-center text-xs text-muted-foreground">
              “{query.trim()}” için eşleşen kayıt bulunamadı.
            </div>
          ) : (
            <div className="max-h-96 overflow-y-auto py-1.5">
              {grouped.map(([group, entries]) => {
                const Icon = GROUP_ICON[group]
                return (
                  <div key={group} className="pb-1 last:pb-0">
                    <div className="px-3.5 pt-2 pb-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                      <Icon size={11} />
                      {group}
                    </div>
                    {entries.map(({ item, idx }) => {
                      const active = idx === activeIndex
                      return (
                        <button
                          key={item.id}
                          type="button"
                          role="option"
                          aria-selected={active}
                          onMouseEnter={() => setActiveIndex(idx)}
                          onClick={() => handleSelect(item)}
                          className={`w-full flex items-center justify-between gap-3 px-3.5 py-2 text-left transition-colors ${
                            active ? 'bg-primary/[0.07]' : 'hover:bg-muted/60'
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="text-xs font-semibold text-foreground truncate">
                              {item.title}
                            </div>
                            <div className="text-[11px] text-muted-foreground truncate">
                              {item.subtitle}
                            </div>
                          </div>
                          <ArrowUpRight
                            size={14}
                            className={`shrink-0 transition-opacity ${
                              active ? 'text-primary opacity-100' : 'text-muted-foreground opacity-40'
                            }`}
                          />
                        </button>
                      )
                    })}
                  </div>
                )
              })}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
