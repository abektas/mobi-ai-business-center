/**
 * KURGUSAL DEMO VERİSİ — gerçek bir işletme, müşteri veya sonuç temsil etmez.
 * Gerçek entegrasyon, kimlik doğrulama veya kalıcı veri yoktur.
 *
 * İki tür veri vardır ve arayüzde AYRI etiketlenir:
 *  1. Kayıt verisi (WORKERS, TASKS, APPROVALS, MEMORY_ITEMS, APPROVAL_LIMITS, AUDIT_LOG)
 *     — ekranlardaki sayılar bunlardan hesaplanır.
 *  2. SAMPLE_OPERATIONS — görev kayıtlarından türetilmeyen, kurgusal işletmenin ayrı
 *     örnek operasyon verisidir (tahsilat, teklif, üretim, stok, zaman tasarrufu).
 *     Arayüzde "örnek işletme verisi" olarak işaretlenir, hesaplanmış gibi sunulmaz.
 */

export type OrgRole = 'manager' | 'advisor' | 'specialist'

export interface Worker {
  id: string
  name: string
  /** Organizasyon rolü — MAI-01 ayrımının tek kaynağı. */
  orgRole: OrgRole
  role: string
  status: 'active' | 'idle' | 'stopped'
  tasks: number
  completed: number
  /** Teknik araç kimlikleri (parantez içi açıklama müşteri dilinde). */
  tools: string[]
  dataAccess: string[]
  avatar: string
  /** Müşteri dilinde: bu çalışan ne işe yarar. */
  purpose: string
  /** Somut olarak yaptığı işler. */
  does: string[]
  /** Yetki sınırı — teknik olarak mümkün olanın dışında kalan alan. */
  authorityLimit: string
  /** İnsana devrettiği nokta. */
  handoff: string
}

export type TaskStatus = 'open' | 'done' | 'pending'

export interface Task {
  id: string
  title: string
  ownerId: string
  ownerName: string
  status: TaskStatus
  priority: 'low' | 'medium' | 'high' | 'critical'
  startedAt: string
  completedAt: string | null
  description: string
  result: string | null
  /** Müşteri dilinde: bu görevde sıradaki adım nedir. */
  nextStep: string
  /** İnsan onayı gerekiyor mu. */
  needsApproval: boolean
  /** Bağlı olduğu iş akışı adı (varsa). */
  workflow: string | null
}

export interface Approval {
  id: string
  title: string
  requestedBy: string
  requestedByRole: string
  amount: number | null
  scope: string
  status: 'open' | 'approved' | 'rejected'
  requestedAt: string
  decidedAt: string | null
  decidedBy: string | null
  /** Neden bu işlem insana geliyor. */
  reason: string
  risk: 'low' | 'medium' | 'high'
  /** Danışman'ın (bağımsız denetçi) değerlendirmesi. */
  advisorNote: string
  /** Onaylanırsa ne olur / reddedilirse ne olur. */
  effect: string
}

export interface MemoryItem {
  id: string
  title: string
  category: string
  source: string
  date: string
  access: string
}

export interface Integration {
  id: string
  name: string
  kind: string
  status: 'connected' | 'available' | 'off'
  note: string
}

export interface AuditEntry {
  id: string
  at: string
  actor: string
  action: string
  target: string
  result: string
}

export interface ApprovalLimit {
  id: string
  label: string
  threshold: string
  approver: string
}

/** Kurgusal demo işletmesi — gerçek bir firma değildir. */
export const BUSINESS = {
  name: 'Örnek Mobilya A.Ş.',
  sector: 'Mobilya üretimi',
  city: 'İnegöl, Bursa',
  employees: 42,
  workers: 9,
  demoNote: 'Kurgusal demo işletmesi',
}

export const INTEGRATIONS: Integration[] = [
  { id: 'i1', name: 'ERP (üretim)', kind: 'Okuma', status: 'available', note: 'Demo — bağlantı yok' },
  { id: 'i2', name: 'Muhasebe', kind: 'Okuma', status: 'available', note: 'Demo — bağlantı yok' },
  { id: 'i3', name: 'WhatsApp Business', kind: 'Mesaj', status: 'available', note: 'Demo — bağlantı yok' },
  { id: 'i4', name: 'E-posta (SMTP)', kind: 'Mesaj', status: 'available', note: 'Demo — bağlantı yok' },
]

