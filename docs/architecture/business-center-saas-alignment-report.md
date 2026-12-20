# Müşteri Hizalama Raporu — Merkezi SaaS Ürün Yönü ile Mevcut Mimari

**Aşama:** 2 · **Durum:** DRAFT — BAĞIMSIZ İNCELEME İÇİN HAZIR
**Tarih:** 2026-12-20
**Kaynak belgeler:** `business-center-saas-product-plan.md`, `platform-architecture.md`, `adr.md`, `data-model.md`, `security-threat-model.md`, `tenant-isolation.md`, `data-boundary.md`, `roadmap.md`
**D-01 sınırı:** D-01 / D-01.1 dosyaları, görevleri, kabul kriterleri ve mevcut uygulama sırası bu raporda değiştirilmedi.

---

## 1. Çelişki Matrisi

| # | Alan | Mevcut mimari | Yeni ürün yönü | Çelişki türü | Çözüm önerisi | MAI-01 etkisi |
|---|---|---|---|---|---|---|
| C-01 | Kontrol düzlemi arayüzü | Her müşteri kendi Layer 1 paneline sahiptir (`platform-architecture.md` §1); `tenant_id` kolonlu ortak uygulama reddedildi (ADR-001) | Tek bir merkezi Business Center SaaS; tüm müşteriler aynı uygulamaya kendi hesaplarıyla giriş yapar (`business-center-saas-product-plan.md` §1) | **Çok kiracılılık vs ayrı dağıtım** | Kontrol düzleminin "Business Center" arayüzü merkezi olarak koşar; veri düzlemi (Hermes + Veri düzlemi) müşteri başına ayrı kalır. `platform-architecture.md` §1 diyagramı güncellenir: Katman 0 tek Business Center; Katman 1 müşteri başına ayrı container. ADR-001 (ayrı dağıtım) veri düzlemi için geçerli kalır; kontrol düzlemi arayüzü tek application olur. | Yok — MAI-01 izolasyon sözü veri düzlemi için korunur |
| C-02 | Kimlik doğrulama | Müşteri OIDC birincil, yerel hesap yedek; kimlik müşteri ortamında koşar (ADR-002) | Merkezi SaaS kimliği ve ortak Business Center (`business-center-saas-product-plan.md` §1) | **Kimlik katmanı** | ADR-002'nin "Müşteri OIDC birincil" kısmı, müşteri tarafında çalışan OIDC sağlayıcısı olarak yeniden yorumlanır; Merkezi SaaS'ın kendi oturum yönetimi, müşteri tenant kimliği ile ilişkilendirilir. Müşteri şifresi Mobi AI'ya asla gösterilmez. | Yok — müşteri kullanıcısı Mobi AI'ya bağlanmaz |
| C-03 | Merkezi SaaS'a veri aktarımı | Kontrol düzlemi müşteri içeriği tutmaz; sadece meta veri, lisans, sağlık, sürüm (`data-boundary.md` §1, §5) | Merkezi SaaS görev/ajan/onay/maliyet metadata'sını gösterir (`business-center-saas-product-plan.md` §3, §6) | **Meta veri kapsamı** | Uyumludur, ancak `data-boundary.md` §3 tablosu genişletilmeli: görev kimliği/durumu, onay durumu, maliyet özeti merkeze aktarılabilir (asgari telemetri). Görev metni, dosya, restricted içerik aktarılamaz. | Yok — veri sınırı korunur |
| C-04 | Müşteri tarafı arayüzü | Müşteri yönetim paneli + API, tenant-scoped (`platform-architecture.md` §1) | Görsel çalışma alanı operasyonel görünüm; shell/terminal/uzaktan komut aracı değil (`business-center-saas-product-plan.md` §6) | **Arayüz amacı** | Uyumludur. Müşteri paneli (Layer 1) Business Center tarafından sağlanabilir; müşteri tarafı Hermes + konnektör izole kalır. Görsel çalışma alanı Hermes'in ham terminali değildir (Aşama 3'te zaten bu kararla örtüşür). | Yok |
| C-05 | Müşteri teknik yapılandırma | Müşteri kendi Hermes profilini/model yapılandırmasını/MCP'yi düzenleyemez (`business-center-saas-product-plan.md` §1) — mevcut mimari zaten bunu kısıtlar (`platform-architecture.md` §8.1) | Müşteri teknik ayarlarını değiştiremez; Mobi AI servis/kurulum akışı (`business-center-saas-product-plan.md` §1, §9) | **Çelişki yok** | Mevcut mimariyle aynı. Müşteri mutation yetkisi yok; Mobi AI servis talebiyle değişim. | Yok |
| C-06 | PDP politikası | Tek PDP, her eylemde zorunlu (ADR-005) | PDP tek politika otoritesi kalmalı (`business-center-saas-product-plan.md` §12) | **Çelişki yok** | Aynı. PDP müşteri tarafında koşar; merkezi SaaS PDP atlayamaz. | Yok |
| C-07 | Danışman durdurma | Müşteri/Yönetici bunu kaldıramaz (`platform-architecture.md` §4.2, §7) | Danışman durdurması müşteri veya Yönetici tarafından kaldırılamaz (`business-center-saas-product-plan.md` §7) | **Çelişki yok** | Aynı. | Yok |

