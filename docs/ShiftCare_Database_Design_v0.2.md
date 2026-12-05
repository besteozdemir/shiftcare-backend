# ShiftCare — Database Design Document

| Alan | Değer |
|---|---|
| Doküman kodu | SC-DBD-001 |
| Sürüm | 0.2 |
| Tarih | 04.12.2026 |
| Durum | Taslak teknik tasarım — uygulama öncesi |
| Hedef | Release 0.1 — ShiftCare backend ve frontend |
| DBMS | PostgreSQL |
| Veri erişimi | Node.js / Express.js / pg (parametreli SQL) |

## 1. Amaç, kapsam ve referanslar

Bu belge ilk sürümün mantıksal ve fiziksel veri modelini, bütünlük kurallarını ve uygulama katmanı sorumluluklarını tanımlar. Kaynaklar: `ShiftCare_SRS_v0.4.md` (özellikle bölüm 4–6, 10–11), `ShiftCare_Product_Backlog_v0.2.md` (US-01–08, TK-02/04), `ShiftCare_SAD_v0.2.md` (bölüm 2–6). Son kapsam kararı SAD ile uyumludur: yalnızca backend ve React web; ayrı NovaStore SQL ve Flutter işleri kapsam dışıdır. PostgreSQL ana ürünün parçasıdır.

Release 0.1: hemşire CRUD, vardiya ataması CRUD, üç vardiya türünün sabit referans verisi, temel veri bütünlüğü. Kısmi manuel çizelgeler saklanabilir; bunlar onaylı hastane çizelgesi değildir. İzin/talep, aylık çizelge, tatil takvimi, hesaplama raporları, otomatik planlama ve kullanıcı yetkilendirme sonraki sürümlere bırakılır. İsteğe bağlı backlog işlerini ayrıca onay almadan uygulama.

## 2. Tasarım kararları

| ID | Karar | Gerekçe |
|---|---|---|
| DB-ADR-01 | PostgreSQL, snake_case, sürümlü SQL migration | Kullanıcı tercihi ve sade bakım |
| DB-ADR-02 | Üç tablo: nurses, shift_types, shift_assignments | Kapsamı küçük tutmak, tekrarlı vardiya bilgisi saklamamak |
| DB-ADR-03 | ID: integer GENERATED ALWAYS AS IDENTITY | JavaScript ile basit sayısal kimlikler |
| DB-ADR-04 | Üç boolean uygunluk alanı | Üç sabit vardiya türü için basit veri modeli |
| DB-ADR-05 | Hizmet yılı integer, bilgi amaçlı | Kullanıcı tercihi; başlangıç tarihinden hesaplama şimdilik yok |
| DB-ADR-06 | Vardiya başlangıç günü DATE; zamanlar TIME WITHOUT TIME ZONE | Yerel iş takvimi Europe/Istanbul; ay ve gün sınırları |
| DB-ADR-07 | Referanslı hemşireyi pasife al; referanssız kaydı fiziksel sil | Geçmişi korurken CRUD gereksinimini karşılamak |
| DB-ADR-08 | Günlük kota tamamlanmış plan doğrulamasına bırakılır | Manuel kısmi kayıtlar yapılabilsin |
| DB-ADR-09 | Nöbet ertesi gün kontrolü ilk sürümde service katmanında | Doğrulanmış kesin kural, ay sınırında da geçerli |

TK-01’de PostgreSQL ve `pg` ile kalıcılık, referansa bağlı silme/pasife alma ve iki yönlü nöbet sonrası dinlenme kontrolü onaylandı. Diğer fiziksel tasarım kararları bu tasarımın parçasıdır. Uygulama veya migration henüz çalıştırılmadı.

## 3. ER diyagramı

