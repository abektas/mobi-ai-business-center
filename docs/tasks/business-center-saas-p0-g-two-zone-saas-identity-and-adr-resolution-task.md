# P0-G — İki Alanlı Business Center, Kimlik ve ADR Çözümleme

**Görev ID:** BC-SaaS-P0-G  
**Öncelik:** P0 — Mimari karar hazırlığı  
**Durum:** READY_FOR_HERMES  
**Bağımlılıklar:** Ürün planı §2–§5, §9, §13–17; P0-C; hizalama raporu C-01…C-11 ve ADR önerileri.

## 1. Amaç

Tek Mobi AI Business Center SaaS ürünü içindeki iki ayrı çalışma alanının mimari, kimlik, rol, oturum, API ve veri erişim sınırlarını kesinleştir. Mevcut mimari kararları sessizce değiştirme; ADR-11…ADR-14 önerilerini kanıt ve alternatiflerle değerlendirerek karar sahibine sun.

## 2. İki ayrı alan

### A. Müşteri çalışma alanı
- Yalnızca kendi tenant'ına ait ajan, görev, workflow, onay, maliyet, rapor ve servis taleplerini görür.
- Görev/talimat oluşturabilir ve izinli onayları verebilir.
- Teknik ajan kurulumunu, model/MCP ayarlarını, rol/politika veya manifestleri değiştiremez.
- İzinli görev için iptal/durdurma isteği gönderebilir; talep ve doğrulanmış yürütme sonucu ayrı gösterilir.

### B. Mobi AI Yönetim Konsolu
- Yalnızca yetkili Mobi AI personeli ve iç Hermes ajanları erişir.
- Tenant onboarding, lisans, kurulum envanteri, sürüm/health, müşteri talepleri, servis/SLA, iç Hermes görevleri, GitHub/CI/release, maliyet ve audit görünümü sağlar.
- Müşteri alanından ayrı kimlik, rol, oturum ve API yetkileri kullanır.
- Keyfi müşteri shell/terminal/DB/dosya sistemi erişimi sağlamaz.

## 3. Kimlik ve erişim çözümlemesi

Mevcut ADR-002 müşteri OIDC birincil / yerel hesap yedek yaklaşımı ile merkezi SaaS kimlik ihtiyacını karşılaştır:
- Merkezi SaaS login ve tenant üyeliği.
- Müşteri IdP/OIDC/SAML federasyonu seçeneği.
- Mobi AI personel kimliği ve MFA.
- Müşteri tenant kullanıcı kimliği, rol ve MFA.
- Oturumun tenant ve çalışma alanı bağlamı.
- Tenant switch ve personel/müşteri rol çakışması.
- Provisioning/deprovisioning, davet, hesap kurtarma ve offboarding.
- Service identity, connector certificate ve agent identity'nin insan kimliğinden ayrılması.
- Break-glass erişiminin gerekçeli, süreli, insan onaylı ve audit'li olması.

Tek bir kimlik sağlayıcı kullanılması, personel ve müşteri yetkilerinin birleşmesi anlamına gelmemelidir. Müşteri şifreleri Mobi AI'ya görünür hâle gelmemelidir.

## 4. ADR incelemesi

ADR-11 Merkezi Business Center arayüzü, ADR-12 iç Hermes organizasyonu, ADR-13 müşteri ilişkileri ajanı, ADR-14 iki alanlı yönetim modeli ve ADR-001/ADR-002 ek notları için:
- Mevcut kararın tam metni ve kapsamı.
- Çelişki veya genişletme gerekçesi.
- Alternatifler ve trade-off'lar.
- Güvenlik/tenant/data-boundary etkisi.
- MAI-01 etkisi.
- Geri dönüş ve geçiş planı.
- Karar sahibi ve onay gereksinimi.

ADR önerilerini **Accepted** olarak işaretleme; yalnızca yetkili insan kararıyla kabul edilir. Eski ADR'leri onaysız değiştirme.

## 5. Test ve tehdit modeli

En az şu negatif testleri tarif et:
- Müşteri kullanıcısının Mobi AI personel alanına erişmesi.
- İç Hermes'in tenant dışı müşteri hafızasını okuması.
- Müşteri tenant'ının başka tenant ID göndererek veri elde etmesi.
- Mobi AI personel hesabının yetkisiz müşteri verisini görmesi.
- Oturum/tenant değişiminde cache, search, queue veya log sızıntısı.
- Müşteri rolüyle teknik ajan değişikliği yapma.
- Merkezden PDP kararını atlayan talimat.
- Süresi dolmuş veya başka tenant'a ait onay/sertifika kullanımı.

## 6. Kapsam dışı

- Kimlik sağlayıcı, DB/RLS, API, UI veya altyapı uygulaması.
- Gerçek kullanıcı hesabı veya müşteri IdP bağlantısı.
- ADR'leri onaysız kabul etme veya mevcut mimariyi sessizce değiştirme.
- D-01/D-01.1 kapsamına müdahale.

## 7. Teslimatlar

- `docs/architecture/business-center-two-zone-access-model.md`
- `docs/architecture/business-center-identity-and-session-model.md`
- ADR-11…ADR-14 için karar taslakları veya mevcut ADR dosyasına yalnızca öneri niteliğinde ek.
- Threat/test matrix ve migration planı.

## 8. Kabul kriterleri

- Müşteri alanı ile Mobi AI personel alanı kimlik, rol, oturum, API ve veri erişiminde ayrıdır.
- Tenant bağlamı istemcinin serbestçe belirlediği bir değer değildir.
- ADR-001/ADR-002 çelişkileri kanıtlı ve seçenekli biçimde ele alınmıştır.
- ADR-11…ADR-14 kabul edilmiş gibi gösterilmemiştir.
- Güvenlik negatif testleri tanımlanmıştır.
- P0-C ile tutarlılık sağlanmış veya açık çelişki listesi üretilmiştir.
- Yalnızca dokümantasyon teslim edilmiştir.