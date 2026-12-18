# Teknik Karar Kayıtları (ADR)

**Aşama:** 2 · **Durum:** hepsi `PROPOSAL` — kullanıcı onayı bekliyor
**Tarih:** 2026-12-15

> Her kayıt: bağlam → değerlendirilen seçenekler → karar → gerekçe → sonuçlar → geri alma yolu.
> Kararlar birbirine bağımlıdır; ADR-001 onaylanmadan ADR-002 uygulanamaz.

---

## ADR-001 — Müşteri başına ayrı dağıtım

**Bağlam.** MAI-01 "bir işletme = bir tenant = bir Hermes ortamı" diyor. Hermes'in kendi
profil sistemi oturum ayrımı sağlıyor ama güvenlik sınırı sağlamıyor.

**Seçenekler.**

| # | Seçenek | İzolasyon | Maliyet | Operasyon | Ölçek |
|---|---|---|---|---|---|
| A | Ortak uygulama, `tenant_id` kolonu | Zayıf | En düşük | Tek kurulum | Yüksek |
| B | Ortak uygulama, Hermes profilleri | Zayıf | Düşük | Orta | Yüksek |
| C | Müşteri başına dağıtım (container) | Güçlü | Orta-yüksek | Otomasyon şart | Orta |
| D | Müşteri başına fiziksel sunucu | En güçlü | Yüksek | Yüksek | Düşük |

**Karar.** **C.** Müşteri başına `docker-compose` yığını; her servis ayrı kullanıcı, ayrı
veritabanı, ayrı token dizini. D yalnızca müşteri talep ederse.

**Gerekçe.** Doğrulanan üç bulgu A ve B'yi eler: `~/.hermes/kanban.db` tek dosya (tüm
profiller aynı tahtayı görür), `~/.hermes/mcp-tokens/` tek dizin (OAuth tokenları paylaşımlı),
tüm profiller aynı OS kullanıcısı altında (uid 1000). Yatay hareket yüzeyi kapanmadan
çok kiracılılık savunulamaz. Ayrıca müşteri verisini kendi sunucusunda tutma sözü ancak C ile tutulabilir.

**Sonuçlar.**
- (+) İzolasyon OS sınırında; tek sorgu hatası tüm müşterileri açmaz.
- (+) Müşteri verisi Mobi AI altyapısına hiç uğramaz — KVKK yükü azalır.
- (−) Kurulum müşteri başına iş; otomasyon (Aşama 5) zorunlu hâle gelir.
- (−) Sürüm dağıtımı ve güncelleme yönetimi gerekir → ADR-009.

**Geri alma.** Müşteri sayısı 5'i geçmeden bu karar tersine çevrilebilir; sonrasında veri
taşıma maliyeti hızla artar.

---

## ADR-002 — Kimlik: müşteri OIDC birincil, yerel hesap yedek

**Bağlam.** Panelde bugün kimlik doğrulama yok; herkes aynı demoyu görüyor.

**Seçenekler.**

| # | Seçenek | MFA | İptal | KOBİ uyumu | İzolasyon |
|---|---|---|---|---|---|
| A | Yalnızca yerel hesap | Elle | Elle | Yüksek | Orta |
| B | Müşteri OIDC/SAML | Sağlayıcıdan | Merkezi | Orta | Yüksek |
| C | Mobi AI merkezi IdP | Var | Merkezi | Yüksek | **Düşük** — müşteri kullanıcısı Mobi AI'ya bağlanır |
| D | Hermes pairing kodu | Yok | Elle | Düşük | Orta |

**Karar.** **B birincil, A yedek.** Kimlik doğrulama müşteri ortamında koşar; Mobi AI
kontrol düzlemi müşteri parolası görmez.

**Gerekçe.** C, MAI-01'in "Mobi AI merkezi müşteri verisine erişmez" ilkesini kimlik
katmanında delerdi. D, insan kullanıcı yönetimi için tasarlanmamış (rol yok, kullanıcı listesi yok).

**Sonuçlar.** (+) SSO, MFA, merkezi iptal. (−) IdP kurmayan müşteri için yedek akış şart,
MFA zorunluluğu ayrı karar (açık soru 2).

---

## ADR-003 — Veri: müşteri başına ayrı veritabanı + ayrı nesne kovası

**Seçenekler.**

| # | Seçenek | Sızıntı riski | Yedekleme | Maliyet |
|---|---|---|---|---|
| A | Tek DB, `tenant_id` | Yüksek | Tek | Düşük |
| B | DB-per-tenant, paylaşımlı nesne kovası | Düşük | Orta | Orta |
| C | DB-per-tenant + kova-per-tenant | En düşük | Kolay (müşteri bazlı) | Orta |

**Karar.** **C.**

