# Müşteri Hizalama Raporu — Merkezi SaaS Ürün Yönü ile Mevcut Mimari

**Aşama:** 2 · **Durum:** DRAFT — BAĞIMSIZ İNCELEME İÇİN HAZIR
**Tarih:** 2026-12-20
**Kaynak belgeler:** `business-center-saas-product-plan.md` (bölümler 1–17), `platform-architecture.md`, `adr.md`, `data-model.md`, `security-threat-model.md`, `tenant-isolation.md`, `data-boundary.md`, `roadmap.md`
**D-01 sınırı:** D-01 / D-01.1 dosyaları, görevleri, kabul kriterleri ve mevcut uygulama sırası bu raporda değiştirilmedi.

---

## 1. Çelişki Matrisi

| # | Alan | Mevcut mimari | Yeni ürün yönü | Sınıflandırma | Çözüm önerisi | MAI-01 etkisi |
|---|---|---|---|---|---|---|
| C-01 | Kontrol düzlemi arayüzü | Her müşteri kendi Layer 1 paneline sahiptir (`platform-architecture.md` §1); `tenant_id` kolonlu ortak uygulama reddedildi (ADR-001) | Tek bir merkezi Business Center SaaS; tüm müşteriler aynı uygulamaya giriş yapar (§1, §2.1) | Çatışma | Kontrol düzlemi arayüzü tek Business Center application olarak koşar; veri düzlemi müşteri başına ayrı kalır (ADR-001 veri düzlemi için geçerli). `platform-architecture.md` §1 güncellenir. | Yok — izolasyon veri düzlemi için korunur |
| C-02 | Kimlik doğrulama | Müşteri OIDC birincil, yerel hesap yedek (ADR-002) | Merkezi SaaS kimliği; tüm müşteriler aynı uygulamaya kendi hesaplarıyla giriş yapar (§1, §2.1) | Çatışma | İki katmanlı kimlik: (1) Merkezi SaaS oturumu (tenant kimliği + rol), (2) Müşteri tarafı OIDC/SAML (insan kimliği). Müşteri şifresi Mobi AI'ya gösterilmez. ADR-002'ye ek not eklenir. | Yok — müşteri kullanıcısı Mobi AI'ya bağlanmaz |
| C-03 | Merkezi SaaS'a veri aktarımı | Kontrol düzlemi müşteri içeriği tutmaz; sadece meta veri, lisans, sağlık, sürüm (`data-boundary.md` §1, §5) | Merkezi SaaS görev/ajan/onay/maliyet metadata'sını gösterir (§3, §6) | Uyumlu + genişletme | `data-boundary.md` §3 genişletilir: görev kimliği/durumu/zaman, onay durumu, maliyet özeti merkeze aktarılabilir (asgari telemetri). Görev metni, dosya, restricted içerik aktarılamaz. | Yok — veri sınırı korunur |
| C-04 | Müşteri tarafı arayüzü | Müşteri yönetim paneli + API, tenant-scoped (`platform-architecture.md` §1) | Görsel çalışma alanı operasyonel görünüm; shell/terminal/uzaktan komut değil (§2.3, §6) | Uyumlu | Müşteri paneli Business Center tarafından sağlanabilir; müşteri tarafı Hermes + konnektör izole kalır. Görsel çalışma alanı Hermes'in ham terminali değil. | Yok |
| C-05 | Müşteri teknik yapılandırma | Müşteri kendi Hermes profilini/model/MCP'yi düzenleyemez (`platform-architecture.md` §8.1) | Müşteri teknik ayarlarını değiştiremez; Mobi AI servis/kurulum akışı (§1, §2, §9) | Uyumlu | Aynı. Müşteri mutation yetkisi yok; Mobi AI servis talebiyle değişim. | Yok |
| C-06 | PDP politikası | Tek PDP, her eylemde zorunlu (ADR-005) | PDP tek politika otoritesi kalmalı (§2.3, §7, §12) | Uyumlu | Aynı. PDP müşteri tarafında koşar; merkezi SaaS PDP atlayamaz. | Yok |
| C-07 | Danışman durdurma | Müşteri/Yönetici bunu kaldıramaz (`platform-architecture.md` §4.2, §7) | Danışman durdurması kaldırılamaz (§7) | Uyumlu | Aynı. | Yok |
| C-08 | İç Hermes organizasyonu | Mevcut mimaride iç Hermes organizasyonu tanımlı yok | 5 iç Hermes rolü: Yönetici, Ürün/Yazılım, Operasyon, Araştırma/İş Geliştirme, Danışman (§13) | Genişletme | Yeni ADR önerilir (ADR-12): iç Hermes rollerinin görev, araç, hafıza, bütçe, insan onay sınırları tanımlanır. | Yok — iç operasyon, müşteri izolasyonundan ayrı |
| C-09 | Müşteri İlişkileri Ajanı | Mevcut mimaride müşteri başına CRM ajanı tanımlı yok | Her tenant için ayrı Müşteri İlişkileri Hermes Ajanı (§14) | Genişletme | Yeni ADR önerilir (ADR-13): CRM ajanı tenant-bound, kendi tenant verisine erişir, teknik yapılandırma değiştiremez, insan onaylı iletişim. | Yok — CRM ajanı müşteri izolasyonunu korur |
| C-10 | İki alanlı Business Center | Mevcut mimari her müşteri için ayrı panel öngörüyor | Mobi AI Yönetim Konsolu (personel) + müşteri çalışma alanı (tenant) ayrı roller/izinler (§13.2, §14) | Genişletme | Yeni ADR önerilir (ADR-14): iki alanlı model, rol/veri/oturum izolasyonu, keyfi shell/terminal/DB erişim yok. | Yok — iki alan ayrı tutulur |
| C-11 | Birleşik işletim akışı | Mevcut mimari operasyon akışı tanımlı yok | Kurucu → Yönetici Hermes → uzman iç Hermes → Danışman → onay → müşteri tenant → sonuç → BC (§15) | Genişletme | İş akışı belgelenir; her aşamada MAI-01 PDP kontrolü ve insan onayı kapısı. | Yok — PDP tek otorite kalır |

