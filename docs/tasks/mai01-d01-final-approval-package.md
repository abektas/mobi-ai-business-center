# MAI-01 D-01 — Nihai İnsan Onay Paketi

**Durum:** `READY_FOR_HUMAN_APPROVAL` — İnsan onayı bekleniyor
**Tarih:** 2026-12-19
**Revizyon dalı:** `feature/mai01-d01-final-approval-package` @ `5211e95` tabanından
**Kaynak görev:** `docs/tasks/mai01-d01-final-approval-package-task.md`
**Yürütücü:** Hermes Agent (mobi-isci)

---

## 1. Kapsam

Bu paket, D-01 (Güvenilir Sunucu Katmanı ve Kalıcı Veri Mimarisi) tasarımının nihai insan onayı için hazırlanmıştır. D-01'in tasarım onayı henüz verilmedi; bu paket yalnızca onay sürecini desteklemek amacıyla derlenmiştir. D-02 uygulamasına otomatik geçiş yok.

---

## 2. Mimari Karar Özeti (7 Onaylı Karar)

| # | Karar | İçerik | Belge Konumu |
|---|---|---|---|
| 1 | **Restricted veri / bulut model** | `restricted` sınıfındaki içerik müşteri ortamından çıkmaz. Bulut aktarım varsayılan olarak yasaktır; istisna yalnızca açık insan kararıyla. | Architecture §8; Breakdown D-01.2 |
| 2 | **Break-glass** | Yalnızca önceden yetkilendirilmiş insan; MFA, açık gerekçe, dar kapsam, kısa süre, tek kullanımlık, değiştirilemez audit. Yönetici/ajan tek başına veremez. | Architecture §5.4; Breakdown D-01.7 |
| 3 | **PDP sürüm stratejisi** | Tenant başına sürüm sabitlenir, imzalı manifest doğrulanır. Onaysız otomatik yükseltme yok. Fail-closed. | Architecture §5.2.x; Breakdown D-01.5 |
| 4 | **human_authorities / MFA** | Servis hesabı/ajan/Manager kendi kendine insan yetkisi üretemez. MFA zorunlu. | Architecture §5.4; Breakdown D-01.7 |
| 5 | **agent_keys** | Tenant-local public-key kayıtları. Rotasyon penceresi kanıtsız sabit değer yok. | Architecture §5.5 E1; Breakdown D-01.9 |
| 6 | **request_hash** | RFC 8785/JCS. NFC normalizasyonu yok, özel sayı dönüşümü yok. | Architecture §5.2; Breakdown D-01.5, D-01.12 |
| 7 | **Merkezî-tenant iletişimi** | Tenant-initiate outbound mTLS. Merkezî tenant DB'ye doğrudan bağlanamaz. | Architecture §4.2, §7, §8; Breakdown D-01.13 |

---

## 3. Kapatılmış Kritik Bulgular (R12)

| Bulgu | İçerik | Durum | Kanıt |
|---|---|---|---|
| **R12-1** | JCS somut örnek: `1e10` → `10000000000` | Kapatıldı | Architecture §5.2 JCS Somut Örnekler |
| **R12-2** | tenant_id kolonu zorunlu, tenant_identity CHECK constraint + FK | Kapatıldı | Architecture §4.1, §4.2; Breakdown D-01.2 |
| **R12-3** | Migration DOWN çalıştırılması YASAK (PROHIBITED) | Kapatıldı | Architecture §9 rollback tablosu; Breakdown D-01.2/D-01.4/D-01.6/D-01.12 |
| **R12-4** | pg_advisory_xact_lock ZORUNLU, kaldırılamaz | Kapatıldı | Architecture §10 E4; Breakdown D-01.8 |

---

## 4. Kalan D-02 / D-04 / Operasyonel Bağımlılıklar

Aşağıdaki konular D-01 tasarım onayından **haroç dışı** bırakılmıştır ve ilgili uygulamada netleştirilecektir:

| # | Konul | Etki Alanı | Aşama |
|---|---|---|---|
| 1 | KOBİ iki kişi kuralı vs 24 saat itiraz mekanizması | D-04 onay akışı | D-04 |
| 2 | Müşteri IdP yoksa yerel hesapta MFA zorunluluk modeli | D-02 kimlik | D-02 |
| 3 | `restricted` sınıfı buluta aktarım (yerel GPU yoksa) | Model politikası, maliyet | D-02 / ürün |
| 4 | Mobi AI destek erişimi (break-glass) ekran ve onay akışı | Operasyon | D-02 / operasyon |
| 5 | Kontrol düzlemi barındırma (kendi VPS vs Cloudflare) | Altyapı maliyeti | Operasyon |
| 6 | PDP sürüm stratejisi (tenant başına bağımsız upgrade) | Uyumluluk | D-02 / operasyon |
| 7 | Tenant DB yedekleme sıklığı ve RPO/RTO | Operasyon | Operasyon |
| 8 | `human_authorities` tablo şeması ve MFA zorunluluğu | D-01 stop release | D-01 (kısmen), D-04 |
| 9 | `agent_keys` rotasyon penceresi (24h) ve `revoked` semantik | D-01 event imza | D-01 (kısmen), operasyon |
| 10 | `request_hash` canonicalization algoritması | D-01 replay koruması | D-01 (kapsam içinde) |
| 11 | Tenant VPS/DB maliyet/uygunluk | Müşteri onboarding | Operasyon |
| 12 | Merkezî-tenant iletişim kanalı protokolü (outbound mTLS/WebSocket) | D-01 iletişim modeli | D-01 (kapsam içinde) |

---

## 5. Açık Riskler

| # | Risk | Etki | Önlem |
|---|---|---|---|
| 1 | D-02/D-04 onayları alınamazsa D-01 kısmi olarak uygulanamaz | Yüksek | İnsan onayı bekleniyor |
| 2 | Müşteri VPS/DB maliyeti onboarding'i engelleyebilir | Orta | Operasyon planında netleştirilecek |
| 3 | PDP sürüm stratejisi (karar 3) operasyonel karmaşıklığı | Düşük | Kontrollü ve denetlenebilir yükseltme |
| 4 | Break-glash yetkisi kötüye kullanım riski | Yüksek | MFA, açık gerekçe, PDP R09, immutable audit |

---

## 6. Kabul Ölçütleri (D-01)

| # | Ölçüt | Durum |
|---|---|---|
| 1 | 7 onaylı karar belgelerde tutarlı ve izlenebilir | ✅ PASS |
| 2 | D-02, D-04 ve operasyonel parametreler doğru aşamalara bırakılmış | ✅ PASS |
| 3 | R12'nin kapatılmış hükümleri korunmuş | ✅ PASS |
| 4 | Kod/SQL/migration/altyapı/deployment/live değişikliği yok | ✅ PASS |
| 5 | Tüm iddialar dosya/bölüm ve somut kanıtla desteklenmiş | ✅ PASS |

---

## 7. Sonuç

**Durum etiketi:** `READY_FOR_HUMAN_APPROVAL`

D-01 tasarımı R2…R12 revizyonlarıyla birlikte nihai insan onaya hazırdır. Kod/altyapı/deployment değişikliği yapılmamıştır. İnsan onayı alındığında, D-02 (Gerçek Kimlik/Oturum) uygulamasına geçiş için ayrı bir insan kararı gereklidir.

---

**Onay matrisi özeti:** 5/5 kabul ölçütü **PASS** — `READY_FOR_HUMAN_APPROVAL` durumu onaylanabilir.