```mermaid
erDiagram
    NURSES ||--o{ SHIFT_ASSIGNMENTS : receives
    SHIFT_TYPES ||--o{ SHIFT_ASSIGNMENTS : defines
    NURSES {
        integer id PK
        varchar first_name
        varchar last_name
        integer years_of_service
        boolean can_work_regular
        boolean can_work_extended
        boolean can_work_on_call
        boolean is_active
        timestamptz created_at
        timestamptz updated_at
    }
    SHIFT_TYPES {
        varchar code PK
        varchar name
        time start_time
        time end_time
        smallint duration_hours
        boolean ends_next_day
    }
    SHIFT_ASSIGNMENTS {
        integer id PK
        integer nurse_id FK
        varchar shift_type_code FK
        date shift_date
        timestamptz created_at
        timestamptz updated_at
    }
```

İlişkiler: nurses 1 → 0..N shift_assignments; shift_types 1 → 0..N shift_assignments. Her atama tam bir hemşire ve tam bir vardiya türüne bağlıdır. PK/FK dışında `UNIQUE(nurse_id, shift_date)` iş kuralı uygulanır. Ayrı görsel: `ShiftCare_ERD_v0.1.png`.

## 4. Data Dictionary — nurses

| Alan | PostgreSQL tipi | Kısıt / varsayılan | Açıklama |
|---|---|---|---|
| id | integer | PK, GENERATED ALWAYS AS IDENTITY | Teknik kimlik |
| first_name | varchar(100) | NOT NULL, CHECK (btrim(first_name) <> '') | Ad |
| last_name | varchar(100) | NOT NULL, CHECK (btrim(last_name) <> '') | Soyad |
| years_of_service | integer | NOT NULL, CHECK (years_of_service >= 0) | Hizmet yılı, optimizasyonda kullanılmaz |
| can_work_regular | boolean | NOT NULL | 08–17 uygunluğu |
| can_work_extended | boolean | NOT NULL | 08–21 uygunluğu |
| can_work_on_call | boolean | NOT NULL | 08–08 uygunluğu |
| is_active | boolean | NOT NULL, DEFAULT true | Aktiflik |
| created_at | timestamptz | NOT NULL, DEFAULT now() | Oluşturma zamanı |
| updated_at | timestamptz | NOT NULL, DEFAULT now() | Güncelleme zamanı; UPDATE sorgusunda now() |

- İsimler trim edilir; aynı isimli kişiler olabileceği için UNIQUE ad/soyad kısıtı yoktur.
- Uygunluklar açıkça true/false gönderilir; sessizce varsayılan çalışma izni verilmez. Aktif olup tüm uygunlukları false olan kaydı yasaklamak kullanıcı tarafından istenmedi; böyle biri hiçbir vardiyaya atanamaz. Sonradan kesinleştirilebilir.
- Statü/role alanı yok. Sorumlu hemşire normal planlama havuzuna kaydedilmez; ayrı Excel gösterimi OI-005 kapsamında açıktır.
- Personel kapasitesi kayıtların sayısından ve uygunluklardan hesaplanır. Sabit hemşire sayısı yoktur.
- Ek mesai, minimum saat, toplam saat ve nöbet sayısı burada kolon değildir; ilgili aylık atamalardan türetilir.

## 5. Data Dictionary — shift_types

| Alan | PostgreSQL tipi | Kısıt | Açıklama |
|---|---|---|---|
| code | varchar(1) | PK, CHECK (code IN ('M','U','N')) | Sabit vardiya kodu |
| name | varchar(60) | NOT NULL | Gösterim adı |
| start_time | time without time zone | NOT NULL | Yerel başlangıç |
| end_time | time without time zone | NOT NULL | Yerel bitiş |
| duration_hours | smallint | NOT NULL, CHECK (duration_hours IN (9,13,24)) | Mola düşülmeyen süre |
| ends_next_day | boolean | NOT NULL | Bitiş sonraki takvim gününde mi? |

Başlangıç migration'ında üç referans satırı:

| code | name | start_time | end_time | duration_hours | ends_next_day |
|---|---|---|---|---:|---|
| M | Normal mesai | 08:00 | 17:00 | 9 | false |
| U | Uzun mesai | 08:00 | 21:00 | 13 | false |
| N | 24 saat nöbet | 08:00 | 08:00 | 24 | true |

