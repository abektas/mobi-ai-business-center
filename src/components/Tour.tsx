import { useEffect } from 'react'
import { X, ChevronRight, ChevronLeft, Lightbulb } from 'lucide-react'

export type TourPage =
  | 'overview' | 'dashboard' | 'workers' | 'tasks' | 'approvals' | 'reports' | 'security'

export interface TourStep {
  page: TourPage
  title: string
  body: string
  cue: string
}

export const TOUR_STEPS: TourStep[] = [
  {
    page: 'dashboard',
    title: '1. Genel Bakış — bugün ne oldu?',
    body:
      'İşletmenin günlük fotoğrafı. Kaç AI çalışanı var, kaç iş sürüyor, kaç iş sizin onayınızı bekliyor. ' +
      'Bütün sayılar görev, çalışan ve onay kayıtlarından hesaplanır; sabit yazılmış bir oran yok.',
    cue: 'Dikkat edin: “Onayınızı bekleyen” sayısı ile Onay Merkezi’ndeki kayıt sayısı aynıdır.',
  },
  {
    page: 'workers',
    title: '2. AI Çalışanlar — kim ne yapıyor?',
    body:
      'Her çalışanın bir görevi, bir yetki sınırı ve insana devrettiği bir nokta var. Bu ekran bir personel listesi değil, ' +
      'işletmeye özel kurulmuş bir organizasyon.',
    cue: 'Bir çalışanı açın: “Yetki sınırı” satırı, o çalışanın neyi yapamayacağını söyler.',
  },
  {
    page: 'tasks',
    title: '3. Görev Merkezi — hangi iş hangi aşamada?',
    body:
      'Her görevin sorumlusu, önceliği ve bir sonraki adımı görünür. Çok adımlı işler tek bir akış altında birleşir: ' +
      'talep → teknik kontrol → maliyet → onay → gönderim.',
    cue: '“Sonraki adım” kolonu, işin nerede tıkandığını tek bakışta gösterir.',
  },
  {
    page: 'approvals',
    title: '4. Onay Merkezi — hangi karar bende?',
    body:
      'Kritik işlemler buraya düşer: teklif gönderimi, ödeme, sipariş, dış iletişim. Her kayıtta gerekçe, risk seviyesi, ' +
      'Danışman değerlendirmesi ve onaylanırsa ne olacağı yazar.',
    cue: 'Onayla/Reddet yalnızca demo durumunu değiştirir. Gerçek ödeme, sipariş veya mesaj gönderilmez.',
  },
  {
    page: 'reports',
    title: '5. Raporlar — ne kazandınız?',
    body:
      'Görev yükü, tamamlanma oranı ve çalışan performansı kayıtlardan hesaplanır. Teklif, tahsilat, üretim ve stok ' +
      'kartları ayrı örnek işletme verisidir — her kartın üstünde hangisi olduğu yazar. Zaman tasarrufu tahmin ' +
      'olarak işaretlidir; gerçekleşmiş sonuç gibi sunulmaz.',
    cue: 'Her kartın üstündeki etikete bakın: “kayıtlardan hesaplandı” mı, “örnek işletme verisi” mi?',
  },
  {
    page: 'security',
    title: '6. Güvenlik ve Kontrol — kontrol nerede?',
    body:
      'Müşteri izolasyonu, Yönetici–Danışman ayrımı, insan onayı, denetim kaydı ve yerel model önceliği. ' +
      'Her madde “kural tanımlı” veya “tasarım kararı” olarak işaretli.',
    cue: 'Bugün hangi parçanın gerçekten çalıştığı, hangisinin tasarım olduğu burada açıkça yazılı.',
  },
]

export function TourOverlay({
  index,
  onNext,
  onPrev,
  onClose,
}: {
  index: number
  onNext: () => void
  onPrev: () => void
  onClose: () => void
}) {
  const step = TOUR_STEPS[index]
  const isLast = index === TOUR_STEPS.length - 1

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
      if (e.key === 'ArrowRight') onNext()
      if (e.key === 'ArrowLeft') onPrev()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onNext, onPrev, onClose])

  return (
    <div
      className="fixed inset-x-0 bottom-0 z-50 p-3 sm:p-5 pointer-events-none"
      role="dialog"
      aria-modal="false"
      aria-labelledby="tour-title"
    >
      <div className="pointer-events-auto mx-auto max-w-2xl rounded-xl border border-primary/30 bg-card shadow-lg">
        <div className="flex items-center justify-between gap-3 px-4 pt-3">
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1 font-medium text-primary">
              <Lightbulb size={13} /> Demo turu
            </span>
            <span aria-hidden="true">·</span>
            <span>
              Adım {index + 1} / {TOUR_STEPS.length}
            </span>
          </div>
          <button
            onClick={onClose}
            aria-label="Demo turunu kapat"
            className="p-1.5 rounded-md text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <X size={16} />
          </button>
        </div>

        <div className="px-4 pb-1">
          <div className="h-1 w-full bg-muted rounded-full overflow-hidden mt-1">
            <div
              className="h-full w-full bg-primary origin-left transition-transform duration-200"
              style={{ transform: `scaleX(${(index + 1) / TOUR_STEPS.length})` }}
            />
          </div>
        </div>

        <div className="px-4 py-3">
          <h2 id="tour-title" className="text-base font-bold text-foreground leading-snug">
            {step.title}
          </h2>
          <p className="mt-1.5 text-sm text-muted-foreground leading-relaxed">{step.body}</p>
          <p className="mt-2 text-xs text-foreground/70 rounded-md bg-muted/60 px-2.5 py-1.5">
            {step.cue}
          </p>
        </div>

        <div className="flex items-center justify-between gap-2 px-4 pb-3">
          <button
            onClick={onClose}
            className="text-xs text-muted-foreground hover:text-foreground px-2 py-1.5 rounded-md cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            Turu bitir
          </button>
          <div className="flex items-center gap-2">
            <button
              onClick={onPrev}
              disabled={index === 0}
              className="inline-flex items-center gap-1 h-9 px-3 rounded-md border border-border text-sm text-foreground hover:bg-muted disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <ChevronLeft size={15} /> Geri
            </button>
            <button
              onClick={onNext}
              className="inline-flex items-center gap-1 h-9 px-4 rounded-md bg-primary text-white text-sm font-medium hover:opacity-90 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {isLast ? 'Turu bitir' : 'İleri'} <ChevronRight size={15} />
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