**Gerekçe.** Yedekleme ve hizmet sonlandırma (ADR-010) müşteri bazında yapılabilmeli;
kova-per-tenant bunu tek komuta indirir. Nesne depolamada yol öneki ile ayrıştırma
(`tenant/…`) tek bir yanlış öneki tüm müşterilere açar; ayrı kova bunu imkânsız kılar.

**Sonuçlar.** (+) Temiz offboarding, bağımsız yedek. (−) Kova sayısı müşteriyle artar, otomasyon gerekir.

---

## ADR-004 — Hermes haberleşmesi: konnektör + CLI/webhook

**Bağlam.** Hermes v0.23.1'de tenant kapsamlı, kimlik doğrulamalı bir görev REST API'si **yok** (`hermes --help` çıktısında böyle bir komut bulunmuyor). Var olanlar: `hermes -z`, `hermes send`, `hermes webhook`, `hermes gateway` (WebSocket), `hermes kanban`, `hermes proxy`.

**Seçenekler.**

| # | Seçenek | Gerçeklik | Denetim | Risk |
|---|---|---|---|---|
| A | Doğrudan `state.db`/`kanban.db` okuma-yazma | Bugün çalışır | **Kırılır** | Yüksek — iç şema, PDP atlanır |
| B | Orkestratörden doğrudan `hermes -z` çağrısı | Bugün çalışır | Orta | Orta — politika kapısı atlanabilir |
| C | Konnektör servisi (dar REST) arkasında CLI/webhook | Bugün çalışır | Tam | Düşük |
| D | Hermes'e resmî REST API eklenmesini beklemek | Bugün yok | — | Takvim belirsiz |

**Karar.** **C.** Altı uçlu konnektör; içeride `hermes -z`, `hermes kanban`, `hermes webhook`.

**Gerekçe.** A, Hermes iç şemasına bağlanır ve politika kararını devre dışı bırakır — kabul
edilemez. B, her çağrı yerinde politika kontrolü tekrar yazılmasını gerektirir; bir yerde
unutulur. C, tek kapı yaratır: konnektör her istekte PDP'ye sorar. D, ürün takvimini
başka bir ürünün yol haritasına bağlar.

**Sonuçlar.**
- (+) Politika kapısı atlanamaz; Hermes yükseltmesi konnektör içinde kalır.
- (−) Konnektör bakımı gerekir; altı uç sözleşme olarak test edilmeli.
- Gelecekte Hermes REST API yayınlarsa yalnızca konnektörün içi değişir, dış sözleşme sabit.

---

## ADR-005 — Politika kararı tek noktada (PDP)

**Bağlam.** `mobi_platform` politika motoru hazır: 16 kural, 277 test (216 güvenlik),
5 bağımsız inceleme turu, fail-closed sözleşme.

**Seçenekler.**

| # | Seçenek | Tutarlılık | Bakım | Kanıt |
|---|---|---|---|---|
| A | Kuralları arayüzde/orkestratörde dağıtık uygula | Düşük | Yüksek | Zayıf |
| B | Yalnızca veritabanı kısıtlarıyla | Düşük | Orta | Zayıf — "niçin reddedildi" yok |
| C | Tek PDP, her eylemde zorunlu | Yüksek | Düşük | Güçlü — `rule_id` + gerekçe |
| D | Harici policy engine (OPA/Rego) | Yüksek | Orta | Güçlü |

**Karar.** **C**; D ileride değerlendirilebilir.

**Gerekçe.** C zaten yazıldı ve saldırı testlerinden geçti; OPA'ya geçiş aynı kuralları
yeniden yazmak demek, kanıtı sıfırlar. PDP deterministik: aynı girdi → aynı karar, ağ çağrısı yok.

**Sonuçlar.** (+) Tek doğruluk kaynağı; reddin gerekçesi `rule_id` ile gösterilebilir.
(−) PDP gecikmesi execution path'e girer (hedef: p99 < 5 ms, yerel, ağsız).

---

## ADR-006 — Kimlik bilgisi kasası: Vault birincil

**Seçenekler.**

| # | Seçenek | Sır arayüzde görünür mü | Döndürme | Operasyon |
|---|---|---|---|---|
| A | `.env` / yapılandırma dosyası | Riske açık | Elle | Kolay |
| B | Hermes `secrets` (Bitwarden/1Password) | Hayır | Sağlayıcı | Orta |
| C | HashiCorp Vault (tenant ortamı) | Hayır | Otomatik | Yüksek |
| D | Bulut sağlayıcı sır yöneticisi | Hayır | Otomatik | Orta (bulut bağımlılığı) |

**Karar.** **C birincil; B, Vault kurmak istemeyen küçük müşteride yedek.**