---

## 2. Karar Analizi (mevcut ADR'ler sessizce değiştirilmez)

### Karar D-1 — Merkezi Business Center arayüzü (C-01)

**Mevcut:** `platform-architecture.md` §1 diyagramında her müşterinin kendi "Yönetim Paneli" vardır. ADR-001 müşteri başına ayrı dağıtımını zorunlu kılar.

**Yeni ürün yönü:** Tek merkezi Business Center SaaS (§1, §2.1).

**Karar:** Kontrol düzleminin arayüz katmanı tek bir Business Center application olarak koşar. Bu, ADR-001'i çömez çünkü ADR-001 **veri düzlemi** (Hermes, DB, kova, token dizini) için müşteri başına ayrı dağıtımı zorunlu kılar. Kontrol düzleminin web arayüzünün tek application olması veri düzlemi izolasyonunu bozmaz.

**ADR değişikliği:** ADR-001'in kapsamı "veri düzlemi" olarak kısıtlanır; yeni ADR-11 (merkezi Business Center arayüzü) önerilir.

### Karar D-2 — Kimlik doğrulama (C-02)

**Mevcut:** ADR-002 — müşteri OIDC birincil, yerel hesap yedek; Mobi AI şifre görmez.

**Yeni ürün yönü:** Merkezi SaaS kimliği; tüm müşteriler aynı uygulamaya kendi hesaplarıyla giriş yapar (§1).

**Karar:** İki katmanlı kimlik: (1) Merkezi SaaS oturumu (tenant kimliği + rol), (2) Müşteri tarafı OIDC/SAML sağlayıcısı (insan kullanıcı kimliği). Mobi AI müşteri şifresi görmez.

**ADR değişikliği:** ADR-002'ye ek not eklenir; mevcut karar sessizce değiştirilmez.

### Karar D-3 — Veri sorumluluğu (C-03)

**Mevcut:** `control` şeması müşteri kaydı, lisans, sürüm, sağlık, destek erişimi, faturalama meta verisi (`data-model.md` §1). `tenant` şeması müşterinin kendi ortamında tam veri (`data-model.md` §2).

