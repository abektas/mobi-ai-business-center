# MAI-01 / Workers — Kaynak ve Provenance Denetimi

**Durum:** PARTIALLY_VERIFIED  
**İnceleme tarihi:** 2026-12-20  
**İncelenen depo:** `abektas/mobi-ai-workers` (private)  
**Kapsam:** Salt-okunur GitHub dosya/branch/tree incelemesi. Clone, kod çalıştırma veya dosya değiştirme yapılmadı.

## Yönetici özeti

P0-D için kaynak kodun varlığı hafif GitHub incelemesiyle doğrulandı; ilk bakışta yalnızca `main` dalı incelenirse kaynak yokmuş gibi görünür. Gerçek Python politika modülü ve testler `work/mobi-ai-architecture-review` dalındadır. Bu dalın HEAD'i inceleme sırasında `cf18a7984cb29931564ef8f7844d8b15af3ac02c` idi.

**Kritik ayrım:** `main` HEAD `e8a1222cf1dbe57544fc62e6ae9214e64ab372a2` yalnızca stratejik inceleme dokümanı içeren bir ağaç göstermektedir; politika motoru kaynak kodu main dalında doğrulanmadı. Kaynak kodu ayrı work dalında mevcut. Bu nedenle kaynak varlığı VERIFIED; ana dala dahil olma / yayınlanmış ürün sürümü olma durumu NOT_VERIFIED.

## Kaynak envanteri

| Alan | Bulgu | Kanıt / statü |
|---|---|---|
| Repo | `abektas/mobi-ai-workers`, private | GitHub repository metadata — VERIFIED |
| main HEAD | `e8a1222cf1dbe57544fc62e6ae9214e64ab372a2` | Branch API — VERIFIED |
| Kaynak dalı | `work/mobi-ai-architecture-review` | Branch API — VERIFIED |
| Kaynak dalı HEAD | `cf18a7984cb29931564ef8f7844d8b15af3ac02c` | Branch API — VERIFIED |
| Politika modülü | `mobi_platform/policy.py` | Tree + raw file — VERIFIED |
| Manifest modülü | `mobi_platform/manifest.py` | Tree + raw file — VERIFIED |
| Capability/CLI | `mobi_platform/capabilities.py`, `mobi_platform/cli.py` | Tree — VERIFIED |
| Testler | `tests/test_policy_security.py`, `tests/test_mobi_platform.py`, probe testleri | Tree — VERIFIED |
| Örnekler | `examples/` | Tree — VERIFIED |
| CI workflow | `.github/workflows/mobi-ai-platform-tests.yml` | Raw workflow — VERIFIED |
| Main'de kaynak | Main tree'de `mobi_platform/` veya `tests/` görünmüyor | Main tree — VERIFIED (bu commit için) |
| Güncel work HEAD CI sonucu | `cf18a79` için bu incelemede check-run bulunmadı | NOT_VERIFIED |
| Önceki başarılı workflow | Run #26, SHA `055e84f2fcd54c3a7205a94c64350aeab49fb1b8`, success | GitHub Actions API — VERIFIED; cf18a79 için kanıt değildir |

## Kaynak koddan doğrudan görülenler

- `policy.py` ALLOW / DENY / REQUIRE_APPROVAL karar sözlüğünü ve R01–R16 kural kataloğunu tanımlar.
- Kod açıklaması politika kararının deterministik ve modelden bağımsız olmasını hedefler.
- Kural katalogunda tenant izolasyonu (R04), Danışman rolünün operasyon yapmaması (R07), Danışman stop (R09), delegasyon (R12), kapsam (R13), kritik onay (R14), tekrarlayan ücret (R15) ve bütçe (R16) bulunur.
- `manifest.py` rol, kaynak kapsamı, zorunlu bütçe, onay ve manifest sürüm/fingerprint doğrulama mantığı içerir.
- `tests/test_policy_security.py` ve `tests/test_mobi_platform.py` test dosyaları mevcuttur.
- CI workflow Python 3.11 üzerinde unittest, security probes, manifest validation, documented gate scenarios, drift detection ve capability evidence kontrollerini çalıştıracak şekilde tanımlanmıştır.

## Kanıt sınırları

1. Bu inceleme testleri yerelde çalıştırmadı.
2. Run #26'nın başarılı olması, yalnızca SHA `055e84f` için kanıttır; `cf18a79` için CI sonucu olarak kullanılamaz.
3. `work/mobi-ai-architecture-review` dalı main'e merge edilmiş değildir; kaynak kodun main'de veya release/tag'de bulunduğu varsayılamaz.
4. Python modüllerinin bulunması, canlı Hermes runtime'ına bağlandığını veya üretimde her eylem yolunda PDP'nin çağrıldığını kanıtlamaz.
5. Bu repo incelemesi tek başına API, mTLS, komut imzası, event delivery, idempotency veya müşteri tenant'ı ile gerçek uçtan uca entegrasyonu kanıtlamaz.
6. Kaynakta bulunan R01–R16 isimleri, Business Center'ın bu kuralları çağırdığı veya her birinin üretim ortamında yürütüldüğü anlamına gelmez.

## Sonuç

- Kaynak provenance: **VERIFIED — work branch / cf18a79**.
- Main branch kaynak içerimi: **NOT PRESENT — e8a1222 tree**.
- Güncel HEAD test sonucu: **NOT_VERIFIED**.
- Hermes ve Business Center ile gerçek entegrasyon: **NOT_VERIFIED**.
- P0-D'nin entegrasyon sözleşmesi bölümü devam edebilir; canlı entegrasyon ve sürüm pinleme kararı için kaynak dalı/release seçimi ve güncel CI kanıtı ayrıca karara bağlanmalıdır.

## Kaynak bağlantıları

- Repo: https://github.com/abektas/mobi-ai-workers
- Main commit: https://github.com/abektas/mobi-ai-workers/commit/e8a1222cf1dbe57544fc62e6ae9214e64ab372a2
- Work branch commit: https://github.com/abektas/mobi-ai-workers/commit/cf18a7984cb29931564ef8f7844d8b15af3ac02c
- Önceki başarılı workflow run: https://github.com/abektas/mobi-ai-workers/actions/runs/49353444184