export const AUDIT_LOG: AuditEntry[] = [
  { id: 'l1', at: '2026-12-14T10:15:00Z', actor: 'Satış Sorumlusu', action: 'approval.request', target: 'a-1', result: 'İnsan onayı bekliyor' },
  { id: 'l2', at: '2026-12-14T09:45:00Z', actor: 'Satın Alma Sorumlusu', action: 'approval.request', target: 'a-2', result: 'İnsan onayı bekliyor' },
  { id: 'l3', at: '2026-12-13T17:10:00Z', actor: 'İşletme Yetkilisi', action: 'approval.approve', target: 'a-3', result: 'Onaylandı' },
  { id: 'l4', at: '2026-12-13T15:45:00Z', actor: 'İşletme Yetkilisi', action: 'approval.reject', target: 'a-4', result: 'Reddedildi' },
  { id: 'l5', at: '2026-12-13T14:00:00Z', actor: 'Danışman', action: 'rule.check', target: 'policy', result: 'İhlal yok' },
]

export const APPROVAL_LIMITS: ApprovalLimit[] = [
  { id: 'p1', label: 'Teklif gönderme', threshold: 'Her tutar', approver: 'İşletme Yetkilisi' },
  { id: 'p2', label: 'Satın alma siparişi', threshold: '10.000 TL üzeri', approver: 'İşletme Yetkilisi' },
  { id: 'p3', label: 'Ödeme talimatı', threshold: '5.000 TL üzeri', approver: 'İşletme Yetkilisi' },
  { id: 'p4', label: 'Dış iletişim', threshold: 'Her mesaj', approver: 'İşletme Yetkilisi' },
  { id: 'p5', label: 'Kritik veri değişikliği', threshold: 'Her değişiklik', approver: 'Danışman + Yetkili' },
]