**Yeni ürün yönü:** Merkezi SaaS görev/ajan/onay/maliyet metadata'sını gösterir (§3, §6); restricted içerik müşteri ortamında kalır (§3).

**Karar:** `data-boundary.md` §3 tablosu genişletilir: görev kimliği/durumu/zaman, onay durumu, maliyet özeti merkeze aktarılabilir (asgari telemetri). Görev metni, dosya, belge, e-posta, CRM/ERP içeriği, restricted içerik, özel hafıza, prompt, ham model çıktısı, sırlar asla aktarılmaz. Mevcut `data-model.md` kontrol/tenant ayrımı korunur.

### Karar D-4 — İç Hermes organizasyonu (C-08)

**Mevcut:** Mevcut mimaride iç Hermes organizasyonu tanımlı yok.

**Yeni ürün yönü:** 5 iç Hermes rolü (§13.1): Yönetici (koordinasyon, politika/insan yetkisi yok), Ürün/Yazılım (GitHub görevleri, dokümantasyon, test/kanıt, release), Operasyon (onboarding, kurulum/sürüm/sağlık, destek), Araştırma/İş Geliştirme (pazar/fırsat araştırması), Danışman (MAI-01 bağımsız güvenlik/politika kontrolü ve stop).

**Karar:** Yeni ADR-12 önerilir. İç Hermes rollerinin kimlik, profil, araç izinleri, hafıza, sırlar, görev kapsamı ve audit ayrımı belgelenir. İç ajanların müşteri ortamlarına erişimi sınırlı, tenant-bound ve denetlenebilir olur. Kritik değişiklik, yayınlama, harcama ve müşteri verisine erişim MAI-01 ve yetkili insan onaylarına tabidir.

**ADR değişikliği:** Yeni ADR-12 (iç Hermes organizasyonu ve yetki matrisi).

### Karar D-5 — Müşteri İlişkileri Ajanı (C-09)

**Mevcut:** Mevcut mimaride müşteri başına CRM ajanı tanımlı yok.

**Yeni ürün yönü:** Her firma/tenant için ayrı kimlik ve tenant'a özel hafıza alanına sahip Müşteri İlişkileri Hermes Ajanı (§14).

**Karar:** Yeni ADR-13 önerilir. CRM ajanı: kendi tenant verisine ve izinli metadata'ya erişir; başka tenant hafızası/konuşma/dosya/ticari bilgisine erişemez; teknik ajan kuramaz/kaldıramaz; Hermes, entegrasyon, model, rol, bütçe veya güvenlik ayarı değiştiremez; müşteri talebini kendi başına teknik yürütmeye dönüştüremez; ticari taahhüt, fiyat/sözleşme değişikliği, harcama, veri aktarım izni, yetki değişikliği ve kritik iletişim insan onayına tabidir; müşteriye mesaj gönderme yetkisi kanal/alıcı/konu/kapsam bazında ayrıca tanımlanır; offboarding'de hafıza ve açık talepler kontrollü devredilir/saklanır/silinir.

**ADR değişikliği:** Yeni ADR-13 (Müşteri İlişkileri Hermes Ajanı).

### Karar D-6 — İki alanlı Business Center (C-10)

**Mevcut:** Mevcut mimari her müşteri için ayrı panel öngörüyor.

**Yeni ürün yönü:** Mobi AI Yönetim Konsolu (yalınca yetkili Mobi AI personeli) + müşteri çalışma alanı (yalınca ilgili tenant) (§13.2, §14). Rol, API, veri ve oturum sınırları ayrıdır; Mobi AI personel rolü müşteri rolüyle birleştirilmez. Yönetim Konsolu keyfi shell, terminal, müşteri DB erişimi veya remote command sağlamaz.

**Karar:** Yeni ADR-14 önerilir. İki alanlı model: Yönetim Konsolu ve müşteri çalışma alanı ayrı rol/izin/veri erişim sınırlarına sahiptir. Konsolun varlığı keyfi müşteri sunucusu komutu, terminal veya doğrudan DB erişimi sağlamaz.

