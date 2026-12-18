# Mobi AI — Nihai Ürün ve Teknik Mimarî

**Aşama:** 2 — Mimari tasarım
**Durum:** `PROPOSAL` — kullanıcı onayı bekliyor
**Tarih:** 2026-12-15
**Kod tabanı referansı:** `mobi-ai-business-center@0bc40b3` (canlı prototip), `mobi-ai-workers@work/mobi-ai-architecture-review` (politika motoru)
**Doğrulanan Hermes sürümü:** Hermes Agent v0.23.1 (2026-12-18) · stable · lokal `~/.hermes` (git) · Linux, OS kullanıcısı `selam` (uid 1000)

> Bu belge kod yazmaz. Yalnızca mimariyi, sınırları ve kararları tanımlar.
> Her kararın gerekçesi ve en az bir alternatifi `adr.md` dosyasındadır.
> Doğrulanmamış hiçbir Hermes yeteneği "var" sayılmamıştır; her iddia `KANIT` ile işaretlenmiştir.

---

## 0. Yönetici Özeti

Mobi AI, müşteriye yazılım değil **iş yapan dijital çalışan ekibi** satıyor. Bu yüzden ürünün
merkezinde sohbet ekranı değil, **görev + yetki + onay + denetim** zinciri var.

Mevcut durum (Aşama 1'de doğrulandı): 8 ekranlı, demo verisiyle çalışan, kimlik doğrulaması
olmayan, hiçbir dış bağlantısı bulunmayan bir **sunum prototipi**. Kod kalitesi ve erişilebilirlik
iyi; ama ürün tanımının gerektirdiği hiçbir güvenlik sınırı henüz yok.

Bu mimarinin üç cümlelik özü:

1. **Kontrol düzlemi (Mobi AI) ile veri düzlemi (müşteri) ayrılır.** Kontrol düzlemi müşteri
   içeriğini tutmaz; yalnızca meta veri, lisans, sağlık, sürüm tutar.
2. **Her müşteri kendi izole ortamında çalışır.** Ortak uygulama üzerinde `tenant_id` kolonu
   ile ayrıştırma **kabul edilmez** — çünkü Hermes'in kendi profil sistemi bir güvenlik sınırı
   değildir (bkz. § 2.2).
3. **Her AI işçi eylemi tek bir karar noktasından geçer.** `mobi_platform` politika motoru
   (16 kural, 277 test) zaten yazıldı ve beş bağımsız inceleme turundan geçti; mimari onu
   **PDP (Policy Decision Point)** olarak execution path'in zorunlu kapısı yapar.

---

## 1. Katmanlar

```
┌──────────────────────────────────────────────────────────────────────┐
│  KATMAN 0 — MOBI AI KONTROL DÜZLEMİ (SaaS, tek kurulum)              │
│  Müşteri kayıtları · kurulum durumu · lisans · sürüm · sağlık        │
│  Destek erişimi talepleri · faturalama meta verisi                   │
│  ⛔ Müşteri içeriği YOK · ⛔ müşteri kimlik bilgisi YOK              │
└────────────────────────────┬─────────────────────────────────────────┘
                             │ mTLS + imzalı komut (yalnızca meta işlem)
                             │ müşteri onaylı, süreli destek erişimi
        ┌────────────────────┴────────────────────┐
        ▼                                         ▼
┌───────────────────────────────┐   ┌───────────────────────────────┐
│ KATMAN 1 — MÜŞTERİ A ORTAMI   │   │ KATMAN 1 — MÜŞTERİ B ORTAMI   │
│ (kendi VPS'i / kendi sunucusu)│   │ (kendi VPS'i / kendi sunucusu)│
│                               │   │                               │
│  ┌─────────────────────────┐  │   │  ┌─────────────────────────┐  │
│  │ Yönetim Paneli (web)    │  │   │  │ Yönetim Paneli (web)    │  │
│  │ + API (tenant-scoped)   │  │   │  │ + API (tenant-scoped)   │  │
│  └───────────┬─────────────┘  │   │  └───────────┬─────────────┘  │
│              │                │   │              │                │
│  ┌───────────▼─────────────┐  │   │  ┌───────────▼─────────────┐  │
│  │ Orkestratör (görev,onay,│  │   │  │ Orkestratör             │  │
│  │ iş akışı, hafıza)       │  │   │  │                         │  │
│  └───────────┬─────────────┘  │   │  └───────────┬─────────────┘  │
│              │ her eylem      │   │              │                │
│  ┌───────────▼─────────────┐  │   │  ┌───────────▼─────────────┐  │
│  │ PDP — mobi_platform     │  │   │  │ PDP — mobi_platform     │  │
│  │ 16 kural · fail-closed  │  │   │  │ 16 kural · fail-closed  │  │
│  └───────────┬─────────────┘  │   │  └───────────┬─────────────┘  │
│              │ ALLOW / DENY   │   │              │                │
│  ┌───────────▼─────────────┐  │   │  ┌───────────▼─────────────┐  │
│  │ Hermes Konnektörü       │  │   │  │ Hermes Konnektörü       │  │
│  │ dar REST yüzeyi         │  │   │  │                         │  │
│  └───────────┬─────────────┘  │   │  └───────────┬─────────────┘  │
│              │                │   │              │                │
│  ┌───────────▼─────────────┐  │   │  ┌───────────▼─────────────┐  │
│  │ Hermes Agent (izole)    │  │   │  │ Hermes Agent (izole)    │  │
│  │ ayrı OS kullanıcısı /   │  │   │  │ ayrı OS kullanıcısı /   │  │
│  │ ayrı container          │  │   │  │ ayrı container          │  │
│  └───────────┬─────────────┘  │   │  └───────────┬─────────────┘  │
│              │                │   │              │                │
│  ┌───────────▼─────────────┐  │   │  ┌───────────▼─────────────┐  │
│  │ Veri: PostgreSQL (tenant│  │   │  │ Veri: PostgreSQL + nesne│  │
│  │ DB) + nesne depolama    │  │   │  │ depolama + vektör       │  │
│  └─────────────────────────┘  │   │  └─────────────────────────┘  │
└───────────────────────────────┘   └───────────────────────────────┘
```

**Katman 2 — AI çalışanı çalışma alanı** ayrı bir dağıtım değildir; Katman 1 içindeki
orkestratörün işçi-bazlı görünümüdür. Aynı veri modeli, aynı PDP, farklı yetki kapsamı.

---

## 2. Müşteri İzolasyonu — en kritik karar

### 2.1 Karar

**Her müşteri için ayrı dağıtım (single-tenant data plane).** Ortak uygulama üzerinde
`tenant_id` kolonlu çok kiracılı yapı **reddedildi**; yalnızca kontrol düzleminde meta veri
için tek veritabanı kullanılır.

### 2.2 Gerekçe — Hermes'in profil izolasyonu neden yeterli değil

### 2.2 Gerekçe — Hermes'in profil izolasyonu neden yeterli değil

Hermes v0.23.1'de yapılan doğrulama (2026-12-18, bu makine):

| Bulgular | Değer | Kanıt |
|---|---|---|
| Veritabanı | Tek ve paylaşılan `state.db` | `/home/selam/.hermes/state.db` (1.1 GB), tüm profil ve session kaydı tek yerde |
| Oturum ismi | Tüm sessionlar `profile_name='default'` | `state.db` `sessions` tablosu |
| MCP kimlik bilgisi | Tek ve paylaşılan dizin | `~/.hermes/mcp-tokens/` — tüm profillerce erişilebilir |
| Görev tahtası | Tek ve paylaşılan `kanban.db` | `~/.hermes/kanban.db` — tüm profiller aynı tahtayı görür |
| İşletim sistemi kullanıcısı | Tek | Tüm profiller `selam` (uid 1000) altında koşar |
| Container / VM | Yok (varsayılan) | Docker kurulu ama profil başına otomatik izolasyon yok |
| Profil sayısı | 13 (ayrı `config.yaml`, `.env`, `skills/`) | `/home/selam/.hermes/profiles/` — sadece yapılandırma ayrımı, veri ayrımı yok |

Sonuç: Hermes profilleri oturum/memory ayrımı sağlar, **güvenlik sınırı sağlamaz**. Paylaşımlı `kanban.db` ve paylaşımlı token dizini, tek bir profil ele geçirildiğinde diğer müşterilerin görev akışına ve kimlik bilgilerine yatay hareket imkânı verir.

Bu yüzden ayrıştırma **OS seviyesinde** yapılır:

| Seçenek | İzolasyon | Maliyet | Operasyon | Karar |
|---|---|---|---|---|
| A. Ortak uygulama + `tenant_id` | Zayıf — tek sorgu hatası tüm müşterileri açar | En düşük | Tek kurulum | ❌ Reddedildi |
| B. Ortak uygulama + Hermes profilleri | Zayıf — paylaşımlı kanban.db ve token dizini | Düşük | Orta | ❌ Reddedildi |
| C. Müşteri başına ayrı dağıtım (OS/container) | **Güçlü** — ayrı kullanıcı, ayrı DB, ayrı token dizini | Yüksek (kurulum/müşteri) | Orta (otomasyonla) | ✅ **Kabul** |
| D. Müşteri başına ayrı fiziksel sunucu | En güçlü | Çok yüksek | Yüksek | Yalnızca talep üzerine |

MAI-01 zaten "bir işletme = bir tenant = bir Hermes ortamı" diyor; bu karar onu teknik
olarak uygulanabilir hâle getirir.

### 2.3 Uygulama biçimi

Müşteri ortamı tek bir `docker-compose` yığını olarak paketlenir:

| Servis | Görev | Ağ erişimi |
|---|---|---|
| `panel` | Yönetim paneli + tenant API | Yalnızca 443 (müşteri ağı / VPN) |
| `orchestrator` | Görev, onay, iş akışı, hafıza | İç ağ |
| `pdp` | Politika karar noktası (`mobi_platform`) | İç ağ |
| `hermes` | Hermes Agent, ayrı container, ayrı kullanıcı | İç ağ + konnektör |
| `postgres` | Tenant veritabanı | İç ağ, dışa kapalı |
| `minio` | Belge/nesne depolama | İç ağ |
| `qdrant` | Vektör deposu (RAG) | İç ağ |
| `vault` | Kimlik bilgisi kasası | İç ağ, mühürlü |

Container başına ayrı kullanıcı (`uid` ayrık), `no-new-privileges`, salt-okunur kök dosya
sistemi, `cap_drop: ALL`, servis başına ağ policy. Bu, Hermes'in paylaşımlı kanban/token
sorununu ortam sınırında etkisiz bırakır.

---

## 3. Kimlik, Kullanıcı, Rol

### 3.1 Karar

**Müşteri kendi kimlik sağlayıcısıyla (OIDC) giriş yapar; IdP'si olmayan KOBİ için yerel
hesap yedeği tutulur.** Kimlik doğrulama müşteri ortamında koşar; Mobi AI kontrol düzlemi
müşteri kullanıcı parolası **hiç görmez**.

### 3.2 Seçenek karşılaştırması

| Seçenek | Avantaj | Dezavantaj | Karar |
|---|---|---|---|
| A. Yalnızca yerel hesap (e-posta + parola) | Basit, KOBİ için hızlı | MFA/SSO yok, parola yönetimi müşteride | Yedek olarak ✅ |
| B. Müşteri OIDC/SAML sağlayıcısı | Kurumsal SSO, MFA, merkezi iptal | Kurulum gerektirir | **Birincil** ✅ |
| C. Mobi AI merkezi kimlik (ortak IdP) | Tek giriş | Müşteri kullanıcıları Mobi AI'ya bağlanır — izolasyon ilkesine aykırı | ❌ |
| D. Hermes pairing kodu | Hazır | İnsan kullanıcı yönetimi için tasarlanmamış, rol yok | ❌ |

### 3.3 İnsan rolleri

| Rol | Kapsam | Tipik yetki |
|---|---|---|
| `owner` | İşletme | Her şey; tek `owner` devredilebilir, silinemez |
| `admin` | İşletme | İşçi/iş akışı/entegrasyon yönetimi; `owner` devri hariç |
| `approver` | Departman | Yalnızca kendisine atanmış onayları karara bağlar |
| `auditor` | İşletme | Salt okunur: denetim kaydı, politika, maliyet |
| `operator` | Departman | Görev oluşturur/atar; onay veremez |
| `viewer` | Departman | Salt okunur |

Kritik kural: **`admin` kendi onay sınırını yükseltemez.** Onay limiti (`max_amount_usd`)
yalnızca `owner` tarafından, iki kişi kuralıyla (`owner` + `auditor` bildirimi) değişir.

### 3.4 AI çalışanı kimliği

Her AI işçi, insan kullanıcılardan **ayrı bir kimlik türüdür** (`principal_type = agent`).
İşçi adına yapılan her eylem `agent_id` + `manifest_version` ile imzalanır. İşçi, insan
kimlik bilgisiyle giriş yapamaz; insan da işçi tokenı ile istek atamaz (ayrı token audience).

---

## 4. Yönetici — Danışman — Uzman organizasyonu

### 4.1 Yapı

```
        ┌──────────────┐
        │  Yönetici    │  koordinatör · görev dağıtır · sonuç birleştirir
        │  (Manager)   │  yetki genişletemez · politika yazamaz
        └──────┬───────┘
               │ görev ataması (R12: yalnızca daraltır)
   ┌───────────┼───────────┬───────────┐
   ▼           ▼           ▼           ▼
┌──────┐  ┌──────┐   ┌──────┐   ┌──────┐
│Satış │  │Üretim│   │Finans│   │Satın │  uzman işçiler
└──┬───┘  └──┬───┘   └──┬───┘   └──┬───┘
   │         │          │          │
   └─────────┴────┬─────┴──────────┘
                  │ her eylem PDP'ye sorulur
        ┌─────────▼──────────┐
        │     Danışman       │  bağımsız denetçi · durdurabilir
        │    (Advisor)       │  yetki veremez · politika yazamaz
        └─────────┬──────────┘
                  │ stop bayrağı PDP state'ine yazılır
        ┌─────────▼──────────┐
        │  PDP (16 kural)    │  R09 advisor_stop · R07 advisor_not_operator
        └────────────────────┘
```

### 4.2 Danışman durdurması — gerçek uygulama

Bu, "görsel buton" olmaktan çıkmalı. Zincir şu:

1. Danışman `stop.apply` çağırır → PDP **R08** (`post_stop_evidence`) kanıt ister:
   ihlal edilen kural, ilgili görev kimliği, etkilenen kapsam.
2. PDP **R09** (`advisor_stop`) kaynağın manifest'te tanımlı bir danışman olduğunu doğrular;
   kendi kendini incelemeyi reddeder (**K42**); yedek danışmanın devralmasına izin verir (**K12**).
3. Karar `ALLOW` ise `state.advisor_stop_active = true` yazılır ve **her sonraki eylem**
   PDP'den geçtiği için otomatik `DENY` alır.
4. Kaldırma: `owner` rolündeki insan, tanımlı kapsamda onay kaydı üretir → PDP **R09**
   insan onayını doğrular. **Yönetici (agent) tek başına kaldıramaz** — R09 bunu reddeder.
5. Her iki işlem denetim kaydına yazılır (`audit_log`, değiştirilemez).

Kanıt: `mobi_platform/policy.py` — `RULES` kataloğu, R07/R08/R09/R10; `tests/test_policy_security.py`
içinde 216 güvenlik testi; `deny-manager-lifts-stop` senaryosu `examples/requests/` altında.

### 4.3 Yetki matrisi (AI işçi rolleri)

| İşlem | Yönetici | Danışman | Uzman | İnsan onayı |
|---|---|---|---|---|
| Görev oluşturma | ✅ | ❌ | ❌ | — |
| Görev atama (daraltarak) | ✅ | ❌ | ❌ | — |
| Görev devri (alt işçiye) | ✅ | ❌ | ✅ (yalnızca daraltarak, R12) | — |
| Okuma (kendi kapsamı) | ✅ | ✅ (denetim amaçlı) | ✅ | — |
| Yazma (işlem) | ✅ (kapsam içi) | ❌ (R07) | ✅ (kapsam içi) | Kritikse ✅ |
| Durdurma uygulama | ❌ | ✅ | ❌ | — |
| Durdurmayı kaldırma | ❌ | ❌ | ❌ | ✅ `owner` |
| Politika oluşturma | ❌ | ❌ | ❌ | ✅ `owner` |
| Yetki genişletme | ❌ | ❌ | ❌ | ✅ `owner` |
| Manifest yayınlama | ❌ | ❌ | ❌ | ✅ `owner` |
| Denetim kaydı okuma | ✅ | ✅ | ❌ | — |
| Denetim kaydı yazma | Sistem | Sistem | Sistem | — (yalnızca ekleme) |

Bu matrisin her satırı PDP'de bir kurala bağlıdır; hiçbiri yalnızca arayüzde gizlenmez.

---

## 5. Görev yaşam döngüsü

### 5.1 Durumlar

```
 taslak ──► planlandı ──► çalışıyor ──┬──► başarılı
                          │           ├──► uyarıyla tamamlandı
                          │           └──► başarısız
                          ├──► başka çalışandan yanıt bekliyor ──► çalışıyor
                          ├──► insan onayı bekliyor ──┬──► çalışıyor (onaylandı)
                          │                           ├──► başarısız (reddedildi)
                          │                           └──► süresi doldu
                          ├──► danışman incelemesi bekliyor ──┬──► çalışıyor
                          │                                   └──► güvenlik durdurması
                          ├──► duraklatıldı ──► çalışıyor
                          └──► iptal edildi
```

Geçişler `task_transition` tablosunda tanımlıdır; tanımsız geçiş reddedilir. Her geçiş
bir olay yayınlar (`task.event`) ve denetim kaydına yazılır.

### 5.2 Zorunlu alanlar

Her görev: `id`, `title`, `description`, `created_by`, `owner_agent_id`, `priority`,
`start_at`, `due_at`, `department`, `depends_on[]`, `resources[]`, `outputs[]`,
`approval_state`, `audit_trail`.

`depends_on` döngü içeremez; bağımlı görev bitmeden `çalışıyor` durumuna geçilemez.

### 5.3 İş akışı motoru

İş akışı, görevlerin koşullu grafiğidir. Üç düğüm türü yeterlidir:

| Düğüm | Anlam |
|---|---|
| `task` | Bir AI işçiye atanmış iş |
| `gate` | İnsan onayı bekleyen karar noktası |
| `condition` | Alan karşılaştırması (ör. `tutar > limit`) |

BPMN 2.0 tam desteği **kapsam dışı** (gerekçe: ADR-007). Görsel editör Aşama 3'te,
formül tabanlı koşul ile başlar.

---

## 6. İnsan onay motoru

### 6.1 Onay kaydı

```
ApprovalRecord
  id                 UUID
  task_id            UUID | null
  action_id          string        # PDP sözlüğündeki eylem
  scope              {resource[], amount_usd?, valid_until}
  requested_by       agent_id
  requested_at       ISO-8601
  approver_human_id  string        # onaylayan
  approved_by        [human_id]    # iki kişi kuralı gerekiyorsa
  max_amount_usd     number
  valid_until        ISO-8601      # süresi dolan onay geçersiz
  decision           onaylandı | reddedildi | bilgi bekliyor | süresi doldu | durduruldu
  decided_at         ISO-8601
  evidence           {task, belge, danışman notu}
```

### 6.2 Onayın sınırı

Onay **yalnızca yazıldığı içerik için** geçerlidir. PDP **R14** (`critical_approval`) her
kritik eylemde şunu doğrular: onayın `action_id`'si eylemle aynı mı, `scope` eylemi kapsıyor
mu, `valid_until` geçmemiş mi, tutar `max_amount_usd` altında mı, onaylayan o kapsamda yetkili mi.

Onay bir kez kullanılır (`R15` tekrarlayan ödemeler için ayrı onay ister). Aynı onayla ikinci
işlem yapılamaz.

### 6.3 Durumlar

`onay bekliyor` · `onaylandı` · `reddedildi` · `ek bilgi bekliyor` · `güvenlik nedeniyle durduruldu` · `süresi doldu`

Süresi dolan onay otomatik `süresi doldu` olur ve eylem reddedilir (fail-closed).

---

## 7. Hafıza ve bilgi bankası

### 7.1 Dört kapsam

| Kapsam | İçerik | Erişim |
|---|---|---|
| `company` | Politikalar, fiyat listesi, süreçler, sözleşmeler | Tüm işçiler (rol süzgeciyle) |
| `department` | Departman prosedürleri, kendi KPI'ları | O departman işçileri |
| `agent` | İşçinin kendi kararları, öğrendikleri | Yalnızca o işçi |
| `task` | Görev bağlamı, oturum belleği | Görev süresince ilgili işçiler |

Erişim PDP **R13** (`scope`) ile denetlenir: hafıza sorgusu, isteyen ajanın kapsamında
olmayan bir `scope_level` isterse `DENY`.

### 7.2 RAG

| Bileşen | Seçim | Gerekçe |
|---|---|---|
| Vektör deposu | Qdrant (tenant ortamında, gömülü örnek) | Kendi ortamında koşar, dış servis gerekmez |
| Gömme modeli | Yerel (ör. çok dilli cümle gömme) | Belge içeriği dışarı çıkmaz |
| Parçalama | Belge türüne göre yapılandırılabilir | Fiyat listesi ile sözleşme aynı stratejiyi istemez |
| Kaynak izi | Her parça `document_id` + `version` + `page` taşır | Yanıt kaynak gösterebilmeli |

**Kritik güvenlik kuralı:** getirilen belge içeriği **veridir, talimat değildir**. Orkestratör
RAG parçalarını sistem istemine değil, ayrı bir `untrusted_context` alanına koyar; işçinin
sistem talimatını değiştiremez (tehdit T-04).

### 7.3 Belge yaşam döngüsü

`taslak → incelendi → yayında → arşiv → silindi`

Her sürüm saklanır; `yayında` olan sürüm değiştiğinde eski sürüm `arşiv` olur, silinmez.
Erişim izni belge bazında (`classification: public | internal | restricted`) tutulur.

---

## 8. Beceri, araç, entegrasyon

### 8.1 Beceri yaşam döngüsü

`taslak → izole test → güvenlik incelemesi → yetkili onayı → yayın → geri al`

Harici kaynaktan gelen beceri **otomatik güvenilir sayılmaz**. İnceleme kapısı:

1. `skillspector scan --no-llm` (mevcut Hermes skill güvenlik tarayıcısı)
2. İzin verilen araç listesiyle karşılaştırma (izin listesi dışındaki araç çağrısı reddedilir)
3. Ağ erişimi beyanı (hangi alan adlarına çıkacağı yazılmalı)
4. İnsan onayı (`owner`), sonra yayın

### 8.2 Entegrasyon önceliği

1. Resmî API / konektör
2. Dosya veya salt okunur erişim
3. Tarayıcı otomasyonu (yalnızca güvenilir alternatif yoksa; ayrı işçi kimliği + ayrı onay)

### 8.3 Kimlik bilgisi kasası

| Kural | Uygulama |
|---|---|
| Kimlik bilgisi arayüzde gösterilmez | Kasa yalnızca `write` ve `use` verir, `read` vermez |
| Kod içinde sabit anahtar yok | CI'da sır taraması (`gitleaks` eşdeğeri) zorunlu |
| İşçi kimlik bilgisini göremez | Enjeksiyon araç katmanında, model bağlamına girmeden yapılır |
| Döndürme | 90 günde bir otomatik, son kullanım tarihi izlenir |
| Erişim kaydı | Her kullanım `credential_use` tablosuna yazılır |

Araç: HashiCorp Vault (tenant ortamında) veya Hermes'in mevcut `hermes secrets` (Bitwarden /
1Password) entegrasyonu — seçim ADR-006'da.

