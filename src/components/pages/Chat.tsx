import { useMemo, useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { CHAT_EXAMPLES } from '@/data/demoData'
import { Send, RotateCcw, Info } from 'lucide-react'
import { useDemo } from '@/store/DemoStore'

/**
 * Demo yanıtları — hiçbir sayı sabit yazılmaz, görev/onay kayıtlarından türetilir.
 * Gerçek model çağrısı yoktur.
 */
function buildReplies(
  tasks: { status: string; priority: string; needsApproval: boolean; title: string }[],
  approvals: { status: string; title: string; amount: number | null }[]
): Record<string, string> {
  const done = tasks.filter((t) => t.status === 'done').length
  const open = tasks.filter((t) => t.status === 'open').length
  const pending = tasks.filter((t) => t.status === 'pending').length
  const pendingApprovals = approvals.filter((a) => a.status === 'open')
  const critical = tasks.filter((t) => t.priority === 'critical' && t.status !== 'done')

  return {
    'Bugünkü işletme raporunu hazırla.':
      `Bugün ${done} görev tamamlandı, ${open + pending} iş sürüyor. ` +
      (pendingApprovals.length
        ? `${pendingApprovals.length} işlem onayınızı bekliyor. `
        : 'Bekleyen onay yok. ') +
      (critical.length ? `En kritik konu: ${critical[0].title.toLowerCase()}.` : 'Kritik açık iş yok.'),
    'Geciken müşteri tekliflerini göster.':
      pendingApprovals.filter((a) => a.title.toLowerCase().includes('teklif')).length
        ? `Onay bekleyen teklif: ${pendingApprovals
            .filter((a) => a.title.toLowerCase().includes('teklif'))
            .map((a) => a.title)
            .join(', ')}.`
        : 'Onay bekleyen teklif yok.',
    'Tahsilatı geciken faturaları listele.':
      'Tahsilat kayıtları bu demoda ayrı örnek işletme verisidir. ' +
      'Gerçek kurulumda muhasebe sisteminizden okunur.',
    'Üretimdeki kritik sorunları bildir.':
      'Üretim verisi bu demoda ayrı örnek işletme verisidir. ' +
      'Gerçek kurulumda ERP/üretim sisteminizden okunur.',
    'Satış Sorumlusu’na yeni görev ver.':
      'Bu demoda görev oluşturma kapalıdır. Gerçek kurulumda Yönetici görevi oluşturur ve ' +
      'yetki sınırı içinde Satış Sorumlusu’na atar.',
  }
}

export function ChatPage() {
  const { tasks, approvals } = useDemo()
  const [input, setInput] = useState('')
  const [messages, setMessages] = useState<{ role: 'user' | 'assistant'; text: string }[]>([
    {
      role: 'assistant',
      text: 'Merhaba. Bu bir demo sohbetidir — gerçek model çağrısı yapılmaz. Örnek bir komut seçebilirsiniz.',
    },
  ])

  const REPLIES = useMemo(() => buildReplies(tasks, approvals), [tasks, approvals])

  const handleSend = () => {
    if (!input.trim()) return
    const userMsg = { role: 'user' as const, text: input }
    setMessages((prev) => [...prev, userMsg])
    setInput('')

    const reply =
      REPLIES[input.trim()] ||
      'Bu komut için demo yanıtı tanımlı değil. Aşağıdaki örnek komutlardan birini deneyin.'
    window.setTimeout(() => {
      setMessages((prev) => [...prev, { role: 'assistant', text: reply }])
    }, 500)
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">İletişim</h1>
        <p className="text-muted-foreground">
          Yönetici ile yazışma örneği. Gerçek Hermes bağlantısı ve model çağrısı yoktur.
        </p>
      </div>

      <div className="rounded-lg border border-border bg-muted/40 px-4 py-3 flex items-start gap-2.5">
        <Info size={15} className="mt-0.5 shrink-0 text-muted-foreground" />
        <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
          <strong className="text-foreground">Demo davranışı:</strong> Yanıtlar tanımlı örnek
          komutlardan üretilir; sayılar görev ve onay kayıtlarından hesaplanır. Serbest metin
          anlaşılmaz.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Sohbet</CardTitle>
          <CardDescription>Tüm mesajlar tarayıcı belleğinde tutulur, hiçbir yere gönderilmez</CardDescription>
        </CardHeader>
        <CardContent>
          <div
            className="max-h-[420px] overflow-y-auto p-1 space-y-4"
            role="log"
            aria-live="polite"
            aria-label="Sohbet geçmişi"
          >
            {messages.map((m, i) => (
              <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div
                  className={`max-w-[80%] p-3 rounded-xl text-sm leading-relaxed ${
                    m.role === 'user' ? 'bg-primary text-white' : 'bg-muted text-foreground'
                  }`}
                >
                  {m.text}
                </div>
              </div>
            ))}
          </div>

          <div className="pt-4 mt-4 border-t border-border">
            <label htmlFor="chat-input" className="sr-only">
              Mesajınız
            </label>
            <div className="flex items-center gap-2">
              <input
                id="chat-input"
                className="flex-1 border border-border rounded-lg px-3 py-2 text-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                placeholder="Mesaj yazın…"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                autoComplete="off"
              />
              <Button onClick={handleSend} disabled={!input.trim()} aria-label="Mesajı gönder">
                <Send size={16} />
              </Button>
              <Button
                variant="outline"
                onClick={() => setInput('')}
                aria-label="Yazılanı temizle"
              >
                <RotateCcw size={16} />
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Örnek komutlar</CardTitle>
          <CardDescription>Bunlardan biri tanımlı demo yanıtı üretir</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {CHAT_EXAMPLES.map((c) => (
              <button
                key={c}
                onClick={() => setInput(c)}
                className="text-left p-2.5 rounded-lg border border-border text-sm text-foreground hover:bg-muted transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                {c}
              </button>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
