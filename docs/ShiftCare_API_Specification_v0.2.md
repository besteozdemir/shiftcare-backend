# ShiftCare — REST API Specification

| Alan | Değer |
|---|---|
| Doküman kodu | SC-API-001 |
| Sürüm | 0.2 |
| Tarih | 04.12.2026 |
| Durum | Taslak sözleşme — henüz uygulanmadı/test edilmedi |
| Hedef | Release 0.1, Node.js + Express + React + PostgreSQL |
| Base URL (local) | http://localhost:3001/api/v1 |

## 1. Kapsam ve referanslar

Referanslar: `ShiftCare_SRS_v0.4.md`, `ShiftCare_Product_Backlog_v0.2.md`, `ShiftCare_SAD_v0.2.md`, `ShiftCare_Database_Design_v0.2.md`. En son kapsam kararı: sadece backend ve React frontend; ayrı NovaStore SQL ve Flutter teslimleri dışarıda. PostgreSQL ana uygulamanın parçası. TK-01’de onaylanan yerel port, ID hata ayrımı, personel kayıtlarının korunması ve iki yönlü nöbet sonrası dinlenme bu sözleşmeye yansıtıldı. Kaynak kod ve uygulama testleri ilgili geliştirme görevlerinde hazırlanacak.

Zorunlu: hemşire CRUD, manuel vardiya ataması CRUD, sabit vardiya türlerinin okunması, logger, temel doğrulama ve Postman kanıtları. Sağlık kontrolü yardımcı uçtur. İzin/talep, otomatik planlama, aylık mesai ve kıdem bazlı dağıtım, tatil takvimi, çizelge onayı, Excel ve kimlik doğrulama bu sürümde geliştirilmez. Kıdem yalnızca gösterilir; statü alanı yoktur. Sorumlu hemşire planlama havuzunun dışındadır. Kısmi çizelgeler onaylı plan değildir.

## 2. Ortak sözleşme

- HTTP REST, JSON, UTF-8. POST ve PUT için `Content-Type: application/json`. Başarılı JSON yanıtları `{"data": ...}`; liste boşsa `{"data":[]}`. 204 gövdesizdir.
- API alanları camelCase, PostgreSQL snake_case; repository/mapper dönüşümü yapar. ID pozitif int32 (1..2147483647), JSON number. URL ID'si yalnızca pozitif ondalık tamsayı; geçersiz biçim 400, geçerli ama bulunamayan ID 404.
- `shiftDate` tam `YYYY-MM-DD` ve gerçek takvim tarihi; Türkiye yerel iş günü, 0001–9999 yılı. JS UTC dönüşümüyle iş günü kaydırılmaz. `createdAt`, `updatedAt` UTC ISO 8601; saatler `HH:mm`.
- POST ve PUT nesne gövdesi alır; zorunlu alan eksik, null, yanlış tip, bilinmeyen veya salt okunur alan varsa 400. Sayı/boolean string'e çevrilmez. PUT tüm yazılabilir alanları günceller; PATCH yoktur. DELETE gövdesi yoktur.
- Sıralama belirleyicidir. Sayfalama ve ileri arama yok. Tanımlanmamış query parametresi 400. Tüm GET listeleri boş olsa da 200.
- Başarılı POST 201 ve `Location: /api/v1/<resource>/<id>`. PUT 200 ve güncel kayıt.
- Başarılı JSON yanıtları aşağıdaki alan sözleşmesine uyar; 204 için frontend `response.json()` çağırmaz.
- Bu sözleşmede örnek ID ve isimler sentetiktir. Üretim ve demo verisi ayrıdır.

## 3. Endpoint kataloğu

| Method | Path (base: /api/v1) | Başarı | Backlog |
|---|---|---|---|
| POST | /nurses | 201 | US-01 |
| GET | /nurses | 200 | US-02 |
| GET | /nurses/:id | 200 | US-02 |
| PUT | /nurses/:id | 200 | US-03 |
| DELETE | /nurses/:id | 200 veya 204 | US-04 |
| POST | /shifts | 201 | US-05 |
| GET | /shifts | 200 | US-06 |
| GET | /shifts/:id | 200 | US-06 |
| PUT | /shifts/:id | 200 | US-07 |
| DELETE | /shifts/:id | 204 | US-08 |
| GET | /shift-types | 200 | US-05/10 yardımcı |
| GET | /health | 200 | TK-03 yardımcı |

