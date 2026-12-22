export interface Worker {
  id: string
  name: string
  role: string
  status: 'active' | 'idle' | 'stopped'
  tasks: number
  completed: number
  tools: string[]
  dataAccess: string[]
  avatar: string
}

export interface Task {
  id: string
  title: string
  ownerId: string
  ownerName: string
  status: 'open' | 'done' | 'pending'
  priority: 'low' | 'medium' | 'high' | 'critical'
  startedAt: string
  completedAt: string | null
  description: string
  result: string | null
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
}

export type MemoryStatus = 'active' | 'review' | 'inactive'

export interface MemoryItem {
  id: string
  title: string
  category: string
  source: string
  date: string
  access: string
  summary?: string
  usage?: string
  goldenRule?: string
  exampleScenario?: string
  status?: MemoryStatus
  pinned?: boolean
  isCustom?: boolean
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
  name: 'Örnek Mobilya A.Ş. (kurgu)',
  sector: 'Mobilya üretimi',
  city: 'İnegöl, Bursa',
  employees: 42,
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
    role: 'Ana koordinatör',
    status: 'active',
    tasks: 2,
    completed: 2,
    tools: ['task.create', 'task.assign', 'report.read'],
    dataAccess: ['customer.memory', 'task.history'],
    avatar: 'W1',
  },
  {
    id: 'w-2',
    name: 'Danışman',
    role: 'Bağımsız güvenlik ve kural denetçisi',
    status: 'active',
    tasks: 4,
    completed: 4,
    tools: ['rule.check', 'stop.apply', 'audit.read'],
    dataAccess: ['policy.log', 'approval.log'],
    avatar: 'W2',
  },
  {
    id: 'w-3',
    name: 'Satış Sorumlusu',
    role: 'Teklif ve satış takibi',
    status: 'active',
    tasks: 7,
    completed: 6,
    tools: ['quote.create', 'customer.write'],
    dataAccess: ['customer.contract', 'quote.history'],
    avatar: 'W3',
  },
  {
    id: 'w-4',
    name: 'Müşteri İlişkileri Sorumlusu',
    role: 'Müşteri deneyimi ve support',
    status: 'idle',
    tasks: 3,
    completed: 3,
    tools: ['ticket.read', 'customer.message'],
    dataAccess: ['customer.profile', 'ticket.history'],
    avatar: 'W4',
  },
  {
    id: 'w-5',
    name: 'Üretim Planlama Sorumlusu',
    role: 'Üretim akışı ve stok',
    status: 'active',
    tasks: 6,
    completed: 5,
    tools: ['production.schedule', 'stock.write'],
    dataAccess: ['production.order', 'stock.level'],
    avatar: 'W5',
  },
  {
    id: 'w-6',
    name: 'Finans Sorumlusu',
    role: 'Tahsilat ve geciken alacak',
    status: 'active',
    tasks: 8,
    completed: 8,
    tools: ['payment.read', 'invoice.create'],
    dataAccess: ['finance.ledger', 'receivable.list'],
    avatar: 'W6',
  },
  {
    id: 'w-7',
    name: 'Satın Alma Sorumlusu',
    role: 'Tedarikçi ve sipariş',
    status: 'active',
    tasks: 5,
    completed: 4,
    tools: ['po.create', 'supplier.write'],
    dataAccess: ['supplier.contract', 'po.history'],
    avatar: 'W7',
  },
  {
    id: 'w-8',
    name: 'Pazarlama Sorumlusu',
    role: 'Kampanya ve lead',
    status: 'idle',
    tasks: 2,
    completed: 2,
    tools: ['campaign.create', 'lead.write'],
    dataAccess: ['campaign.metrics', 'lead.list'],
    avatar: 'W8',
  },
  {
    id: 'w-9',
    name: 'Yönetim Raporlama Sorumlusu',
    role: 'Yönetim raporları ve KPI',
    status: 'active',
    tasks: 3,
    completed: 3,
    tools: ['report.generate', 'kpi.read'],
    dataAccess: ['finance.summary', 'production.summary'],
    avatar: 'W9',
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
    description: 'İnegöl mobilya üreticisi için quarterly teklif.',
    result: 'Teklif gönderildi, onay bekliyor.',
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
    description: 'Müşteri A, B ve C faturaları 15 gün üzeri.',
    result: null,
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
    description: 'Sandalye serisi üretim emri.',
    result: 'Planlandı, montaj hattına düşüldü.',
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
    result: 'Kumaş örneği gönderildi, onay bekliyor.',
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
    description: 'H1 haftalık işletme özeti.',
    result: null,
  },
]