---

## 2. Karar Analizi (mevcut ADR'ler sessizce değiştirilmez)

### Karar D-1 — Merkezi Business Center arayüzü

**Mevcut:** `platform-architecture.md` §1 diyagramında her müşterinin kendi "Yönetim Paneli" (web + API) vardır. ADR-001 müşteri başına ayrı dağıtımını zorunlu kılar.

**Yeni ürün yönü:** Tek merkezi Business Center SaaS; tüm müşteriler aynı uygulamaya giriş yapar.

**Karar:** Kontrol düzleminin arayüz katmanı tek bir Business Center uygulaması olarak koşar. Bu, ADR-001'i çözer çünkü ADR-001 **veri düzlemi** (Hermes, DB, kova, token dizini) için müşteri başına ayrı dağıtımı zorunlu kılar — kontrol düzleminin web arayüzünün tek application olması veri düzlemi izolasyonunu bozmaz. `platform-architecture.md` §1 diyagramı güncellenir: Katman 0 tek "Merkezi Business Center (SaaS)"; Katman 1 müşteri başına ayrı "Hermes + Veri düzlemi" container yığını.

**ADR değişikliği:** ADR-001'in kapsamı "veri düzlemi" olarak kısıtlanır; yeni ADR taslak **ADR-11** (merkezi Business Center arayüzü) önerilir.

### Karar D-2 — Kimlik doğrulama

**Mevcut:** ADR-002 — müşteri OIDC birincil, yerel hesap yedek; Mobi AI şifre görmez.

**Yeni ürün yönü:** Merkezi SaaS kimliği; müşteriler aynı uygulamaya kendi hesaplarıyla giriş yapar.

**Karar:** ADR-002'deki "Müşteri OIDC birincil" kısmı, müşteri tarafında koşan OIDC/SAML sağlayıcısı olarak kalır. Merkezi SaaS'ın oturum yönetimi, müşteri tenant kimliğiyle ilişkilendirilir; Mobi AI müşteri şifresi görmez. İki katmanlı kimlik: (1) Merkezi SaaS oturumu (tenant kimliği + rol), (2) Müşteri tarafı OIDC (insan kullanıcı kimliği).

**ADR değişikliği:** ADR-002'ye ek not eklenir; mevcut karar sessizce değiştirilmez.

### Karar D-3 — Veri sorumluluğu

**Mevcut:** `control` şeması müşteri kaydı, lisans, sürüm, sağlık, destek erişimi, faturalama meta verisi (`data-model.md` §1). `tenant` şeması müşterinin kendi ortamında tam veri (`data-model.md` §2).

**Yeni ürün yönü:** Merkezi SaaS görev/ajan/onay/maliyet metadata'sını gösterir (`business-center-saas-product-plan.md` §3, §6); restricted içerik müşteri ortamında kalır (`business-center-saas-product-plan.md` §3).

**Karar:** `data-boundary.md` §3 tablosu genişletilir: görev kimliği/durumu/zaman, onay durumu, maliyet özeti merkeze aktarılabilir (asgari telemetri). Görev metni, dosya, belge, e-posta, CRM/ERP içeriği, restricted içerik, özel hafıza, prompt, ham model çıktısı, sırlar asla aktarılmaz. Mevcut `data-model.md` kontrol/tenant ayrımı korunur.