### 3.1 DTO: Nurse

| Alan | Tip | POST | PUT | Response |
|---|---|---|---|---|
| id | integer | — | — | Evet |
| firstName | string, trim sonrası 1–100 karakter | Zorunlu | Zorunlu | Evet |
| lastName | string, trim sonrası 1–100 karakter | Zorunlu | Zorunlu | Evet |
| yearsOfService | integer, 0..2147483647 | Zorunlu | Zorunlu | Evet |
| canWorkRegular | boolean | Zorunlu | Zorunlu | Evet |
| canWorkExtended | boolean | Zorunlu | Zorunlu | Evet |
| canWorkOnCall | boolean | Zorunlu | Zorunlu | Evet |
| isActive | boolean | Opsiyonel, default true | Zorunlu | Evet |
| createdAt | UTC ISO string | — | — | Evet |
| updatedAt | UTC ISO string | — | — | Evet |

Üç uygunluk bağımsızdır; üçü de false olabilir (kişi atanamaz). Ad/soyad benzersiz değildir. Ek mesai, aylık saat, statü ve sorumlu rolü DTO'da yoktur. Hizmet yılı negatif olmayan tam sayıdır; dağıtımı etkilemez.

### 3.2 POST /nurses

Request:
```json
{
  "firstName": "Ayşe",
  "lastName": "Yılmaz",
  "yearsOfService": 5,
  "canWorkRegular": true,
  "canWorkExtended": true,
  "canWorkOnCall": false
}
```

201 response (`Location: /api/v1/nurses/1`):
```json
{
  "data": {
    "id": 1,
    "firstName": "Ayşe",
    "lastName": "Yılmaz",
    "yearsOfService": 5,
    "canWorkRegular": true,
    "canWorkExtended": true,
    "canWorkOnCall": false,
    "isActive": true,
    "createdAt": "2026-12-04T12:00:00.000Z",
    "updatedAt": "2026-12-04T12:00:00.000Z"
  }
}
```

400: validation hatası. İsimlerin aynı olması tek başına 409 değildir.

### 3.3 GET /nurses

Query `status=active|inactive|all` (varsayılan `active`). Geçersiz değer 400. Personel yönetimi ekranı `all`, yeni vardiya formu `active` kullanır. Sıra id ASC. 200: `data` Nurse nesneleri dizisi. Pasif kayda detay üzerinden erişilebilir.

### 3.4 GET /nurses/:id

200: `data` tek Nurse nesnesi. Geçerli fakat bulunamayan ID 404 `NURSE_NOT_FOUND`. ID biçimi yanlışsa 400.

### 3.5 PUT /nurses/:id

POST alanlarının tamamı ve `isActive` zorunlu. 200: `data` güncellenmiş Nurse. ID ve createdAt değişmez, updatedAt güncellenir. Eksik/yanlış alan 400; bulunamayan ID 404. Pasif kişi `isActive:true` ile yeniden etkinleştirilebilir. İsim/uygunluk/aktiflik değişikliği eski atamaları değiştirmez veya silmez. Mevcut atamalar yeni uygunlukla çelişebilir; v0.1 onay veya geçmiş snapshot sunmaz. Bu sınırlamayı kullanıcıya bildir; ileride taslak/onay ayrımıyla çözülecek. İşlem transaction ve hemşire kilidi kullanır.

### 3.6 DELETE /nurses/:id

Referanssız hemşire fiziksel silinir: 204 gövdesiz. En az bir shift_assignment varsa pasife alınır: 200 `{"data":{"id":1,"isActive":false,"action":"deactivated"}}`. Zaten pasif ve referanslı ise aynı 200 yanıtı; veriyi gereksiz değiştirme. Referans yoksa pasif kişi de fiziksel silinebilir. Bulunamayan kayıt 404. Atamalar silinmez; `ON DELETE RESTRICT`. Kontrol/yazma tek transaction, hemşire satır kilidi altında. Frontend yanıt durumuna göre “silindi” veya “pasife alındı; eski vardiyalar korundu” bildirimi verir.

