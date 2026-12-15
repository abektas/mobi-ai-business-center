import {
  Card, CardContent, CardHeader, CardTitle, CardDescription,
} from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/Table'
import {
  ShieldCheck, Lock, ServerOff, UserCheck, ScrollText, Cpu, Eye, KeyRound,
} from 'lucide-react'
import { APPROVAL_LIMITS, AUDIT_LOG } from '@/data/demoData'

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
      'Yönetici bu durdurmayı tek başına kaldıramaz; yalnızca yetkilendirilmiş insan kaldırabilir.',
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
              {AUDIT_LOG.map((e) => (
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
