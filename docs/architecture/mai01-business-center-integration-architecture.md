# MAI-01 — Mobi AI İşletme Merkezi Entegrasyon Mimari Planı

**Aşama:** 4 · **Durum:** `APPROVED_FOR_IMPLEMENTATION_PLANNING` · **Tarih:** 2026-12-18 · **Kod değişimi:** yok

## Yönetici özeti

Mobi AI İşletme Merkezi (merkezi yönetim arayüzü) ile MAI-01 (müşteri ortamındaki politika ve güvenlik motoru) arasındaki entegrasyonun mimari planı. Hermes her müşterinin kendi VPS veya yerel sunucusunda çalışır; Business Center yalnızca yetkilendirilmiş yönetim meta verilerini görür. Cloudflare Tunnel + Access, merkezi arayüz ile müşteri ortamı arasında güvenli ve izolasyonlu bağlantı sağlar.

Kod değişikliği yok. Bu belge yalnızca mimari tasarımı tanımlar. Kod geliştirme, commit, push, merge ve production değişikliği için ayrıca onay gerekir.

## 1. Genel sistem mimarisi

```
┌─────────────────────────────────────────────────────────────────────────┐
│                   KATMAN 0 — BUSINESS CENTER (merkezi SaaS)             │
│  Müşteri kayıtları · lisans · sürüm · sağlık · destek erişimi · fatura   │
│  ⛔ Müşteri içeriği YOK · ⛔ müşteri kimlik bilgisi YOK · ⛔ şirket verisi YOK│
└──────────────────────────────┬───────────────────────────────────────────┘
                               │ Cloudflare Tunnel (mTLS, socks5/HTTP)
                               │ Cloudflare Access (kimlik + politika)
                               │ Yalnızca yetkilendirilmiş yönetim metaverisi
        ┌──────────────────────┴──────────────────────┐
        ▼                                             ▼
┌───────────────────────────────┐       ┌───────────────────────────────┐
│ KATMAN 1 — MÜŞTERİ A ORTAMI   │       │ KATMAN 1 — MÜŞTERİ B ORTAMi   │
│ (müşteri VPS / yerel sunucu)  │       │ (müşteri VPS / yerel sunucu)  │
│                               │       │                               │
│  ┌─────────────────────────┐  │       │  ┌─────────────────────────┐  │
│  │ Cloudflare Tunnel       │  │       │  │ Cloudflare Tunnel       │  │
│  │ (yerel agent, outbound) │  │       │  │ (yerel agent, outbound) │  │
│  └───────────┬─────────────┘  │       │  └───────────┬─────────────┘  │
│              │                │       │              │                │
│  ┌───────────▼─────────────┐  │       │  ┌───────────▼─────────────┐  │
│  │ MAI-01 (PDP)            │  │       │  │ MAI-01 (PDP)            │  │
│  │ yetki · politika · onay │  │       │  │ yetki · politika · onay │  │
│  └───────────┬─────────────┘  │       │  └───────────┬─────────────┘  │
│              │                │       │              │                │
│  ┌───────────▼─────────────┐  │       │  ┌───────────▼─────────────┐  │
│  │ Hermes Agent            │  │       │  │ Hermes Agent            │  │
│  │ (ana koordinatör, izole)│  │       │  │ (ana koordinatör, izole)│  │
│  └───────────┬─────────────┘  │       │  └───────────┬─────────────┘  │
│              │                │       │              │                │
│  ┌───────────▼─────────────┐  │       │  ┌───────────▼─────────────┐  │
│  │ Veri: DB + nesne depolama│  │       │  │ Veri: DB + nesne depolama│  │
│  │ (müşteri ait, ayrı)     │  │       │  │ (müşteri ait, ayrı)     │  │
│  └─────────────────────────┘  │       │  └─────────────────────────┘  │
└───────────────────────────────┘       └───────────────────────────────┘
```

**Güven sınırları:**
1. **Sınır 1:** Business Center ⇄ Cloudflare Tunnel (kimlik, erişim politika, erişim denetimi)
2. **Sınır 2:** Tunnel ⇄ Müşteri MAI-01 (mTLS, 6 uç, komut imzası, tenant_id doğrulama)
3. **Sınır 3:** MAI-01 ⇄ Hermes (her eylemden önce politika kararı, fail-closed)
4. **Sınır 4:** Hermes ⇄ dış dünya (araç izin listesi, egress allow-list, kimlik bilgisi kasası)
5. **Sınır 5:** Müşteri verileri = müşteri ortamında kalır; Business Center'a geçmez.

