# ShiftCare Backend

ShiftCare, hemşire kayıtlarını ve manuel vardiya atamalarını yönetmek için tasarlanan projedir. Backend altyapısı Node.js ve Express.js ile REST JSON API sunar.

## Teslim Dokümanları

[Proje tanıtımı](docs/ShiftCare_Backend_Proje_Tanitim_Final.pdf)

### Postman CRUD ekran görüntüleri

| İşlem | Personel | Vardiya |
|---|---|---|
| Ekleme | [Personel ekleme](postman/screenshots/01-create-nurse.png) | [Vardiya ekleme](postman/screenshots/05-create-shift.png) |
| Listeleme | [Personel listesi](postman/screenshots/02-list-nurses.png) | [Vardiya listesi](postman/screenshots/06-list-shift.png) |
| Detay | [Personel detayı](postman/screenshots/03-get-nurse-detail.png) | [Vardiya detayı](postman/screenshots/07-get-shift-detail.png) |
| Güncelleme | [Personel güncelleme](postman/screenshots/04-update-nurse.png) | [Vardiya güncelleme](postman/screenshots/08-update-shift.png) |
| Silme | [Personel silme](postman/screenshots/10-delete-nurse.png) | [Vardiya silme](postman/screenshots/09-delete-shift.png) |

## Yerel ortam

| Bileşen | Yerel sürüm veya adres |
|---|---|
| Geliştirme ortamı | Windows, PowerShell, VS Code |
| Node.js / npm | 22.18.0 LTS / 10.9.3 |
| Git | 2.38.1.windows.1 |
| PostgreSQL | 17.5, `localhost:5432` |
| Backend paketleri | Express 5.3.0, pg 8.23.1, cors 2.8.6 |
| API adresi | `http://localhost:3001/api/v1` |
| İzin verilen yerel web origin’i | `http://localhost:5173` |

## Ortam değişkenleri

Repo kökünde `.env` yoksa `Copy-Item .env.example .env` ile oluştur. Veritabanları hazır olduğunda dört bağlantı adresini doldur. `.env.example` yalnız örnek değerler içerir. Gerçek bağlantı dizeleri yalnız Git tarafından izlenmeyen yerel `.env` dosyasında saklanır. Paroladaki `@`, `:`, `#` ve `%` gibi URL ayırıcılarını URL kodlamasıyla yaz.

| Değişken | Yerel kullanım |
|---|---|
| `PORT` | Backend varsayılan geliştirme portu `3001`. |
| `DATABASE_URL` | `shiftcare` için kısıtlı uygulama rolü. API bu değişkeni okur. |
| `MIGRATION_DATABASE_URL` | `shiftcare` için migration sahibi rolü. |
| `TEST_DATABASE_URL` | `shiftcare_test` için kısıtlı uygulama rolü. DB testleri bu değişkeni okur. |
| `TEST_MIGRATION_DATABASE_URL` | `shiftcare_test` için migration sahibi rolü. |
| `CORS_ORIGIN` | Vite geliştirme adresi `http://localhost:5173`. |
| `NODE_ENV` | Yerelde `development`. |

Grafana mevcut `3000` portunu kullanır. PostgreSQL hizmeti `pg_isready -h localhost -p 5432` ile kontrol edilebilir. PowerShell’de npm sürümünü `npm.cmd --version` ile doğrula.

## PostgreSQL kurulumu

Yeni yerel kurulum için backend repo kökünde aşağıdaki komutu çalıştır. `postgres` yerine başka bir PostgreSQL yönetici rolün varsa `-U` değerini değiştir. Yönetici parolasını ve dört yeni rolün parolalarını yalnızca psql’in yerel, gizli istemlerinde gir. Bu istemlerin argümanları ve SQL dosyası parola içermez.

```powershell
psql -X -W -h 127.0.0.1 -p 5432 -U postgres -d postgres -f database/setup.psql
```

[Kurulum betiği](database/setup.psql) yerel bağlantıyı kontrol eder ve hedeflerden biri zaten varsa yazma başlamadan durur. İki yeni veritabanı ayrı sahip ve uygulama rolleriyle açılır. Uygulama rolleri kendi veritabanlarına bağlanır, personel ve vardiya atamalarını okur/yazar ve vardiya türlerini yalnızca okur. Şema oluşturma ve migration yetkisi sahip rollerindedir. Bir kurulum yarıda kalırsa `CREATE DATABASE` işlemleri transaction dışında çalıştığı için yeniden denemeden önce hangi hedeflerin oluşturulduğunu doğrula.

Dört bağlantı adresini yerel `.env` dosyasına girdikten sonra şemayı, referans verisini ve yetkileri uygula.

```powershell
npm.cmd ci
npm.cmd run db:migrate
npm.cmd run db:migrate:test
npm.cmd run test:db
```

