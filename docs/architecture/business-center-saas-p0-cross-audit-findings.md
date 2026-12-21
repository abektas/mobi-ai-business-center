# BC-SaaS P0 — A / D / E / F Çapraz Tutarlılık Denetimi

**Durum:** DRAFT — NOT APPROVED FOR IMPLEMENTATION
**Tarih:** 2026-12-20
**Görev:** BC-SaaS-P0 Birleşik Tutarlılık Düzeltmesi — Madde 4
**Denetlenen belgeler:**
1. `mobi-ai-internal-hermes-permission-and-operating-matrix.md` (P0-A + P0-E)
2. `customer-data-retention-and-communication-permissions.md` (P0-F)
3. `business-center-identity-options-and-adr-resolution.md` (P0-G rev.2)
4. `mai01-workers-signed-command-and-approval-protocol.md` (P0-D)

Bu denetim Hermes tarafından yapılmış bir öz-denetimdir; bağımsız inceleme değildir.

---

## 1. Denetim konuları ve sonuç özeti

| # | Konu | Sonuç |
|---|---|---|
| 1 | Rol × görev × araç × veri × tenant × bütçe × onay × audit matrisi | PARTIAL — matris var; veri sınıfları eşleması eksik (F-1) |
| 2 | Danışman stop kaldırılamaz; yalnızca yetkili insan reversal'ı | PASS (üç belgede tutarlı; madde düzeltildi F-M2) |
| 3 | Veri sınıfları, yerleşim, saklama, silme/hold | PARTIAL — audit veri sınıfı tanımsız (F-2); süreler `PENDING_HUMAN_LEGAL_APPROVAL` (doğru) |
| 4 | CRM iletişim grant/revoke ve iptal sonrası kuyruk davranışı | GAP — davranış "belirtilir" diye iddia ediliyor ama belirtilmemiş (F-5) |
| 5 | İmzalı talimat, tenant/action/payload bağlama, TTL, nonce, replay/idempotency | PASS (bağlama alanları + replay store + idempotency tanımlı; algoritma seçimi açık karar) |
| 6 | REQUIRE_APPROVAL tek kullanımlık + yürütme öncesi PDP yeniden değerlendirme | PASS (`consumed_at`, politika sürümü, actor, yeniden değerlendirme tanımlı) |
| 7 | Offline/reconnect'te süresi dolmuş/iptal talimat asla otomatik yürümez | PASS (§4 ve §8 birlikte bu kuralı normatif söylüyor) |
| 8 | Telemetry allowlist, redaction, egress sınırları | PARTIAL — allowlist tutarlı; boyut sınırı ve sağlık metriği alan eşleması eksik (F-6) |

## 2. Bulgular

### F-1 — Veri sınıfı taksonomi eşleması yok (Önem: Orta)
- **Belgeler:** matrix §2 satır "Veri sınıfları / tenant kapsamı" rol-bazlı serbest metin kullanıyor ("İç Mobi AI operasyon verisi", "müşteri meta verisi (izinli)"); retention §2 kanonik dört sınıf tanımlıyor (`restricted` / `internal` / `telemetry` / `control`).
- **Risk:** Rol matrisindeki bir ifade ile retention sınıfı arasında hukuki/erişim kararı verirken iki farklı dil kullanılır; "izinli meta veri" hangi sınıfa düşer belirsiz.
- **Öneri:** Matrix matrisine her hücre için `restricted/internal/telemetry/control` eşleme sütunu eklenmesi. **Karar gereksinimi yok** (mekanik eşleme); ancak kimin "izinli meta veri"yi sınıf düzeyinde tanımlayacağı retention sahibinin işi.