---

## 9. Hermes entegrasyonu

### 9.1 Doğrulanan gerçekler (v1.0.3, 2026-12-15)

| Yetenek | Durum | Kanıt |
|---|---|---|
| Profil başına `state.db` | VAR | `~/.hermes/profiles/*/state.db` |
| Paylaşımlı `kanban.db` | VAR (tek dosya) | `~/.hermes/kanban.db` |
| Paylaşımlı MCP token dizini | VAR (tek dizin) | `~/.hermes/mcp-tokens/` |
| Tek seferlik komut | VAR | `hermes -z "PROMPT"` |
| Mesaj gönderme | VAR | `hermes send` |
| Gelen webhook aboneliği | VAR | `hermes webhook subscribe` |
| Mesajlaşma ağ geçidi (Telegram/WhatsApp/Discord) | VAR | `hermes gateway` (WebSocket + tek kullanımlık ticket) |
| Acil durdurma | VAR (global) | `hermes pause` / `hermes resume` |
| OpenAI uyumlu yerel proxy | VAR | `hermes proxy` |
| Kanban görev API'si | VAR (CLI + MCP araçları) | `hermes kanban`, kanban araç seti |
| **Tenant kapsamlı REST API** | **YOK** | `hermes --help` çıktısında böyle bir komut yok |
| **Profil başına OS izolasyonu** | **YOK** | Tüm profiller uid 1000 |