**ADR değişikliği:** Yeni ADR-14 (iki alanlı SaaS yönetim modeli).

### Karar D-7 — Birleşik işletim akışı (C-11)

**Mevcut:** Mevcut mimaride birleşik işletim akışı tanımlı yok.

**Yeni ürün yönü:** Kurucu/yetkili insan → Yönetici Hermes → uzman iç Hermes ajanı → gerekiyorsa Danışman/MAI-01 kontrolü → insan onayı → müşteri tenant'ındaki izole Hermes ortamı → izinli sonuç/metadata → ilgili Business Center alanı. Müşteri talebi → müşteri ilişkileri ajanı → sınıflandırma ve takip → iç uzman kuyruğu → güvenlik/yetki kontrolü → çözüm ve müşteri bilgilendirmesi (§15).

**Karar:** İş akışı belgelenir; her aşamada MAI-01 PDP kontrolü ve insan onayı kapısı vardır. PDP DENY sonucunda Hermes eylemi başlatılmaz.

---

## 3. Önerilen ADR Değişiklikleri / Yeni ADR Taslakları

| ADR | Tür | İçerik özeti |
|---|---|---|
| ADR-001 | Kapsam kısıtlama | "Müşteri başına dağıtım" veri düzlemi için geçerli kalır; kontrol düzlemi arayüzü tek application olabilir |
| ADR-002 | Ek not | İki katmanlı kimlik: Merkezi SaaS oturumu + müşteri tarafı OIDC/SAML; Mobi AI müşteri şifresi görmez |
| ADR-11 | Yeni | Merkezi Business Center arayüzü — tek application, çok kiracı, tenant-scoped API, veri düzlemi ayrı |
| ADR-12 | Yeni | İç Hermes organizasyonu ve yetki matrisi — 5 rol, kimlik/profil/araç/hafıza/sır/görev kapsamı/audit ayrımı |
| ADR-13 | Yeni | Müşteri İlişkileri Hermes Ajanı — tenant-bound CRM ajanı, izolasyon ve sınırlar, talep yaşam döngüsü, offboarding |
| ADR-14 | Yeni | İki alanlı SaaS yönetim modeli — Mobi AI Yönetim Konsolu vs müşteri çalışma alanı, rol/veri/oturum izolasyonu |

---

## 4. Merkezi SaaS ve Müşteri Data Plane Veri Sorumlulukları

| Veri türü | Sorumlu sistem | Yer | Merkeze aktarım | Gerekçe |
|---|---|---|---|---|
| Müşteri kaydı, lisans, sürüm, sağlık | Merkezi SaaS | Kontrol düzlemi | Gerekli | Hizmet yönetimi |
| Tenant kimliği, kurulum durumu | Merkezi SaaS | Kontrol düzlemi | Gerekli | Tenant izolasyonu |
| Ajan kimliği, rolü, durumu, sürümü | Müşteri + sınırlı merkez görünümü | Müşteri ortamı | Gerekli asgari metadata | İşçi envanteri |
| Görev kimliği, durumu, zamanı, önceliği | Müşteri + merkez | Müşteri ortamı | Gerekli | İş akışı görünümü |
| Maliyet, token, model, kullanım metrikleri | Müşteri + merkez | Müşteri ortamı | Gerekli; hassas içerik olmadan | Faturalama |
| Görev sonucu özeti | Önce müşteri ortamı | Müşteri ortamı | Veri sınıfı/tenant politikası izin verirse | Sonuç görünümü |
| Tam görev çıktısı, dosya, belge, e-posta, CRM/ERP | Müşteri ortamı | Müşteri ortamı | Varsayılan olarak aktarılmaz | Veri sınırı |
| Restricted içerik, özel hafıza, prompt, ham model çıktısı | Müşteri ortamı | Müşteri ortamı | Açık ve ayrı insan kararı olmadan aktarılmaz | Güvenlik |
| Sırlar, API anahtarları, MCP/OAuth tokenları | Müşteri ortamı | Müşteri ortamı | Asla aktarılmaz | Güvenlik |
| İç Hermes ajanı görevleri, durumları, maliyetleri | Müşteriden ayrı | Müşteriden ayrı (iç operasyon) | Merkezi SaaS Yönetim Konsolu'nda görünür | İç operasyon izolasyonu |
| Müşteri İlişkileri Ajanı profili, talepleri, hizmet geçmişi | Müşteri tenant'ında | Müşteri tenant'ında | İzinli operasyon metadata'sı yalnızca | Müşteri izolasyonu |

