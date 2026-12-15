import {
  Card, CardContent, CardHeader, CardTitle, CardDescription,
} from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import {
  ArrowRight, Users2, Workflow, ShieldCheck, ScanSearch, Settings2, Rocket,
  Building2, ClipboardList, CheckCircle2, Sparkles,
} from 'lucide-react'
import { BUSINESS } from '@/data/demoData'
import { useDemo } from '@/store/DemoStore'

const STEPS = [
  {
    n: '01',
    icon: ScanSearch,
    title: 'İşletmeyi ve süreçleri analiz ederiz',
    body:
      'Hangi işlerin kim tarafından, hangi sistemde, ne sıklıkla yapıldığını çıkarırız. ' +
      'Hazır paket kurmayız; işletmenin gerçek akışına bakarız.',
    detail: 'Çıktı: süreç haritası ve ihtiyaç listesi',
  },
  {
    n: '02',
    icon: Settings2,
    title: 'AI çalışanlarını ve yetkilerini tasarlarız',
    body:
      'Her iş için bir çalışan rolü, her role bir görev tanımı ve net bir yetki sınırı tanımlarız. ' +
      'Planı siz onaylamadan kuruluma geçmeyiz.',
    detail: 'Çıktı: AI Çalışan Organizasyon Planı (onayınıza sunulur)',
  },
  {
    n: '03',
    icon: Rocket,
    title: 'İzole ortamda kurar ve kontrollü devreye alırız',
    body:
      'Sistem sizin sunucunuzda veya size özel bir sunucuda, diğer işletmelerden ayrı kurulur. ' +
      'Test edilir, kritik işlemler insan onayında kalır, sonra yetkili kişinize devredilir.',
    detail: 'Çıktı: çalışır, test edilmiş ve devredilmiş sistem',
  },
]

const ROLES = [
  {
    icon: Workflow,
    title: 'Yönetici',
    sub: 'Ana koordinatör',
    body: 'İşi planlar, doğru çalışana dağıtır, sonuçları birleştirir.',
    limit: 'Kendi yetkisini genişletemez.',
    tone: 'border-primary/30 bg-primary/5',
  },
  {
    icon: ShieldCheck,
    title: 'Danışman',
    sub: 'Bağımsız denetçi',
    body: 'Yetkisiz veya riskli işlemi durdurur. Yönetici’den bağımsızdır.',
    limit: 'Durdurmayı Yönetici tek başına kaldıramaz.',
    tone: 'border-amber-300 bg-amber-50',
  },
  {
    icon: Users2,
    title: 'Uzman çalışanlar',
    sub: 'Görev odaklı',
    body: 'Satış, üretim, finans, satın alma gibi tek bir alanda uzmanlaşır.',
    limit: 'Yalnızca kendi kapsamındaki işi yapar.',
    tone: 'border-border bg-muted/40',
  },
]

