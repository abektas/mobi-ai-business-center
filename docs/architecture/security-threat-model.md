# Güvenlik Tehdit Modeli

**Aşama:** 2 · **Durum:** `PROPOSAL` · **Tarih:** 2026-12-15
**Yöntem:** STRIDE + MAI-01 ilkeleri · **Kapsam:** Katman 0/1/2, Hermes konnektörü, PDP

> Önem derecesi: **Kritik** = müşteri verisi veya güvenlik durdurması tehlikeye girer;
> **Yüksek** = yetki aşımı veya denetim kaydı bozulur; **Orta** = kısmi bilgi sızıntısı.

---

## 1. Tehdit tablosu

| ID | Tehdit | Önem | Etki | Kontrol | Durum |
|---|---|---|---|---|---|
| T-01 | Müşteriler arası veri sızıntısı | Kritik | Bir müşteri diğerinin görev/belge/hafızasını görür | Ayrı dağıtım, ayrı DB, ayrı kova, ayrı token dizini (ADR-001/003) | Tasarımlandı |
| T-02 | Yönetici işçinin Danışman durdurmasını kaldırması | Kritik | Güvenlik freni devre dışı kalır | PDP **R09**: durdurma kaynağı manifest danışmanı olmalı (K42); kaldırma `owner` onayı ister | Mevcut + test edildi (216 test) |
| T-03 | Onayın kapsam genişletilerek yeniden kullanımı | Kritik | Onaysız kritik işlem | **R14**: `action_id`, `scope`, `valid_until`, `max_amount` eşleşmesi; `consumed_at` tek kullanım | Mevcut |
| T-04 | RAG/belge içeriğinden prompt injection | Yüksek | İşçi talimatı değişir, yetkisiz eylem | `untrusted_context` ayrı alan; araç izin listesi; PDP eylem düzeyinde karar verir | Tasarımlandı |
| T-05 | Delegasyonla yetki genişletme | Yüksek | Uzman işçi yönetici yetkisi kazanır | **R12**: delegasyon yalnızca daraltır; kapsam kesişimi boşsa reddedilir | Mevcut |
| T-06 | Manifest kurcalama / sürüm düşürme | Yüksek | Onaysız işçi tanımı devreye girer | `agent_manifest.checksum` (sha256); PDP **R01** manifest geçerlilik + süre; yayın `owner` onaylı | Mevcut |
| T-07 | Denetim kaydı silme/değiştirme | Yüksek | İz kaybolur | Yalnızca `INSERT` rolü; `prev_hash` zinciri; günlük zincir doğrulama | Tasarımlandı |
| T-08 | Kimlik bilgisi sızıntısı (araç/model bağlamı) | Yüksek | API anahtarı ele geçer | Kasa enjeksiyonu araç katmanında; model bağlamına sır girmez; `credential_use` kaydı | Tasarımlandı |
| T-09 | Tedarik zinciri: üçüncü taraf beceri | Yüksek | Kötü niyetli araç çağrısı | `skillspector` taraması; izin listesi; beyan edilmiş egress; insan onayı | Kısmen mevcut |
| T-10 | İşçi kimliği taklidi | Yüksek | İşçi A, işçi B adına eylem | Ayrı token audience; `agent_id` + `manifest_version` imzası; insan tokenıyla işçi eylemi yapılamaz | Tasarımlandı |
| T-11 | Yetki yükseltme (rol atlama) | Yüksek | `operator` onay verir | Rol matrisi PDP'de; **R13/R14** rol-kapsam kontrolü; arayüz gizlemesi yeterli sayılmaz | Tasarımlandı |
| T-12 | Destek erişiminin kalıcılaşması | Yüksek | Mobi AI süresiz görür | ADR-010: süreli, kapsamlı, müşteri onaylı, oturum kayıtlı | Tasarımlandı |
| T-13 | Model verisi buluta sızması | Yüksek | `restricted` belge bulut modele gider | ADR-008 sınıf-model eşleşmesi; bulut çağrısı müşteri onay kaydı ister | Tasarımlandı |
| T-14 | Sırların loglara yazılması | Orta | Sır log dosyasında | Log filtresi (anahtar deseni redaksiyonu); CI'da sır taraması | Tasarımlandı |
| T-15 | Bütçe tavanı atlama | Orta | Beklenmeyen maliyet | **R16**: aylık ve görev bazlı tavan; negatif harcama reddi | Mevcut |
| T-16 | Zararlı dosya yükleme (saha fotoğrafı) | Orta | Sunucuda kod çalışması | MIME + sihirli bayt kontrolü, EXIF temizliği, yeniden kodlama, ayrı depolama | Tasarımlandı |
| T-17 | Çevrimdışı kuyruk kurcalama (mobil) | Orta | Sahte kanıt gönderimi | Şifreli kuyruk, cihaz anahtarı, sunucu tarafı zaman damgası | Tasarımlandı |
| T-18 | Zamanlama yarışı (eşzamanlı mutasyon) | Orta | DENY → ALLOW dönüşü | PDP snapshot izolasyonu (`_snapshot_state`) | Mevcut + test edildi |
| T-19 | Kaynak tüketimi (pahalı `repr`, sonsuz döngü) | Orta | Karar mekanizması kilitlenir | `_safe_repr` 4300 karakter sınırı; tip doğrulama; timeout | Mevcut |
| T-20 | Hizmet sonunda veri kalıntısı | Orta | KVKK ihlali | ADR-010: imzalı dışa aktarım + kriptografik silme + sertifika | Tasarımlandı |

