import { useState } from 'react'
import {
  Card, CardContent, CardHeader, CardTitle, CardDescription,
} from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/Table'
import { useDemo, type DemoRemovalRole } from '@/store/DemoStore'
import {
  ShieldCheck, Lock, ServerOff, UserCheck, ScrollText, Cpu, Eye, KeyRound,
} from 'lucide-react'
import { APPROVAL_LIMITS } from '@/data/demoData'

const PRINCIPLES = [
  {
    icon: ServerOff,
    title: 'Her işletme ayrı ortamda',
    body:
      'Her müşteri kendi sunucusunda veya kendisine ayrılmış bir sunucuda çalışır. ' +
      'İşletmeler arasında veri, dosya, kimlik bilgisi veya yetki paylaşımı yapılmaz.',
    status: 'Tasarım kararı',
    real: false,
  },
  {
    icon: ShieldCheck,
    title: 'Yönetici ile Danışman ayrı',
    body:
      'Danışman Yönetici’den bağımsız çalışır ve riskli işlemi durdurabilir. ' +
      'Yönetici adlı AI işçi bu durdurmayı tek başına kaldıramaz. Aşağıdaki Operatör/Yönetici rol seçimi insan yetkisinin demo simülasyonudur; gerçek kimlik veya yetki kontrolü yoktur.',
    status: 'Kural tanımlı',
    real: true,
  },
  {
    icon: UserCheck,
    title: 'Kritik işlem insan onayında',
    body:
      'Teklif gönderimi, ödeme, sipariş, dış iletişim ve kritik veri değişikliği ' +
      'yetkili kişinin onayı olmadan yürütülmez. Onay yalnızca belirtilen işlem ve tutar için geçerlidir.',
    status: 'Kural tanımlı',
    real: true,
  },
  {
    icon: KeyRound,
    title: 'Teknik olarak mümkün, yetkili olmak demek değil',
    body:
      'Bir çalışanın erişebildiği sistem, o işlemi yapmaya yetkili olduğu anlamına gelmez. ' +
      'Her işlem tanımlı yetki sınırına göre ayrıca denetlenir.',
    status: 'Kural tanımlı',
    real: true,
  },
  {
    icon: ScrollText,
    title: 'Her karar kayıt altında',
    body:
      'Kimin, ne zaman, hangi işlemi istediği ve kimin karar verdiği değiştirilemez bir ' +
      'denetim kaydına yazılır. Kayıt sonradan düzenlenemez.',
    status: 'Tasarım kararı',
    real: false,
  },
  {
    icon: Cpu,
    title: 'Yerel model önceliği',
    body:
      'Hassas veri işleyen görevler işletmenin kendi sunucusundaki modelde çalışır. ' +
      'Bulut model kullanımı veri sınıfına ve sizin onayınıza bağlıdır.',
    status: 'Tasarım kararı',
    real: false,
  },
]