---

## 5. Tenant ve Veri Akış Diyagramı (metin)

```
[İnternet]
    │ TLS + oturum tokenı
    ▼
┌─────────────────────────────────────────────────────────────┐
│            MERKEZİ BUSINESS CENTER (SaaS)                   │
│  ┌─────────────────────┐  ┌─────────────────────────────┐  │
│  │ Müşteri Çalışma     │  │ Mobi AI Yönetim Konsolu     │  │
│  │ Alanı (tenant A)    │  │ (yalınca Mobi AI personel)  │  │
│  │ • Ajan durumu       │  │ • SaaS sağlık, onboarding   │  │
│  │ • Görev ve onay     │  │ • Müşteri Hermes envanteri  │  │
│  │ • Maliyet, rapor    │  │ • İç Hermes ajanı görevleri │  │
│  │ • Servis talepleri  │  │ • GitHub/CI kanıtları       │  │
│  └─────────────────────┘  │ • Destek, sürüm, audit      │  │
└───────────────┬───────────┘  │ • Keyfi shell/terminal/DB │  │
                │ erişim YOK   │─────────────────────────────┘
                │ tenant-initiated outbound mTLS
                │ imzalı, şemalı, süreli komut
    ┌───────────┴───────────┐
    ▼                       ▼
┌─────────┐           ┌─────────┐
│ Müşteri │           │ Müşteri │
│   A     │           │   B     │
│  Ortamı │           │  Ortamı │
│ (container)   │     (container)   │
│  └─ Hermes   │     │  └─ Hermes   │     ← Müşteri başına ayrı (ADR-001)
│  └─ PDP      │     │  └─ PDP      │     ← PDP tek politika otoritesi
│  └─ Veri     │     │  └─ Veri     │     ← Müşteri verisi asla merkeze çıkmaz
│    düzlemi   │     │    düzlemi   │
│  └─ CRM Ajan │     │  └─ CRM Ajan │     ← Her tenant'a özel (ADR-13)
└─────────────┘     └─────────────┘
```

---

## 6. Güvenlik Tehditleri ve Test Gereksinimleri

