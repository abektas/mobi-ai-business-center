# Business Center — İki Alanlı Erişim Modeli

**Durum:** PROPOSAL — insan mimari kararı bekliyor

## 1. Alanlar

| Boyut | Müşteri çalışma alanı | Mobi AI Yönetim Konsolu |
|---|---|---|
| Kullanıcı | İlgili tenant müşteri üyeleri | Mobi AI yetkili personel/iç ajan |
| Amaç | Dijital çalışanları ve işleri izleme/yönetme | SaaS ve müşteri hizmet operasyonunu yönetme |
| Veri | Kendi tenant'ının izinli verisi | Control-plane metadata + görev için gerekli sınırlı servis/audit metadata |
| Yetki | İş talebi, izinli onay, iptal isteği | Onboarding, servis, sürüm/health, GitHub/CI, iç operasyon |
| Yasak | Ajan kurma, model/MCP/policy değiştirme | Keyfi shell, müşteri DB/dosya/Hermes state erişimi |
| Kimlik | Müşteri insan kimliği + tenant üyeliği | Ayrı Mobi AI personel kimliği |
| Oturum | Tenant-bound | Staff-bound; müşteri tenant rolüyle birleşmez |

## 2. Uygulama sınırları

İki alan tek SaaS deployment'ında bulunabilir ancak:
- Ayrı role namespace ve API scopes.
- Ayrı route/layout/navigation.
- Server-side authorization her request'te zorunlu.
- Tenant context oturum/üyelikten türetilir; body/query tenant ID tek başına yetki vermez.
- Staff erişimi de amaç/scope ve audit ile sınırlandırılır.
- Cache, search, queue, export, analytics ve logs alan/tenant scope taşır.
- Cross-zone erişim default deny.
- Personel break-glass erişimi JIT, süreli, gerekçeli, onaylı ve audit'li.

## 3. Merkezi kimlik sağlayıcı ile müşteri OIDC

Tek SaaS login/IdP altyapısı kullanılması, müşterinin kimlik sağlayıcısını veya tenant kimlik alanını yok saymak anlamına gelmez. Önerilen seçenek:
- Business Center SaaS session broker: platform oturumunu, tenant üyeliğini ve role scope'u yönetir.
- Customer IdP federation: müşteri OIDC/SAML ile kullanıcı kimliğini doğrulayabilir.
- Local fallback: yalnızca IdP olmayan müşteri için, MFA ve kontrollü hesap kurtarma ile.
- Staff IdP: Mobi AI personeli için ayrı realm/tenant veya ayrı client/policy; zorunlu MFA.
- Service identities: connector cert, agent identity ve worker tokenları insan hesabından ayrıdır.

Bu öneri ADR-002'nin mevcut müşteri OIDC birincil kararını sessizce değiştirmez. ADR-002 ile birlikte değerlendirilmelidir.

## 4. Negatif testler

Müşteri → staff route/API; staff → yetkisiz tenant restricted data; tenant ID spoof; session switch stale cache; cross-zone search/export; internal Hermes memory cross-tenant; customer role technical mutation; expired/revoked connector certificate; support JIT expiry; break-glass missing approval. Her biri API/DB seviyesinde deny olmalıdır; UI gizleme yeterli değildir.
