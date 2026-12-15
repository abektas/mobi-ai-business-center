# Mobi AI — Mimari Dokümantasyonu

**Aşama 2 teslimatı** · Durum: `PROPOSAL` (onay bekliyor) · Tarih: 2026-12-15
**Doğrulanan Hermes sürümü:** v1.0.3 (2026.9.24) · stable · local `0d1146454c1f`

Bu klasör, Mobi AI'ın demo prototipten gerçek kurumsal platforma dönüşmesi için
teknik mimariyi tanımlar. Kod içermez; Aşama 3 ve sonrası bu belgelere dayanır.

## Dosyalar

| Dosya | İçerik | Okuma sırası |
|---|---|---|
| [`platform-architecture.md`](platform-architecture.md) | Katmanlar, izolasyon, kimlik, organizasyon, görev/onay, Hermes entegrasyonu, ölçüm, mobil, yedekleme | 1 |
| [`adr.md`](adr.md) | 10 mimari karar kaydı — seçenekler, gerekçe, sonuçlar, geri alma | 2 |
| [`data-model.md`](data-model.md) | Kontrol/veri düzlemi şemaları, görev geçişleri, indeksler, seed ayrımı | 3 |
| [`security-threat-model.md`](security-threat-model.md) | 20 tehdit, güven sınırları, PDP'nin doğrulayamadıkları, 12 saldırı senaryosu | 4 |
| [`furniture-workflows.md`](furniture-workflows.md) | 15 mobilya şablonu, 3 iş akışı, proaktif uyarı seti | 5 |
| [`roadmap.md`](roadmap.md) | Aşama 3–7 kapsamı ve kabul kriterleri, öncelik sırası | 6 |
| [`mimari-sunum.html`](mimari-sunum.html) | Tek sayfa görsel sunum (diyagramlar, karşılaştırmalar) | — |

## Önceki aşama

| Belge | Konum |
|---|---|
| Aşama 1 gap analizi | Sohbet çıktısı (2026-12-15), prototip `0bc40b3` |
| Prototip teslim raporu | [`../TESLIM-RAPORU.md`](../TESLIM-RAPORU.md) |
| Politika motoru kaynağı | `mobi-ai-workers/mobi_platform/policy.py` (16 kural, 277 test) |

## Belgenin statüsü

`PROPOSAL` = öneri, kullanıcı onayı bekliyor. Onaylandığında her ADR `USER_APPROVED`
olarak işaretlenir ve uygulama Aşama 3 ile başlar.

Hiçbir madde bu dosyada üretim ortamında değişiklik yetkisi vermez.