Tablo seviyesinde kod/saat/süre/bitiş günü kombinasyonlarının bu üç satırla uyumunu CHECK ile garanti et (OR ile üç tam kombinasyon). Kodlar ve süreler v0.1 boyunca değişmez. Uygulama üzerinden vardiya türü oluşturma/güncelleme/silme yoktur; yalnızca okuma ve seed. Böylece yanlış süre veya 08:00–08:00 için 0 saat üretilmez. İleride vardiya tanımları değişirse geçmiş süreleri değiştirmeyecek bir sürümleme/snapshot tasarımı gerekir.

## 6. Data Dictionary — shift_assignments

| Alan | PostgreSQL tipi | Kısıt / varsayılan | Açıklama |
|---|---|---|---|
| id | integer | PK, GENERATED ALWAYS AS IDENTITY | Atama kimliği |
| nurse_id | integer | NOT NULL, FK nurses(id) ON DELETE RESTRICT | Atanan hemşire |
| shift_type_code | varchar(1) | NOT NULL, FK shift_types(code) ON DELETE RESTRICT | Vardiya kodu |
| shift_date | date | NOT NULL | Vardiyanın başladığı yerel takvim günü |
| created_at | timestamptz | NOT NULL, DEFAULT now() | Kayıt zamanı |
| updated_at | timestamptz | NOT NULL, DEFAULT now() | Son güncelleme; UPDATE sorgusunda now() |

Tablo kısıtı: `CONSTRAINT uq_shift_nurse_date UNIQUE (nurse_id, shift_date)`.

- Aynı kişi ve tarih için tek atama; farklı hemşireler aynı gün çalışabilir. ID değişmez. PUT ile nurse_id, shift_type_code ve shift_date değişebilir; bütün kontroller tekrar çalışır. Başarısız değişiklik önceki veriyi korur.
- `shift_date` bir başlangıç tarihidir. N 31 Aralık 08:00'de başlarsa 1 Ocak 08:00'de biter; veri tabanına ikinci bir atama girilmez. İlgili ayın başlangıç tarihli atamaları filtrelenebilir. Saatlerin iki aya nasıl dağıtılacağı OI-006 olarak açık kalır.
- API tarihleri ISO `YYYY-MM-DD` string olarak alır/gönderir. pg DATE dönüşümünde yerel zaman kaymasını önlemek için DATE'i string olarak oku (örn. sorguda `shift_date::text` veya date type parser). Geçerli tarih ve ISO biçimini service/API katmanı doğrular; timestamp'a gereksiz dönüştürme yoktur.
- `created_at` ve `updated_at` iş günü değildir; UTC ISO timestamp olarak iletilebilir. `duration_hours` atamaya tekrar yazılmaz; shift_types ile JOIN edilir.

## 7. Veri bütünlüğü ve iş kuralları

| Kural | DB katmanı | Service katmanı | Hedef |
|---|---|---|---|
| FR-001/006/023, NFR-002: geçerli personel | NOT NULL, CHECK | Trim, tip ve uzunluk kontrolü | 0.1 |
| BR-007: uygunluk | FK (varlık) | M/U/N → ilgili boolean true | 0.1 |
| BR-010: aktif hemşire | is_active | Yeni ve güncellenen atamada aktif olmalı | 0.1 |
| BR-008: aynı gün tek atama | UNIQUE(nurse_id, shift_date) | Anlaşılır çakışma hatası | 0.1 |
| BR-005: N sonrası dinlenme | Tarih ve FK verileri | Önceki gün N ise reddet; yeni/güncellenen N ise sonraki gün atama varsa reddet | 0.1 |
| BR-011/012: sorumlu hariç | Statü kolonu yok | Yalnızca normal hemşire kayıtları planlanır | 0.1 |
| BR-013: mola düşülmez | Sabit süreler | JOIN üzerinden kullan | 0.1 |
| BR-001–004/009: günlük kota ve tatil | — | Nihai çizelge doğrulamasında | 0.2–1.0 |
| BR-006: izin | — | İzin modülünde | Sonraki sürüm |
| BR-014–020/022: denge ve tercihler | — | Planlama motorunda | 1.0 |
| BR-021/023/024: saat ve kıdem | Hizmet yılı alanı | Ay bazlı hesaplama; kıdem etkisiz | 0.2–1.0 |