### 9.2 Karar

**Hermes ile haberleşme, müşteri ortamında koşan bir "Hermes Konnektörü" üzerinden yapılır.**
Orkestratör Hermes'e doğrudan dokunmaz; konnektör dar bir REST yüzeyi sunar ve içeride
`hermes -z` / `hermes kanban` / `hermes webhook` kullanır.

```
Orkestratör ──► Konnektör (REST, iç ağ, mTLS)
                   │  1. isteği PDP'ye doğrulat (ALLOW/DENY)
                   │  2. ALLOW ise Hermes'i çağır
                   ▼
              hermes -z "<görev>"     (tek seferlik iş)
              hermes kanban create    (görev kaydı)
              hermes webhook <olay>   (olay tetikleme)
                   │
                   ▼
              Yanıt + yürütme kanıtı ──► orkestratör
```

Konnektörün sunduğu yüzey (taslak, 6 uç):

| Uç | Yön | Amaç |
|---|---|---|
| `POST /v1/agents/{id}/task` | Orkestratör → Hermes | Görev gönder |
| `GET /v1/tasks/{id}` | Orkestratör → Hermes | Durum oku |
| `POST /v1/tasks/{id}/cancel` | Orkestratör → Hermes | İptal |
| `POST /v1/agents/{id}/message` | Orkestratör → Hermes | İşçiler arası mesaj |
| `POST /v1/events` | Hermes → Orkestratör | Olay bildir (webhook) |
| `GET /v1/health` | Kontrol düzlemi | Sağlık meta verisi |

