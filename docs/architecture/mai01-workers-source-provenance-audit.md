# MAI-01 / Workers Kaynak Kanıt Denetimi

**Durum:** DRAFT — BAĞIMSIZ İNCELEME İÇİN HAZIR
**Tarih:** 2026-12-20
**Task:** P0-D (BC-SaaS-P0-D)
**Hedef repo:** abektas/mobi-ai-workers
**Erişim yöntemi:** `git ls-remote` (clone engellendi; GitHub API ve web sayfası 404)

---

## 1. Depo Erişim Durumu

| Sorgu | Yöntem | Sonuç | Not |
|---|---|---|---|
| Repo varlık kontrolü | `git ls-remote` | ERİŞİLEBİLİR | `abektas/mobi-ai-workers` mevcut |
| HEAD commit SHA | `git ls-remote` | e8a1222c | `refs/heads/main` |
| Varsayılan dal | `git ls-remote` | main | — |
| Diğer dallar | `git ls-remote --heads` | 6 dal | review/*, work/* |
| Commit mesajları | — | **BLOCKED** | Nesne erişimi yok |
| Tagler | `git ls-remote --tags` | Yok | Hiç tag yok |
| Kaynak dosyaları | — | **BLOCKED** | Clone/engellenen erişim |
| Test dosyaları | — | **BLOCKED** | Clone/engellenen erişim |
| Paketleme/build dosyaları | — | **BLOCKED** | Clone/engellenen erişim |
| CI workflow'ları | — | **BLOCKED** | Clone/engellenen erişim |

---

## 2. Doğrulanamayan Öğeler

Aşağıdaki her şey **UNKNOWN** (kaynak doğrulaması yapılmadığı için):

| Öğe | Durum | Gerekçe |
|---|---|---|
| Python kaynak dosyaları (`src/`, `workers/`, `pdp/`) | UNKNOWN | Clone engellenmiş; API/web 404 |
| Test dosyaları (`tests/`) | UNKNOWN | Clone engellenmiş; API/web 404 |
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