Migration komutları ayrı bağlantı değişkenlerini kullanır. Yazmadan önce veritabanı adını, oturum rolünü ve sahibi doğrular. Her çalıştırmada sıralı bekleyen SQL dosyaları ve migration geçmişi aynı transaction’da işlenir. Eşzamanlı çalıştırmalar PostgreSQL kilidiyle sıralanır. Dosya adları, SHA-256 değerleri ve uygulama zamanı `shiftcare_migrations` şema açıklamasında tutulur. Aynı set tekrar çalıştırıldığında bekleyen migration kalmaz. Uygulanmış dosyayı değiştirmek veya kaldırmak yerine yeni sıralı dosya ekle.

`004_seed_shift_types.sql`, M/U/N referanslarını migration zincirinde yükler. DB entegrasyon testleri yazmadan önce `shiftcare_test` veritabanı ve test uygulama rolünü doğrular. Testler sentetik fixture kullanır ve kendi satırlarını geri alır veya temizler.

## Kurulum ve çalıştırma

Backend repo kökünde PowerShell ile çalıştır.

```powershell
npm.cmd ci
npm.cmd run dev
```

Dosya değişikliklerini izlemeden çalıştırmak için `npm.cmd start`. Sağlık durumunu görmek için `curl.exe -i http://localhost:3001/api/v1/health`.

| Health yanıtı | Durum |
|---|---|
| `200` ve `data.status=ok`, `data.database=up` | PostgreSQL’e bağlanıldı ve süre sınırlı `SELECT 1` başarılı oldu. |
| `503 SERVICE_UNAVAILABLE` | `DATABASE_URL` boş, bağlantı başarısız veya bağlantı/sorgu süre sınırı aşıldı. Proje veritabanı hazır olana kadar bu beklenen yanıttır. |

Express uygulaması `src/app.js` içinde kurulur. `src/server.js` HTTP sunucusunu ve bağlantı havuzunun yaşam döngüsünü yönetir. Logger, UTC zaman damgası, HTTP metodu, uç ve nihai durum kodunu JSON olarak yazar. Eşleşmeyen URL’ler `[unmatched]` olarak görünür.

## Personel API (US-01–04)

| Uç | Başarılı yanıt |
|---|---|
| `POST /api/v1/nurses` | `201` ve `Location` başlığı. `isActive` verilmezse `true`. |
| `GET /api/v1/nurses` | `200`. `status=active\|inactive\|all`, varsayılan `active`, sıra ID artan. |
| `GET /api/v1/nurses/:id` | `200`. Pasif kayıtlar da detaydan okunabilir. |
| `PUT /api/v1/nurses/:id` | `200`. Tüm yazılabilir alanlar zorunlu. Pasif personel `isActive: true` ile yeniden etkinleştirilebilir. |
| `DELETE /api/v1/nurses/:id` | Ataması olmayan kayıt için gövdesiz `204`. Ataması olan kayıt için `200` ve `data.action=deactivated`. |

POST ve PUT `application/json` kullanır. Ad ve soyad kırpılır. Hizmet yılı negatif olmayan tamsayıdır ve bilgi amaçlıdır. Üç vardiya uygunluğu birbirinden bağımsız boolean alanlardır. Kayıtlar planlama havuzundaki hemşireler içindir. Sorumlu hemşireyi havuza eklemeyin. İstek gövdesi rol veya statü alanı kabul etmez.

Geçersiz ID `400 VALIDATION_ERROR`, geçerli ama bulunamayan ID `404 NURSE_NOT_FOUND` döndürür. PUT ve DELETE aynı hemşire satırını transaction içinde kilitler. Uygunluk ve aktiflik değişikliklerinde mevcut vardiya atamaları korunur. Geçmiş atamalar güncel personel bilgisine bağlı kalır ve yeni uygunlukla çelişebilir.

## Vardiya API (US-05–08)

| Uç | Başarılı yanıt |
|---|---|
| `POST /api/v1/shifts` | `201` ve `Location` başlığı. |
| `GET /api/v1/shifts` | `200`. Tarih, ardından ID artan sırada. Pasif personelin eski atamaları da görünür. |
| `GET /api/v1/shifts/:id` | `200`. Güncel personel ve vardiya türü bilgileriyle atama. |
| `PUT /api/v1/shifts/:id` | `200`. Personel, tarih ve vardiya türü birlikte gönderilir. ID ve oluşturma zamanı korunur. |
| `DELETE /api/v1/shifts/:id` | Gövdesiz `204`. İlgili atama silinir. |
| `GET /api/v1/shift-types` | `200`. M, U, N sırasıyla. Saatler ve 9/13/24 saat süreleri referans tablosundan okunur. |

POST ve PUT gövdesi `nurseId`, `shiftTypeCode` ve `shiftDate` alanlarını alır. Vardiya tarihi, saat dilimine çevrilmeden `YYYY-MM-DD` yerel iş günü olarak işlenir. Geçersiz giriş `400`, bulunamayan atama veya hemşire `404` döndürür. API v0.2, vardiya listesi için sorgu parametresi tanımlamaz. `month` dahil sorgu parametreleri `400` döndürür.

