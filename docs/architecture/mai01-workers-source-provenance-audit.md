# MAI-01 / Workers Kaynak Kanıt Denetimi

**Durum:** DRAFT — BAĞIMSIZ İNCELEME İÇİN HAZIR (rev. 2 — P0 zorunlu teknik düzeltme)
**Tarih:** 2026-12-20
**Task:** P0-D (BC-SaaS-P0-D)
**Hedef repo:** `abektas/mobi-ai-workers`
**Erişim yöntemi:** `git ls-remote` (clone engellendi; GitHub API ve web sayfası 404)

---

## 1. Depo Erişim Durumu

| Sorgu | Yöntem | Sonuç | Not |
|---|---|---|---|
| Repo varlık kontrolü | `git ls-remote` | ERİŞİLEBİLİR | `abektas/mobi-ai-workers` mevcut |
| HEAD commit SHA | `git ls-remote` | `e8a1222c` | `refs/heads/main` |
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

---

## 6. Düzeltici kaynak erişim notu — 2026-12-20

Bu belgenin §§1–4 bölümlerindeki "kaynak kodu erişilemedi / tüm kaynak UNKNOWN" sonucu, daha sonraki GitHub branch/tree incelemesiyle güncelliğini yitirmiştir. Önceki erişim engeli nedeniyle yazılmış bu sonuç tek başına güncel kaynak durumu olarak kullanılmamalıdır.

Sonraki GitHub incelemesinde:

- `abektas/mobi-ai-workers` deposunun `main` HEAD'i `e8a1222cf1dbe57544fc62e6ae9214e64ab372a2` olarak görüldü; bu ağaçta `mobi_platform/` ve test dizini bulunmadı.
- Kaynak kodu `work/mobi-ai-architecture-review` dalında, HEAD `cf18a7984cb29931564ef8f7844d8b15af3ac02c` altında bulundu.
- İncelenen kaynaklar: `mobi_platform/policy.py`, `manifest.py`, `capabilities.py`, `cli.py`; testler: `tests/test_policy_security.py`, `tests/test_mobi_platform.py` ve probe testleri; ayrıca CI workflow ve örnekler.
- Bu bulgu kaynak kodunun bir çalışma dalında mevcut olduğunu gösterir; main/release içine alınmış veya dağıtıma hazır olduğunu göstermez.
- Önceki başarılı Actions run #26, SHA `055e84f2fcd54c3a7205a94c64350aeab49fb1b8` için raporlanmıştır. `cf18a7984cb29931564ef8f7844d8b15af3ac02c` güncel HEAD CI sonucu doğrulanmamıştır.

**Güncel sonuç:** Kaynak varlığı çalışma dalında VERIFIED; main/release sahipliği ve desteklenen sürüm BLOCKED/UNRESOLVED; güncel HEAD CI NOT_VERIFIED; canlı Business Center entegrasyonu NOT_IMPLEMENTED/NOT_VERIFIED. P0-D bu nedenle tam kapanmış değildir. Önceki bölümlerdeki UNKNOWN ifadeleri bu ek notla birlikte okunmalıdır.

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