## 4. Shift types (referans verisi)

GET /shift-types, 200:
```json
{
  "data": [
    {"code":"M","name":"Normal mesai","startTime":"08:00","endTime":"17:00","durationHours":9,"endsNextDay":false},
    {"code":"U","name":"Uzun mesai","startTime":"08:00","endTime":"21:00","durationHours":13,"endsNextDay":false},
    {"code":"N","name":"24 saat nöbet","startTime":"08:00","endTime":"08:00","durationHours":24,"endsNextDay":true}
  ]
}
```

Sıra M, U, N. Salt okunur; POST/PUT/DELETE tür uçları yok. M/U/N sabit kodlar, süreler seed verisinden JOIN ile gelir. 8 saat günlük minimum hedef hesabıdır, burada vardiya süresi değildir.

## 5. Shift Management

### 5.1 DTO: ShiftAssignment

| Alan | Tip | Request | Response |
|---|---|---|---|
| id | integer | — | Evet |
| nurseId | pozitif integer | Zorunlu | Evet |
| shiftTypeCode | enum M/U/N | Zorunlu | Evet |
| shiftDate | YYYY-MM-DD | Zorunlu | Evet |
| nurse | {id, firstName, lastName, isActive} | — | Evet |
| shiftType | ShiftType nesnesi (bölüm 4) | — | Evet |
| createdAt | UTC ISO string | — | Evet |
| updatedAt | UTC ISO string | — | Evet |

Nested nesneler güncel JOIN verisidir, snapshot değildir. Süre frontend veya request tarafından belirlenmez. 24 saatlik vardiya başlangıç tarihine bağlı tek kayıt, ertesi gün yeni atama değildir.

### 5.2 POST /shifts

Request:
```json
{"nurseId":1,"shiftTypeCode":"U","shiftDate":"2026-12-07"}
```

201 response (`Location: /api/v1/shifts/10`):
```json
{
  "data": {
    "id":10,
    "nurseId":1,
    "shiftTypeCode":"U",
    "shiftDate":"2026-12-07",
    "nurse":{"id":1,"firstName":"Ayşe","lastName":"Yılmaz","isActive":true},
    "shiftType":{"code":"U","name":"Uzun mesai","startTime":"08:00","endTime":"21:00","durationHours":13,"endsNextDay":false},
    "createdAt":"2026-12-04T12:05:00.000Z",
    "updatedAt":"2026-12-04T12:05:00.000Z"
  }
}
```

Kontrol sırası: giriş 400; hemşire bulunmazsa 404; aktiflik, uygunluk, aynı gün, önceki N ve yeni N'nin sonraki güne çakışması sırasıyla 409. Atama sayısı hedefi tamamlanmamış olabilir. Günlük kotalar bu taslak sürümde zorlanmaz (bir günde birden fazla N dahil kota ihlalleri nihai çizelge doğrulamasına bırakılır); gerçek kullanıma uygun plan gibi sunulmaz.

### 5.3 GET /shifts

200 `data` ShiftAssignment dizisi, `shiftDate ASC, id ASC`. Pasif hemşirelerin eski atamaları da görünür. İlk sürümde parametresiz liste yeterli; US-11 ay filtresi ayrıca seçilirse `month=YYYY-MM` ile ayın başlangıcından bir sonraki ayın başlangıcına kadar (hariç) filtreleme uygulanabilir. Bu opsiyon henüz temel API'nin parçası değil; uygulamadan önce sözleşme sürümünü güncelle. Liste boşsa 200.

### 5.4 GET /shifts/:id

200 tek ShiftAssignment. Bulunamayan 404 `SHIFT_NOT_FOUND`; yanlış ID 400.

### 5.5 PUT /shifts/:id