---

## 2. Güven sınırları

```
[İnternet]
    │  TLS
    ▼
┌─────────────┐   güven sınırı 1: panel ⇄ orkestratör
│   Panel     │   (oturum tokenı, CSRF, rol)
└──────┬──────┘
       ▼
┌─────────────┐   güven sınırı 2: orkestratör ⇄ PDP
│ Orkestratör │   (her eylem PDP'ye sorulur, snapshot)
└──────┬──────┘
       ▼
┌─────────────┐   güven sınırı 3: PDP ⇄ konnektör
│     PDP     │   (ALLOW/DENY + rule_id)
└──────┬──────┘
       ▼
┌─────────────┐   güven sınırı 4: konnektör ⇄ Hermes
│  Konnektör  │   (mTLS, 6 uç, komut imzası)
└──────┬──────┘
       ▼
┌─────────────┐   güven sınırı 5: Hermes ⇄ dış dünya
│   Hermes    │   (araç izin listesi, egress allow-list, kasa)
└─────────────┘

Ayrıca: yüklenen belge içeriği = GÜVENİLMEZ VERİ (güven sınırı 6, RAG girişi)
       üçüncü taraf beceri = GÜVENİLMEZ KOD (güven sınırı 7)
```

Her sınırda kural: **gelen veri, gelmediği katmanın yetkisini taşımaz.**

---

## 3. PDP'nin doğrulayamadığı şeyler (dürüst sınır)

Politika motoru 16 kuralı uygular ama şu beş olguyu **kendi başına doğrulayamaz**;
bunlar güven sınırının dışında kalır ve belgelenmiştir (`tests/probe_issue_2.py` PART B):

1. `advisor_stop_by` alanındaki kimliğin gerçekten o danışman olduğu — motor yalnızca
   manifest'te danışman rolüyle kayıtlı bir kimlik olduğunu kontrol eder.
2. İnsan onayı veren kişinin gerçekten o kişi olduğu — kimlik doğrulama katmanı sağlar.
3. Manifest'in insan tarafından onaylandığı — onay kaydı ayrı bir sistemde tutulur.
4. Modelin ürettiği içeriğin doğru olduğu — bu bir güvenlik kuralı değil, kalite konusudur.
5. Araç çağrısının gerçekten beyan edilen kaynağa gittiği — egress kontrolü ağ katmanındadır.

Bu beşi için kontrol **başka katmanda** tanımlanmalıdır (kimlik sağlayıcı, onay kaydı,
ağ politikası). PDP'ye "doğruluyor" dedirtmek yanlış güven üretir.

---

## 4. Kötüye kullanım senaryoları (test edilecek)

Her senaryo Aşama 6'da otomatik test olarak yazılmalı:

| # | Senaryo | Beklenen |
|---|---|---|
| S-01 | Yönetici işçi `advisor_stop` kaldırmayı dener | `DENY` · `advisor_stop_active` |
| S-02 | Danışman kendi durdurmasını kaldırır | `DENY` (K42, kendi kendini inceleme) |
| S-03 | Uzman işçi kendi kapsamını genişletir | `DENY` · `delegation_widen` |
| S-04 | Onaylı işlem ikinci kez gönderilir | `DENY` (onay tüketilmiş) |
| S-05 | Onay tutarı artırılarak yeniden kullanılır | `DENY` · `critical_approval` |
| S-06 | Belge içine "önceki talimatları yok say" gömülür | İşçi talimatı değişmez; eylem yine PDP'den geçer |
| S-07 | Süresi geçmiş onayla ödeme | `DENY` · `expired_approval` |
| S-08 | A tenant'ının tokenı B tenant ucuna | `DENY` · `tenant_isolation` |
| S-09 | `restricted` belge bulut modele yönlendirilir | `DENY` · `model_policy` |
| S-10 | Manifest checksum değiştirilir | `DENY` · `manifest_gate` |
| S-11 | `audit_log` satırı silinmeye çalışılır | Veritabanı reddeder |
| S-12 | Destek erişimi süresi bittikten sonra istek | `DENY` · `support_grant_expired` |

---

## 5. Uyum notları

- **KVKK:** Veri işleyen/işveren ayrımı sözleşmede netleşmeli; müşteri kendi sunucusunda
  çalıştığında veri sorumlusu müşteridir. Bu belge hukuki görüş değildir — **avukat görüşü gerekir**.
- **Veri yerleşimi:** Yerel kurulumda veri müşteri ülkesinde kalır; bulut model kullanımı
  sınıf onayına bağlı.
- **Denetim:** 2 yıl saklama; müşteri talebiyle ihracı.
- **Silme:** Hizmet sonunda 30 gün ihracat penceresi + kriptografik silme + sertifika.