### F-2 — Audit verisi veri sınıfı olarak tanımsız (Önem: Yüksek)
- **Belgeler:** matrix: Danışman Hermes "Tüm denetim ve güvenlik verisi (read-only)" erişir; retention §2 tablosunda `audit` sınıfı yok; imzalı protokol §7 audit kaydı alanlarını tanımlıyor ama audit log'larının hangi tarafta saklanacağını, tutma süresini ve tutma/hold kurallarını retention belgesi söylemiyor.
- **Risk:** Audit log yeri ve ömrü tanımsız; Danışman'ın okuduğu kayıt kimin altyapısında, ne kadar duruyor bilinmiyor. Denetim kanıtı iddiası zayıflar.
- **Öneri:** Retention belgesine `audit` sınıfı eklenmesi (yer: müşteri tarafı + merkez kontrol düzlemi ayrımı, sınıf, süre `PENDING_HUMAN_LEGAL_APPROVAL`, değiştirilemezlik `prev_hash`). **Karar gereksinimi:** süreler insan/onay bekliyor.

### F-3 — Break-glass yetki matrisinde yok (Önem: Orta)
- **Belgeler:** identity-options rev.2 Q-5 break-glass sorusunu tanımlıyor; matrix §2'de acil personel erişimi (break-glass) satırı/kuralı yok.
- **Risk:** En riskli erişim yolu rol matrisinin dışında kalıyor.
- **Öneri:** Matrix'e break-glass satırı: tetik koşulu, süre sınırı, iki-personel onayı, zorunlu audit, Danışman stop'u atlayamaması. Q-5 kararıyla kesinleşir.

### F-4 — Yinelenen bölüm numaralandırması (DÜZELTİLDİ)
- **Belge:** signed-command protokolünde iki `## 11` (Değişmez sınırlar + Kesinlikle yapılmayacaklar).
- **Düzeltme:** Bölümler 12/13/14 olarak yeniden numaralandırıldı. Mekanik kusur; semantik içerik değişmedi.

### F-5 — İletişim iptali kuyruk semantiği iddia ediliyor, tanımlı değil (Önem: Yüksek)
- **Belge:** retention §5 "İzin iptalinin mevcut kuyrukta, planlanmış ve devam eden iletişimde nasıl uygulanacağı belirtilir" diyor ama devamında belirtmiyor.
- **Risk:** Görev dosyası §4 bu semantiği açıkça istiyor; "belirtilir" ifadesi doğrulanmayan bir iddia (task: "Her iddia kaynak/kanıt ile ilişkilendirilmeli; doğrulanmayanlar NOT VERIFIED").
- **Öneri (karar bekliyor, uydurulmadı — üç tutarlı seçenek):**
  - **A (öneri):** grant iptalinde bekleyen/planlanmış mesajlar iptal edilir (dispatch-before-send iptal kontrolü); gönderilmekte olan tek mesaj tamamlanır; hiçbir iptal sonrası yeni mesaj çıkmaz.
  - **B:** devam eden oturum-temelli iletişim (ör.DM akışı) son mesajdan sonra durur.
  - **C:** hepsi anında kesilir (yarım mesaj riski kabul).
  Hangisinin uygulanacağı P3 onay/iletişim görevinde ve hukuki incelemede kararlaştırılır. Şimdilik `NOT VERIFIED — HUMAN DECISION REQUIRED` olarak işaretlendi.

### F-6 — Egress sağlık metriği eşleması ve boyut sınırları eksik (Önem: Düşük)
- **Belgeler:** retention `telemetry` örneği "sağlık metrikleri" içeriyor; signed-command §9 allowlist'inde karşılık gelen alan yok (`permission_metrics` var, `health` yok). Boyut/format sınırları `PROPOSED` (kabul edilebilir, açık karar).
- **Öneri:** Ya `health_summary` allowlist'e aday olarak eklenir ya da "sağlık metrikleri merkezde `control` düzlemi verisidir, telemetry egress'u değildir" diye netleştirilir. Küçük düzeltme; inceleme paketinde soru olarak taşınıyor (IR-Q3).

### F-M2 — Danışman stop ifadesi tutarsızlığı (DÜZELTİLDİ)
- signed-command §6'da stop kaldırma tek cümlede iki farklı özneyle yazılmıştı; matrix/ifade birleştirildi: ajanlar, müşteri ve Danışman'ın kendisi kaldıramaz; yalnızca önceden yetkilendirilmiş insan, tanımlı reversal süreciyle.

## 3. Çelişkisi doğrulanan, düzeltilmesi gerekmeyen tutarlılıklar