export function OverviewPage({ onStart, onGo }: { onStart: () => void; onGo: (p: 'dashboard') => void }) {
  const { workers, tasks, approvals } = useDemo()
  const pending = approvals.filter((a) => a.status === 'open').length
  const openTasks = tasks.filter((t) => t.status !== 'done').length

  return (
    <div className="space-y-8">
      {/* HERO — P0-1 */}
      <section className="rounded-xl border border-border bg-card p-6 sm:p-8">
        <div className="max-w-3xl">
          <Badge variant="secondary" className="mb-3">
            <Building2 size={12} className="mr-1" /> {BUSINESS.sector} · {BUSINESS.city}
          </Badge>
          <h1 className="text-2xl sm:text-3xl font-bold text-foreground leading-tight">
            İşletmenizin kendi AI çalışan ekibi
          </h1>
          <p className="mt-3 text-muted-foreground leading-relaxed">
            Mobi AI, işletmenizin gerçek iş akışlarını analiz eder ve o işi yürütecek AI
            çalışanlarını kurar. Çalışanlar birbirleriyle koordine olur; karar gerektiren her
            adımda kontrol sizde kalır. Hazır bir sohbet botu değil, işi yapan bir ekip.
          </p>

          <dl className="mt-6 grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div>
              <dt className="text-xs text-muted-foreground">AI çalışanı</dt>
              <dd className="text-xl font-bold text-foreground">{workers.length}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">Devam eden iş</dt>
              <dd className="text-xl font-bold text-foreground">{openTasks}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">Onayınızı bekleyen</dt>
              <dd className="text-xl font-bold text-amber-600">{pending}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">Tamamlanan</dt>
              <dd className="text-xl font-bold text-green-600">
                {tasks.filter((t) => t.status === 'done').length}
              </dd>
            </div>
          </dl>

          <div className="mt-6 flex flex-wrap gap-3">
            <Button onClick={onStart}>
              <Sparkles size={16} className="mr-2" /> 6 adımlık demoyu başlat
            </Button>
            <Button variant="outline" onClick={() => onGo('dashboard')}>
              Genel Bakış’a git <ArrowRight size={16} className="ml-2" />
            </Button>
          </div>
          <p className="mt-3 text-xs text-muted-foreground">
            Demo turu yaklaşık 3 dakika sürer. Her adımda ne gördüğünüzü kısaca anlatır, dilediğiniz an kapatabilirsiniz.
          </p>
        </div>
      </section>

      {/* P0-7 — Nasıl çalışır? */}
      <section>
        <div className="mb-4">
          <h2 className="text-lg font-bold text-foreground">Nasıl çalışır?</h2>
          <p className="text-sm text-muted-foreground">
            Üç aşama. İkinci aşamada kurulum, sizin onayınız olmadan başlamaz.
          </p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {STEPS.map((s) => {
            const Icon = s.icon
            return (
              <Card key={s.n} className="flex flex-col">
                <CardHeader className="pb-2">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="h-9 w-9 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
                      <Icon size={18} />
                    </span>
                    <span className="text-xs font-mono text-muted-foreground">{s.n}</span>
                  </div>
                  <CardTitle className="text-base leading-snug">{s.title}</CardTitle>
                </CardHeader>
                <CardContent className="flex-1 space-y-3">
                  <p className="text-sm text-muted-foreground leading-relaxed">{s.body}</p>
                  <p className="text-xs text-foreground/70 border-t border-border pt-2">{s.detail}</p>
                </CardContent>
              </Card>
            )
          })}
        </div>
      </section>

      {/* Organizasyon ayrımı */}
      <section>
        <div className="mb-4">
          <h2 className="text-lg font-bold text-foreground">Kim ne yapıyor?</h2>
          <p className="text-sm text-muted-foreground">
            Üç rol var ve yetkileri birbirinden ayrıdır. Bu ayrım arayüzde değil, çalışma
            kurallarında uygulanır.
          </p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {ROLES.map((r) => {
            const Icon = r.icon
            return (
              <div key={r.title} className={`rounded-lg border p-4 ${r.tone}`}>
                <div className="flex items-center gap-2">
                  <Icon size={16} className="text-foreground" />
                  <span className="font-semibold text-foreground">{r.title}</span>
                </div>
                <div className="text-xs text-muted-foreground mt-0.5">{r.sub}</div>
                <p className="text-sm text-foreground/80 mt-2 leading-relaxed">{r.body}</p>
                <p className="text-xs text-muted-foreground mt-2 pt-2 border-t border-black/5">{r.limit}</p>
              </div>
            )
          })}
        </div>
      </section>

      {/* Nereden bakılır */}
      <section>
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Bu ekranda ne bulacaksınız?</CardTitle>
            <CardDescription>Menüdeki her bölüm bir iş sorusunu yanıtlar</CardDescription>
          </CardHeader>
          <CardContent className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {[
              { icon: ClipboardList, t: 'Genel Bakış', d: 'Bugün ne oldu, ne bekliyor?' },
              { icon: Users2, t: 'AI Çalışanlar', d: 'Kim ne yapıyor, yetkisi nerede bitiyor?' },
              { icon: Workflow, t: 'Görev Merkezi', d: 'Hangi iş hangi aşamada, sırada ne var?' },
              { icon: CheckCircle2, t: 'Onay Merkezi', d: 'Hangi karar bende?' },
            ].map((x) => {
              const Icon = x.icon
              return (
                <div key={x.t} className="flex items-start gap-3 rounded-lg border border-border p-3">
                  <Icon size={16} className="mt-0.5 shrink-0 text-muted-foreground" />
                  <div>
                    <div className="text-sm font-medium text-foreground">{x.t}</div>
                    <div className="text-xs text-muted-foreground">{x.d}</div>
                  </div>
                </div>
              )
            })}
          </CardContent>
        </Card>
      </section>

      <p className="text-xs text-muted-foreground border-t border-border pt-4">
        Bu ekrandaki tüm sayılar kurgusal demo verisinden hesaplanır. Gerçek müşteri verisi,
        canlı entegrasyon veya gerçek işlem yoktur.
      </p>
    </div>
  )
}