Kısmi manuel atamada 14 kişinin henüz tamamlanmamış olması kayıt hatası değildir. Günlük kesin kotalar, onaylanmış plan öncesi doğrulanacaktır; v0.1 onaylama işlevi sunmaz. Aylık minimum saat altında kayıtlar da taslak olarak tutulabilir. Gerçek personel planlamasında mevzuat/kurum kuralları ve açık noktalar doğrulanmalıdır.

### 7.1 Eşzamanlı işlemler ve transaction

Aynı hemşireye ait yazma işlemlerini serialize etmek için service bir pg transaction client kullanır, nurses satırını `SELECT ... FOR UPDATE` ile kilitler, aktiflik/uygunluk ve önceki/sonraki gün kontrollerini aynı transaction içinde yapar, atamayı yazar ve commit eder. Hemşire silme/pasife alma ve uygunluk güncelleme de aynı hemşire kilidini alır. Bir atama başka hemşireye taşınırsa iki hemşire satırı ID sırasıyla kilitlenir. Atamanın eski hemşiresi/tarihi kilit beklerken değişmişse güncel atama tekrar okunur ve işlem gerekirse rollback/retry edilir; tüm yazma yolları aynı kilitleme protokolünü izlemelidir. UPDATE kontrolünde mevcut atamanın kendi ID'sini dışla. Vardiya silme de ilgili hemşireyi kilitler; atama yeniden okunur. Hata durumunda rollback, finally ile client release. DB UNIQUE/FK son savunmadır; çapraz satır kontrollerini CHECK ile yapmaya çalışma. Doğrudan DB yazmaları bu service kontrollerini atlayabilir; gerçek kullanımdan önce ek DB koruması ve erişim sınırları değerlendirilecektir.

### 7.2 Silme ve geçmişin korunması

- Hemşire referanssız ise DELETE fiziksel silme; referanslı ise `is_active=false`, geçmiş atamalar korunur. FK ON DELETE RESTRICT yanlışlıkla zincirleme silmeyi engeller.
- Pasif kişi yeni atama seçeneklerinde yer almaz. Eski atamalar listelenebilir ve silinebilir. Pasif kişinin atamasını yeniden yazarken normal aktiflik kontrolü uygulanır; aktif başka kişiye taşınabilir.
- Uygunluk veya isim değişikliği eski atamaları otomatik değiştirmez/silmez. Eski atamalarda isim ve hizmet yılı güncel kayıttan okunur; tarihsel snapshot v0.1 kapsamında yoktur. Mevcut taslak atamaların yeni uygunlukla çelişmesi mümkünse kullanıcıya ileride raporlanmalı; v0.1 onay sunmaz. Gerçek kullanımda geçmiş/draft ayrımı kesinleştirilmeli.
- Vardiya ataması hatalıysa fiziksel silinebilir. Audit/versiyonlu çizelge onayı sonradan eklenecek.
- API DELETE yanıtları `204` fiziksel silme ve `200 action=deactivated` pasife alma olarak tanımlanır. Pasif kayıt filtreleri için güncel API Specification belgesi geçerlidir.

## 8. Index ve sorgu tasarımı

PK ve UNIQUE kısıtları PostgreSQL tarafından indexlenir. `(nurse_id, shift_date)` bileşik unique index aynı hemşirenin gün sorguları ve FK referans kontrolünü destekler. İlk sürüm için ek `CREATE INDEX idx_shift_assignments_date ON shift_assignments (shift_date);` önerilir; tarih aralığı sorguları için. `shift_type_code` küçük ve sabit referans tablosuna bağlı, ilk sürümde ek index şart değil. Ölçüm olmadan gereksiz index oluşturma.

Örnek ay filtresi (Should): `WHERE shift_date >= $1::date AND shift_date < $2::date` (ayın ilk günü, sonraki ayın ilk günü). Liste sorgusu hemşire ve tür tablosuna JOIN yapar; duration ve adları türetir. Sorgular parametreli olmalı; kullanıcı verisini SQL string içine birleştirme.

