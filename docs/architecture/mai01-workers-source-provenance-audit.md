# MAI-01 / Workers Kaynak Kanıt Denetimi

**Durum:** DRAFT — BAĞIMSIZ İNCELEME İÇİN HAZIR (rev. 4 — P0 zorunlu teknik düzeltme)
**Tarih:** 2026-12-21
**Task:** P0-D (BC-SaaS-P0-D)
**Hedef repo:** `abektas/mobi-ai-workers`

---

## 1. Depo Erişim Durumu — Zamanla Ölçülen Anlık Görüntü (Snapshot)

| Sorgu | Yöntem | Zaman Damgası | Sonuç | Not |
|---|---|---|---|---|
| Repo varlık kontrolü | `git ls-remote` | 2026-12-20 | ERİŞİLEBİLİR | `abektas/mobi-ai-workers` mevcut |
| HEAD commit SHA (main) | `git ls-remote` | 2026-12-20 | `e8a1222c` | `refs/heads/main` |
| Varsayılan dal | `git ls-remote` | 2026-12-20 | main | — |
| Diğer dallar | `git ls-remote --heads` | 2026-12-20 | 6 dal | review/*, work/* |
| Commit mesajları | — | 2026-12-20 | ERIŞİLEMEDIYOR | Nesne erişimi yok |
| Tagler | `git ls-remote --tags` | 2026-12-20 | Yok | Hiç tag yok |
| Kaynak dosyaları (work dalı) | `git ls-tree` | 2026-12-20 | ERİŞİLEBİLİR | `work/mobi-ai-architecture-review` dalında |
| Kaynak dosyaları (main dalı) | `git ls-tree` | 2026-12-20 | BULUNAMADI | `mobi_platform/` ve test dizini main'de yok |
| CI workflow'ları | — | 2026-12-20 | ERIŞİLEMEDIYOR | Clone/engellenen erişim |

Erişim, GitHub API / branch ref üzerinden sağlanmıştır. `git clone` engelli olmuştur.

---

## 2. Doğrulanamayan Öğeler

Aşağıdaki her şey **UNKNOWN** (kaynak doğrulaması yapılmadığı için):

| Öğe | Durum | Gerekçe |
|---|---|---|
| Python kaynak dosyaları (`src/`, `workers/`, `pdp/`) | UNKNOWN | Çalışma dalında erişilebilir ama içeriği doğrulanmadı |
| Test dosyaları (`tests/`) | UNKNOWN | Çalışma dalında erişilebilir ama içeriği doğrulanmadı |
| `setup.py` / `pyproject.toml` / `requirements.txt` | UNKNOWN | Clone engellenmiş; API/web 404 |
| `Dockerfile` | UNKNOWN | Clone engellenmiş; API/web 404 |
| `.github/workflows/*.yml` | UNKNOWN | Clone engellenmiş; API/web 404 |
| README / belge dosyaları | UNKNOWN | Clone engellenmiş; API/web 404 |
| Commit geçmişi (mesaj, yazar, tarih) | UNKNOWN | Nesne erişimi yok |
| Build / CI başarısı | UNKNOWN | CI dosyasına erişim yok |

---

## 3. Önceden Raporlanan Sayıların Durumu

Önceki raporlarda belirtilen kural / test sayıları (ör. "216 test", "47 kontrol") **kaynak ve test çıktılarıyla doğrulanmadığı sürece kabul edilmez**. Şu an:

- Hiçbir test sayısı doğrulanamadı.
- Hiçbir kural sayısı doğrulanamadı.
- Hiçbir build / CI kanıtı yok.

Bunlar **UNKNOWN** olarak işaretlenir ve kaynak erişildiğinde güncellenir.

---

## 4. Kesin Karar

Kaynak kodu göremediğimizden ve GitHub API'ye erişemediğimizden:

- MAI-01 / Workers yetenekleri **kesinleşmemiştir**.
- Hiçbir yetenek varsayılmaz.
- Entegrasyon sözleşmesi (`docs/architecture/mai01-workers-business-center-integration.md`) kaynak doğrulamasından bağımsız olarak hazırlanmıştır, ancak **P0-D kaynak doğrulama kapısı BLOCKED olarak kalır**.
- Kaynak erişildiğinde bu belge ve P0-D Kabul Kriterleri güncellenir.

---

## 5. Öneri

Kaynak koduna erişim için:

1. GitHub API erişimi açılmalı (token / oturum).
2. Veya `git clone --depth 1` çalıştırılmalı (sistem onay gerektirebilir).
3. Kaynak erişildiğinde `docs/architecture/mai01-workers-source-provenance-audit.md` güncellenir ve P0-D Kabul Kriteri #6 yeniden değerlendirilir.

---

## 6. Kaynak Erişim Geçmişi ve Güncel Durum

### 6.1 İlk erişim denemesi (daha önce, tarih bilinmiyor)

| Alan | Durum | Açıklama |
|---|---|---|
| Clone / API / web erişimi | ENGELLİ | Tüm kaynak dosyaları, test dosyaları, paketleme/build dosyaları, CI workflow'ları, README/belge dosyaları UNKNOWN olarak işaretlendi |
| Commit mesajları | BLOCKED | Nesne erişimi yok |

### 6.2 Sonraki GitHub branch/tree incelemesi (2026-12-20)

| Alan | Durum | Açıklama |
|---|---|---|
| main HEAD commit SHA | GÖRÜLDÜ | `e8a1222cf1dbe57544fc62e6ae9214e64ab372a2` |
| `mobi_platform/` dizini main'de | BULUNAMADI | main ağacında yok |
| Test dizini main'de | BULUNAMADI | main ağacında yok |
| Çalışma dalı HEAD | `cf18a798` | `work/mobi-ai-architecture-review` |
| İncelenen kaynak dosyaları | `mobi_platform/policy.py`, `manifest.py`, `capabilities.py`, `cli.py` | Çalışma dalında |
| İncelenen test dosyaları | `tests/test_policy_security.py`, `tests/test_mobi_platform.py`, probe testleri | Çalışma dalında |
| CI workflow ve örnekler | Çalışma dalında | |
| Önceki Actions run #26 | SHA `055e84f2` | Raporlanmış |
| `cf18a798` güncel HEAD CI sonucu | DOĞRULANMAMIŞ | |

Bu bulgu kaynak kodunun bir çalışma dalında mevcut olduğunu gösterir; main/release içine alınmış veya dağıtım hazır olduğunu göstermez.

### 6.3 Güncel sonuç

| Alan | Durum | Açıklama |
|---|---|---|
| Kaynak varlığı (çalışma dalı) | VERIFIED | `work/mobi-ai-architecture-review`, HEAD `cf18a798` |
| main/release sahipliği | BLOCKED / UNRESOLVED | `mobi_platform/` ve test dizini main'de yok |
| Güncel HEAD CI | NOT_VERIFIED | `cf18a798` için CI sonucu doğrulanmadı |
| Canlı Business Center entegrasyonu | NOT_IMPLEMENTED / NOT_VERIFIED | Canlı entegrasyon kanıtı yok |

P0-D bu nedenle tam kapanmış değildir. Önceki bölümlerdeki UNKNOWN ifadeleri bu ek notla birlikte okunmalıdır.

---

## 7. Entegrasyon Durumu Özeti (P0-D)

| Kontrol | Sonuç |
|---|---|
| `mobi_platform/policy.py` main'de var mı? | Hayır (main ağacında bulunamadı) |
| Kaynak kodu çalışma dalında var mı? | Evet (`work/mobi-ai-architecture-review`, `cf18a798`) |
| main/release/CI kanıtı var mı? | Hayır (BLOCKED) |
| Entegrasyon PASS olabilir mi? | Hayır (BLOCKED/PARTIAL) |
| Kaynak main'e taşınacak mı? | Hayır (yasak) |
| PR/merge açılacak mı? | Hayır (yasak) |
| Entegrasyon kodu yazılacak mı? | Hayır (yalnızca kanıt ve dokümantasyon) |

**Sonuç:** P0-D kaynak doğrulama kapısı BLOCKED. Canlı Business Center entegrasyonu NOT_IMPLEMENTED/NOT_VERIFIED.

---

## 8. main vs work Dalı CI Karşılaştırması

| Kontrol | main dalı (`e8a1222c`) | work dalı (`cf18a798`) | Fark / Not |
|---|---|---|---|
| `mobi_platform/` dizini | YOK | VAR | `mobi_platform/policy.py`, `manifest.py`, `capabilities.py`, `cli.py` |
| Test dizini | YOK | VAR | `tests/test_policy_security.py`, `tests/test_mobi_platform.py`, probe |
| CI workflow dosyaları | ERIŞİLEMEZ | VAR | `.github/workflows/*.yml` |
| HEAD CI sonucu | NOT_VERIFIED | NOT_VERIFIED | İkisi de doğrulanmadı |
| Dağıtım hazırlığı | HAYIR | HAYIR | İkisi de canlı entegrasyon kanıtı yok |
| Kaynak main'e taşınma | N/A | YASAK | Uygulama kodu dokunulmaz kuralı |

---

## 9. Provenans Takibi Gereksinimleri

| Öğe | Gereklilik | Durum |
|---|---|---|
| Kaynak dosya listesi | Her dosyanın yolu ve SHA'sı kaydedilmeli | ÖNCELİKLİ |
| Commit imzası | Commit'lerin imzalanıp imzalanmadığı | UNKNOWN |
| CI reproducible build | Aynı kaynaktan aynı binary üretilmeli | UNKNOWN |
| Entegrasyon sözleşmesi | `mai01-workers-business-center-integration.md` | DRAFT, kaynak doğrulamadan bağımsız |
| Danışman stop entegrasyonu | PDP DENY zinciri | TASARIM DÜZEYİ, runtime kanıtı yok |

---

## 10. Teslimatlar

- `docs/architecture/mai01-workers-source-provenance-audit.md` (bu belge)

---

## 11. Doğrulama ve Raporlama

- Mevcut belgelerle çelişki taraması yapıldı; çelişki sessizce çözülmedi.
- Kabul kriterleri: erişim durumu zaman damgalı, doğrulanamayan öğeler UNKNOWN olarak işaretlendi, main vs work karşılaştırması yapıldı, uygulama izni yok.
- Durum: `DOCUMENTATION_DELIVERED — INDEPENDENT REVIEW REQUIRED`.
