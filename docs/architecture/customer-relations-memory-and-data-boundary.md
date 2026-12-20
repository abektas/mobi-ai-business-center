# Müşteri İlişkileri Ajanı — Hafıza ve Veri Sınırı

**Durum:** PROPOSAL — insan onayı bekliyor

## 1. Hafıza katmanları

1. **Doğrulanmış müşteri profili:** müşteri/uzman tarafından doğrulanmış gerçekler; kaynak, tarih, onaylayan, sürüm ve geçerlilik.
2. **Operasyon günlüğü:** talep, karar, durum geçişi ve sonuç; append-only audit referansları.
3. **Taslak/gözlem alanı:** ajan çıkarımları, varsayımlar ve öneriler; doğrulanmış profile otomatik yazılamaz.

Her memory item için tenant ID, source reference, data class, confidence/status, created/updated, retention ve access scope bulunur.

## 2. Yerleşim

Firma süreçleri, kişi/iletişim içeriği, müşteri belgeleri, prompt/yanıt ve restricted ticari bilgi müşteri tarafındaki tenant-isolated runtime ve memory'de kalır. Merkezde yalnızca izinli ilişki metadata'sı (talep ID, durum, kategori, SLA, sorumlu kuyruk, redakte kısa özet) tutulabilir.

## 3. Erişim ve güvenlik

- Memory lookup her istekte tenant identity ve agent scope ile sınırlandırılır.
- Tenant ID kullanıcı tarafından gönderilen serbest alan olarak kabul edilmez.
- Search/vector index, cache, embedding, backup ve export da aynı tenant sınırını uygular.
- Shared skill/knowledge içinde müşteri özel içerik bulunmaz.
- Cross-tenant context injection negatif testle engellenir.
- Prompt injection veya müşteri dokümanındaki talimatlar ajanın yetkisini genişletmez.

## 4. Saklama ve offboarding

Saklama süreleri veri sınıfı ve sözleşmeye göre belirlenir; bu belge sabit hukuki süre icat etmez. Offboarding sırasında müşteri export hakkı, açık talep devri, hukuki hold, backup expiry ve kriptografik silme kanıtı tanımlanır. Hukuki saklama yükümlülükleri için avukat görüşü gerekir.