export const WORKERS: Worker[] = [
  {
    id: 'w-1',
    name: 'Yönetici',
    orgRole: 'manager',
    role: 'Ana koordinatör',
    status: 'active',
    tasks: 2,
    completed: 2,
    tools: ['Görev oluşturma', 'Görev dağıtma', 'Rapor okuma'],
    dataAccess: ['Müşteri hafızası', 'Görev geçmişi'],
    avatar: 'W1',
    purpose: 'İşleri planlar, doğru çalışana dağıtır ve sonucu birleştirir.',
    does: [
      'Gelen talebi analiz edip alt görevlere böler',
      'Görevi uzmanlığına göre doğru çalışana atar',
      'Çalışanlardan gelen sonuçları tek bir çıktıda birleştirir',
      'Gecikme ve tıkanıklıkları fark edip yetkiliye bildirir',
    ],
    authorityLimit:
      'Kendi yetkisini genişletemez, yeni şirket kuralı yazamaz, Danışman’ın güvenlik durdurmasını kaldıramaz.',
    handoff: 'Sonucu etkileyen her karar (fiyat, ödeme, dış iletişim) insana gider.',
  },
  {
    id: 'w-2',
    name: 'Danışman',
    orgRole: 'advisor',
    role: 'Bağımsız güvenlik ve kural denetçisi',
    status: 'active',
    tasks: 4,
    completed: 4,
    tools: ['Kural denetimi', 'Durdurma uygulama', 'Denetim kaydı okuma'],
    dataAccess: ['Politika kaydı', 'Onay kaydı'],
    avatar: 'W2',
    purpose: 'Yönetici’den bağımsız çalışır; yetkisiz veya riskli işlemi durdurur.',
    does: [
      'Her işlemi tanımlı yetki sınırına göre denetler',
      'Riskli veya yetkisiz işlemi durdurur',
      'Güvenlik ihlali girişimini raporlar',
      'Durdurma ve kaldırma işlemlerini denetim kaydına yazdırır',
    ],
    authorityLimit:
      'Yeni şirket politikası oluşturamaz, başka çalışana yetki veremez, kendi durdurmasını kaldıramaz.',
    handoff:
      'Durdurmayı yalnızca yetkilendirilmiş insan, tanımlı kapsamda kaldırabilir. Yönetici tek başına kaldıramaz.',
  },
  {
    id: 'w-3',
    name: 'Satış Sorumlusu',
    orgRole: 'specialist',
    role: 'Teklif ve satış takibi',
    status: 'active',
    tasks: 7,
    completed: 6,
    tools: ['Teklif hazırlama', 'Müşteri kaydı yazma'],
    dataAccess: ['Müşteri sözleşmesi', 'Teklif geçmişi'],
    avatar: 'W3',
    purpose: 'Gelen talebi karşılar, teklifi hazırlar ve süreci takip eder.',
    does: [
      'Müşteri talebini kaydeder ve eksik bilgiyi ister',
      'Ürün ve fiyat bilgisinden teklif taslağı hazırlar',
      'Teklifin hangi aşamada olduğunu takip eder',
      'Kazanılan/kaybedilen teklifi hafızaya işler',
    ],
    authorityLimit: 'Teklifi kendi başına müşteriye gönderemez; fiyatı tek başına değiştiremez.',
    handoff: 'Teklif gönderimi ve indirim onayı insana gider.',
  },
  {
    id: 'w-4',
    name: 'Müşteri İlişkileri Sorumlusu',
    orgRole: 'specialist',
    role: 'Müşteri deneyimi ve destek',
    status: 'idle',
    tasks: 3,
    completed: 3,
    tools: ['Talep kaydı okuma', 'Müşteri mesajı hazırlama'],
    dataAccess: ['Müşteri profili', 'Talep geçmişi'],
    avatar: 'W4',
    purpose: 'Müşteri sorularını ve şikâyetlerini karşılar, çözüm önerir.',
    does: [
      'Gelen soruyu sınıflandırır ve öncelik verir',
      'Geçmiş kayıtlardan benzer çözümü bulur',
      'Yanıt taslağı hazırlar',
      'Çözülmeyen konuyu ilgili departmana yönlendirir',
    ],
    authorityLimit: 'Müşteriye doğrudan dış mesaj gönderemez.',
    handoff: 'Dış iletişim ve garanti kapsamı kararı insana gider.',
  },
  {
    id: 'w-5',
    name: 'Üretim Planlama Sorumlusu',
    orgRole: 'specialist',
    role: 'Üretim akışı ve stok',
    status: 'active',
    tasks: 6,
    completed: 5,
    tools: ['Üretim planlama', 'Stok kaydı güncelleme'],
    dataAccess: ['Üretim emri', 'Stok seviyesi'],
    avatar: 'W5',
    purpose: 'Siparişi makine kapasitesine göre plana yerleştirir, darboğazı önceden görür.',
    does: [
      'Siparişi termin ve kapasiteye göre planlar',
      'Malzeme eksikliğini önceden bildirir',
      'Gecikme riski olan emri işaretler',
      'Fire oranı eşiği aşarsa uyarı üretir',
    ],
    authorityLimit: 'Kritik stok düzeltmesi yapamaz; üretim hattını durduramaz.',
    handoff: 'Termin revizyonu ve kritik stok düzeltmesi insana gider.',
  },
  {
    id: 'w-6',
    name: 'Finans Sorumlusu',
    orgRole: 'specialist',
    role: 'Tahsilat ve geciken alacak',
    status: 'active',
    tasks: 8,
    completed: 8,
    tools: ['Ödeme kaydı okuma', 'Fatura taslağı oluşturma'],
    dataAccess: ['Finans defteri', 'Alacak listesi'],
    avatar: 'W6',
    purpose: 'Vadesi geçen alacağı takip eder, nakit akışını görünür kılar.',
    does: [
      'Vadesi geçen faturaları listeler',
      'Hatırlatma metni taslağı hazırlar',
      'Nakit akışı özetini çıkarır',
      'Anormal maliyet sapmasını raporlar',
    ],
    authorityLimit: 'Ödeme talimatı veremez, hesap hareketi oluşturamaz.',
    handoff: 'Ödeme talimatı ve vade uzatma kararı insana gider.',
  },
  {
    id: 'w-7',
    name: 'Satın Alma Sorumlusu',
    orgRole: 'specialist',
    role: 'Tedarikçi ve sipariş',
    status: 'active',
    tasks: 5,
    completed: 4,
    tools: ['Satın alma talebi oluşturma', 'Tedarikçi kaydı yazma'],
    dataAccess: ['Tedarikçi sözleşmesi', 'Sipariş geçmişi'],
    avatar: 'W7',
    purpose: 'Eksik malzemeyi doğru tedarikçiden, doğru koşulla ister.',
    does: [
      'Stok ve üretim planından ihtiyacı çıkarır',
      'Tedarikçi geçmişini ve fiyatı karşılaştırır',
      'Satın alma talebi hazırlar',
      'Sözleşme bitişini önceden bildirir',
    ],
    authorityLimit: 'Sipariş oluşturamaz; tedarikçi sözleşmesini tek başına yenileyemez.',
    handoff: 'Sipariş ve sözleşme onayı insana gider.',
  },
  {
    id: 'w-8',
    name: 'Pazarlama Sorumlusu',
    orgRole: 'specialist',
    role: 'Kampanya ve lead',
    status: 'idle',
    tasks: 2,
    completed: 2,
    tools: ['Kampanya taslağı', 'Lead kaydı yazma'],
    dataAccess: ['Kampanya ölçümleri', 'Lead listesi'],
    avatar: 'W8',
    purpose: 'Ürünü doğru kitleye duyurur, gelen talebi nitelendirir.',
    does: [
      'Ürün ve hedef kitleye göre içerik taslağı hazırlar',
      'Kampanya sonucunu ölçer',
      'Gelen talebi satışa uygun hâle getirir',
    ],
    authorityLimit: 'Hiçbir kanalda yayın yapamaz; reklam bütçesi harcayamaz.',
    handoff: 'Yayınlama ve reklam harcaması insana gider.',
  },
  {
    id: 'w-9',
    name: 'Yönetim Raporlama Sorumlusu',
    orgRole: 'specialist',
    role: 'Yönetim raporları ve KPI',
    status: 'active',
    tasks: 3,
    completed: 3,
    tools: ['Rapor oluşturma', 'KPI okuma'],
    dataAccess: ['Finans özeti', 'Üretim özeti'],
    avatar: 'W9',
    purpose: 'Dağınık veriyi yönetimin tek ekranda okuyacağı özete çevirir.',
    does: [
      'Haftalık işletme özetini hazırlar',
      'Departman performansını karşılaştırır',
      'Sapma ve gecikmeleri işaretler',
    ],
    authorityLimit: 'Veriyi değiştiremez; yalnızca okur ve raporlar.',
    handoff: 'Raporun dışarıya gönderimi insana gider.',
  },
]