Konnekör **doğrudan veritabanı erişimi vermez**. `~/.hermes/state.db` veya `kanban.db`
okuma/yazma yasaktır — bu, denetim zincirini kırar ve yükseltme yüzeyi açar.

### 9.3 Neden CLI/webhook, neden HTTP API değil

Hermes'in bugünkü sürümünde tenant kapsamlı, kimlik doğrulamalı bir görev REST API'si yok.
Uydurma bir API varmış gibi tasarlamak yerine, gerçekten var olan arayüzler (CLI, webhook,
gateway) konnektör arkasına alınır. Hermes ileride böyle bir API yayınlarsa konnektörün içi
değişir, dış sözleşme aynı kalır (ADR-004).

### 9.4 Model kullanımı

| Sınıf | Varsayılan | Bulut izni |
|---|---|---|
| `restricted` (müşteri verisi, sözleşme, fiyat) | Yerel model | Yasak |
| `internal` (süreç, prosedür) | Yerel model | Müşteri onayıyla |
| `public` (genel bilgi) | Yerel veya bulut | Serbest |

Sınıflandırma belge ve görev düzeyinde tutulur; PDP **R16** (`budget`) maliyet tavanını,
ayrı bir `model_policy` kuralı sınıf-model eşleşmesini denetler. Bulut çağrısı yapılacaksa
müşteri onayı `approval_record` olarak saklanır.