## 9. Migration, seed ve yapılandırma planı

```text
shiftcare-backend/
  database/
    migrations/
      001_create_nurses.sql
      002_create_shift_types.sql
      003_create_shift_assignments.sql
      004_seed_shift_types.sql
    seeds/
      demo_data.sql
  src/config/db.js
  .env.example
  docs/
    ShiftCare_Database_Design_v0.2.md
    ShiftCare_ERD_v0.1.png
```

- Bu belge tasarımdır; yukarıdaki migration dosyaları henüz oluşturulmadı. Sıralı migration runner ve uygulanan sürümlerin takibi kurulum görevinde belirlenir. Başarısız migration transaction ile rollback edilir; çalıştırılmış migration değiştirilmez, yeni migration eklenir. Yerel PostgreSQL portu `5432`. Geliştirme veritabanı için `shiftcare`, ayrı test veritabanı için `shiftcare_test` adları önerilir.
- `DATABASE_URL` ortam değişkeni, pg Pool, `.env.example` yalnızca placeholder. Gerçek parolalar, .env, dump ve gerçek kişi bilgileri GitHub'a eklenmez. Ayrı test/demo veritabanı kullanılır. DB'ye frontend doğrudan erişmez. Hosting sağlayıcısı açık.
- Demo seed sentetik hemşireler ve geçerli atamalardan oluşur; seed tekrar çalıştırıldığında veri çoğaltmamalı veya mevcut kullanıcı kayıtlarını silmemelidir. Demo verileri zorunlu referans seed'inden ayrı tutulur.

## 10. Gelecek sürümler (mantıksal taslak; şimdi oluşturma)

```mermaid
erDiagram
    NURSES ||--o{ SHIFT_ASSIGNMENTS : receives
    SHIFT_TYPES ||--o{ SHIFT_ASSIGNMENTS : defines
    NURSES ||--o{ LEAVES : has
    NURSES ||--o{ PREFERENCES : submits
    SCHEDULES ||--o{ SHIFT_ASSIGNMENTS : groups
```

| Varlık | Amaç | Hedef |
|---|---|---|
| leaves | Kesin izin aralıkları | 0.2 |
| preferences | Çalışma/çalışmama talepleri | 0.2 |
| schedules | Ay/yıl, taslak/onay ve gerekirse plan versiyonu | 0.2–1.0 |
| holiday_calendar | Tatil tarihi ve hedef saati azaltan saat | 0.2 |
| staffing_requirements | Haftanın günü ve vardiya türüne göre ihtiyaç | 1.0 |
| users | Sorumlu kullanıcının kimlik ve erişim bilgileri; hemşire statüsü değildir | Gerçek kullanım öncesi |

Gelecekte birden çok çizelge versiyonu saklanırsa `UNIQUE(nurse_id, shift_date)` kısıtının schedule_id içeren versiyona taşınması, migration/backfill ve çakışma doğrulaması gerekir. Şimdiden boş tablolar veya belirsiz sütunlar oluşturma.

## 11. Aylık çalışma hesabı (gelecek sürüm)

- M = 9, U = 13, N = 24 saat; mola düşülmez. Minimum = hafta içi gün sayısı × 8 − hafta içine denk gelen resmi tatil saatleri. Minimum üstüne çıkılabilir. Ek mesai = max(0, toplam − minimum); her ay bağımsız. Hizmet yılı dağılımı etkilemez.
- Minimum/toplam/ek/eksik saat ve nöbet sayısı v0.1 nurses alanı değildir; aylık çizelgeye göre hesaplanır. Ayı aşan nöbetin saat paylaşımı, izin ve yarım gün tatil etkisi, gerçekleşen-planlanan ayrımı ve çalışma üst sınırları SRS açık konularıdır. Şimdilik tam aylık mesai hesaplama veya bordro sonucu üretme.

## 12. Veri tabanı kabul ve test senaryoları

