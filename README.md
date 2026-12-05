# ShiftCare Backend

ShiftCare Release 0.1, hemşire kayıtlarını ve manuel vardiya atamalarını yönetmek için tasarlanan bir eğitim demosudur. Backend altyapısı Node.js ve Express.js ile REST JSON API sunar. PostgreSQL bağlantı havuzu `pg` (node-postgres) kullanır.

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

## Test durumu

`npm.cmd test` regresyon testlerini geçici yerel HTTP sunucuları ve kontrollü bağlantı havuzu örnekleriyle çalıştırır. `npm.cmd run test:db` gerçek PostgreSQL testlerini `shiftcare_test` üzerinde çalıştırır.

| Kontrol | Sonuç |
|---|---|
| Otomatik testler | Pass · 15/15. Backend regresyonu, migration hedef doğrulaması, sıralama, tekrar çalıştırma ve rollback. |
| Yerel başlatma | Pass · `npm.cmd start` ve `npm.cmd run dev` ile port 3001, veritabanı yapılandırması olmadan health 503, CORS ve logger doğrulandı. |
| PostgreSQL bağlantı hatası | Pass · Gerçek `pg.Pool` ve kontrollü yerel bağlantı kesintisiyle health 503. |
| PostgreSQL bağlantıları ve yetkiler | Pass · Dört rol kendi hedefinde doğrulandı. Uygulama rolleri personel ve atama tablolarında okuma/yazma, `shift_types` tablosunda okuma yetkisine sahip. |
| Migration ve M/U/N seed | Pass · `shiftcare` ve `shiftcare_test` üzerinde beşer migration uygulandı. Tekrarda bekleyen migration bulunmadı ve kayıtlı geçmiş değişmedi. Her iki veritabanında üç vardiya türü doğrulandı. |
| Gerçek PostgreSQL DB testleri | Pass · `shiftcare_test` üzerinde 5/5. Identity, zorunlu alanlar, FK, UNIQUE ve eşzamanlı yazma, silme kısıtları, rollback, DATE ve seed kontrolleri geçti. Test kayıtları temizlendi. |
| Gerçek proje PostgreSQL’i üzerinden health | Pass · `GET /api/v1/health` → `200`, `data.status=ok`, `data.database=up`. |
| Personel ve vardiya API uçları | Not Run · İlgili geliştirme görevlerinde. |

[Proje çalışma kuralları ve belge sürümleri](AGENTS.md) · [Mimari](docs/ShiftCare_SAD_v0.2.md) · [Veritabanı tasarımı](docs/ShiftCare_Database_Design_v0.2.md) · [API sözleşmesi](docs/ShiftCare_API_Specification_v0.2.md) · [Test planı](docs/ShiftCare_Test_Plan_v0.2.md)
