# Geliştirme Yol Haritası — Aşama 3–7

**Aşama:** 2 teslimatı · **Durum:** `PROPOSAL` · **Tarih:** 2026-12-15

> Bağımlılık zinciri: 3 → 4 → 5 → 6 → 7. Aşama atlanmaz; her aşamanın kabul kriteri
> bir sonrakinin girdisidir. Süre tahmini **verilmez** — doğrulanamayan tahmin yazılmaz.

---

## Aşama 3 — Tasarım ve prototip

**Kapsam.** Mevcut 8 ekranı koruyarak eksik ekranları prototiple; tasarım sistemini
standartlaştır.

| İş | Çıktı |
|---|---|
| Tasarım sistemi: renk, tipografi, boşluk, durum etiketleri, tablo, form, modal, bildirim | `docs/design/system.md` + token dosyası |
| AI Çalışanı Oluşturma Stüdyosu (8 adım, test, yayın, sürüm) | Ekran |
| Danışman durdurma arayüzü (uygula, kapsam, kaldırma talebi) | Ekran |
| İş akışı görünümü (üç düğüm, koşul) | Ekran |
| Onay Merkezi genişletme (risk, danışman notu, etki, süre) | Ekran güncellemesi |
| Hafıza + Bilgi Bankası (RAG kaynak izi, belge sürümü) | Ekran |
| Kullanıcılar ve Roller | Ekran |
| Maliyet Yönetimi | Ekran |
| Güvenlik ve Denetim (denetim kaydı, hash zinciri durumu) | Ekran |
| Mobil saha görünümü (ses, fotoğraf, barkod, hızlı onay) | Ekran |
| Müşteri izolasyonu göstergesi (hangi ortam, hangi sürüm) | Panel bileşeni |

**Kabul kriteri.**
- Her ekran gerçek veri modelindeki alanlara karşılık gelir (uydurma alan yok).
- Her ekranda gösterilen her sayının kaynağı (`demo | live`) işaretli.
- İngilizce etiket sıfır; Türkçe terim sözlüğü tek kaynak.
- Mobil (390px) ve klavye erişimi her yeni ekranda test edilmiş.
- Hiçbir ekran "varmış gibi" davranmaz: işlevsiz buton ya kaldırılır ya "yakında" etiketlenir.

**Kod yazımı:** prototip aşaması; gerçek API çağrısı yok, ama veri şekli veri modeline uygun.

---

## Aşama 4 — Fonksiyonel geliştirme (demo → gerçek ayrımı)

**Kapsam.** Panel + orkestratör + PDP + veritabanı iskeleti; Hermes henüz yok.

| İş | Çıktı |
|---|---|
| Tenant şeması kurulumu (migration) | `migrations/` |
| Kimlik doğrulama (OIDC + yerel yedek), oturum, rol | `auth/` |
| Görev yaşam döngüsü + geçiş tablosu | `orchestrator/task` |
| Onay motoru (talep, karar, tüketim, süre) | `orchestrator/approval` |
| Hafıza + belge + RAG iskeleti | `memory/`, `kb/` |
| Denetim kaydı + hash zinciri | `audit/` |
| PDP entegrasyonu (`mobi_platform` import) | `pdp/` |
| Demo/staging/production ayrımı | ortam yapılandırması |

**Kabul kriteri.**
- `mobi_platform/policy.py` gerçek execution path'te; her yazma eyleminden önce çağrılıyor.
- PDP atlatılamıyor: kodu devre dışı bırakan bir test kırmızı yanıyor.
- Demo verisi production veritabanına yazamıyor (ayrı anahtar, test ile kanıtlı).
- Denetim kaydı zinciri kurcalama testini yakalıyor.
- Rol matrisi testleri: 6 insan rolü × 6 eylem = 36 durum.

---

## Aşama 5 — Hermes entegrasyonu

**Kapsam.** Konnektör + gerçek Hermes ortamı.

| İş | Çıktı |
|---|---|
| Konnektör servisi (6 uç, mTLS) | `connector/` |
| `hermes -z` çağrı sarmalayıcı (zaman aşımı, iptal, çıktı ayrıştırma) | `connector/hermes_cli.py` |
| `hermes webhook` aboneliği (olay → orkestratör) | `connector/events.py` |
| Görev gönderme / durum / iptal akışı | uçtan uca test |
| İşçiler arası mesaj | uçtan uca test |
| Model sınıfı yönlendirme (yerel/bulut) | `model_policy` |
| Sağlık raporu → kontrol düzlemi | `health` |