| Test | Beklenen |
|---|---|
| DBT-01 Geçerli hemşire ekle | Benzersiz ID, aktif varsayılanı, zorunlu alanlar |
| DBT-02 Boş isim / negatif hizmet yılı | Reddedilir |
| DBT-03 Üç vardiya türünü oku | M=9, U=13, N=24; N sonraki gün biter |
| DBT-04 Olmayan hemşire/tür ile atama | Reddedilir |
| DBT-05 Pasif/uygun olmayan hemşireye atama | Service reddeder |
| DBT-06 Aynı hemşire/tarih ikinci atama | UNIQUE reddeder; eşzamanlı isteklerde de tek kayıt |
| DBT-07 N sonrası ertesi gün atama (ay sınırı dahil) | Service reddeder |
| DBT-08 Ertesi gün ataması varken önceki güne N ekle | Service reddeder |
| DBT-09 Atamayı güncelle; kendi kaydı / çakışma | Kendi kaydı çakışma değildir; başka çakışma rollback |
| DBT-10 Referanslı hemşireyi kaldır | Pasif, eski atama korunur; doğrudan fiziksel silme FK ile engellenir |
| DBT-11 Referanssız hemşireyi kaldır | Fiziksel silme |
| DBT-12 Vardiya silme | İlgili kayıt silinir, diğerleri korunur |
| DBT-13 ISO tarih ve ay filtresi | Gün kayması yok; ay sınırı doğru |
| DBT-14 Aynı hemşireye eşzamanlı N ve ertesi gün M | Transaction protokolü iki geçersiz atamayı birlikte kaydetmez |

Testler planlanmıştır; henüz PostgreSQL üzerinde yürütülmemiştir. Postman kanıtları geliştirme sonrası alınır.

## 13. Codex uygulama talimatları

1. Güncel SRS, SAD, Backlog ve bu belgeyi oku. Son kapsam değişikliğini uygula (SQL eğitimi ve Flutter hariç).
2. HTTP yanıtları için güncel API Specification belgesini kullan. Bu belge ile çelişen karar için açıklama iste.
3. Şu aşamada yalnızca üç tabloyu ve zorunlu referans verisini tasarla. Migration/test uygulaması ilgili backlog görevi verildiğinde başlatılsın.
4. SQL'i repository'de, iş kurallarını service'de, HTTP yönetimini controller'da tut. pg Pool ve parametreli sorgu kullan; çapraz kayıt işlemlerinde transaction ve kilitleme kurallarına uy.
5. Gerçek isim, veri, sır, hastane verisi kullanma. Sonraki sürümleri ve açık iş kurallarını kendi başına kodlama.
6. Yapılan değişiklikleri ve çalıştırılan/çalıştırılamayan testleri raporla. Başarısız kontrolleri tamamlanmış gösterme.

## 14. Açık konular ve sonraki adım

- SRS OI-001–010, OI-012–014, özellikle ay sınırı saat paylaşımı, tatil/izin indirimi, hizmet yılının kurum/meslek tanımı ve gerçek kullanım koşulları açık. Hizmet yılı için v0.1 manuel tam sayı seçildi.
- OI-011 (**Closed**). Proje sahibi, eğitmenin backend eğitim tesliminde TaskFlow yerine ShiftCare senaryosuna izin verdiğini bildirdi.
- API ve frontend tasarımı ilgili güncel belgelerde. Hosting kararı açık. Veritabanı kurulumu ve migration çalıştırılması ilgili uygulama görevinde yürütülecek.

## 15. Sürüm geçmişi

| Sürüm | Tarih | Değişiklik |
|---|---|---|
| 0.1 | 04.12.2026 | İlk fiziksel PostgreSQL tasarımı, ERD ve migration planı. |
| 0.2 | 04.12.2026 | TK-01. PostgreSQL ve pg kararı, yerel port ve iki yönlü dinlenme kontrolü kayda alındı. Personel silme ve pasife alma API referansı güncellendi. |
| 0.2 | 05.12.2026 | Proje sahibinin bildirdiği eğitmen teyidiyle OI-011 durumu güncellendi. |