POST ile aynı üç alan zorunlu. 200 güncellenmiş ShiftAssignment. Mevcut atama bulunamazsa 404; yeni hemşire bulunmazsa 404; POST ile aynı doğrulamalar 400/409. Kendi ID'sini çakışma sorgularından dışla. Hatalı değişiklik önceki kaydı korur; ID/createdAt değişmez. Eski pasif hemşirenin ataması aktif bir hemşireye taşınabilir; yeni hedef pasif ise reddedilir. İki hemşireye dokunuluyorsa ID sıralı kilitleme ve tekrar okuma DBD 7.1 uyarınca uygulanır.

### 5.6 DELETE /shifts/:id

204 gövdesiz; sadece ilgili atama silinir. Geçerli fakat bulunmayan ID 404, yanlış ID 400. Transaction ve ilgili hemşire kilidi kullan. Audit ve onaylı çizelge silme kuralları sonraki sürüm.

## 6. Business rules ve concurrency

- M için canWorkRegular; U için canWorkExtended; N için canWorkOnCall true olmalı. Yeni/güncellenen atamalarda isActive true.
- `UNIQUE(nurse_id,shift_date)` aynı gün çift atamayı engeller; 409 `DUPLICATE_ASSIGNMENT`.
- Önceki takvim günü N varsa yeni atama reddedilir. Yeni/güncellenen N için ertesi gün mevcut atama varsa reddedilir. İki yön, ay/yıl sınırı ve tarih sırasından bağımsız çalışır. 409 `POST_CALL_REST_CONFLICT`.
- DBD §7.1 protokolü: aynı hemşireye ilişkin tüm yazmalarda tek pg transaction client, hemşire satırı `FOR UPDATE`, doğrulama, yazma, commit; hatada rollback, finally release. Atama taşınırken iki hemşireyi artan ID sırasıyla kilitle, güncel atamayı yeniden oku; değişiklik varsa rollback ve yeniden dene veya 409 `CONCURRENT_MODIFICATION`. Delete shift ve nurse update/delete dahil tüm yollar protokole uyar. FK/unique son savunmadır. Beklenmeyen DB hatası 500.
- Taslak atamalar eksik günlük personel sayısı veya aylık minimum nedeniyle reddedilmez. Tam gün kotaları, izinler, çalışma talepleri, adalet, üst sınırlar, minimum ve ek mesai hesapları sonraki sürümlerde. Ayı aşan N'nin saat dağıtımı açık konudur; yalnızca bilinen dinlenme kuralı bu sürümde ay sınırında da uygulanır.