**Kabul kriteri.**
- Gerçek bir Hermes ortamında görev gönderilip sonuç alınıyor (sahte yanıt yok).
- Konnektör doğrudan `state.db`/`kanban.db` okumuyor (kod incelemesiyle kanıtlı).
- PDP `DENY` verdiğinde Hermes **hiç çağrılmıyor** (test ile kanıtlı).
- Hermes erişilemezse görev `başarısız` değil `duraklatıldı` oluyor; kuyruk korunuyor.
- `restricted` sınıfı bulut modele gitmiyor (ağ seviyesinde test).

---

## Aşama 6 — Güvenlik ve bağımsız inceleme

**Kapsam.** `security-threat-model.md` § 4'teki 12 senaryo + bağımsız inceleme.

| İş | Çıktı |
|---|---|
| S-01…S-12 saldırı testleri | `tests/security/` |
| Yetki yükseltme testleri (36 rol durumu + ajan rolleri) | test |
| Müşteri izolasyonu testi (iki ortam, çapraz erişim denemesi) | test |
| Prompt injection testleri (RAG, belge, e-posta, web) | test |
| Sır taraması (CI) | pipeline adımı |
| Bağımsız inceleme (kodu yazmayan ajan) | `docs/reviews/` |

**Kabul kriteri.**
- 12 senaryonun 12'si `DENY`/beklenen davranışla kapanıyor.
- Bağımsız inceleme "yayına engel bulgu yok" diyor; bulgular önem sırasına göre düzeltilmiş.
- Reddedilen her eylem `rule_id` ile denetim kaydında görünüyor.
- Hiçbir test silinmemiş, hiçbir başarısız test gizlenmemiş (diff ile kanıtlı).

---

## Aşama 7 — Test ve canlıya alma

| İş | Çıktı |
|---|---|
| Birim + entegrasyon + uçtan uca test paketi | `tests/` |
| Mobil + erişilebilirlik testleri | `e2e/` |
| Mevcut 47 kontrolün korunması ve genişletilmesi | `scripts/e2e.mjs` |
| Geri dönüş planı | `docs/runbook/rollback.md` |
| Dağıtım paketi (imzalı imaj) | `deploy/` |

**Kabul kriteri.**

Mevcut prototipte doğrulanmış 47 kontrol korunur; yeni özellikler için en az 60 yeni
kontrol eklenir. Her yeni kontrol gerçek bir davranışı sınar (varlık kontrolü değil).

| Kapı | Eşik |
|---|---|
| Build | Başarılı, 0 hata |
| Tip denetimi | 0 hata |
| Birim test | 0 başarısız |
| E2E | 0 başarısız |
| Güvenlik | Engelli bulgu 0 |
| Erişilebilirlik | Tek `h1`, etiketli buton/girdi, kontrast ≥ 4.5:1 |
| Dış kaynak | 0 (font/script/img) |
| Gizli anahtar | 0 |

**Canlıya alma yetkisi.** Bu doküman üretimde değişiklik yapma yetkisi **vermez**.
Her dağıtım için kullanıcı onayı ayrıca alınır.

---

## Önceliklendirme (neye önce dokunulur)

| Sıra | İş | Gerekçe |
|---|---|---|
| 1 | Kimlik + rol + oturum | Kimlik yoksa hiçbir yetki kuralı anlamlı değil |
| 2 | PDP'yi execution path'e bağla | Ürünün asıl değeri; motor hazır, bağlanmamış |
| 3 | Görev yaşam döngüsü + onay motoru | Operasyonun çekirdeği |
| 4 | Denetim kaydı | Sonradan eklenmesi imkânsız (geçmiş kayıt yok) |
| 5 | Danışman durdurma arayüzü | Güvenlik freni görünür olmalı |
| 6 | Hafıza + bilgi bankası | İşçilerin işe yaraması için gerekli |
| 7 | Hermes konnektörü | Gerçek iş yapma başlar |
| 8 | Sektör paketi | Satış hikâyesi; çekirdek olgunlaşmadan erken |

---

## Karar bekleyen bağımlılıklar

| Karar | Etkilediği aşama | Beklemede |
|---|---|---|
| ADR-001 (ayrı dağıtım) | 4, 5, 7 | Onay bekliyor |
| ADR-002 (kimlik) | 4 | Onay bekliyor |
| ADR-004 (konnektör) | 5 | Onay bekliyor |
| ADR-010 (destek erişimi) | 3, 6 | Onay bekliyor |
| Yerel model donanım eşiği | 5 | Açık soru |
| `owner` iki kişi kuralı uygulanabilirliği | 3, 4 | Açık soru |