## 2. Ortak veri sözleşmesi ve API yapısı

Business Center ile Müşteri Ortamı (MAI-01 + Hermes) arasındaki iletişim, dar bir REST yüzeyi üzerinden, Cloudflare Tunnel üzerinden mTLS ile yapılır. Tüm istekler `tenant_id` ve `agent_id` ile imzalanır.

### 2.1 Denetim isteği (Business Center ⇄ MAI-01 PDP)

| Alan | Tür | Açıklama |
|---|---|---|
| `request_id` | uuid | Tekrar oynatma koruması (idempotency) |
| `tenant_id` | uuid | Sunucu tarafında doğrulanır; istemciden güvenilmez |
| `agent_id` | uuid | AI işçi kimliği (manifest sürümüyle birlikte) |
| `action` | text | Eylem sözlüğü (ör. `crm:quote:send`, `erp:order:create`) |
| `resource` | text | Hedef kaynak (ör. `crm:customer:123`) |
| `requested_at` | ISO-8601 | İstek zamanı |
| `policy_version` | text | Uygulanacak politika sürümü |

**Cevap:**

| Alan | Tür | Açıklama |
|---|---|---|
| `decision` | text | `allow \| deny \| human_approval \| security_review` |
| `reason_code` | text | Kural kodu (ör. `R09`, `R14`, `R16`) |
| `approval_required` | boolean | İnsan onayı gerekir mi |
| `approval_reference` | uuid | İlgili onay kaydı (varsa) |
| `audit_reference` | uuid | Denetim kaydı kimliği (her zaman) |

### 2.2 Durum ve olay bildirimi (Müşteri ⇄ Business Center)

Yalnızca yönetim meta verileri gönderilir; şirket verisi, belge içeriği, müşteri kişisel verisi gönderilmez.

| Alan | Tür | Hassasiyet | Açıklama |
|---|---|---|---|
| `agent_id` | uuid | Düşük | AI işçi kimliği |
| `agent_role` | text | Düşük | manager / advisor / specialist |
| `agent_status` | text | Düşük | active / idle / stopped |
| `task_id` | uuid | Orta | Görev kimliği |
| `task_status` | text | Orta | taslak / planlandı / çalışıyor / durduruldu / başarılı / başarısız |
| `task_started_at` | ISO-8601 | Orta | Görev başlangıç zamanı |
| `task_finished_at` | ISO-8601 | Orta | Görev bitiş zamanı |
| `approval_id` | uuid | Orta | Onay kaydı kimliği (varsa) |
| `approval_status` | text | Orta | bekliyor / onaylandı / reddedildi / süresi doldu / durduruldu |
| `error_code` | text | Yüksek | Hata kodu (varsa) |
| `security_event_category` | text | Yüksek | Güvenlik olayı kategorisi (varsa) |
| `advisor_stop_active` | boolean | Yüksek | Danışman durdurması açık mı |

### 2.3 API uçları (taslak)

| Uç | Yön | Amaç |
|---|---|---|
| `POST /v1/policy/decide` | BC ⇄ Müşteri | Tek bir eylem için politika kararı |
| `POST /v1/tasks` | BC ⇄ Müşteri | Görev oluşturma (yalnızca meta veri) |
| `GET /v1/tasks/{id}` | BC ⇄ Müşteri | Görev durumu (meta veri) |
| `POST /v1/tasks/{id}/cancel` | BC ⇄ Müşteri | Görev iptali |
| `POST /v1/events` | Müşteri ⇄ BC | Güvenlik ve durum olayı bildirimi (webhook) |
| `GET /v1/health` | Kontrol ⇄ Müşteri | Sağlık meta verisi |

Konnectör, doğrudan veritabanı (`state.db`, `kanban.db`) erişimi vermez. Bu denetim zincirini kırar ve yükseltme yüzeyi açar.

## 3. Çoklu müşteri izolasyonu

Her müşteri kendi şunlara sahiptir:

| Bileşen | İzolasyon | Yer |
|---|---|---|
| Hermes çalışma ortamı | Ayrı | Müşteri VPS / yerel sunucu |
| MAI-01 (PDP) | Ayrı | Müşteri ortamında |
| Veritabanı | Ayrı | Müşteri ortamında |
| Token ve kimlik bilgileri | Ayrı | Müşteri `mcp-tokens` eşdeğeri |
| MCP bağlantıları | Ayrı | Müşteri skill/MCP yapılandırması |
| Skill ve araç izinleri | Ayrı | Müşteri skill dizini |
| Şirket hafızası | Ayrı | Müşteri RAG/belge deposu |
| Dosya ve kayıt alanı | Ayrı | Müşteri dosya sistemi alanı |

**Kural:** Ortak uygulama üzerinde `tenant_id` kolonlu çok kiracılı yapı reddedilir. Müşteri ayrışı işletim sistemi / container seviyesinde yapılır.

**Önerilen dağıtım biçimi:** Her müşteri ortamı tek bir `docker-compose` yığını olarak paketlenir:

| Servis | Görev | Ağ erişimi |
|---|---|---|
| `panel` | Yönetim paneli (místen, istemci tarafında) | Yalnızca 443 (Cloudflare Tunnel üzerinden) |
| `ma01-pdp` | Politika karar noktası | İç ağ, Tunnel üzerinden erişilebilir |
| `hermes` | Hermes Agent, ayrı container, ayrı kullanıcı | İç ağ + konnektör |
| `postgres` | Tenant veritabanı | İç ağ, dışa kapalı |
| `minio` | Belge/nesne depolama | İç ağ |
| `vault` | Kimlik bilgisi kasası | İç ağ, mühürlü |

Container başına ayrı kullanıcı (`uid` ayrık), `no-new-privileges`, salt-okunur kök dosya sistemi, `cap_drop: ALL`, servis başına ağ policy.

**Risk:** MCP token paylaşımı ve tek `kanban.db` (Aşama 1 kanıtı) bu mimariyle giderilir; her müşterinin kendi dosya sistemi ve veritabanı olur.

## 4. Cloudflare bağlantı modeli

Business Center ile Müşteri Ortamı arasındaki bağlantı Cloudflare üzerinden yapılır; doğrudan IP açılmaz, bağlantı başlatma müşteri tarafından yapılır (outbound).

### 4.1 Cloudflare Tunnel
- Her müşteri ortamında yerel `cloudflared` çalışır.
- Tunnel, Business Center tarafındaki bir hizmet adresine (ör. `ma01.<musteri>.mobiaigw.example.com`) outbound olarak bağlanır.
- mTLS ile şifreli; müşteri sertifikası ile kimlik doğrulanır.
- Yalnızca 6 tanımlı uç (`/v1/policy/decide`, `/v1/tasks`, `/v1/tasks/{id}`, `/v1/tasks/{id}/cancel`, `/v1/events`, `/v1/health`) açıktır.

### 4.2 Cloudflare Access
- Business Center kullanıcısının müşteri ortamına erişimi, Cloudflare Access politikası ile kontrol edilir.
- Müşteri yetkilisi (owner), erişimi verir, süresini sınırlar ve iptal eder.
- Her oturum kaydedilir; erişim günlüğü denetim kaydına yazılır.

### 4.3 Güven sınırı
- Business Center, müşteri sunucusuna doğrudan SSH veya herkese açık komut yürütme ucu açmaz.
- "Keyfi uzaktan komut çalıştırma" yok; yalnızca tanımlı API uçları üzerinden istek/cevap akışı vardır.

## 5. Müşteri VPS kurulum ve yönetim modeli

### 5.1 Barındırma seçenekleri (müşteri seçer)

| Seçenek | Açıklama | Sorumluluk |
|---|---|---|
| Müşterinin kendi VPS | Müşteri sunucu sağlayıcısını seçer; Mobi AI kurulum yardımı verir | Müşteri (sunucu işletimi) |
| Yerel sunucu | Müşteri kendi fiziksel sunucusunda çalıştırır | Müşteri |
| Mobi AI yönetilen VPS (isteğe bağlı) | Mobi AI altyapı işletimi; sözleşmede kapsam, amaç, süre ve kayıt yöntemi yazılıdır | Mobi AI (sınırlı, süreli erişim) |