export const TASKS: Task[] = [
  {
    id: 't-1',
    title: 'Teklif hazırla — Akme Mobilya',
    ownerId: 'w-3',
    ownerName: 'Satış Sorumlusu',
    status: 'done',
    priority: 'high',
    startedAt: '2026-12-13T09:00:00Z',
    completedAt: '2026-12-13T11:20:00Z',
    description: 'İnegöl mobilya üreticisi için 120 adet sandalye teklifi.',
    result: 'Teklif taslağı hazır. Müşteriye gönderim için onay bekliyor.',
    nextStep: 'İnsan onayı → teklif müşteriye gönderilir',
    needsApproval: true,
    workflow: 'Müşteri teklif talebi',
  },
  {
    id: 't-2',
    title: 'Geciken tahsilat takibi — 3 fatura',
    ownerId: 'w-6',
    ownerName: 'Finans Sorumlusu',
    status: 'open',
    priority: 'critical',
    startedAt: '2026-12-14T08:30:00Z',
    completedAt: null,
    description: 'Müşteri A, B ve C faturaları 15 gün üzeri gecikmede.',
    result: null,
    nextStep: 'Hatırlatma taslağı hazırlanıyor, ardından insan onayı',
    needsApproval: true,
    workflow: 'Tahsilat takibi',
  },
  {
    id: 't-3',
    title: 'Üretim emri #4821 planla',
    ownerId: 'w-5',
    ownerName: 'Üretim Planlama Sorumlusu',
    status: 'done',
    priority: 'medium',
    startedAt: '2026-12-13T14:00:00Z',
    completedAt: '2026-12-14T08:00:00Z',
    description: 'Sandalye serisi üretim emri, 4 istasyon.',
    result: 'Planlandı, montaj hattına düşüldü. Termin riski yok.',
    nextStep: 'Üretim takibi — ilerleme izleniyor',
    needsApproval: false,
    workflow: 'Sipariş sonrası üretim',
  },
  {
    id: 't-4',
    title: 'Tedarikçi sözleşmesi yenile — Orman Ahşap',
    ownerId: 'w-7',
    ownerName: 'Satın Alma Sorumlusu',
    status: 'pending',
    priority: 'high',
    startedAt: '2026-12-14T10:00:00Z',
    completedAt: null,
    description: 'Ahşap tedariki sözleşmesi 30 gün içinde bitiyor.',
    result: null,
    nextStep: 'Fiyat karşılaştırması tamamlandı → sözleşme onayı insanda',
    needsApproval: true,
    workflow: 'Tedarik sözleşmesi',
  },
  {
    id: 't-5',
    title: 'Müşteri şikayeti yanıtla — Müşteri D',
    ownerId: 'w-4',
    ownerName: 'Müşteri İlişkileri Sorumlusu',
    status: 'done',
    priority: 'medium',
    startedAt: '2026-12-13T16:00:00Z',
    completedAt: '2026-12-13T16:45:00Z',
    description: 'Koltuk kumaş rengi talebi.',
    result: 'Kumaş örneği hazır. Gönderim onayı bekliyor.',
    nextStep: 'İnsan onayı → kumaş örneği gönderilir',
    needsApproval: true,
    workflow: 'Müşteri talebi',
  },
  {
    id: 't-6',
    title: 'Haftalık yönetim raporu',
    ownerId: 'w-9',
    ownerName: 'Yönetim Raporlama Sorumlusu',
    status: 'open',
    priority: 'high',
    startedAt: '2026-12-14T09:00:00Z',
    completedAt: null,
    description: 'H1 haftalık işletme özeti — satış, üretim, tahsilat.',
    result: null,
    nextStep: 'Özet derleniyor; rapor hazır olunca bildirim',
    needsApproval: false,
    workflow: 'Yönetim raporlama',
  },
]