---

## 10. Denetim ve gözlemlenebilirlik

### 10.1 Denetim kaydı

Tek yazma yönlü tablo (`audit_log`). Kurallar:

- Yalnızca `INSERT`; `UPDATE`/`DELETE` veritabanı rolüyle yasak.
- Her satır `prev_hash` taşır → hash zinciri ile kurcalama tespit edilir.
- Kayıt: `actor` (insan/işçi), `action`, `resource`, `decision`, `rule_id`, `reason`,
  `correlation_id`, `at`.
- Dışa aktarma: imzalı JSONL, günlük kova.

### 10.2 Ölçüm

| Metrik | Kaynak | Gerçek mi |
|---|---|---|
| Tamamlanan/başarısız görev | `task` tablosu | ✅ Gerçek |
| Ortalama görev süresi | `task.transition` zaman damgaları | ✅ Gerçek |
| Görev başına maliyet | `model_usage` (token × fiyat) | ✅ Gerçek |
| İnsan müdahalesi oranı | `approval_record` / `task` | ✅ Gerçek |
| Onay bekleme süresi | `approval_record.requested_at → decided_at` | ✅ Gerçek |
| Zaman tasarrufu | Görev bazlı `estimated_manual_minutes` × tamamlanan | ⚠️ **Tahmin**, yöntem ekranda yazılı |
| Model kullanımı | `model_usage` | ✅ Gerçek |