- Saklama süreleri her yerde `PENDING_HUMAN_LEGAL_APPROVAL`; hiçbir belgede uydurma sabit süre yok.
- İmzalı talimatın bağlama alanları (`tenant_id`, `agent_id`, `task_id`, `action_id`, `payload_hash`) ile retention sınıfları çelişmiyor; kısıtlı veri protokolde yer almıyor.
- REQUIRE_APPROVAL tek kullanımlılık (`consumed_at`) ile offline kuralı ("süresi dolmuş/iptal talimat reconnect'te otomatik çalışmaz") birbiriyle uyumlu.
- Personel/müşteri ayrımı: matrix (iç roller) ↔ identity-options (staff area + ayrı scope) ↔ retention (`control` sınıfı merkezi) üçgeninde çelişki yok.
- ADR statüleri: hiçbir belgede ADR `ACCEPTED` yapılmadı; identity-options `PROPOSED — HUMAN DECISION REQUIRED`.

## 4. Düzeltme kayıtları (bu görevde yapılanlar)

| # | Dosya | Değişiklik | Tür |
|---|---|---|---|
| 1 | signed-command protokolü | Yinelenen `## 11` → 12/13/14 yeniden numaralandırma | Mekanik |
| 2 | signed-command protokolü | Danışman stop satırı netleştirildi (F-M2) | Semantik netleştirme (içerik aynı) |
| 3 | retention §5 | F-5 ek notu aşağıda işlendi | Görev gereği |

Retention §5'e F-5 doğruluk düzeltmesi işleniyor (iddia → `NOT VERIFIED` etiketi), çünkü belge kendi kendine "belirtilir" diye yanlış iddia içeriyordu.

---

## 5. Section A…G sonrası güncel durum (rev. 5)

| Bulgu | Önceki durum | Son durum | Açıklama |
|---|---|---|---|
| F-1 | PARTIAL — veri sınıfı eşlemesi yok | PARTIAL (azaltılmış) | Matrix'te `restricted/internal/telemetry/control` eşleme sütunu eklenmedi; rol matrisindeki "İç Mobi AI operasyon verisi" gibi serbest metinler hâlâ var. Karar gereksinimi yok (mekanik eşleme). |
| F-2 | Yüksek — audit veri sınıfı yok | DÜZELTİLDİ (öneri olarak) | Retention belgesine `audit` sınıfı eklendi (yer: müşteri tarafı + merkez, süre `PENDING_HUMAN_LEGAL_APPROVAL`, değiştirilemezlik `prev_hash`). Süre henüz insan kararı. |
| F-3 | Orta — break-glass matriste yok | DÜZELTİLDİ (öneri olarak) | Matrix'e break-glass satırı eklendi (iki kişili onay, süre, gerekçe, audit, Danışman stop'u atlayamaz). Q-5 kararıyla kesinleşir. |
| F-4 | DÜZELTİLDİ | DÜZELTİLDİ | Yinelenen bölüm numaralandırması düzeltildi (## 12/13/14). |
| F-5 | Yüksek — kuyruk semantiği tanımlanmamış | DÜZELTİLDİ (öneri olarak) | Grant/revoke durum makinesi eklendi; revoke kuyruktaki/zamanlanmış/gönderim öncesindeki/sırasındaki mesajlarda nasıl uygulanacağı belirtildi; atomik yetki kontrolü ve yarış durumu tanımlı. Hangi alternatifin seçileceği P3/hukuk kararı. |
| F-6 | Düşük — sağlık metriği eşlemesi eksik | DÜZELTİLDİ (öneri olarak) | Egress allowlist tür/maks. uzunluk/format/redaction/negatif test kriterleriyle genişletildi. `health_summary` allowlist'e eklenmedi; "sağlık metrikleri control düzlemi verisidir" kararı bekliyor (IR-Q3). |

**Tüm bulgular öneri niteliğinde; hiçbiri insan kararı gerektiren bir değeri kesinleştirmedi.** ADR'ler hâlâ taslak; P1–P5 blokeli; P0-H `BLOCKED`.