---

## 3. Önerilen ADR Değişiklikleri / Yeni ADR Taslakları

### ADR-001 (kapsam kısıtlama)

**Mevcut:** "Müşteri başına dağıtım (container); her servis ayrı kullanıcı, ayrı veritabanı, ayrı token dizini."

**Yeni kapsam:** ADR-001 **veri düzlemi** için geçerli kalır. Kontrol düzleminin Business Center arayüzü tek application olarak koşabilir; bu, müşteri başına ayrı veri düzlemi kararıyla çelişmez.

**Gerekçe:** ADR-001'in amacı müşteri verisi izolasyonudur; kontrol düzlemi arayüzünün tek application olması bu izolasyonu bozmaz çünkü müşteri verisi asla kontrol düzleminde tutulmaz (`data-boundary.md` §5).

### Yeni ADR-11 — Merkezi Business Center Arayüzü

**Bağlam:** Yeni ürün yönü, tek bir merkezi Business Center SaaS gerektirir; mevcut platform mimarisi her müşteri için ayrı panel öngörüyor.

**Seçenekler:**

| # | Seçenek | İzolasyon | Maliyet | Operasyon |
|---|---|---|---|---|
| A | Müşteri başına ayrı panel application | Güçlü | Yüksek (müşteri başına kurulum) | Yüksek |
| B | Tek merkezi Business Center application, tenant-scoped | Güçlü (veri düzlemi ayrı) | Orta (tek kurulum) | Orta |
| C | Hiç panel yok; müşteri yalnızca API | Zayıf | En düşük | Düşük |

**Karar: B.** Tek merkezi Business Center application; tenant-scoped API; veri düzlemi müşteri başına ayrı kalır (ADR-001 korundu).

**Gerekçe:** A, operasyonel yükü artırır ve yeni ürün yönüne aykırıdır. C, müşteri deneyimini kısıtlar.

**Sonuçlar:** `platform-architecture.md` §1 diyagramı güncellenir; `business-center-saas-product-plan.md` §1 ile uyumlu hale getirilir.

---

## 4. Merkezi SaaS ve Müşteri Data Plane Veri Sorumlulukları

| Veri türü | Sorumlu | Yer | Merkeze aktarım | Gerekçe |
|---|---|---|---|---|
| Müşteri kaydı, lisans, sürüm, sağlık | Merkezi SaaS | Kontrol düzlemi | Gerekli (kontrol düzlemi) | Hizmet yönetimi |
| Tenant kimliği, kurulum durumu | Merkezi SaaS | Kontrol düzlemi | Gerekli | Tenant izolasyonu |
| Ajan kimliği, rolü, durumu, sürümü | Müşteri + sınırlı merkez görünümü | Müşteri ortamı | Gerekli asgari metadata | İşçi envanteri |
| Görev kimliği, durumu, zamanı, önceliği | Müşteri + merkez | Müşteri ortamı | Gerekli | İş akışı görünümü |
| Maliyet, token, model, kullanım metrikleri | Müşteri + merkez | Müşteri ortamı | Gerekli; hassas içerik olmadan | Faturalama |
| Görev sonucu özeti | Önce müşteri ortamı | Müşteri ortamı | Veri sınıfı/tenant politikası izin verirse | Sonuç görünümü |
| Tam görev çıktısı, dosya, belge, e-posta, CRM/ERP | Müşteri ortamı | Müşteri ortamı | Varsayılan olarak aktarılmaz | Veri sınırı |
| Restricted içerik, özel hafıza, prompt, ham model çıktısı | Müşteri ortamı | Müşteri ortamı | Açık ve ayrı insan kararı olmadan aktarılmaz | Güvenlik |
| Sırlar, API anahtarları, MCP/OAuth tokenları | Müşteri ortamı | Müşteri ortamı | Asla aktarılmaz | Güvenlik |

---

## 5. Tenant ve Veri Akış Diyagramı (metin)

