# Müşteri Talep Yaşam Döngüsü

**Durum:** PROPOSAL — insan onayı bekliyor

## 1. Akış

`Alındı → sınıflandırıldı → eksik bilgi bekleniyor → iç kuyruğa aktarıldı → yetki/PDP kontrolü → çözüm/kanıt → müşteri bilgilendirildi → kapatıldı`

## 2. Durumlar

| Durum | Anlam |
|---|---|
| RECEIVED | Talep kayda alındı |
| NEEDS_INFO | Eksik bilgi müşteri yanıtını bekliyor |
| TRIAGED | Kategori/öncelik/etki belirlendi |
| ROUTED | İç uzman kuyruğuna aktarıldı |
| APPROVAL_REQUIRED | İnsan/MAI-01 onayı bekliyor |
| IN_PROGRESS | Yetkili iş başladı |
| BLOCKED | Güvenlik, bağımlılık veya müşteri girdisi engeli |
| RESOLVED | Çözüm ve kanıt hazır |
| CUSTOMER_NOTIFIED | Müşteriye izinli kanaldan bilgi verildi |
| CLOSED | Yetkili kapatma tamamlandı |
| REJECTED / CANCELLED | Gerekçeli ret/iptal |

## 3. Zorunlu alanlar

Request ID, tenant, opened_by, channel, created_at, category, priority, business_impact, urgency, target_date, owner_queue, status, related_task_id, approval_ref, evidence_ref, customer_visibility, data_class, retention_class, updated_at.

## 4. Ayrı tutulacak olaylar

- Müşterinin iptal talebi.
- İç görevin iptal edilmesi.
- Connector'ın durdurma komutunu alması.
- PDP'nin durdurma kararı.
- Fiili yürütmenin durduğu doğrulaması.
- Dış sistemdeki yan etkinin geri alınması.

Bunlar tek bir "cancelled" durumuna indirgenemez. Belirsiz sonuç UNKNOWN olarak gösterilir.

## 5. SLA ve iletişim

SLA hedefleri sözleşme/servis planında belirlenir; bu belge uydurma saat veya süre koymaz. Müşteri bildirimleri iletişim izin matrisine bağlıdır. Ticari taahhüt, fiyat/sözleşme, güvenlik olayı ve kritik şikâyet yetkili insan onayı ister.
