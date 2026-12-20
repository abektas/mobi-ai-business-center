# İş Merkezi Kimlik Seçenekleri ve ADR Çözümlemesi

**Durum:** DRAFT — NOT APPROVED FOR IMPLEMENTATION
**Tarih:** 2026-12-20
**Görev:** BC-SaaS-P0-GAP-CLOSURE — Paket C (P0-G)
**Repo:** `abektas/mobi-ai-business-center`
**Dal:** `feature/business-center-saas-product-plan`
**Uygulama izni:** YOK

---

## 1. Amaç

P0-H denetiminde açık kalan P0-G kabul kriterlerini dokümantasyon seviyesinde somutlaştırmak. İki alanlı SaaS kimlik seçeneklerini karşılaştırmak ve ADR-002 ile merkezi SaaS kimlik ihtiyacını çözümlemek.

Bu belge uygulama kodu, SQL, migration, altyapı veya deployment değişikliği içermiyor. Tüm kararlar insan onayına tabi kalıyor.

---

## 2. Kimlik Seçenek Karşılaştırması

| Değerlendirme kriteri | Seçenek 1: ADR-002 yaklaşımı (müşteri OIDC birincil, yerel hesap yedek) | Seçenek 2: Merkezi SaaS kimlik sağlayıcısı / broker | Seçenek 3: Hibrit federasyon |
|---|---|---|---|
| **Güvenlik** | Müşteri kimliği müşteri ortamında kalır; Mobi AI şifre görmez | Merkezi kimlik verisi; Mobi AI şifreyi görmez (token broker) | Karmaşık; iki sınırda risk |
| **MFA sahipliği** | Müşteri IdP veya yerel hesap | Merkezi SaaS | Karışık |
| **Tenant / hesap bağlantısı** | Müşteri tenant OIDC, yerel yedek | Merkezi tenant kimliği | Federasyon bağlantısı |
| **Personel-müşteri ayrımı** | Ayrı kimlik havuzları | Ayrı kimlik havuzları | Ayrı kimlik havuzları |
| **Token issuer / audience** | Müşteri IdP | Merkezi SaaS | Her ikisi |
| **Session binding** | Müşteri tenant'a bağlı | Merkezi SaaS'a bağlı | Karmaşık |
| **Recovery / logout / revocation** | Müşteri IdP | Merkezi SaaS | Karmaşık |
| **Operasyonel karmaşıklık** | Düşük | Orta | Yüksek |
| **Geçiş etkisi** | Mevcut ADR-002 ile uyumlu | ADR-002 değişikliği gerektirir | ADR-002 değişikliği gerektirir |

---

## 3. ADR-002 Uyumu

Mevcut ADR-002: müşteri OIDC birincil, kontrollü yerel hesap yedek; Mobi AI şifre görmez.

Seçenek 1 bu kararla uyumludur. Seçenek 2 ve 3 ADR-002 değişikliği gerektirir ve yetkili insan kararı olmadan ACCEPTED yapılamaz.

---

## 4. Öneri ve Karar Durumu

| Öğe | Durum | Gerekçe |
|---|---|---|
| Seçenek 1 (ADR-002 devam) | PROPOSED — HUMAN DECISION REQUIRED | Mevcut kararla uyumlu; en düşük geçiş etkisi |
| Seçenek 2 (merkezi SaaS IdP) | PROPOSED — HUMAN DECISION REQUIRED | Merkezi kimlik; ADR-002 değişikliği gerektirir |
| Seçenek 3 (hibrit federasyon) | PROPOSED — HUMAN DECISION REQUIRED | En yüksek karmaşıklık; iki sınırda risk |

**Karar statüsü:** `PROPOSED — HUMAN DECISION REQUIRED`

Önceki kararla çelişki varsa açıkça gösterilmiştir; varsayılan değiştirilmedi.

Öneri sunulabilir, ancak karar statüsü `PROPOSED — HUMAN DECISION REQUIRED` olarak tutulur. Uygulama ve sağlayıcı seçimi yapılmamıştır.

---

## 5. Değişmez Güvenlik ve Ürün Sınırları

- MAI-01 müşteri tarafı PDP tek politika otoritesidir; Cloudflare yalnızca bağlantı / erişim katmanıdır.
- Danışman stop bağımsız güvenlik kontrolüdür.
- Tenant izolasyonu zorunludur; tenantlar arası hafıza / veri erişimi yoktur.
- Restricted müşteri verisi, dosyalar, hafıza, sırlar ve MCP / OAuth tokenları müşteri ortamında kalır.
- Merkezi SaaS'a yalnızca açıkça izin verilmiş asgari metadata ve güvenli sonuç özeti aktarılır.
- Business Center genel amaçlı terminal, shell veya uzaktan komut paneli değildir.
- Müşteri teknik ajan, model, politika, entegrasyon veya Hermes yapılandırması değiştiremez.
- P1–P5 uygulama görevleri bu dokümantasyon göreviyle başlatılamaz.

---

## 6. Kesinlikle Yapılmayacaklar

- Uygulama kodu, SQL, migration, altyapı veya deployment değişikliği.
- Canlı müşteri bağlantısı, gerçek token / secret kullanımı veya uzaktan komut.
- D-01 / D-01.1 dosyalarına, kararlarına, testlerine veya dallarına dokunmak.
- D-01.2 başlatmak.
- ADR'leri ACCEPTED yapmak veya insan kararı gerektiren ürün / güvenlik kararlarını kesinleştirmek.
- P0-H'yi self-review ile kapatmak; bağımsız inceleme yapılmış gibi göstermek.
- PR açmak, merge etmek veya main dalını değiştirmek.

---

## 7. Teslimatlar

- `docs/architecture/business-center-identity-options-and-adr-resolution.md` (bu belge)

---

## 8. Doğrulama ve Raporlama

- Mevcut belgelerle çelişki taraması yapıldı; çelişki sessizce çözülmedi.
- Kimlik seçenekleri karşılaştırıldı; ADR-002 uyumu belirlendi.
- Karar statüsü `PROPOSED — HUMAN DECISION REQUIRED` olarak tutuldu.
- Durum: `DOCUMENTATION_DELIVERED — INDEPENDENT REVIEW REQUIRED`.