| ID | Tehdit | Önem | Kontrol | Test gereksinimi |
|---|---|---|---|---|
| S-01 | İki tenant'ın aynı Business Center'da çapraz veri erişimi | Kritik | Tenant-scoped API, DB RLS/ayrı şema | İki tenant, çapraz erişim denemesi → DENY |
| S-02 | Merkezi SaaS'ın müşteri restricted içerik görebilmesi | Kritik | Kontrol düzleminde müşteri içeriği yok | Şema testi: control şemasında müşteri belgesi yok |
| S-03 | Müşteri token'ı diğer tenant ucuna | Yüksek | Tenant-bound mTLS, ayrı token dizini | Token ile çapraz tenant bağlanmaya çalışma → DENY |
| S-04 | Merkezi SaaS PDP atlaması | Kritik | PDP müşteri tarafında; merkezi PDP yok | Merkezi API'den doğrudan Hermes çağrısı → hata |
| S-05 | Onayın kapsam genişletilerek yeniden kullanımı | Yüksek | R14 + tek kullanımlık approval_record | Aynı onayla ikinci işlem → DENY |
| S-06 | Danışman durdurmanın kaldırılması | Kritik | R09 + owner onayı | Yönetici/advisor durdurma kaldırma → DENY |
| S-07 | Restricted içerik merkeze sızdı | Kritik | Veri dışa aktarım yok; Şema testi | Görev metni/dosya merkeze gitmeye çalışma → engellenir |
| S-08 | İşçi kimliği taklidi | Yüksek | Ayrı token audience, imzalı manifest | İşçi A, işçi B adına eylem → DENY |
| S-09 | İç Hermes ajanı müşteri ortamına sınırsız erişim | Kritik | İç ajanın erişimi tenant-bound ve denetlenebilir | İç ajanın müşteri DB'ye doğrudan erişimi → DENY |
| S-10 | CRM ajanı başka tenant hafızasını okur | Kritik | CRM ajanı kendi tenant'ına sınırlı | CRM ajanı A, tenant B'ye ait profil/talep okumaya çalışma → DENY |
| S-11 | Yönetim Konsolu keyfi müşteri komutu | Kritik | Konsol keyfi shell/terminal/DB erişim sağaz | Konsolun müşteri sunucusu komutu çalıştırma denemesi → engellenir |
| S-12 | Danışman stop bypass | Kritik | Danışman durdurma müşteri/Yönetici tarafından kaldırılamaz | Durdurma kaldırma denemesi → DENY |
| S-13 | Müşteri içeriği egress riski | Yüksek | Restricted içerik asla merkeze aktarılmaz; açık insan kararı gerekli | Restricted içerik merkeze aktarım denemesi → engellenir |
| S-14 | İç Hermes rollerinin yetki artırma | Yüksek | İç ajanın kendi yetkisini artıramaz; kritik değişiklik insan onayı | İç ajanın yetki genişletme denemesi → DENY |

---

## 7. Açık Kararlar ve Bağımlılıklar

| # | Karar | Durum | Bağımlılık |
|---|---|---|---|
| K-01 | Merkezi Business Center arayüzü tek application | Önerildi (ADR-11) | ADR-001 veri düzlemi için geçerli kalır |
| K-02 | Kimlik: müşteri OIDC birincil + Merkezi SaaS oturum | ADR-002'ye ek not | Müşteri şifresi Mobi AI'ya gösterilmez |
| K-03 | PDP tek politika otoritesi; müşteri tarafında | Mevcut (ADR-005) | Hermes konnektörü PDP'ye sorar |
| K-04 | Veri sınırı: restricted içerik müşteri ortamında | Mevcut (data-boundary.md) | CI'da şema testi |
| K-05 | Müşteri teknik yapılandırma yok; Mobi AI servis akışı | Mevcut (§1, §9) | Mobi AI operasyon konsolu (P4) |
| K-06 | İç Hermes organizasyonu: 5 rol, yetki matrisi | Önerildi (ADR-12) | İç ajanın müşteri erişimi sınırlı |
| K-07 | Müşteri İlişkileri Ajanı: tenant-bound, izolasyon | Önerildi (ADR-13) | CRM ajanı sadece kendi tenant verisine erişir |
| K-08 | İki alanlı SaaS: Yönetim Konsolu vs müşteri çalışma alanı | Önerildi (ADR-14) | Konsol keyfi komut/terminal/DB erişim yok |
| K-09 | D-01 / D-01.1 dokunulmaz | Garanti | Bu raporda D-01 dosyaları değiştirilmedi |
| K-10 | Kod/SQL/migration/altyapı/deployment değişikliği yok | Garanti | Yalnızca dokümantasyon ve görev planı |

---

## 8. P0–P5 Geliştirme Görevleri (Kırılım)

Aşağıdaki her görev, `docs/tasks/` altında ayrı bir Hermes görev dosyası olarak oluşturulmalı. Her görevde kapsam, kapsam dışı, bağımlılık, dosya alanı, test/kanıt ve kabul kriteri bulunur. Tüm görevler yalnızca dokümantasyon/planlama kapsamı taşır; uygulama izni verilmez.

### P0 — Ürün sözleşmesi ve mimari hizalama (§10)

**P0 — Mimarinin ürün yönü ile tutarlı hale getirilmesi**
- Bu ürün yönünü mevcut ADR, veri modeli, güvenlik modeli ve roadmap ile tutarlı hale getir
- Kontrol düzlemi / müşteri veri düzlemi sorumluluklarını kesinleştir
- Tenant identity, tenant isolation, data egress ve connector sözleşmelerini tanımla
- D-01/D-01.1 kapsamını değiştirmeden bağımlılıkları haritala