export const APPROVALS: Approval[] = [
  {
    id: 'a-1',
    title: 'Müşteriye teklif gönder — Akme Mobilya',
    requestedBy: 'Satış Sorumlusu',
    requestedByRole: 'Uzman AI çalışan',
    amount: 84500,
    scope: 'Teklif gönderimi',
    status: 'open',
    requestedAt: '2026-12-14T10:15:00Z',
    decidedAt: null,
    decidedBy: null,
    reason: 'Müşteriye dış iletişim — teklif gönderimi her tutarda insan onayı gerektirir.',
    risk: 'medium',
    advisorNote: 'Tutar, tanımlı teklif sınırı içinde. Fiyat listesiyle uyumlu. Kural ihlali yok.',
    effect: 'Onaylanırsa teklif müşteriye gönderilir. Reddedilirse gönderilmez, satış çalışanı revizyon hazırlar.',
  },
  {
    id: 'a-2',
    title: 'Satın alma siparişi — Orman Ahşap',
    requestedBy: 'Satın Alma Sorumlusu',
    requestedByRole: 'Uzman AI çalışan',
    amount: 27000,
    scope: 'Satın alma siparişi',
    status: 'open',
    requestedAt: '2026-12-14T09:45:00Z',
    decidedAt: null,
    decidedBy: null,
    reason: '10.000 TL üzeri satın alma — tanımlı onay limitini aşıyor.',
    risk: 'high',
    advisorNote: 'Tutar onay limitinin üzerinde. Son 3 ayda bu tedarikçiden 2 sipariş var, ikisi de zamanında.',
    effect: 'Onaylanırsa sipariş tedarikçiye iletilir. Reddedilirse sipariş durur, alternatif tedarikçi değerlendirilir.',
  },
  {
    id: 'a-3',
    title: 'Kritik müşteri iletişimi — Müşteri E',
    requestedBy: 'Müşteri İlişkileri Sorumlusu',
    requestedByRole: 'Uzman AI çalışan',
    amount: null,
    scope: 'Dış iletişim',
    status: 'approved',
    requestedAt: '2026-12-13T17:00:00Z',
    decidedAt: '2026-12-13T17:10:00Z',
    decidedBy: 'İşletme Yetkilisi',
    reason: 'Müşteriye dış iletişim — her mesaj insan onayı gerektirir.',
    risk: 'low',
    advisorNote: 'Mesaj taslağı şikâyet içermiyor, taahhüt vermiyor. Uygun.',
    effect: 'Onaylandı. Mesaj gönderildi (demo).',
  },
  {
    id: 'a-4',
    title: 'Üretim veri değişikliği — Stok #112',
    requestedBy: 'Üretim Planlama Sorumlusu',
    requestedByRole: 'Uzman AI çalışan',
    amount: null,
    scope: 'Kritik veri değişikliği',
    status: 'rejected',
    requestedAt: '2026-12-13T15:30:00Z',
    decidedAt: '2026-12-13T15:45:00Z',
    decidedBy: 'İşletme Yetkilisi',
    reason: 'Kritik işletme verisi değişikliği — her değişiklik insan onayı gerektirir.',
    risk: 'high',
    advisorNote: 'Stok miktarı sayım kaydıyla uyuşmuyor. Önce fiziksel sayım önerildi.',
    effect: 'Reddedildi. Stok değeri değişmedi; sayım talebi açıldı.',
  },
]