Müşteriye özel VPS seçilirse iki hizmet modeli ayrı tutulur:
- **Model A — Yalnızca kurulum ve teslim:** Mobi AI geçici erişimle kurar, teslim sonrası erişimi kaldırır.
- **Model B — Süregelen altyapı işletimi:** Müşteri AI işçilerini yönetmeye devam eder; Mobi AI'nın erişimi sözleşmeyle sınırlıdır.

### 5.2 Kurulum akışı
1. Müşteri VPS'yi hazırlar (veya yerel sunucu ayarlar).
2. Mobi AI, onaylanmış yapılandırma manifestini indirir ve doğrular.
3. `docker-compose` yığını müşteri ortamına dağıtılır (ayrı kullanıcı, ayrı container).
4. Cloudflare Tunnel + Access yapılandırılır; müşteri owner erişimini verir.
5. MAI-01 PDP manifesti müşteri owner tarafından onaylanır.
6. Hermes Agent müşteri ortamında başlatılır; görev gönderme/alımı başlar.
7. Testler yapılır; kontrolör onay verir; teslim edilir.

### 5.3 Yönetim ve güncelleme
- Güncelleme müşteri onayına bağlıdır; otomatik push yok.
- İmzalı container imajı kullanılır; sürüm etiketi ile geri alma tek komutla yapılır.
- Yedekleme: günlük tam + saatlik artımlı, müşteri tarafında şifreli, 30 gün.
- Hizmet sonlandırma: 30 gün içinde imzalı veri dışa aktarımı (JSONL + belge arşivi) + silme sertifikası.

## 6. Sorumluluk matrisi

| Sorumluluk | Business Center | MAI-01 (PDP) | Hermes |
|---|---|---|---|
| Müşteri yönetimi | ✅ | ❌ | ❌ |
| Dijital çalışanların görsel ve operasyonel yönetimi | ✅ | ❌ | ❌ |
| İş akışları ve görev izleme | ✅ (görünüm) | ❌ | yürütür |
| Onay merkezi | ✅ (görünüm) | ✅ (kararlı kural) | istek başlatır |
| Yönetici kontrol paneli | ✅ | ❌ | ❌ |
| Güvenlik ve denetim görünümü | ✅ (rapor) | ✅ (kayıt yazar) | ❌ yazar |
| Performans ve maliyet raporları | ✅ (telemetri) | ❌ | kaynak (`model_usage`) |
| Ajan kimliği doğrulama | ❌ | ✅ | istek gönderir |
| Yetki ve politika denetimi | ❌ | ✅ (PDP) | sorgular |
| Riskli işlem kontrolü | ❌ | ✅ | durdurur |
| İnsan onayı gerekliliğinin belirlenmesi | ❌ | ✅ | bekletir / iletir |
| Harcama ve bütçe sınırları | ❌ | ✅ (R16) | ❌ |
| Fail-closed davranışı | ❌ | ✅ | respected eder |
| Güvenlik ve denetim kayıtları | görünüm | yazar (yalnızca INSERT) | ❌ yazar |
| Şirket hafızası yönetimi | ❌ | ❌ | ✅ (müşteri ortamında) |
| Uzman ajan koordinasyonu | ❌ | ❌ | ✅ |
| İş akışlarının yürütülmesi | tanımlar | ❌ | yürütür |
| MAI-01 kontrollerine uyum | gösterir | uygular | ister |

Kural: Business Center, müşterinin ajanlarının çalıştığı **merkezi yürütme ortamı değildir**.

## 7. Danışman durdurma ve insan onayı (MAI-01, korunur)

MAI-01 kararları uygulanır; Business Center bunları gösterir ve yönetir, ama değiştirmez.

- **Danışman durdurması:** Danışman `stop.apply` çağırır → PDP **R08** kanıt ister → PDP **R09** kaynağın manifest danışmanı olduğunu doğrular; kendi kendini inceleme reddedilir (K42) → Karar `ALLOW` ise `state.advisor_stop_active = true` yazılır; her sonraki eylem PDP'den otomatik `DENY` alır.
- **Durdurma kaldırma:** Yalnızca `owner` rolündeki insan, tanımlı kapsamda onay kaydı üretir → PDP insan onayını doğrular. Yönetici (agent) tek başına kaldıramaz.
- **İnsan onayı:** Kritik işlemler (ödeme, sipariş, sözleşme, dış iletişim) insana gider; onay kaydı `action_id`, `scope`, `valid_until`, `max_amount_usd` ile tanımlanır, tek kullanımlık (`consumed_at`).

