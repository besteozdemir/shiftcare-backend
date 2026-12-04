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

Proje veritabanı hazır olduğunda repo kökünde `Copy-Item .env.example .env` ile yerel kopyayı oluştur ve örnek bağlantı adresini güncelle. Uygulama .env dosyası olmadan mevcut ortam değişkenleri ve varsayılan ayarlarla da başlar. Gerçek bağlantı bilgileri yalnız yerel `.env` dosyasında tutulur.

| Değişken | Yerel kullanım |
|---|---|
| `PORT` | Backend varsayılan geliştirme portu `3001`. |
| `DATABASE_URL` | Geliştirme veritabanının bağlantı adresi. |
| `TEST_DATABASE_URL` | Geliştirmeden ayrı test veritabanının bağlantı adresi. |
| `CORS_ORIGIN` | Vite geliştirme adresi `http://localhost:5173`. |
| `NODE_ENV` | Yerelde `development`. |

Grafana mevcut `3000` portunu kullanır. PostgreSQL hizmeti `pg_isready -h localhost -p 5432` ile kontrol edilebilir. PowerShell’de npm sürümünü `npm.cmd --version` ile doğrula.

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

## TK-03 test durumu

`npm.cmd test` Node.js testlerini çalıştırır. Testler geçici yerel HTTP sunucuları ve kontrollü bağlantı havuzu örnekleri kullanır.

| Kontrol | Sonuç |
|---|---|
| Otomatik testler | Pass · 11/11. Health 200/503 yanıtları, hata biçimleri, 404, CORS, logger ve ortam değişkenleri. |
| Yerel başlatma | Pass · `npm.cmd start` ve `npm.cmd run dev` ile port 3001, veritabanı yapılandırması olmadan health 503, CORS ve logger doğrulandı. |
| PostgreSQL bağlantı hatası | Pass · Gerçek `pg.Pool` ve kontrollü yerel bağlantı kesintisiyle health 503. |
| Gerçek proje PostgreSQL’i üzerinden health 200 | Not Run · Proje veritabanı oluşturma ve entegrasyon doğrulaması ilgili veri tabanı görevinde. |
| Personel ve vardiya uçları, migration ve seed | Not Run · İlgili geliştirme görevlerinde. |

[Proje çalışma kuralları ve belge sürümleri](AGENTS.md) · [Mimari](docs/ShiftCare_SAD_v0.2.md) · [Veritabanı tasarımı](docs/ShiftCare_Database_Design_v0.2.md) · [API sözleşmesi](docs/ShiftCare_API_Specification_v0.2.md) · [Test planı](docs/ShiftCare_Test_Plan_v0.2.md)