export const MEMORY_ITEMS = [
  {
    id: 'm-1',
    title: 'Tedarikçi tercihi — Orman Ahşap',
    category: 'tedarikci',
    source: 'Satın Alma Sorumlusu',
    date: '2026-11-20',
    access: 'Satın Alma, Yönetici',
  },
  {
    id: 'm-2',
    title: 'Müşteri ödeme kuralı — 30 gün vade',
    category: 'prosedur',
    source: 'Finans Sorumlusu',
    date: '2026-10-05',
    access: 'Finans, Yönetici',
  },
  {
    id: 'm-3',
    title: 'Kumaş rengi standardı — İnegöl serisi',
    category: 'urun',
    source: 'Satış Sorumlusu',
    date: '2026-09-15',
    access: 'Satış, Üretim',
  },
  {
    id: 'm-4',
    title: 'Karar: 10.000 TL üzeri satın almada iki imza',
    category: 'karar',
    source: 'İşletme Yetkilisi',
    date: '2026-08-22',
    access: 'Yönetici, Satın Alma',
  },
  {
    id: 'm-5',
    title: 'Deneyim: gecikmeli teslimatların çoğu hammadde gecikmesinden',
    category: 'deneyim',
    source: 'Üretim Planlama Sorumlusu',
    date: '2026-07-30',
    access: 'Üretim, Satın Alma, Yönetici',
  },
  {
    id: 'm-6',
    title: 'Karar: yeni müşteriye ilk teklifte esneklik sınırı',
    category: 'karar',
    source: 'Satış Sorumlusu',
    date: '2026-06-11',
    access: 'Satış, Yönetici',
  },
]

export const CHAT_EXAMPLES = [
  'Bugünkü işletme raporunu hazırla.',
  'Geciken müşteri tekliflerini göster.',
  'Tahsilatı geciken faturaları listele.',
  'Üretimdeki kritik sorunları bildir.',
  'Satış Sorumlusu’na yeni görev ver.',
]

/**
 * ÖRNEK İŞLETME VERİSİ — görev kayıtlarından TÜRETİLMEZ.
 * Kurgusal işletmenin ayrı operasyon verisidir; arayüzde bu şekilde etiketlenir.
 * Türetilebilen sayılar (görev yükü, tamamlanma oranı) ilgili kayıtlardan hesaplanır.
 */
export const SAMPLE_OPERATIONS = {
  customerRequests: { open: 7, answered: 23, avgHours: '4,5' },
  quotes: { sent: 12, accepted: 7, pending: 3, rejected: 2 },
  collections: { overdueCount: 3, overdueAmount: 128500, upcomingCount: 5 },
  production: {
    activeOrders: 4,
    delayed: 1,
    lowStock: [
      { item: 'Sünger (30 dansite)', level: '3 gün', critical: true },
      { item: 'Kumaş — bej', level: '12 gün', critical: false },
    ],
  },
  timeSaved: { hoursThisMonth: 46, tasksAutomated: 118 },
}

/** Öncelik anahtarı → Türkçe etiket. Tek kaynak. */
export const PRIORITY_LABELS: Record<string, string> = {
  low: 'Düşük',
  medium: 'Orta',
  high: 'Yüksek',
  critical: 'Kritik',
}

/** Görev/onay durumu → Türkçe etiket. Tek kaynak. */
export const STATUS_LABELS: Record<string, string> = {
  open: 'Açık',
  done: 'Tamamlandı',
  pending: 'Beklemede',
  approved: 'Onaylandı',
  rejected: 'Reddedildi',
}

/** Hafıza kategorisi → Türkçe etiket. */
export const MEMORY_CATEGORY_LABELS: Record<string, string> = {
  tedarikci: 'Tedarikçi',
  prosedur: 'Prosedür',
  urun: 'Ürün',
  karar: 'Karar',
  deneyim: 'Deneyim',
}

/** Üretim durumu → Türkçe etiket. */
export const ORG_ROLE_LABELS: Record<OrgRole, string> = {
  manager: 'Yönetici',
  advisor: 'Danışman',
  specialist: 'Uzman çalışan',
}

/** Risk seviyesi → Türkçe etiket. */
export const RISK_LABELS: Record<string, string> = {
  low: 'Düşük risk',
  medium: 'Orta risk',
  high: 'Yüksek risk',
}
