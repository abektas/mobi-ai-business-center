# Business Center — Kimlik ve Oturum Modeli

**Durum:** PROPOSAL — ADR kararı bekliyor

## 1. Kimlik türleri

- Müşteri insan kimliği: müşteri IdP OIDC/SAML veya kontrollü yerel fallback.
- Mobi AI personel kimliği: ayrı staff identity ve zorunlu MFA önerisi.
- Hermes agent identity: tenant + agent + manifest version'a bağlı.
- Connector identity: tenant ve runtime instance'a bağlanan sertifika/anahtar.
- Service identity: servisler arası dar audience/scope.
- Human approval identity: doğrulanmış insan hesabı ve scoped approval record.

Bu kimlikler birbirinin yerine kullanılamaz.

## 2. Oturum iddiaları

Her oturum server-side doğrulanmış subject, zone, tenant membership, role/scope, auth strength, issued_at, expires_at, session ID ve revocation state taşır. Staff session müşteri session'ına çevrilemez; müşteri session staff route'a yükseltilemez.

## 3. Provisioning / deprovisioning

Davet, tenant üyeliği, rol ataması, MFA, IdP bağlantısı, hesap kurtarma, personel ayrılışı, müşteri offboarding ve sertifika iptali için lifecycle tanımlanmalıdır. Yetki değişiklikleri mevcut oturumlara anında/ölçülebilir biçimde yansıtılmalıdır.

## 4. Break-glass

Yalnızca belgelenmiş olay, amaç, kapsam, süre, talep eden, onaylayan ve audit kaydıyla. Varsayılan kapalı. Break-glass müşteri restricted içeriğini otomatik açmaz; her veri erişimi ayrıca yetki ve MAI-01 kontrolüne tabidir.

## 5. ADR çözümleme notu

ADR-002 müşteri OIDC birincil, yerel hesap yedek yaklaşımını belirtir. Yeni merkezi SaaS oturumu bunun yerine geçirilmemelidir; merkezi session broker'ın müşteri IdP federasyonu ve tenant membership'i nasıl taşıdığı seçenekli ADR olarak karara sunulur. ADR-11…ADR-14 yalnızca PROPOSAL'dır; yetkili insan onayı olmadan ACCEPTED yapılmaz.