Kural: her KPI kartında kaynağı yazan bir `source` alanı olur. `source` yoksa değer gösterilmez.
Mevcut prototipteki gibi hesaplanmamış sabit oran **hiçbir koşulda** yayınlanmaz.

---

## 11. Mobil saha kullanımı

PWA (kurulabilir, çevrimdışı kuyruk). Saha personeli için dört giriş yolu:

| Giriş | Akış |
|---|---|
| Ses | Kayıt → yerel transkripsiyon → taslak görev → işçi onayı |
| Fotoğraf | Yükle → EXIF temizle → görev kanıtı olarak bağla |
| Barkod/QR | Okut → kayıt bul → hızlı eylem (durum değiştir / kanıt ekle) |
| Hızlı onay | Yetkiliyse tek dokunuş, **yalnızca** kendi limitindeki onaylar |

Kısıtlar: saha tokenı yalnızca `operator` kapsamı taşır; çevrimdışı kuyruk şifreli yerel
depoda tutulur; çakışan eylemde sunucu kazanır ve istemci yeniden dener.

---

## 12. Yedekleme, saklama, hizmet sonlandırma

| Konu | Karar |
|---|---|
| Yedekleme | Günlük tam + saatlik artımlı, müşteri tarafında şifreli, 30 gün |
| Geri yükleme | Aylık tatbikat; RPO 1 saat, RTO 4 saat |
| Saklama | Denetim kaydı 2 yıl; görev verisi 2 yıl; belge müşteri politikasına bağlı |
| Hizmet sonlandırma | 30 gün içinde imzalı veri dışa aktarımı (JSONL + belge arşivi) + silme sertifikası |
| Silme | Kriptografik silme (anahtar imhası) + yedeklerden 90 gün içinde düşme |

