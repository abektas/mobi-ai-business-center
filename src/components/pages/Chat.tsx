import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { CHAT_EXAMPLES } from '@/data/demoData'
import { Send, RotateCcw } from 'lucide-react'
import { useState } from 'react'

const DEMO_REPLIES: Record<string, string> = {
  'Bugünkü işletme raporunu hazırla.':
    'Bugün 5 görev tamamlandı, 3 görev açık. En kritik: 3 fatura tahsilatı gecikiyor. Satış teklifi Akme Mobilya için hazırlanmış, onay bekliyor.',
  'Geciken müşteri tekliflerini göster.':
    'Şu anda 1 geciken teklif yok. Akme Mobilya teklifi onay beklemede (2 gün).',
  'Tahsilatı geciken faturaları listele.':
    'Müşteri A, B ve C faturaları 15 gün üzeri. Finans Sorumlusu ile iletişime geçilmiştir.',
  'Üretimdeki kritik sorunları bildir.':
    'Üretim emri #4821 planlandı ve montaja indirildi. Stok #112 değişikliği onaylanmadı.',
  "Satış Sorumlusu'na yeni görev ver.":
    'Yeni görev oluşturuldu: “Müşteri D ziyareti planla”. Satış Sorumlusu atandı, öncelik orta.',
}

export function ChatPage() {
  const [input, setInput] = useState('')
  const [messages, setMessages] = useState<{ role: 'user' | 'assistant'; text: string }[]>([
    {
      role: 'assistant',
      text: 'Merhaba! Size nasıl yardımcı olabilirim? Örnek: “Bugünkü işletme raporunu hazırla.”',
    },
  ])

  const handleSend = () => {
    if (!input.trim()) return
    const userMsg = { role: 'user' as const, text: input }
    setMessages((prev) => [...prev, userMsg])
    setInput('')

    const reply =
      DEMO_REPLIES[input.trim()] ||
      'Bu konuda şu anda örnek yanıt yok. Demo modunda gerçek veri kullanılmamaktadır.'
    setTimeout(() => {
      setMessages((prev) => [...prev, { role: 'assistant', text: reply }])
    }, 600)
  }

  return (
    <div className="flex flex-col h-full">
      <Card>
        <CardHeader>
          <CardTitle>İletişim Merkezi</CardTitle>
          <CardDescription>Yönetici AI ile demo sohbet. Gerçek Hermes bağlantısı yok.</CardDescription>
        </CardHeader>
        <CardContent className="flex-1 flex flex-col">
          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {messages.map((m, i) => (
              <div
                key={i}
                className={`flex ${
                  m.role === 'user' ? 'justify-end' : 'justify-start'
                }`}
              >
                <div
                  className={`max-w-[80%] p-3 rounded-xl ${
                    m.role === 'user'
                      ? 'bg-primary text-white'
                      : 'bg-muted text-foreground'
                  }`}
                >
                  {m.text}
                </div>
              </div>
            ))}
          </div>
          <div className="p-4 border-t border-border">
            <div className="flex items-center gap-2">
              <input
                className="flex-1 border border-input rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-primary outline-none"
                placeholder="Mesaj yazın…"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSend()}
              />
              <Button onClick={handleSend} disabled={!input.trim()}>
                <Send size={16} />
              </Button>
              <Button variant="outline" size="sm" onClick={() => setInput('')}>
                <RotateCcw size={16} />
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="mt-4">
        <CardHeader>
          <CardTitle>Örnek komutlar</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {CHAT_EXAMPLES.map((c, i) => (
              <button
                key={i}
                onClick={() => setInput(c)}
                className="text-left p-2 rounded border border-border text-sm text-left hover:bg-muted transition-colors"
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

