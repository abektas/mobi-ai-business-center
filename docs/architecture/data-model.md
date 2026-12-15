# Veri Modeli

**Aşama:** 2 · **Durum:** `PROPOSAL` · **Tarih:** 2026-12-15

> İki ayrı şema vardır ve karışmaz:
> **Kontrol düzlemi** (`control`) — Mobi AI'nın tuttuğu meta veri, müşteri içeriği **yok**.
> **Veri düzlemi** (`tenant`) — müşterinin kendi ortamındaki tam veri.
> İki şema aynı veritabanı sunucusunda bile durmaz (ADR-001, ADR-003).

---

## 1. Kontrol düzlemi şeması — `control`

Mobi AI'nın müşteri hakkında bilmesi gereken **asgari** veri.

```sql
customer
  id                uuid pk
  name              text not null
  sector            text                      -- mobilya, metal, ...
  deployment_kind   text not null             -- vps | onprem | managed
  hermes_version    text                      -- raporlanan sürüm
  created_at        timestamptz not null
  status            text not null             -- active | suspended | offboarding | closed

installation
  id                uuid pk
  customer_id       uuid fk -> customer
  region            text
  deployed_version  text not null
  deployed_at       timestamptz not null
  health_state      text not null             -- ok | degraded | down
  last_seen_at      timestamptz

license
  id                uuid pk
  customer_id       uuid fk
  plan              text not null
  seats             int not null
  agents_allowed    int not null
  valid_from        date not null
  valid_until       date not null

health_sample                        -- toplu, anonim metrik
  id                bigserial pk
  installation_id   uuid fk
  at                timestamptz not null
  agent_count       int
  task_count_24h    int
  error_rate        numeric(5,4)
  model_cost_usd    numeric(12,4)

support_grant                        -- break-glass (ADR-010)
  id                uuid pk
  customer_id       uuid fk
  scope             jsonb not null           -- meta | task:<id> | logs
  granted_by        text not null            -- müşteri owner kimliği
  granted_at        timestamptz not null
  expires_at        timestamptz not null
  revoked_at        timestamptz
  session_log       jsonb                    -- her erişilen uç

support_ticket
  id                uuid pk
  customer_id       uuid fk
  opened_by         text
  subject           text not null
  state             text not null
  opened_at         timestamptz not null
  closed_at         timestamptz
```

**Yasak:** `control` şemasında müşteri belgesi, görev metni, müşteri kişi verisi, kimlik
bilgisi, model istem/yanıt içeriği **tutulmaz**. CI'da şema testi bunu doğrular.

---

## 2. Veri düzlemi şeması — `tenant`

### 2.1 Kimlik ve yetki

```sql
human_user
  id                uuid pk
  email             citext unique not null
  display_name      text not null
  idp_subject       text                      -- OIDC sub (yerel hesapta null)
  state             text not null             -- active | disabled
  created_at        timestamptz not null
  mfa_enrolled      boolean not null default false

role_assignment
  id                uuid pk
  user_id           uuid fk -> human_user
  role              text not null             -- owner|admin|approver|auditor|operator|viewer
  department        text                      -- null = tüm işletme
  granted_by        uuid fk -> human_user
  granted_at        timestamptz not null
  unique (user_id, role, department)

agent                                -- AI çalışanı
  id                uuid pk
  code              text unique not null      -- satis, uretim_planlama, ...
  name              text not null
  department        text
  org_role          text not null             -- manager | advisor | specialist
  manifest_version  int not null
  state             text not null             -- draft | testing | published | paused | retired
  model_policy      jsonb not null            -- sınıf -> model eşleşmesi
  created_at        timestamptz not null
  published_at      timestamptz

agent_manifest                       -- sürümlü, değiştirilemez
  agent_id          uuid fk -> agent
  version           int not null
  body              jsonb not null            -- görev, yetki, araç, kapsam, onay kuralları
  approved_by       uuid fk -> human_user
  approved_at       timestamptz not null
  checksum          text not null             -- sha256, PDP doğrular
  primary key (agent_id, version)

agent_scope                          -- PDP R13'ün dayanağı
  agent_id          uuid fk
  action            text not null             -- read|write|execute
  resource_pattern  text not null             -- crm:quote:*, erp:bom:*
  max_amount_usd    numeric(12,2)
  requires_approval boolean not null default false
  primary key (agent_id, action, resource_pattern)
```

### 2.2 Görev ve iş akışı