```
[İnternet]
    │ TLS + oturum tokenı
    ▼
┌─────────────────────────────────────┐
│   MERKEZİ BUSINESS CENTER (SaaS)    │   ← Tek application, çok kiracı
│   • Müşteri kaydı, lisans, rol      │   ← Kontrol düzlemi (control şema)
│   • Görev durum özeti, maliyet      │   ← Asgari telemetri (readonly)
│   • Onay kuyruğu, bildirimler       │   ← Meta veri only
│   ⛔ Müşteri içeriği YOK             │   ← restricted içerik yok
└───────────────┬─────────────────────┘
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

---

## 7. Açık Kararlar ve Bağımlılıklar

| # | Karar | Durum | Bağımlılık |
|---|---|---|---|
| K-01 | Merkezi Business Center arayüzü tek application | Önerildi (ADR-11) | ADR-001 veri düzlemi için geçerli kalır |
| K-02 | Kimlik: müşteri OIDC birincil + Merkezi SaaS oturum | ADR-002'ye ek not | Müşteri şifresi Mobi AI'ya gösterilmez |
| K-03 | PDP tek politika otoritesi; müşteri tarafında | Mevcut (ADR-005) | Hermes konnektörü PDP'ye sorar |
| K-04 | Veri sınırı: restricted içerik müşteri ortamında | Mevcut (data-boundary.md) | CI'da şema testi |
| K-05 | Müşteri teknik yapılandırma yok; Mobi AI servis akışı | Mevcut (business-center-saas-product-plan.md) | Mobi AI operasyon konsolu (P4) |
| K-06 | D-01 / D-01.1 dokunulmaz | Garanti | Bu raporda D-01 dosyaları değiştirilmedi |

---

## 8. P1-P5 Geliştirme Görevleri (Kırılım)

Aşağıdaki her görev, `docs/tasks/` altında ayrı bir Hermes görev dosyası olarak oluşturulmalı. Her görevde kapsam, kapsam dışı, bağımlılık, dosya alanı, test/kanıt ve kabul kriteri bulunur.

### P1 — Merkezi SaaS Temel (P1.1–P1.5)

**P1.1 — SaaS giriş, MFA, tenant üyeliği, roller**
- Kapsam: Merkezi Business Center'a kimlik doğrulama, MFA, tenant üyeliği, rol atama (owner/admin/approver/auditor/operator/viewer)
- Kapsam dışı: Müşteri tarafı Hermes yapılandırması, PDP, veri düzlemi
- Bağımlılık: ADR-002 (kimlik), ADR-11 (merkezi arayüz)
- Dosya alanı: `src/auth/`, `src/tenant/`, `src/rbac/`
- Test/kanıt: 6 rol × 6 eylem = 36 durum testi; MFA kayıt/dogrula
- Kabul kriteri: Kimlik doğrulama başarısızsa hiçbir yetki kuralı çalıştırılmaz

**P1.2 — Tenant izolasyon testleri (API, DB, cache, object storage, search, queue, logs)**
- Kapsam: İki tenant arasındaki çapraz erişimin tüm katmanlarda reddedilmesi
- Kapsam dışı: Müşteri tarafı konnektörü, Hermes entegrasyonu
- Bağımlılık: P1.1, ADR-001 (veri düzlemi izolasyonu)
- Dosya alanı: `src/tenant/`, `tests/security/`
- Test/kanıt: İki tenant, çapraz DB/sorgulama → 403/404; log sızıntı testi
- Kabul kriteri: Hiçbir tenant diğerinin görevi, belgesi, onayını görmez

**P1.3 — Tenant onboarding, lisans ve hesap yönetimi**
- Kapsam: Müşteri tenant kaydı, lisans planı, kredi kartı/faturalama meta verisi, hesap durumu (active/suspended/offboarding/closed)
- Kapsam dışı: Müşteri veritabanı şeması, Hermes kurulumu
- Bağımlılık: P1.1, `data-model.md` kontrol şeması (`customer`, `installation`, `license`, `support_grant`)
- Dosya alanı: `src/onboarding/`, `src/billing/`
- Test/kanıt: Tenant oluşturma, lisans süresi dolduğunda erişim kısıtlaması
- Kabul kriteri: Süresi dolan lisans → erişim reddedilir; offboarding → veri erişimi kapanır

**P1.4 — Demo/staging/production veri ayrımı**
- Kapsam: Üç ortam ayrımı; demo verisi production veritabanına yazamaz; arayüzde "DEMO MODU" şeridi
- Kapsam dışı: Gerçek müşteri verisi yükleme
- Bağımlılık: `data-model.md` §5, `roadmap.md` Aşama 4
- Dosya alanı: `src/env/`, `tests/`
- Test/kanıt: Demo anahtarı ile production DB'ye yazma → hata
- Kabul kriteri: Her sayının kaynağı (demo | live) işaretli; karışık gösterim yok

**P1.5 — Kontrol düzlemi şema testi (CI)**
- Kapsam: Kontrol düzleminde müşteri belgesi, görev metni, restricted içerik yok — CI'da otomatik test
- Kapsam dışı: Veri düzlemi şeması (zaten `data-model.md` §2'de tanımlı)
- Bağımlılık: `data-model.md` §1, `data-boundary.md` §5
- Dosya alanı: `tests/schema/`, `scripts/`
- Test/kanıt: Kontrol şemasına müşteri belge ekleme → test kırmızı
- Kabul kriteri: CI'da şema testi başarısız olursa pipeline durur

### P2 — Müşteri Bağlantısı ve Ajan Görünürlüğü (P2.1–P2.4)

**P2.1 — Müşteri tarafı connector enrollment, tenant-bound mTLS, sertifika yenileme/iptal**
- Kapsam: Müşteri ortamındaki konnektör kaydı, mTLS sertifikası, yenileme, iptal
- Kapsam dışı: Müşteri sunucu kurulumu, Docker yapılandırması
- Bağımlılık: ADR-004 (konnektör), `platform-architecture.md` §9
- Dosya alanı: `connector/`, `scripts/enroll/`
- Test/kanıt: mTLS bağlantı doğrulaması; iptal edilen sertifika → bağlantı reddedilir
- Kabul kriteri: Bağlantı müşteri tarafından başlatılır (outbound); merkeze gelen talimat imzalı ve süreli

**P2.2 — Ajan envanteri, heartbeat, health ve sürüm telemetrisi**
- Kapsam: Müşteri tarafındaki ajanların merkeze asgari metadata gönderimi (kimlik, rol, durum, sürüm)
- Kapsam dışı: Görev metni, dosya, restricted içerik
- Bağımlılık: `data-boundary.md` §3 (asgari telemetri), `data-model.md` §2 (`agent`)
- Dosya alanı: `connector/events/`, `src/telemetry/`
- Test/kanıt: Heartbeat gönderimi; restricted alan (görev metni) gönderilmez
- Kabul kriteri: Merkezde yalnızca asgari metadata görünür; restricted alan yok

**P2.3 — Görev durum olayları ve güvenli sonuç özetleri**
- Kapsam: Görev durum değişiklikleri, onay durumları, hata kodları, güvenli sonuç özetleri (veri sınıfına göre)
- Kapsam dışı: Tam görev çıktısı, dosya, belge (merkeze aktarılmaz)
- Bağımlılık: `data-model.md` §2 (`task`, `task_event`, `approval_request`), `data-boundary.md` §3
- Dosya alanı: `connector/events/`, `src/telemetry/`
- Test/kanıt: Görev başarılı → durum olayı merkeze; restricted içerik özeti → aktarılmaz
- Kabul kriteri: Her telemetri alanı için amaç, hassasiyet, saklama süresi tanımlı

**P2.4 — Bağlantı kopması, tekrar oynatma ve sıra/kimlik doğrulama davranışları**
- Kapsam: mTLS bağlantı kopması, görev kuyruğunda kalma, tekrar oynatma, kimlik doğrulama
- Kapsam dışı: Müşteri ağ altyapısı
- Bağımlılık: `business-center-saas-product-plan.md` §2.3, `platform-architecture.md` §9.2
- Dosya alanı: `connector/`, `tests/integration/`
- Test/kanıt: Bağlantı kopması → görevler yerelde kuyruğa alınır; bağlantı geri döndüğünde işleme devam eder
- Kabul kriteri: Kritik eylem belirsizlikte fail-closed; kuyruk korunur

### P3 — Müşteri Operasyon Çalışma Alanı (P3.1–P3.5)

**P3.1 — Talimat/görev oluşturma ve güvenli kuyruk**
- Kapsam: Müşteri görev oluşturma, talimat, öncelik, güvenli kuyruğa alınması
- Kapsam dışı: Müşteri teknik yapılandırma, Hermes kurulumu
- Bağımlılık: `data-model.md` §2 (`workflow`, `task`), `platform-architecture.md` §5
- Dosya alanı: `src/tasks/`, `src/queue/`
- Test/kanıt: Görev oluşturma → kuyrukta görünür; öncelik sıralaması
- Kabul kriteri: Görev PDP'den geçmeden kuyruğa alınamaz

**P3.2 — Görev durumları, iptal talebi ve doğrulanmış iptal sonucu**
- Kapsam: Görev durum geçişleri, iptal talebi, iptal sonucu kaydı
- Kapsam dışı: Dış sistemde geri alınamaz işlemi otomatik geri alma
- Bağımlılık: `data-model.md` §2 (`task_transition`, `task_event`), `platform-architecture.md` §5, §7
- Dosya alanı: `src/tasks/`, `src/approval/`
- Test/kanıt: İptal talebi → connector'a iletilir → durum doğrulanır → kayıt
- Kabul kriteri: İptal ve fiili durdurma ayrı kaydedilir

**P3.3 — Görsel workflow/agent activity görünümü**
- Kapsam: Ajanlar arası iş akışı, görev düğümleri, devirler, bekleme ve onay kapıları; salt okunur operasyon görünümü
- Kapsam dışı: Hermes ham terminali, uzaktan masaüstü
- Bağımlılık: `platform-architecture.md` §4 (Yönetici-Danışman-Uzman), `roadmap.md` Aşama 3
- Dosya alanı: `src/workflow/`, `src/components/`
- Test/kanıt: Workflow görünümü gerçek veri modeline karşılık gelir; işlevsiz buton yok
- Kabul kriteri: Görsel çalışma alanı Hermes'in ham terminali değil

**P3.4 — Onay/ret, Danışman stop görünümü ve audit**
- Kapsam: Onay/ret işlemleri, Danışman durdurma görünümü, denetim kaydı
- Kapsam dışı: PDP politikası yazma (zaten `mobi_platform` ile var)
- Bağımlılık: `platform-architecture.md` §4, §6, §10; `security-threat-model.md` T-02, T-06, T-07
- Dosya alanı: `src/approval/`, `src/audit/`
- Test/kanıt: Onay tek kullanımlık; Danışman durdurma owner onayı ile kaldırılır; audit_log yalnızca INSERT
- Kabul kriteri: Reddedilen her eylem `rule_id` ile denetim kaydında görünür

**P3.5 — Maliyet, bütçe ve bildirimler**
- Kapsam: Ajan/model/görev bazında token, API, yerel/bulut maliyeti; bütçe ve uyarı
- Kapsam dışı: Müşteri teknik model yönlendirme ayarı (Mobi AI yönetir)
- Bağımlılık: `data-model.md` §2 (`model_usage`), `platform-architecture.md` §13, `business-center-saas-product-plan.md` §8
- Dosya alanı: `src/cost/`, `src/notifications/`
- Test/kanıt: Maliyet rakamı kaynağı, para birimi, fiyat sürümü, tahmin/gerçek ayrımı gösterilir
- Kabul kriteri: Bütçe tavanı aşıldığında uyarı; R16 (bütçe) müşteri tarafında uygulanır

### P4 — Mobi AI Servis/Kurulum Operasyonu (P4.1–P4.4)

**P4.1 — Ajan katalog/paketleri ve sürümlü manifestler**
- Kapsam: Ajan paketleri, manifest sürümleri, imzalı yayın
- Kapsam dışı: Müşteri tarafında ajan kurulumu (Mobi AI yapar)
- Bağımlılık: `platform-architecture.md` §8 (beceri yaşam döngüsü), `data-model.md` §2 (`agent_manifest`)
- Dosya alanı: `src/catalog/`, `scripts/packaging/`
- Test/kanıt: Manifest checksum doğrulaması; sürüm düşürme → DENY
- Kabul kriteri: Yayınlanan manifest immutable; checksum PDP tarafından doğrulanır

**P4.2 — Müşteri için ajan kurulum/değişiklik talebi**
- Kapsam: Müşteri yeni ajan/entegrasyon/değişiklik talebi açabilir; ilerlemeyi izleyebilir
- Kapsam dışı: Müşteri teknik yapılandırması
- Bağımlılık: `business-center-saas-product-plan.md` §5, §9; `platform-architecture.md` §8
- Dosya alanı: `src/service-requests/`, `src/notifications/`
- Test/kanıt: Talep oluşturma → Mobi AI kuyruğu → durum güncellemesi
- Kabul kriteri: Talep durumu (açık/İşlemde/tamamlandı/reddedildi) görünür

**P4.3 — Güvenli provisioning, rollout, rollback ve destek erişim akışı**
- Kapsam: İmzalı paket yayınlama, aşamalı güncelleme, rollback, süreli destek erişimi (break-glass)
- Kapsam dışı: Müşteri sunucu erişimi, shell/terminal
- Bağımlılık: `platform-architecture.md` §4.2, §9, ADR-009, ADR-010; `roadmap.md` Aşama 5
- Dosya alanı: `src/provisioning/`, `src/support/`
- Test/kanıt: Destek erişimi süreli (varsayılan 4 saat); süre bitince kapanır; oturum kaydedilir
- Kabul kriteri: Destek erişimi müşteri onayıyla; süresi bittiğinde erişim yok

**P4.4 — Kurulum ve servis operasyon raporları**
- Kapsam: Müşteri kurulum envanteri, sürüm, bağlantı sağlığı; servis SLA ve lisans görünümü
- Kapsam dışı: Müşteri veritabanına doğrudan erişim
- Bağımlılık: `platform-architecture.md` §9, `data-model.md` §1 (`installation`, `health_sample`)
- Dosya alanı: `src/operations/`, `src/reports/`
- Test/kanıt: Kurulum envanteri listesi; sağlık durumu (ok/degraded/down)
- Kabul kriteri: Raporlar gerçek veri modelinden; uydurma sayı yok

### P5 — Üretim Sertleştirme ve Ölçek (P5.1–P5.4)

**P5.1 — Bağımsız güvenlik incelemesi ve tenant izolasyon saldırı testleri**
- Kapsam: S-01…S-08 saldırı testleri, iki tenant çapraz erişim denemesi
- Kapsam dışı: Kod değişikliği (yalnızca test)
- Bağımlılık: `security-threat-model.md` §4, `roadmap.md` Aşama 6
- Dosya alanı: `tests/security/`
- Test/kanıt: 8 senaryo hepsi DENY/beklenen davranışla kapanır
- Kabul kriteri: Engelli güvenlik bulgu yok; bulgular önem sırasına göre düzeltilmiş

**P5.2 — Yük, yedekleme, felaket kurtarma, gözlemlenebilirlik**
- Kapsam: Yük testi, günlük tam + saatlik artımlı yedekleme, RPO 1 saat / RTO 4 saat
- Kapsam dışı: Müşteri tarafı yedekleme (müşteri sorumluluğu)
- Bağımlılık: `platform-architecture.md` §12; `roadmap.md` Aşama 7
- Dosya alanı: `tests/load/`, `scripts/backup/`
- Test/kanıt: Yedekleme geri yükleme tatbakatı; gözlemlenebilirlik metrikleri
- Kabul kriteri: RPO 1 saat, RTO 4 saat; yedekleme başarıyla geri yüklenebilir

**P5.3 — Veri saklama, dışa aktarma, offboarding ve silme kanıtı**
- Kapsam: Veri saklama (denetim 2 yıl, görev 2 yıl), dışa aktarım, offboarding, kriptografik silme + sertifika
- Kapsam dışı: Hukuki danışmanlık (avukat görüşü gerekli)
- Bağımlılık: `platform-architecture.md` §12, `data-boundary.md` §4, `security-threat-model.md` T-20
- Dosya alanı: `scripts/export/`, `scripts/delete/`
- Test/kanıt: Müşteri verisi dışa aktarımı (JSONL + belge arşivi); silme sertifikası
- Kabul kriteri: Offboarding sonrası müşteri verisi erişilemez; silme sertifikası üretilir

**P5.4 — Erişilebilirlik, mobil kullanım ve müşteri kabul testleri**
- Kapsam: Tek `h1`, etiketli buton/girdi, kontrast ≥ 4.5:1; mobil (390px); müşteri kabul testi
- Kapsam dışı: Canlı üretim dağıtımı (kullanıcı onayı gerekli)
- Bağımlılık: `roadmap.md` Aşama 7; `platform-architecture.md` §11 (mobil)
- Dosya alanı: `tests/a11y/`, `tests/e2e/`
- Test/kanıt: Erişilebilirlik denetimi; mobil görünüm; müşteri kabul onayı
- Kabul kriteri: Erişilebilirlik denetimi geçer; müşteri kabul testi imzalanır

---

## 9. MAI-01 Tutarlılık Kontrolü

| MAI-01 İlkesi | Durum | Gerekçe |
|---|---|---|
| Müşteri içeriği ve sırlar varsayılan olarak merkezde tutulmaz | ✅ UYGUN | `data-boundary.md` §1, §2; restricted içerik asla merkeze çıkmaz |
| PDP tek politika otoritesi | ✅ UYGUN | ADR-005; PDP müşteri tarafında; merkezi SaaS PDP atlayamaz |
| İki kişi kuralı (onay) | ✅ UYGUN | `platform-architecture.md` §6; R14/R15 |
| Danışman durdurma (fail-closed güvenlik freni) | ✅ UYGUN | R09; owner onayı ile kaldırma; agent tek başına kaldıramaz |
| Müşteri başına izolasyon (ağırlıklı) | ✅ UYGUN | ADR-001/C; veri düzlemi müşteri başına ayrı |
| D-01 / D-01.1 dokunulmaz | ✅ UYGUN | Bu raporda D-01 dosyaları değiştirilmedi |
| Kod/SQL/migration/altyapı/deployment değişikliği yok | ✅ UYGUN | Bu görev yalnızca dokümantasyon ve görev planı |

---

## 9. Sonuç

**Durum:** `READY_FOR_INDEPENDENT_REVIEW`

Ana ürün yönü ile mevcut mimari arasında 4 çelişki (C-01…C-04) tespit edildi; hepsi kontrol düzlemi arayüzü, kimlik ve meta veri kapsamı ile ilgili, veri düzlemi izolasyonunu bozmuyor. 3 yeni ADR önerildi (ADR-001 kapsam kısıtlama, ADR-11 yeni). P1-P5 için 17 küçük sıralı Hermes görevi tanımlandı. D-01/D-01.1 dokunulmadı.

**Değişen dosyalar:**
- `docs/architecture/business-center-saas-alignment-report.md` (yeni — bu rapor)

**Yeni görev dosyaları (planlanan, `docs/tasks/`):**
- `bc-saas-p1-core-saas-1-identity-task.md` … `bc-saas-p1-core-saas-5-schema-test-task.md` (P1.1–P1.5)
- `bc-saas-p2-customer-connection-1-enrollment-task.md` … `bc-saas-p2-customer-connection-4-reconnect-task.md` (P2.1–P2.4)
- `bc-saas-p3-customer-workspace-1-task-queue-task.md` … `bc-saas-p3-customer-workspace-5-cost-notifications-task.md` (P3.1–P3.5)
- `bc-saas-p4-mobi-ai-operations-1-catalog-task.md` … `bc-saas-p4-mobi-ai-operations-4-reports-task.md` (P4.1–P4.4)
- `bc-saas-p5-production-hardening-1-security-review-task.md` … `bc-saas-p5-production-hardening-4-accessibility-task.md` (P5.1–P5.4)

**Açık noktalar:**
- Gitleaks CI failure (IR-05) D-01.1'de açık — bu görevden bağımsız
- ADR-11 ve ADR-001 kapsam kısıtlama onay bekliyor
- Müşteri OIDC sağlayıcısı yoksa yerel hesapta MFA zorunluluğu açık (`platform-architecture.md` §14, açık soru 2)
- Yerel model donanım eşiği açık (`platform-architecture.md` §14, açık soru 3)

**Sonraki adım:** Bağımsız inceleme. Onay verildiğinde P1-P5 görev dosyaları `docs/tasks/` altında oluşturulabilir ve Hermes'e dağıtılabilir.