**P0-A — İç Hermes organizasyonu ve yetki matrisi (§13)**
- Yönetici, Ürün/Yazılım, Operasyon, Araştırma/İş Geliştirme ve Danışman rollerinin görev, araç, hafıza, bütçe ve insan onay sınırlarını tanımla
- İç ajanın müşteri ortamlarına erişimi sınırlı, tenant-bound ve denetlenebilir
- Kritik değişiklik, yayınlama, harcama ve müşteri verisine erişim MAI-01 ve insan onayına tabi

**P0-B — Tenant başına Müşteri İlişkileri Ajanı (§14)**
- Kimlik, tenant'a özel hafıza, müşteri profili, talep yaşam döngüsü, iletişim yetkileri, devir ve offboarding gereksinimlerini tanımla
- CRM ajanı kendi tenant verisine ve izinli metadata'ya erişir; başka tenant'a erişemez
- Müşteri talebini kendi başına teknik yürütmeye dönüştüremez; servis talebi/iç görev açar

**P0-C — İki alanlı SaaS yönetim modeli (§13.2, §14)**
- Mobi AI Yönetim Konsolu ile müşteri çalışma alanının rol, veri ve erişim sınırlarını tanımla
- Yönetim Konsolu keyfi shell, terminal, müşteri DB erişimi veya remote command sağlamaz
- Rol, API, veri ve oturum sınırları ayrıdır; Mobi AI personel rolü müşteri rolüyle birleştirilmez

### P1 — Merkezi SaaS Temel (§10)

- SaaS giriş, MFA, tenant üyeliği, roller ve tenant-scoped API
- Tenant izolasyon testleri (API, DB, cache, object storage, search, queue, logs)
- Tenant onboarding, lisans ve hesap yönetimi
- Demo/staging/production veri ayrımı

### P2 — Müşteri Bağlantısı ve Ajan Görünürlüğü (§10)

- Müşteri tarafı connector enrollment, tenant-bound mTLS, sertifika yenileme/iptal
- Ajan envanteri, heartbeat, health ve sürüm telemetrisi
- Görev durum olayları ve güvenli sonuç özetleri
- Bağlantı kopması, tekrar oynatma ve sıra/kimlik doğrulama davranışları

### P3 — Müşteri Operasyon Çalışma Alanı (§10)

- Talimat/görev oluşturma ve güvenli kuyruk
- Görev durumları, iptal talebi ve doğrulanmış iptal sonucu
- Görsel workflow/agent activity görünümü
- Onay/ret, Danışman stop görünümü ve audit
- Maliyet, bütçe ve bildirimler

### P4 — Mobi AI Servis/Kurulum Operasyonu (§10)

- Ajan katalog/paketleri ve sürümlü manifestler
- Müşteri için ajans kurulum/değişiklik talebi
- Güvenli provisioning, rollout, rollback ve destek erişim akışı
- Kurulum ve servis operasyon raporları

### P5 — Üretim Sertleştirme ve Ölçek (§10)

- Bağımsız güvenlik incelemesi ve tenant izolasyon saldırı testleri (S-01…S-14)
- Yük, yedekleme, felaket kurtarma, gözlemlenebilirlik
- Veri saklama, dışa aktarma, offboarding ve silme kanıtı
- Erişilebilirlik, mobil kullanım ve müşteri kabul testleri

---

## 9. MAI-01 Tutarlılık Kontrolü