```sql
workflow
  id                uuid pk
  code              text unique not null
  name              text not null
  version           int not null
  definition        jsonb not null            -- task | gate | condition düğümleri
  state             text not null
  created_by        uuid fk -> human_user

task
  id                uuid pk
  workflow_id       uuid fk -> workflow          -- null = tek görev
  workflow_node     text
  title             text not null
  description       text
  created_by_type   text not null                -- human | agent
  created_by_id     uuid not null
  owner_agent_id    uuid fk -> agent
  department        text
  priority          text not null                -- low|medium|high|critical
  status            text not null                -- taslak..iptal (bkz. §3)
  start_at          timestamptz
  due_at            timestamptz
  started_at        timestamptz
  finished_at       timestamptz
  result            jsonb
  estimated_manual_minutes int                   -- zaman tasarrufu için, tahmin

task_dependency
  task_id           uuid fk
  depends_on_id     uuid fk
  primary key (task_id, depends_on_id)
  check (task_id <> depends_on_id)

task_transition                       -- izinli geçişler (veri, kod değil)
  from_status       text
  to_status         text
  allowed_role      text
  primary key (from_status, to_status, allowed_role)

task_event                            -- her geçiş, ekleme yönlü
  id                bigserial pk
  task_id           uuid fk
  at                timestamptz not null
  from_status       text
  to_status         text
  actor_type        text not null
  actor_id          uuid not null
  note              text
```

### 2.3 Onay

```sql
approval_request
  id                uuid pk
  task_id           uuid fk -> task
  action_id         text not null              -- PDP eylem sözlüğü
  scope             jsonb not null             -- {resource[], amount_usd}
  max_amount_usd    numeric(12,2)
  valid_until       timestamptz not null
  requested_by      uuid fk -> agent
  requested_at      timestamptz not null
  risk_level        text not null              -- low|medium|high|critical
  advisor_note      text                       -- Danışman değerlendirmesi
  evidence          jsonb                      -- belge, ekran, hesaplama
  state             text not null              -- pending|approved|rejected|info_needed|stopped|expired
  approver_user_id  uuid fk -> human_user
  decided_at        timestamptz
  decision_note     text
  consumed_at       timestamptz                -- tek kullanım (R14/R15)

approval_co_sign                      -- iki kişi kuralı
  approval_id       uuid fk
  user_id           uuid fk
  signed_at         timestamptz not null
  primary key (approval_id, user_id)
```

### 2.4 Politika durumu ve denetim

```sql
policy_state                          -- PDP'nin okuduğu durum (tek satır)
  id                int pk default 1
  global_stop      boolean not null default false
  advisor_stop     boolean not null default false
  advisor_stop_by  text
  advisor_stop_scope jsonb
  updated_at        timestamptz not null

audit_log                             -- yalnızca INSERT
  id                bigserial pk
  at                timestamptz not null
  actor_type        text not null              -- human|agent|system
  actor_id          uuid
  action            text not null
  resource          text
  decision          text                       -- allow|deny|n/a
  rule_id           text                       -- R01..R16
  reason            text
  correlation_id    uuid
  prev_hash         text not null
  row_hash          text not null              -- sha256(prev_hash || satır)
```

**Kurcalama koruması.** `audit_log` için veritabanı rolü yalnızca `INSERT` yetkisi taşır;
`UPDATE`/`DELETE` yok. Her satır bir öncekinin hash'ini taşır; günlük doğrulama işi zinciri
kontrol eder ve kopukluk varsa `critical` uyarı üretir.

### 2.5 Hafıza ve bilgi bankası

```sql
memory_entry
  id                uuid pk
  scope_level       text not null              -- company|department|agent|task
  scope_owner       text                       -- departman adı / agent_id / task_id
  kind              text not null              -- karar|deneyim|olgu|prosedur
  title             text not null
  body              text not null
  classification    text not null              -- public|internal|restricted
  created_by_type   text not null
  created_by_id     uuid not null
  created_at        timestamptz not null
  superseded_by     uuid fk -> memory_entry

document
  id                uuid pk
  title             text not null
  classification    text not null
  owner_department  text
  current_version   int not null
  state             text not null              -- draft|reviewed|published|archived|deleted
  created_at        timestamptz not null

document_version
  document_id       uuid fk
  version           int not null
  storage_key       text not null              -- nesne deposundaki yol
  checksum          text not null
  page_count        int
  uploaded_by       uuid
  uploaded_at       timestamptz not null
  primary key (document_id, version)

document_chunk                        -- RAG parçaları
  id                uuid pk
  document_id       uuid fk
  version           int not null
  page              int
  text              text not null
  embedding         vector(768)                -- pgvector veya Qdrant kimliği
  classification    text not null
```