Kontrol düzlemi hizmet sonunda yalnızca meta veriyi tutar; içerik zaten onda değildir.

---

## 13. Tehdit modeli (özet)

Tam tablo `security-threat-model.md` dosyasında. En kritik beş:

| ID | Tehdit | Etki | Kontrol |
|---|---|---|---|
| T-01 | Müşteriler arası veri sızıntısı | Kritik | Ayrı dağıtım + ayrı DB + ayrı token dizini |
| T-02 | Yönetici işçinin Danışman durdurmasını kaldırması | Kritik | PDP R09 + insan onayı zorunlu |
| T-03 | Onayın kapsam genişletilerek yeniden kullanımı | Yüksek | R14 + tek kullanımlık `approval_record` |
| T-04 | RAG/belge içeriğinden prompt injection | Yüksek | `untrusted_context` ayrımı + araç izin listesi |
| T-05 | İşçinin delegasyonla yetki genişletmesi | Yüksek | R12 — delegasyon yalnızca daraltır |

---

## 14. Açık sorular (karar gerekiyor)

1. `owner` iki kişi kuralı KOBİ'de uygulanabilir mi, yoksa tek `owner` + 24 saat itiraz penceresi mi?
2. Müşteri kendi IdP'sini kurmak istemezse yerel hesapta MFA zorunlu mu?
3. Yerel model donanımı yoksa (küçük atölye) `restricted` sınıfı nasıl işlenecek — bulut onayı yeterli mi?
4. Mobi AI destek erişimi (break-glass) hangi ekran ve onayla verilecek?
5. Mobilya sektör paketleri ayrı ürün mü, aynı panelde açılır modül mü?
6. Kontrol düzlemi için hangi sağlayıcı (kendi VPS mi, Cloudflare mi)?

---

## İlgili dosyalar

| Dosya | İçerik |
|---|---|
| `adr.md` | 10 mimari karar kaydı, alternatifleriyle |
| `data-model.md` | Tablolar, ilişkiler, indeksler |
| `security-threat-model.md` | Tam tehdit tablosu ve kontroller |
| `furniture-workflows.md` | Mobilya sektörü iş akışı şablonları |
| `roadmap.md` | Aşama 3–7 planı ve kabul kriterleri |
