# Business Center ↔ MAI-01 / Workers Entegrasyon Sözleşmesi

**Durum:** PROPOSAL — insan mimari kararı bekliyor  
**İlgili görev:** BC-SaaS-P0-D  
**Sahiplik:** Business Center deposu SaaS/control-plane sözleşmesi; Workers deposu PDP/manifest/policy sözleşmesi.

## 1. Ürün ve güven sınırı

Business Center merkezi SaaS kontrol düzlemi ve kullanıcı arayüzüdür. MAI-01 / Workers müşteri ortamında çalışan politika ve güvenlik bileşenidir. Depolar ayrı kalır; entegrasyon sürümlenmiş, dar ve test edilebilir sözleşmeyle kurulur.

Müşteri başına ayrı Hermes/Workers çalışma ortamı; ayrı OS/container, DB, token dizini, sır alanı, hafıza ve audit alanı. Hermes profili tek başına tenant güvenlik sınırı değildir.

## 2. Yetki ilkeleri

- Her müşteri tarafı eylemi yürütülmeden önce yerel PDP'den geçer.
- PDP tek politika otoritesidir. Business Center, API gateway, Hermes Yönetici veya uzman ajan PDP kararını override edemez.
- `DENY`: eylem başlamaz.
- `REQUIRE_APPROVAL`: eylem kuyruğa alınır; onay verilmesi eylemi otomatik çalıştırmaz, PDP tekrar değerlendirme yapar.
- Danışman stop'u normal iş yürütmesini durdurur. Stop'u kaldırma yalnızca MAI-01'de tanımlı önceden yetkili insan reversal sürecidir.
- Merkez yalnızca istek iletir; eylemin izinli olup olmadığına müşteri tarafındaki PDP karar verir.

## 3. Önerilen komut sözleşmesi

İmzalı zarf:
- `schema_version`, `message_id`, `tenant_binding`, `issued_at`, `expires_at`, `nonce`
- `command_type`, `task_id`, `agent_id`, `manifest_version`, `correlation_id`
- `payload_digest`, `signature_key_id`, `signature`

Kurallar:
- İmza, tenant bağlama, süre ve nonce müşteri connector'ında doğrulanır.
- Nonce/message_id tekrar kullanımı reddedilir; replay cache tenant-bound ve süreli olur.
- Tenant kimliği yalnızca istemci payload'ından kabul edilmez; sertifika/kimlik ve müşteri tarafı kayıtla eşleşmelidir.
- Bilinmeyen schema/command sürümü fail-closed reddedilir.
- İmza doğrulama başarısızsa PDP çağrısından önce komut reddedilir; imzalı komut da PDP izni olmadan yürütülmez.

## 4. PDP istek/yanıt modeli

PDP isteği, mevcut `mobi_platform.policy.Request` ve manifest/state sözleşmesine uyarlanmalıdır. Alanlar:
- `request_id`, `tenant_id`, `agent_id`
- `action`, `resource`, `task_id`, `correlation_id`
- `manifest_version`, `manifest_digest`
- `estimated_cost`, varsa `approval_id`
- `requested_at`, `delegated_from`, `tool_action`, `tool_resource`

PDP cevabı:
- `verdict`: ALLOW / DENY / REQUIRE_APPROVAL
- `rule_id`, `reason_code`, `decision_id`
- `approval_required`, `approval_scope`, `approval_expires_at`
- `policy_version`, `manifest_digest`, `decided_at`

Bu alanlar taslak entegrasyon alanlarıdır; Workers kaynak API'sinin birebir mevcut alanları oldukları iddia edilmez.

## 5. Olay ve telemetri sözleşmesi

Müşteri tarafı connector merkeze yalnızca allowlist'teki alanları gönderir:
- tenant-scoped opaque agent/task/event IDs
- event type, state transition, timestamps
- PDP verdict + rule code (gerekli olduğunda, içeriksiz)
- approval state ve reference
- model/provider, token sayısı ve maliyet tutarı/para birimi (müşteri politikası izin verirse)
- health/version/heartbeat, retry ve connection state
- güvenli, redakte edilmiş hata kategorisi

Gönderilmez: prompt, ham yanıt, dosya, e-posta/CRM/ERP içeriği, özel hafıza, sırlar, MCP/OAuth tokenları, restricted belge parçaları.

Her telemetri alanı veri sınıfı, amaç, saklama, erişim ve müşteri izniyle eşlenir. İzin listesinde olmayan alan varsayılan olarak reddedilir.

## 6. Bağlantı ve teslimat

- Bağlantıyı müşteri connector'ı başlatır: tenant-bound outbound mTLS.
- Sertifika tenant ve connector instance'a bağlanır; rotasyon/iptal prosedürü gerekir.
- Olaylar `event_id` ile idempotent olmalı; sıralama `tenant_id + aggregate_id + sequence` ile doğrulanmalı.
- Retry exponential backoff ve bounded queue kullanır; tekrar teslimat duplicate etki yaratmaz.
- Bağlantı kesintisinde olaylar müşteri tarafında şifreli kuyrukta tutulur; kritik komutlar süresi dolduğunda reddedilir.
- Merkezden müşteri ağına genel inbound bağlantı veya arbitrary remote command kanalı açılmaz.

## 7. Stop, onay ve iptal semantiği

Müşteri iptal isteği, connector'a ulaşması, PDP'nin kararı ve fiili durdurma ayrı olaylardır. İptal talebi kabul edildi diye dış sistemdeki yan etki geri alınmış sayılmaz.

Danışman stop'u:
1. müşteri ortamında PDP state'inde etkinleşir;
2. normal yürütme yollarını kapatır;
3. Business Center'a yalnızca izinli stop metadata'sı bildirilir;
4. Yönetici/operatör/müşteri stop'u kaldıramaz;
5. reversal önceden yetkili insan kimliği ve scoped approval ile MAI-01 üzerinden yapılır.

## 8. Hata davranışı

- PDP erişilemiyor: fail-closed, eylem başlamaz.
- Manifest süresi/versiyonu geçersiz: DENY.
- İmza/tenant mismatch/replay: reddet ve güvenlik olayı kaydet.
- Onay süresi dolmuş/kapsam uyuşmuyor: DENY veya yeni approval request.
- Olay merkezi ulaşılamıyor: müşteri tarafı şifreli queue; eylem politikası gereği gerekirse durur.
- Kısmi/timeout sonucu: yürütme durumu UNKNOWN olarak gösterilir; otomatik başarı/iptal varsayılmaz.

## 9. Sürümleme ve sahiplik

- API/event schema semver ile sürümlenir; unknown major fail-closed.
- Workers tarafı: PDP request/decision semantics, manifest/policy version ve decision audit.
- Business Center tarafı: signed envelope transport, tenant registry binding, allowed telemetry ingestion, UI projections.
- Connector tarafı: müşteri ortamında; komut doğrulama, PDP çağrısı, olay kuyruğu ve teslimat.
- Her release manifest/contract compatibility matrix ile yayınlanır; rollback eski güvenlik politikasını sessizce etkinleştiremez.

## 10. Zorunlu entegrasyon testleri

Cross-tenant cert, wrong tenant, expired command, replay nonce, unknown schema, PDP timeout, DENY, REQUIRE_APPROVAL, Advisor stop, expired approval, duplicate event, out-of-order event, disconnected queue, restricted-data egress, credential redaction, rollback downgrade.

**Açık karar:** Bu sözleşme öneridir. Workers kaynak dalı/release seçimi, API transport implementasyonu ve insan onayı olmadan production contract değildir.