### 2.6 Araç, beceri, entegrasyon, maliyet

```sql
skill
  id                uuid pk
  code              text unique not null
  name              text not null
  state             text not null              -- draft|testing|reviewed|approved|published|revoked
  source            text not null              -- local|third_party
  allowed_tools     jsonb not null             -- izin listesi
  egress_allow      jsonb                      -- izinli alan adları
  reviewed_by       uuid fk -> human_user
  checksum          text not null

integration
  id                uuid pk
  kind              text not null              -- api|webhook|mcp|smtp|calendar|crm|erp|db|browser
  name              text not null
  state             text not null              -- not_connected|connected|error|disabled
  credential_ref    text                       -- kasa yolu, sır değil
  scopes            jsonb
  last_check_at     timestamptz

credential_use                        -- her kasa kullanımı
  id                bigserial pk
  integration_id    uuid fk
  agent_id          uuid fk
  at                timestamptz not null
  action            text not null

model_usage
  id                bigserial pk
  task_id           uuid fk
  agent_id          uuid fk
  at                timestamptz not null
  model             text not null
  provider          text not null              -- local|cloud
  input_tokens      int not null
  output_tokens     int not null
  cost_usd          numeric(12,6) not null
  data_class        text not null              -- public|internal|restricted
```

---

## 3. Görev durum geçişleri

`task_transition` tablosunun başlangıç içeriği:

| Kaynak | Hedef | Kim yapabilir |
|---|---|---|
| taslak | planlandı | operator, admin, manager-agent |
| planlandı | çalışıyor | owner-agent |
| çalışıyor | başka çalışandan yanıt bekliyor | owner-agent |
| başka çalışandan yanıt bekliyor | çalışıyor | owner-agent |
| çalışıyor | insan onayı bekliyor | owner-agent, PDP (R14) |
| insan onayı bekliyor | çalışıyor | approver (onay) |
| insan onayı bekliyor | başarısız | approver (ret) |
| insan onayı bekliyor | süresi doldu | sistem |
| çalışıyor | danışman incelemesi bekliyor | advisor-agent |
| danışman incelemesi bekliyor | çalışıyor | advisor-agent |
| danışman incelemesi bekliyor | güvenlik durdurması | advisor-agent |
| çalışıyor | duraklatıldı | operator, admin, advisor-agent |
| duraklatıldı | çalışıyor | operator, admin |
| çalışıyor | başarılı | owner-agent |
| çalışıyor | uyarıyla tamamlandı | owner-agent |
| çalışıyor | başarısız | owner-agent |
| herhangi | iptal edildi | admin, owner |

Tanımsız geçiş → `409 Conflict` ve denetim kaydı. Geçiş tablosu **veridir**, kod değil:
değişikliği `owner` yapar, sürümü audit'e yazılır.

---

## 4. İndeksler ve kısıtlar

| Tablo | İndeks | Gerekçe |
|---|---|---|
| `task` | `(status, due_at)` | Geciken iş listesi |
| `task` | `(owner_agent_id, status)` | İş yükü |
| `approval_request` | `(state, valid_until)` | Süresi dolan onay taraması |
| `audit_log` | `(at desc)`, `(correlation_id)` | İnceleme |
| `memory_entry` | GIN `to_tsvector(body)` | Arama |
| `document_chunk` | HNSW `embedding` | RAG |
| `model_usage` | `(agent_id, at)` | Maliyet raporu |

Kısıtlar: `approval_request.max_amount_usd >= 0`; `model_usage.cost_usd >= 0`;
`task.due_at >= task.start_at` (ikisi de doluysa); `agent_manifest.version` tekilliği;
`audit_log` yalnızca ekleme.

---

## 5. Seed verisi ile gerçek veri ayrımı

Bugünkü prototip tek bir `demoData.ts` dosyasından besleniyor. Hedef mimaride:

| Ortam | Kaynak | Arayüzde işaret |
|---|---|---|
| `demo` | `seed/*.json` (kurgusal) | Her ekranda "DEMO MODU" şeridi |
| `staging` | Gerçek şema, sentetik veri | "Test ortamı" etiketi |
| `production` | Müşteri verisi | Etiket yok |

Kural: `demo` kaynağı `production` veritabanına **yazamaz** (ayrı DB, ayrı anahtar).
Arayüzde gösterilen her sayının kaynağı `demo | live` olarak taşınır; karışık gösterim yasak.
