# ShiftCare Backend

ShiftCare Release 0.1, hemşire kayıtlarını ve manuel vardiya atamalarını yönetmek için tasarlanan bir eğitim demosudur. Backend, Node.js ve Express.js ile REST JSON API sunacak. Kalıcı veri kaynağı PostgreSQL, veri erişim kütüphanesi `pg` (node-postgres).

## Yerel ortam

| Bileşen | TK-01’de doğrulanan değer |
|---|---|
| Geliştirme ortamı | Windows, PowerShell, VS Code |
| Node.js / npm | 22.18.0 LTS / 10.9.3 |
| Git | 2.38.1.windows.1 |
| PostgreSQL | 17.5, `localhost:5432` |
| API adresi | `http://localhost:3001/api/v1` |
| İzin verilen yerel web origin’i | `http://localhost:5173` |

## Ortam değişkenleri

Geliştirme ortamını hazırlarken repo kökünde `Copy-Item .env.example .env` ile yerel kopyayı oluştur. Gerçek bağlantı bilgileri yalnız yerel `.env` dosyasında tutulur.

| Değişken | Yerel kullanım |
|---|---|
| `PORT` | Backend varsayılan geliştirme portu `3001`. |
| `DATABASE_URL` | Geliştirme veritabanının bağlantı adresi. |
| `TEST_DATABASE_URL` | Geliştirmeden ayrı test veritabanının bağlantı adresi. |
| `CORS_ORIGIN` | Vite geliştirme adresi `http://localhost:5173`. |
| `NODE_ENV` | Yerelde `development`. |

Grafana mevcut `3000` portunu kullanır. PostgreSQL hizmeti `pg_isready -h localhost -p 5432` ile kontrol edilebilir. PowerShell’de npm sürümünü `npm.cmd --version` ile doğrula.

## TK-01 teslim durumu

Bu branch yerel ortam şablonunu ve tasarım belgelerini içerir. Paket manifesti ve Express başlangıcı TK-03 kapsamında hazırlanacak. Veritabanı kurulumu ve migration ilgili çalışmada yürütülecek. Çalıştırma komutları uygulama başlangıcında README’ye eklenecek.

[Proje çalışma kuralları ve belge sürümleri](AGENTS.md) · [Mimari](docs/ShiftCare_SAD_v0.2.md) · [Veritabanı tasarımı](docs/ShiftCare_Database_Design_v0.2.md) · [API sözleşmesi](docs/ShiftCare_API_Specification_v0.2.md) · [Test planı](docs/ShiftCare_Test_Plan_v0.2.md)