Atama hedefi aktif ve vardiya türüne uygun olmalıdır. Aynı kişi ve güne ikinci atama ile nöbetin ertesi gününe atama `409` döndürür. Kontrol, önceki gün N bulunması ve yeni bir N’nin ertesi gününde atama bulunması durumlarını kapsar. PUT mevcut atamayı kendi çakışma kontrolünden çıkarır ve başarısızlıkta önceki kaydı korur.

Vardiya yazmaları, personel güncelleme ve silmeyle aynı hemşire satırı kilidini kullanır. Aktarımda iki hemşire ID sırasıyla kilitlenir. PUT ve DELETE, kilit alındıktan sonra atamayı yeniden okur. Bu sırada atama değiştirilmişse `409 CONCURRENT_MODIFICATION` döner.

## Postman testleri (TK-06)

Backend kökünde test API’sini başlat. Başlatıcı yalnızca yerel `TEST_DATABASE_URL` üzerinden `shiftcare_test` bağlantısını kabul eder.

```powershell
node --env-file-if-exists=.env postman/start-test-api.js
```

Otomatik testler için [TK-06 koleksiyonunu](postman/ShiftCare_Postman_Collection.json) Postman Desktop **Local Collection Runner** ile çalıştır. Manuel kanıt için [demo koleksiyonundaki](postman/ShiftCare_Demo_Collection.json) 01–10 isteklerini **Send** ile sırayla gönder. Adımlar ve ekran görüntülerinin eşlemesi [Postman kılavuzunda](postman/POSTMAN_GUIDE.md).

## Test durumu

`npm.cmd test` birim ve altyapı regresyon testlerini çalıştırır. `npm.cmd run test:db` şema, personel ve vardiya API entegrasyon testlerini yalnızca doğrulanmış `shiftcare_test` üzerinde çalıştırır.

| Kontrol | Sonuç |
|---|---|
| Birim ve altyapı regresyon testleri | Pass · 28/28. Vardiya doğrulaması ve kilit sırası dahil. |
| Yerel başlatma | Pass · `npm.cmd start` ve `npm.cmd run dev` ile port 3001, veritabanı yapılandırması olmadan health 503, CORS ve logger doğrulandı. |
| PostgreSQL bağlantı hatası | Pass · Gerçek `pg.Pool` ve kontrollü yerel bağlantı kesintisiyle health 503. |
| PostgreSQL bağlantıları ve yetkiler | Pass · Dört rol kendi hedefinde doğrulandı. Uygulama rolleri personel ve atama tablolarında okuma/yazma, `shift_types` tablosunda okuma yetkisine sahip. |
| Migration ve M/U/N seed | Pass · `shiftcare` ve `shiftcare_test` üzerinde beşer migration uygulandı. Tekrarda bekleyen migration bulunmadı ve kayıtlı geçmiş değişmedi. Her iki veritabanında üç vardiya türü doğrulandı. |
| Gerçek PostgreSQL DB testleri | Pass · `shiftcare_test` üzerinde 19/19. Beş şema, beş personel ve dokuz vardiya testi. Test kayıtları temizlendi. |
| Gerçek proje PostgreSQL’i üzerinden health | Pass · `GET /api/v1/health` → `200`, `data.status=ok`, `data.database=up`. |
| Personel API (US-01–04) | Pass · API-T03–07, API-T18–19, API-T20–21’in personel senaryoları ve eşzamanlı atama/silme kilidi. |
| Vardiya API (US-05–08) | Pass · API-T02, API-T08–17, API-T20–22’nin vardiya senaryoları. Personel güncelleme ve silmeyle yarışan atamalar, ters yönlü aktarımlar ve kilit beklerken değişen atama doğrulandı. |
| Newman koleksiyonu (TK-06) | Pass · `shiftcare_test` üzerinde 42 koleksiyon isteği ve 85 assertion. Test kayıtları temizlendi. |
| Postman Desktop Collection Runner | Pass · Kullanıcının çalıştırması 85/85 assertion, 0 failed, 0 skipped. |
| Postman Desktop manuel demo | Pass · 10/10 CRUD ve 20/20 assertion. On PNG incelendi. Vardiya 119 ve personel 152, bu sırayla `204` ile silindi ve `shiftcare_test` üzerinde yoklukları doğrulandı. |
| Newman health `503` | Not Run · TK-06 Newman çalıştırması sağlıklı test veritabanındaydı. |

[TK-06 kapanış raporu](docs/test-results.md) · [Proje çalışma kuralları ve belge sürümleri](AGENTS.md) · [Mimari](docs/ShiftCare_SAD_v0.2.md) · [Veritabanı tasarımı](docs/ShiftCare_Database_Design_v0.2.md) · [API sözleşmesi](docs/ShiftCare_API_Specification_v0.2.md) · [Test planı](docs/ShiftCare_Test_Plan_v0.2.md)