## 7. Hata sözleşmesi

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Gönderilen bilgiler geçersiz.",
    "details": [{"field":"yearsOfService","message":"Hizmet yılı negatif olmayan bir tam sayı olmalıdır."}]
  }
}
```

Her hata `error.code` ve `error.message` içerir; `details` yalnızca alan bazlı doğrulama için isteğe bağlı dizidir. Frontend makine koduna göre davranır, Türkçe mesaj gösterir. SQL metni, stack trace ve sırlar döndürülmez.

| HTTP | code | Durum |
|---|---|---|
| 400 | VALIDATION_ERROR | Eksik/geçersiz alan, ID, query, tarih veya bilinmeyen vardiya kodu |
| 400 | INVALID_JSON | JSON ayrıştırılamadı |
| 404 | NURSE_NOT_FOUND | Hemşire yok |
| 404 | SHIFT_NOT_FOUND | Atama yok |
| 404 | ROUTE_NOT_FOUND | Tanımlanmamış route/method |
| 409 | NURSE_INACTIVE | Pasif hemşireye atama |
| 409 | SHIFT_NOT_ALLOWED | Hemşire vardiya türüne uygun değil |
| 409 | DUPLICATE_ASSIGNMENT | Aynı kişi ve başlangıç günü |
| 409 | POST_CALL_REST_CONFLICT | N sonrası dinlenme çakışması |
| 409 | CONCURRENT_MODIFICATION | Çakışan eşzamanlı değişiklik güvenle tamamlanamadı |
| 413 | PAYLOAD_TOO_LARGE | JSON boyut sınırı aşıldı |
| 415 | UNSUPPORTED_MEDIA_TYPE | POST/PUT JSON değil |
| 500 | INTERNAL_ERROR | Beklenmeyen sunucu hatası |
| 503 | SERVICE_UNAVAILABLE | Veri tabanı erişilemiyor (health kontrolü) |

Örnek 409:
```json
{"error":{"code":"SHIFT_NOT_ALLOWED","message":"Bu hemşire seçilen vardiya türünde çalışamaz."}}
```

## 8. Health, logger ve güvenlik

GET /health: DB için `SELECT 1` (süre sınırıyla). Başarılı 200 `{"data":{"status":"ok","database":"up"}}`; başarısız 503 `{"error":{"code":"SERVICE_UNAVAILABLE","message":"Servis şu anda kullanılamıyor."}}`. Ayrıntılı bağlantı bilgisi yok.

Logger her isteğin method, endpoint (query değerleri ve kişisel veri olmadan), UTC timestamp bilgisini konsola yazar; tercihen status ve elapsedMs de eklenir. Logger JSON parser'dan önce bağlanır ki bozuk JSON istekleri de kaydedilsin. Error middleware en sonda. 100kb JSON sınırı önerisi. CORS yapılandırması `CORS_ORIGIN`, API portu `PORT`, PostgreSQL `DATABASE_URL`; `.env` gizli, frontend `VITE_API_BASE_URL` tam base URL. Parametreli pg sorguları. Gerçek personel bilgisi veya hasta verisi kullanılmaz. Public demo sentetik, ayrı DB; kamuya açık yazılabilir servis erişimi sınırlandırılmalı ve kötüye kullanıma karşı korunmalı. CORS kimlik doğrulama değildir. Gerçek kullanım öncesi auth, yetkilendirme, audit, yedek ve kurum onayı gerekli.

## 9. Postman test planı

Collection: ShiftCare API v1. Environment `baseUrl=http://localhost:3001/api/v1`; oluşturulan `nurseId`, `shiftId` collection variable olarak tutulur. Ayrı test DB. Her testte status, alanlar ve yan etkiler doğrulanır. Başarısız PUT sonrası GET ile eski kayıt korunmuş mu kontrol edilir. 204 boş body doğrulanır. Temizlik yalnız test kayıtlarına yapılır.

| ID | Senaryo | Beklenen |
|---|---|---|
| API-T01 | Health / DB kapalı | 200 / 503 |
| API-T02 | Vardiya türleri | 200, M/U/N ve 9/13/24 |
| API-T03 | Hemşire create | 201, Location, id, aktif |
| API-T04 | Hemşire list/detail, boş liste | 200, doğru DTO |
| API-T05 | Hemşire update | 200, id aynı, yeni alanlar |
| API-T06 | Hemşire eksik isim/negatif kıdem/string boolean/role | 400, kayıt yok |
| API-T07 | Hemşire referanssız delete | 204, sonraki GET 404 |
| API-T08 | Aktif hemşireye geçerli shift create | 201, doğru JOIN ve süre |
| API-T09 | Shift list/detail | 200, doğru DTO |
| API-T10 | Shift update (kendi ID dahil) | 200, doğru yeni değer |
| API-T11 | Shift delete | 204, sonraki GET 404 |
| API-T12 | Olmayan hemşire / yanlış tarih / yanlış tip | 404 / 400 / 400 |
| API-T13 | Uygun olmayan / pasif hemşire | 409 SHIFT_NOT_ALLOWED / NURSE_INACTIVE |
| API-T14 | Aynı hemşire ve tarih tekrar | 409 DUPLICATE_ASSIGNMENT |
| API-T15 | N sonrası yeni vardiya; 31 Aralık → 1 Ocak dahil | 409 POST_CALL_REST_CONFLICT |
| API-T16 | Önceden ertesi gün M varken N ekleme | 409 POST_CALL_REST_CONFLICT |
| API-T17 | Çakışan PUT | 409, eski kayıt korunur |
| API-T18 | Referanslı hemşire delete | 200 deactivated, atama korunur, active listede yok |
| API-T19 | Pasif hemşire reactivation PUT | 200, active listede var |
| API-T20 | Yanlış id / bulunmayan id / yanlış route | 400 / 404 / 404 |
| API-T21 | Bozuk JSON / JSON olmayan POST / JSON boyut sınırı aşımı | 400 / 415 / 413 |
| API-T22 | Aynı hemşireye paralel N ve ertesi gün M veya aynı güne iki istek | Her iki istek birlikte başarılı olamaz |
| API-T23 | Logger | Başarılı/hatalı istek method, endpoint, timestamp; hassas veri yok |