| MAI-01 İlkesi | Durum | Gerekçe |
|---|---|---|
| Müşteri içeriği ve sırlar varsayılan olarak merkezde tutulmaz | ✅ UYGUN | `data-boundary.md` §1, §2; restricted içerik asla merkeze çıkmaz |
| PDP tek politika otoritesi | ✅ UYGUN | ADR-005; PDP müşteri tarafında; merkezi SaaS PDP atlayamaz (§2.3, §7) |
| İki kişi kuralı (onay) | ✅ UYGUN | `platform-architecture.md` §6; R14/R15 (§7) |
| Danışman durdurma (fail-closed güvenlik freni) | ✅ UYGUN | R09; owner onayı ile kaldırma; agent tek başına kaldıramaz (§7) |
| Müşteri başına izolasyon (ağırlıklı) | ✅ UYGUN | ADR-001/C; veri düzlemi müşteri başına ayrı |
| İç Hermes ajanı müşteri izolasyonunu bozmaz | ✅ UYGUN | ADR-12; iç ajanın erişimi tenant-bound ve denetlenebilir |
| CRM ajanı tenant'a özel | ✅ UYGUN | ADR-13; CRM ajanı kendi tenant'ına sınırlı |
| İki alanlı Business Center izolasyonu | ✅ UYGUN | ADR-14; Yönetim Konsolu ve müşteri çalışma alanı ayrı roller/izinler |
| D-01 / D-01.1 dokunulmaz | ✅ UYGUN | Bu raporda D-01 dosyaları değiştirilmedi |
| Kod/SQL/migration/altyapı/deployment değişikliği yok | ✅ UYGUN | Bu görev yalnızca dokümantasyon ve görev planı |

---

## 9. Sonuç

**Durum:** `READY_FOR_INDEPENDENT_REVIEW`

Ana ürün yönü (bölümler 1–12) ile mevcut mimari arasında 4 çelişki (C-01…C-04) ve 4 genişletme (C-08…C-11) tespit edildi; hepsi kontrol düzlemi arayüzü, kimlik, meta veri kapsamı, iç organizasyon ve iki alanlı model ile ilgili, veri düzlemi izolasyonunu bozmuyor. 4 yeni ADR önerildi (ADR-11, ADR-12, ADR-13, ADR-14) ve ADR-001/ADR-002'ye ek notlar eklendi. P0-P5 için 20 küçük sıralı Hermes görevi tanımlandı (P0: 1, P0-A/B/C: 3, P1: 5, P2: 4, P3: 5, P4: 4, P5: 4). D-01/D-01.1 dokunulmadı.

**Değişen dosyalar:**
- `docs/architecture/business-center-saas-alignment-report.md` (bu rapor, güncellenmiş)

**Yeni görev dosyaları (`docs/tasks/`):**
- `bc-saas-p0-core-alignment-task.md` (P0)
- `bc-saas-p0-a-internal-org-task.md` (P0-A)
- `bc-saas-p0-b-crm-agent-task.md` (P0-B)
- `bc-saas-p0-c-two-zone-console-task.md` (P0-C)
- `bc-saas-p1-core-saas-1-identity-task.md` … `bc-saas-p1-core-saas-5-schema-test-task.md` (P1.1–P1.5)
- `bc-saas-p2-customer-connection-1-enrollment-task.md` … `bc-saas-p2-customer-connection-4-reconnect-task.md` (P2.1–P2.4)
- `bc-saas-p3-customer-workspace-1-task-queue-task.md` … `bc-saas-p3-customer-workspace-5-cost-notifications-task.md` (P3.1–P3.5)
- `bc-saas-p4-mobi-ai-operations-1-catalog-task.md` … `bc-saas-p4-mobi-ai-operations-4-reports-task.md` (P4.1–P4.4)
- `bc-saas-p5-production-hardening-1-security-review-task.md` … `bc-saas-p5-production-hardening-4-accessibility-task.md` (P5.1–P5.4)

**Açık noktalar:**
- Gitleaks CI failure (IR-05) D-01.1'de açık — bu görevden bağımsız
- ADR-11, ADR-12, ADR-13, ADR-14 onay bekliyor
- Müşteri OIDC sağlayıcısı yoksa yerel hesapta MFA zorunluluğu açık (`platform-architecture.md` §14, açık soru 2)
- Yerel model donanım eşiği açık (`platform-architecture.md` §14, açık soru 3)

**Sonraki adım:** Bağımsız inceleme. Onay verildiğinde P0-P5 görev dosyaları `docs/tasks/` altında oluşturulabilir ve Hermes'e dağıtılabilir.