Business Center'da bu durum kırmızı banner olarak gösterilir; Onay Merkezi'nde Onayla/Reddet devre dışı bırakılır ve uyarı görünür.

## 8. Veri sınırları ve telemetri

Business Center'a yalnızca yönetim ve izleme için gerekli asgari telemetri gönderilir (Aşama 2 `data-boundary.md`):

| Sınıf | Örnek | Müşteri ortamında mı | Merkeze gönderilir mi |
|---|---|---|---|
| `restricted` | Sözleşme, fiyat listesi, müşteri kaydı, e-posta içeriği, şirket hafızası | Evet | Hayır |
| `internal` | İşçi rolü, iş akışı tanımı, araç izni | Evet | Hayır (meta veri dışında) |
| `telemetry` | Görev durumu, onay durumu, hata kodu, sağlık metrikleri | Evet | Evet (asgari) |
| `control` | Müşteri kaydı, lisans, sürüm, sağlık | Hayır (merkezi) | Evet (kontrol düzlemi) |

Kural: gönderilen her veri alanının amacı, saklama süresi, erişim yetkisi ve hassasiyet sınıfı tanımlanmalı. Bu liste dışında alan eklenemez.

**Hukuki not:** Bu belge hukuki görüş değildir — KVKK gibi konularda **avukat görüşü gerekir**.

## 9. Açık kararlar ve riskler

| Konu | Durum | Risk |
|---|---|---|
| Müşteri başına ayrı dağıtım (container/VPS) | Kabul | Kurulum maliyeti yüksek; otomasyon zorunlu |
| Kimlik: müşteri OIDC birincil, yerel hesap yedek | Kabul | IdP kurmayan müşteri için yedek akış şartı |
| PDP tek noktada (`mobi_platform`) | Kabul | PDP erişilemezse işlem durur (fail-closed, kabul edilebilir) |
| Konnektör + Cloudflare Tunnel | Kabul | Konnektör bakımı gerekir; altı uç test edilmeli |
| Model yönlendirme: yerel varsayılan, sınıf tabanlı | Kabul | Donanımı yetersiz müşteride `restricted` sınıfı için donanım veya bulut onayı gerekir |
| Merkezi erişim: süreli destek erişimi | Kabul | 4 saat / kapsam sınırlı, müşteri onaylı, oturum kayıtlı |
| `owner` iki kişi kuralı | Karar verildi — iki farklı kullanıcının onayı zorunlu (Modül 7, simülasyonda kodla karşılanıyor) | Tek kullanıcının kendi talebini onaylayamaması; KOBİ uyarlaması değerlendirilmeli |
| Gerçek Cloudflare hesabı / API anahtarı | Açık — kullanıcıdan toplanmamış | Cloudflare Tunnel + Access gerçek ortamda test edilemiyor; yalnızca simülasyon modu |
| MAI-01 PDP canlı ortam testi | Açık — müşteri VPS/yerel sunucuda çalıştırılmamış | Fail-closed DENY gerçek PDP'ye karşı doğrulanmamış; bağlantı kesintisi davranışı onaylanmamış |

### 9.1 Modül 7 — Gerçek ortam hazırlığı: risk giderme kararı

**Yönetici kararı (`owner` iki-kişi kuralı):** Kritik işlemlerin onaylanması için **iki farklı kullanıcının onayı gerekir**. Tek kullanıcı kendi işlem talebini onaylayamaz veya reddedemez; onay kaydı en az iki farklı `userId` ile tamamlanana kadar görev `pending` olarak bekler. Bu kural Modül 7 kapsamında simülasyon modunda koda yansıtılmıştır (`src/lib/task-api.ts`, `TaskApi.approveTask` / `rejectTask`; iki farklı kullanıcı onayı gerektirir).

Risk giderme durumu:

| Risk | Giderme eylemi | Durum |
|---|---|---|
| Gerçek Cloudflare hesabı / API anahtarı yok | Gerçek testten önce 9.2'deki bilgiler kullanıcıdan toplanacak; cloudflared kurulumu kullanıcı onaylı | Açık — gerçek ortam geçişi bekiyor |
| MAI-01 PDP canlı ortamda test edilmemiş | Müşteri ortamında MAI-01 PDP çalıştırılıp S-01…S-12 saldırı/politikası senaryoları tekrar edilecek; bağlantı yoksa fail-closed DENY kuralı devam eder | Açık — gerçek müşteri ortamı gerekli |
| Owner iki-kişi kuralı | İki farklı kullanıcı onayı zorunlu kılındı; simülasyon modunda kodla uygulandı ve test kapsamına alındı | Kapalı — karar verildi, koda yansıtıldı |

### 9.2 Gerçek Cloudflare testine geçiş için kullanıcıdan alınacak bilgiler

Gerçek Cloudflare ortamına geçişte yöneticiden / müşteri yetkisinden aşağıdaki bilgiler alınacaktır. Bu bilgiler **kaynak koduna, loglara veya istemci tarafına yazılmayacaktır** (mimari kural 7):

1. **Cloudflare API token** — cloudflared tünelinin oluşturulması/yönetimi ve Tunnel API erişimi için.
2. **Cloudflare Access uygulama ID** — Business Center kullanıcısının müşteri ortamına erişimini denetleyen Access uygulamasının kimliği.
3. **Tenant domain** — MAI-01 PDP erişim adresi, ör. `ma01.<musteri>.mobiaigw.example.com`.

Bu bilgilerle izin verilen altı uç (`/v1/policy/decide`, `/v1/tasks`, `/v1/tasks/{id}`, `/v1/tasks/{id}/cancel`, `/v1/events`, `/v1/health`) ve fail-closed davranışı gerçek ortamda doğrulanmalıdır.

## 10. Güvenlik kuralları (görünmez, değişmez)

Bu kurallar mimari planın kılavuzudur; her uygulama aşamasında bu kurallara uygunluk zorunludur:

1. **MAI-01 politika kararlarının tek yetkili kaynağı müşteri ortamındaki MAI-01 olacaktır.** Business Center, politika kararını yönetmez; yalnızca MAI-01'den gelen `decision` sonucunu gösterir ve izler.
2. **Cloudflare yalnızca güvenli bağlantı ve kimlik doğrulama katmanıdır; MAI-01 yetkilendirmesinin yerine geçemez.** Erişim denetimi ve politika kararı MAI-01 PDP'de kalır; Cloudflare Tunnel + Access yalnızca iletişim hattını güvenli ve kimlik doğrulamalı tutar.
3. **Görev iptali kontrollü, yetkili ve denetlenebilir olmalıdır. Keyfî uzaktan komut çalıştırma bulunmayacaktır.** Görev iptalı yalnızca tanımlı API ucu üzerinden, `tenant_id` ve `agent_id` doğrulaması ile, denetim kaydında kayıt altına alınarak yapılabilir.
4. **Müşteri izolasyonu veritabanı, token, dosya, hafıza, yedek ve erişim katmanlarının tamamında uygulanacaktır.** İki müşterinin verisi aynı veritabanında, aynı token dizininde veya aynı dosya sistemi alanında paylaşılmaz.

## 11. Sonraki adım (ayrı onay gerekli)

Bu mimari plan onaylandığında, işler sırasıyla şöyle ilerleyebilir:

1. **Business Center:** `POST /v1/policy/decide`, `/v1/tasks`, `/v1/events` uçları için arayüz tasarımı ve mock (kod yok, tasarım only).
2. **Müşteri ortamı:** MAI-01 PDP'nin Cloudflare Tunnel üzerinden erişilebilir hale getirilmesi (konnectör tasarımı).
3. **Ortak veri sözleşmesi:** tenant_id, agent_id, görev durumu, onay durumu, güvenlik olayı alanlarının Business Center ekranlarına entegrasyonu.
4. **Test:** S-01…S-12 saldırı senaryolarının (Aşama 6) bu mimari üzerinde yeniden değerlendirilmesi.

Kod geliştirme, commit, push, merge ve production değişikliği için **ayrıca kullanıcı onayı alınmalıdır**. Bu belge kod içermez; yalnızca mimari tasarımı tanımlar.