Eğitim tesliminde hemşire ve vardiya modüllerinin POST, GET liste, GET detay, PUT ve DELETE işlemleri için modül başına beş, toplam 10 temel CRUD ekran görüntüsü al. Logger ve hata örneklerini ekle. Öneri: Collection JSON export, environment şablonu (sır yok), README ve 1–2 sayfalık proje tanıtımı. Testler henüz çalıştırılmadı; ekran görüntüsü veya başarı iddiası yok.

## 10. İzlenebilirlik ve Codex uygulama kuralları

| Gereksinim / görev | API / davranış | Test |
|---|---|---|
| FR-001–006, FR-023; US-01–04 | /nurses CRUD, uygunluk, kıdem, statü yok | API-T03–07,18–19 |
| FR-019; US-05–08 | /shifts CRUD | API-T08–12,17 |
| BR-005/007/008/010 | uygunluk, aktiflik, dinlenme, tek atama | API-T13–17,22 |
| BR-013 | sabit süreler | API-T02,08 |
| TK-03/04/06 | logger, validation, Postman | API-T01–23 |
| US-09/10 | React ortak sözleşme | Web test planı |

Codex: önce SRS, SAD, DBD ve bu belgeyi oku. Yalnız v0.1 zorunlu kapsam; opsiyonel veya sonraki işleri kendi başına başlatma. Express route/controller/service/repository sınırlarını koru, SQL parametreli, transaction'lar tek client. DTO casing ve yanıt/hata şekillerini değiştirme; gerekiyorsa değişiklik öner ve onay al. Request/response örneklerinden hareketle React API katmanını geliştir. Her görev sonrası testleri gerçekten çalıştır ve sonucu raporla. Belgeler çelişirse kapsam için kullanıcının son kararı, fiziksel şema için DBD ve HTTP sözleşmesi için bu belge esas alınır; iş kuralı çelişkisini kullanıcıya bildir. Gerçek verileri işleme, canlı hastane sistemi olarak sunma.

## 11. Açık kararlar ve sürüm geçmişi

- Varsayılan geliştirme portu `3001`. `PORT` ile değiştirilirse frontend `VITE_API_BASE_URL` ve Postman `baseUrl` aynı adrese göre ayarlanır.
- OI-011 (**Closed**). Proje sahibi, eğitmenin backend eğitim tesliminde TaskFlow yerine ShiftCare senaryosuna izin verdiğini bildirdi.
- Hosting ve canlı demo erişim yöntemi açık. Bu sözleşme yazıldığında API/DB henüz uygulanmamış ve testler çalıştırılmamıştı.
- SRS açık konuları (izin/tatil hesabı, ayı aşan nöbetin çalışma saatleri, ardışık gün ve üst sınırlar, sorumlu hemşire Excel satırı) bu belgede çözülmüş sayılmaz.
- v0.1: ilk REST sözleşmesi, 12 endpoint, DTO, hata formatı, transaction kuralları, Postman planı.
- v0.2 (04.12.2026, TK-01): varsayılan geliştirme portu 3001 oldu. Onaylanan davranışlar ve 10 CRUD ekran görüntüsü kayda alındı. API-T21 ve API-T22 kapsamı Test Planı ile hizalandı. URL sürümü `/api/v1` olarak devam eder.
- v0.2 (05.12.2026). Proje sahibinin bildirdiği eğitim senaryosu onayı kayda alındı (OI-011).