export function SecurityPage() {
  const { advisorStop, auditLog, startAdvisorStop, clearAdvisorStop } = useDemo()
  const [stopFlow, setStopFlow] = useState<'start' | 'clear' | 'confirm-clear' | null>(null)
  const [removerRole, setRemoverRole] = useState<DemoRemovalRole>('operator')
  const [stopNotice, setStopNotice] = useState('')

  const handleStartStop = () => {
    startAdvisorStop()
    setStopFlow(null)
    setStopNotice('Onay Merkezi kararları durduruldu (demo)')
  }

  const handleClearStop = () => {
    clearAdvisorStop(removerRole)
    setStopFlow(null)
    setStopNotice('Durdurma kaldırıldı (demo)')
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Güvenlik ve Kontrol</h1>
        <p className="text-muted-foreground">
          AI çalışanlarının ne yapabildiği, neyi yapamadığı ve kontrolün nerede kaldığı
        </p>
      </div>

      <Card className="border-amber-200 bg-amber-50/60">
        <CardContent className="pt-5">
          <div className="flex items-start gap-3">
            <Lock size={18} className="mt-0.5 shrink-0 text-amber-700" />
            <div className="text-sm text-amber-900 leading-relaxed">
              <strong>Bu sayfa neyi anlatır:</strong> Mobi AI’ın güvenlik yaklaşımını.
              Bugünkü demo ortamında gerçek kimlik doğrulama, gerçek entegrasyon ve gerçek işlem
              yürütme <strong>yoktur</strong>. Aşağıdaki her madde, kurulumun hangi ilkeye göre
              tasarlandığını söyler — çalışan bir sistem olduğunu değil.
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className={advisorStop ? 'border-destructive/30 bg-destructive/5' : undefined}>
        <CardHeader>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <CardTitle>Danışman güvenlik durdurması</CardTitle>
              <CardDescription>
                Riskli veya yetkisiz işlem senaryosunu güvenli demo verisiyle gösterir
              </CardDescription>
            </div>
            <Badge variant={advisorStop ? 'destructive' : 'secondary'}>
              {advisorStop ? 'Durdurma aktif (demo)' : 'Durdurma pasif (demo)'}
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-muted-foreground" role="status" aria-live="polite">
            {stopNotice || (advisorStop
              ? 'Onay Merkezi kararları bu demo boyunca devre dışıdır.'
              : 'Durdurmayı başlatmak, Onay Merkezi kararlarını yalnızca bu demo oturumunda askıya alır.')}
          </p>

          {!advisorStop ? (
            <div className="space-y-3">
              <Button
                size="lg"
                onClick={() => {
                  setStopNotice('')
                  setStopFlow('start')
                }}
                aria-expanded={stopFlow === 'start'}
              >
                Durdurmayı simüle et
              </Button>
              {stopFlow === 'start' && (
                <div className="space-y-3 rounded-lg border border-border bg-muted/40 p-4" role="group" aria-labelledby="advisor-stop-start-title">
                  <h3 id="advisor-stop-start-title" className="text-sm font-semibold text-foreground">
                    Durdurma başlatma onayı
                  </h3>
                  <p className="text-sm text-muted-foreground">
                    Örnek neden: Danışman, yetki sınırını aşan bir işlem tespit etti. Onay Merkezi’ndeki Onayla/Reddet kararları bu demo boyunca askıya alınacak.
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Bu demo, gerçek işçi veya sistemleri durdurmaz; gerçek işlem ya da bildirim göndermez.
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <Button size="lg" variant="destructive" onClick={handleStartStop}>
                      Durdurmayı başlat (demo)
                    </Button>
                    <Button size="lg" variant="outline" onClick={() => setStopFlow(null)}>
                      Vazgeç
                    </Button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-3">
              <div className="rounded-lg border border-destructive/20 bg-card p-4">
                <p className="text-sm font-semibold text-foreground">Örnek neden</p>
                <p className="text-sm text-muted-foreground">{advisorStop.reason}</p>
                <p className="mt-2 text-xs text-muted-foreground">
                  Başlatılma zamanı: {new Date(advisorStop.startedAt).toLocaleString('tr-TR')}
                </p>
              </div>

              <Button
                size="lg"
                variant="outline"
                onClick={() => {
                  setStopNotice('')
                  setStopFlow(stopFlow === 'clear' || stopFlow === 'confirm-clear' ? null : 'clear')
                }}
                aria-expanded={stopFlow === 'clear' || stopFlow === 'confirm-clear'}
              >
                Kaldırma adımını aç
              </Button>

              {(stopFlow === 'clear' || stopFlow === 'confirm-clear') && (
                <div className="space-y-3 rounded-lg border border-border bg-muted/40 p-4" role="group" aria-labelledby="advisor-stop-clear-title">
                  <h3 id="advisor-stop-clear-title" className="text-sm font-semibold text-foreground">
                    Durdurma kaldırma adımı
                  </h3>
                  <label htmlFor="advisor-stop-remover" className="block text-sm font-medium text-foreground">
                    Durdurmayı kaldıracak demo rolü
                  </label>
                  <select
                    id="advisor-stop-remover"
                    aria-label="Durdurmayı kaldıracak demo rolü"
                    value={removerRole}
                    onChange={(event) => setRemoverRole(event.target.value as DemoRemovalRole)}
                    disabled={stopFlow === 'confirm-clear'}
                    className="h-11 w-full max-w-xs rounded-md border border-input bg-background px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60"
                  >
                    <option value="operator">Operatör</option>
                    <option value="manager">Yönetici</option>
                  </select>
                  <p className="text-xs text-muted-foreground">
                    Rol seçimi yalnızca demo içindir; gerçek kimlik ve yetki doğrulaması yapılmaz.
                  </p>
                  {stopFlow === 'clear' ? (
                    <Button size="lg" onClick={() => setStopFlow('confirm-clear')}>
                      Kaldırma onayını göster
                    </Button>
                  ) : (
                    <div className="space-y-3 rounded-md border border-destructive/20 bg-card p-3">
                      <p className="text-sm text-foreground">
                        {removerRole === 'operator' ? 'Operatör' : 'Yönetici'} rolüyle durdurma kaldırma simülasyonu yapılacak.
                      </p>
                      <div className="flex flex-wrap gap-2">
                        <Button size="lg" variant="destructive" onClick={handleClearStop}>
                          Durdurmayı kaldır (demo)
                        </Button>
                        <Button size="lg" variant="outline" onClick={() => setStopFlow('clear')}>
                          Vazgeç
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {PRINCIPLES.map((p) => {
          const Icon = p.icon
          return (
            <Card key={p.title} className="flex flex-col">
              <CardHeader className="pb-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Icon size={17} className="text-primary shrink-0" />
                    <CardTitle className="text-base leading-snug">{p.title}</CardTitle>
                  </div>
                  <Badge variant={p.real ? 'success' : 'secondary'} className="shrink-0">
                    {p.status}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground leading-relaxed">{p.body}</p>
              </CardContent>
            </Card>
          )
        })}
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Hangi işlem kime geliyor?</CardTitle>
          <CardDescription>
            Onay limitleri — kurulum sırasında işletmeyle birlikte belirlenir
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>İşlem türü</TableHead>
                <TableHead>Ne zaman onay gerekir</TableHead>
                <TableHead className="text-right">Onaylayan</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {APPROVAL_LIMITS.map((l) => (
                <TableRow key={l.id}>
                  <TableCell className="font-medium">{l.label}</TableCell>
                  <TableCell className="text-muted-foreground">{l.threshold}</TableCell>
                  <TableCell className="text-right">{l.approver}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Denetim kaydı — örnek</CardTitle>
          <CardDescription>
            Her işlem ve karar kayda geçer. Bu tablo kurgusal örnek kayıtlardır.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Zaman</TableHead>
                <TableHead>Kim</TableHead>
                <TableHead>İşlem</TableHead>
                <TableHead className="text-right">Sonuç</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {auditLog.map((e) => (
                <TableRow key={e.id}>
                  <TableCell className="text-xs text-muted-foreground whitespace-nowrap">
                    {new Date(e.at).toLocaleString('tr-TR', {
                      day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit',
                    })}
                  </TableCell>
                  <TableCell className="font-medium">{e.actor}</TableCell>
                  <TableCell className="text-muted-foreground">{e.action}</TableCell>
                  <TableCell className="text-right text-xs">{e.result}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Eye size={16} /> Veriniz nerede durur?
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm text-muted-foreground">
            <p>
              Belge, görev ve hafıza kayıtları işletmenin kendi ortamında tutulur. Mobi AI’ın
              merkezi yönetim alanı yalnızca kurulum bilgisi, sürüm, lisans ve sistem sağlığı
              gibi <strong className="text-foreground">teknik meta veriyi</strong> görür.
            </p>
            <p>
              Müşteri içeriği, müşteri kişi bilgisi ve kimlik bilgisi merkezi tarafta tutulmaz.
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Lock size={16} /> Teknik destek erişimi
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm text-muted-foreground">
            <p>
              Destek gerekirse erişim <strong className="text-foreground">sizin onayınızla</strong>,
              süreli ve kapsamı sınırlı olarak açılır. Süre bitince kendiliğinden kapanır ve
              hangi işlemin yapıldığı kayda geçer.
            </p>
            <p>Kalıcı ve sınırsız bir yönetici erişimi tasarlanmamıştır.</p>
          </CardContent>
        </Card>
      </div>

      <p className="text-xs text-muted-foreground border-t border-border pt-4">
        Bu sayfadaki ilkeler Aşama 2 mimari belgeleriyle (izolasyon, yetki, onay, denetim)
        uyumludur. Henüz kurulmamış bileşenler “Tasarım kararı” olarak işaretlenmiştir.
      </p>
    </div>
  )
}