export const APPROVALS: Approval[] = [
  {
    id: 'a-1',
    title: 'Müşteriye teklif gönder — Akme Mobilya',
    requestedBy: 'Satış Sorumlusu',
    requestedByRole: 'Uzman AI çalışan',
    amount: 84500,
    scope: 'quote.send',
    status: 'open',
    requestedAt: '2026-12-14T10:15:00Z',
    decidedAt: null,
    decidedBy: null,
  },
  {
    id: 'a-2',
    title: 'Satın alma siparişi — Orman Ahşap',
    requestedBy: 'Satın Alma Sorumlusu',
    requestedByRole: 'Uzman AI çalışan',
    amount: 27000,
    scope: 'po.create',
    status: 'open',
    requestedAt: '2026-12-14T09:45:00Z',
    decidedAt: null,
    decidedBy: null,
  },
  {
    id: 'a-3',
    title: 'Kritik müşteri iletişimi — Müşteri E',
    requestedBy: 'Müşteri İlişkileri Sorumlusu',
    requestedByRole: 'Uzman AI çalışan',
    amount: null,
    scope: 'customer.message.external',
    status: 'approved',
    requestedAt: '2026-12-13T17:00:00Z',
    decidedAt: '2026-12-13T17:10:00Z',
    decidedBy: 'İşletme Yetkilisi',
  },
  {
    id: 'a-4',
    title: 'Üretim veri değişikliği — Stok #112',
    requestedBy: 'Üretim Planlama Sorumlusu',
    requestedByRole: 'Uzman AI çalışan',
    amount: null,
    scope: 'stock.critical.change',
    status: 'rejected',
    requestedAt: '2026-12-13T15:30:00Z',
    decidedAt: '2026-12-13T15:45:00Z',
    decidedBy: 'İşletme Yetkilisi',
  },
]