**Gerekçe.** Kasa enjeksiyonu araç katmanında yapılmalı — model bağlamına sır girmemeli.
Vault bunu dinamik sırlarla ve erişim kaydıyla verir. D, müşteriyi belirli buluta bağlar
(MAI-01 yerel önceliğiyle çelişir).

---

## ADR-007 — İş akışı motoru: üç düğüm, BPMN değil

**Seçenekler.**

| # | Seçenek | İfade gücü | Öğrenme | Geliştirme |
|---|---|---|---|---|
| A | BPMN 2.0 tam desteği | En yüksek | Düşük (KOBİ) | Çok yüksek |
| B | Üç düğüm: `task`, `gate`, `condition` | Orta | Yüksek | Düşük |
| C | Kod olarak akış (DSL) | Yüksek | Düşük (yönetici için) | Orta |

**Karar.** **B**; gerekirse C'ye kaçış kapısı (ileri düzey müşteri için).

**Gerekçe.** Hedef kullanıcı işletme yöneticisi, süreç modelleyicisi değil. BPMN tam desteği
geliştirme bütçesinin çoğunu yer ve ürünün asıl değeri olan yetki/onay zincirine harcanacak
kaynağı yer. Üç düğüm, mobilya teklif akışı dâhil tanımlanan tüm senaryoları karşılıyor.

---

## ADR-008 — Model yönlendirme: yerel varsayılan, sınıf tabanlı

**Seçenekler.**

| # | Seçenek | Veri çıkışı | Maliyet | Kalite |
|---|---|---|---|---|
| A | Yalnızca yerel | Yok | Donanım | Donanıma bağlı |
| B | Yalnızca bulut | Her zaman | Yüksek | Yüksek |
| C | Sınıf tabanlı yönlendirme (yerel varsayılan) | Sınıfa bağlı | Orta | Yüksek |
| D | Kullanıcı seçimi | Değişken | Değişken | Değişken |

**Karar.** **C.** `restricted` → yerel zorunlu; `internal` → yerel varsayılan, bulut müşteri
onayıyla; `public` → serbest.

**Gerekçe.** A, küçük atölyede donanım yetersizliğinde ürünü kullanılamaz kılar. B, MAI-01
yerel önceliğini ihlal eder ve KVKK riski yaratır. D, denetlenemez — hangi verinin nereye
gittiği kayıtta olmaz.

**Sonuçlar.** (−) Donanımı yetersiz müşteride `restricted` sınıfı için ya donanım önerilir
ya bulut onayı alınır (açık soru 3).

---

## ADR-009 — Sürüm ve güncelleme: imzalı imaj + aşamalı dağıtım

**Seçenekler.**

| # | Seçenek | Geri alma | Risk |
|---|---|---|---|
| A | Müşteriye `git pull` | Zor | Yüksek |
| B | İmzalı container imajı, sürüm etiketi | Tek komut | Düşük |
| C | Merkezi otomatik güncelleme (push) | Orta | Orta — müşteri onayı yok |

**Karar.** **B**; güncelleme müşteri onayıyla tetiklenir, otomatik push yok.

**Gerekçe.** Müşteri kendi sunucusunda çalışıyorsa güncelleme zamanını o bilmeli. İmzalı
imaj, tedarik zinciri saldırısına karşı doğrulanabilir artefakt verir. A, müşteri ortamında
derleme gerektirir — kırılgan.

---

## ADR-010 — Merkezi erişim: varsayılan sıfır, süreli destek erişimi

**Bağlam.** Teknik destek gerektiğinde Mobi AI'nın bir şey görmesi gerekir; ama "sınırsız
yönetici paneli" MAI-01'e aykırı.

**Seçenekler.**

| # | Seçenek | Müşteri kontrolü | Destek hızı | Denetim |
|---|---|---|---|---|
| A | Kalıcı tam erişim | Yok | En hızlı | Zayıf |
| B | Sıfır erişim | Tam | Yavaş | — |
| C | Süreli, kapsamlı, müşteri onaylı erişim (break-glass) | Tam | Hızlı | Güçlü |
| D | Ekran paylaşımı | Tam | Orta | Zayıf (kayıt yok) |

**Karar.** **C.** Müşteri `owner`'ı zaman sınırlı (varsayılan 4 saat), kapsam sınırlı
(meta veri / belirli görev / log) erişim verir; her oturum kaydedilir; süre bitince kapanır.

**Gerekçe.** B, ürünü desteklenemez kılar. A, izolasyon sözünü çürütür. D, denetim bırakmaz.

**Sonuçlar.** (+) Destek mümkün, sınırlar görünür ve kayıtlı. (−) Onay akışı için panelde
ekran gerekir (Aşama 3 kapsamı).