export const MEMORY_ITEMS: MemoryItem[] = [
  {
    id: 'm-1',
    title: 'Tedarikçi tercihi — Orman Ahşap',
    category: 'tedarikci',
    source: 'Satın Alma Sorumlusu',
    date: '2026-11-20',
    access: 'satın-alma, yonetici',
    goldenRule: 'Ahşap alımlarında ilk önce Orman Ahşap kontrol edilir.',
    summary: 'Ana masif ahşap ve iskelet alımlarında birincil tedarikçi olarak Orman Ahşap tercih edilir; teslimat süresi ortalama 5 iş günüdür.',
    usage: 'Satın alma teklifleri hazırlanırken önce bu tedarikçinin fiyat ve stok bilgisi kontrol edilir.',
    exampleScenario: 'Yeni bir sandalye siparişi için ahşap gerektiğinde → AI önce Orman Ahşap fiyatını ve 5 günlük terminini önerir.',
    status: 'active',
    pinned: false,
  },
  {
    id: 'm-2',
    title: 'Müşteri ödeme kuralı — 30 gün vade',
    category: 'prosedur',
    source: 'Finans Sorumlusu',
    date: '2026-10-05',
    access: 'finans, yonetici',
    goldenRule: 'Standart satışta en fazla 30 gün vade uygulanır.',
    summary: 'Standart kurumsal satışlarda azami ödeme vadesi 30 gündür. Daha uzun vade talepleri mutlaka işletme yetkilisi onayına sunulur.',
    usage: 'Teklif ve tahsilat takibi sırasında geciken faturalar bu vadeye göre otomatik işaretlenir.',
    exampleScenario: 'Müşteri 45 gün vade isterse → AI teklifi otomatik göndermeyip Onay Merkezi’ne düşürür.',
    status: 'active',
    pinned: true,
  },
  {
    id: 'm-3',
    title: 'Kumaş rengi standardı — İnegöl serisi',
    category: 'urun',
    source: 'Satış Sorumlusu',
    date: '2026-09-15',
    access: 'satis, uretim',
    goldenRule: 'Standart renkler bej, antrasit ve taş grisidir.',
    summary: 'İnegöl serisi koltuklarda standart stok renkleri bej, antrasit ve taş grisidir. Özel renk siparişleri ekstra 10 gün termin gerektirir.',
    usage: 'Müşteri talepleri yanıtlanırken stok renkleri ve teslim süreleri bu standarda göre bildirilir.',
    exampleScenario: 'Müşteri özel yeşil kumaş sorarsa → AI ek +10 gün üretim süresini otomatik hatırlatır.',
    status: 'active',
    pinned: false,
  },
  {
    id: 'm-4',
    title: '10.000 TL üzeri satın almada iki imza',
    category: 'karar',
    source: 'İşletme Yetkilisi',
    date: '2026-08-22',
    access: 'yonetici, satin-alma',
    goldenRule: '10.000 TL üzeri siparişler çift onaysız geçilemez.',
    summary: 'Toplam tutarı 10.000 TL üzerindeki tüm satın alma siparişleri çift onay gerektirir; AI ajanları tek başına sipariş geçemez.',
    usage: 'Satın alma talepleri eşiği aştığında otomatik olarak Onay Merkezi’ne yönlendirilir.',
    exampleScenario: '27.000 TL’lik Orman Ahşap siparişi oluşursa → işlem durdurulup işletme yetkilisine onay açılır.',
    status: 'active',
    pinned: true,
  },
  {
    id: 'm-5',
    title: "Gecikmeli teslimatların %70'i hammadde kaynaklı",
    category: 'deneyim',
    source: 'Üretim Planlama Sorumlusu',
    date: '2026-07-30',
    access: 'uretim, satin-alma, yonetici',
    goldenRule: 'Sünger ve kumaş kritik seviyesi erken takip edilmeli.',
    summary: 'Son dönem üretim analizlerine göre teslimat gecikmelerinin büyük bölümü sünger ve kumaş tedarikindeki aksamalardan kaynaklanıyor.',
    usage: 'Üretim planlanırken kritik hammadde stokları için erken uyarı ve alternatif tedarikçi hatırlatması yapılır.',
    exampleScenario: 'Sünger stoğu 3 günün altına indiğinde → AI üretim planlamada gecikme riski uyarısı üretir.',
    status: 'active',
    pinned: false,
  },
  {
    id: 'm-6',
    title: 'Yeni müşteriye ilk teklifte %5 esneklik',
    category: 'karar',
    source: 'Satış Sorumlusu',
    date: '2026-06-11',
    access: 'satis, yonetici',
    goldenRule: 'İlk teklifte en fazla %5 indirim uygulanabilir.',
    summary: 'İlk kez çalışılacak kurumsal müşterilerde liste fiyatı üzerinden en fazla %5 indirim esnekliği uygulanabilir; üzeri onay gerektirir.',
    usage: 'Satış teklif taslakları hazırlanırken indirim sınırı bu karara göre kontrol edilir.',
    exampleScenario: 'Yeni müşteri %8 indirim talep ederse → AI taslağı %5’te sınırlar ve kalan %3 için onay ister.',
    status: 'review',
    pinned: false,
  },
]

export const CHAT_EXAMPLES = [
  'Bugünkü işletme raporunu hazırla.',
  'Geciken müşteri tekliflerini göster.',
  'Tahsilatı geciken faturaları listele.',
  'Üretimdeki kritik sorunları bildir.',
  'Satış Sorumlusu\'na yeni görev ver.',
]

/** Rapor ekranı için kurgusal operasyon verileri. */
export const REPORT_DATA = {
  workload: [
    { name: 'Satış Sorumlusu', open: 3, done: 6 },
    { name: 'Finans Sorumlusu', open: 2, done: 8 },
    { name: 'Üretim Planlama', open: 1, done: 5 },
    { name: 'Satın Alma', open: 1, done: 4 },
    { name: 'Müşteri İlişkileri', open: 0, done: 3 },
  ],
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
