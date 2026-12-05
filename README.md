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

## Kurulum ve çalıştırma

Node.js 22.18.0 veya üzeri ve Git gerekir. PowerShell’de çalıştır.

```powershell
git clone https://github.com/besteozdemir/shiftcare-backend.git
cd shiftcare-backend
git switch chore/backend-release-preparation
npm.cmd ci
Copy-Item .env.example .env
```

CRUD uçları için yerel veritabanı gerekir. İlk kurulumda, repo kökünden [kurulum betiğini](database/setup.psql) `psql -X -W -h 127.0.0.1 -p 5432 -U postgres -d postgres -f database/setup.psql` komutuyla çalıştır ve parolaları yerel istemde gir. Ardından `.env` içindeki `DATABASE_URL` ve `MIGRATION_DATABASE_URL` değerlerini doldur.

```powershell
npm.cmd run db:migrate
npm.cmd start
```

Geliştirme modunda `npm.cmd run dev` kullan. API varsayılan olarak `http://localhost:3001/api/v1` adresinde çalışır. `GET /api/v1/health`, bağlantı hazır olduğunda `200 OK` döndürür. Logger, istek metodunu, uç yolunu, UTC zaman damgasını ve HTTP durum kodunu konsola yazar.

## Personel API (US-01–04)

| Uç | Başarılı yanıt |
|---|---|
| `POST /api/v1/nurses` | `201` ve `Location` başlığı. `isActive` verilmezse `true`. |
| `GET /api/v1/nurses` | `200`. `status=active\|inactive\|all`, varsayılan `active`, sıra ID artan. |
| `GET /api/v1/nurses/:id` | `200`. Pasif kayıtlar da detaydan okunabilir. |
| `PUT /api/v1/nurses/:id` | `200`. Tüm yazılabilir alanlar zorunlu. Pasif personel `isActive: true` ile yeniden etkinleştirilebilir. |
| `DELETE /api/v1/nurses/:id` | Ataması olmayan kayıt için gövdesiz `204`. Ataması olan kayıt için `200` ve `data.action=deactivated`. |

POST ve PUT `application/json` kullanır. Ad ve soyad kırpılır. Hizmet yılı negatif olmayan tamsayıdır ve bilgi amaçlıdır. Üç vardiya uygunluğu birbirinden bağımsız boolean alanlardır. Kayıtlar planlama havuzundaki hemşireler içindir. Sorumlu hemşireyi havuza eklemeyin. İstek gövdesi rol veya statü alanı kabul etmez.

Geçersiz ID `400 VALIDATION_ERROR`, geçerli ama bulunamayan ID `404 NURSE_NOT_FOUND` döndürür. Uygunluk ve aktiflik değişikliklerinde mevcut vardiya atamaları korunur.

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

## Postman testleri (TK-06)

Postman koleksiyonlarını tekrar çalıştırmak için `.env` içindeki test bağlantılarını doldur. `3001` portu boşken backend repo kökünden test ortamını hazırla ve test API’sini başlat.

```powershell
npm.cmd run db:migrate:test
node --env-file-if-exists=.env postman/start-test-api.js
```

Otomatik testler için [TK-06 koleksiyonunu](postman/ShiftCare_Postman_Collection.json) Postman Desktop **Local Collection Runner** ile çalıştır. Manuel kanıt için [demo koleksiyonundaki](postman/ShiftCare_Demo_Collection.json) 01–10 isteklerini **Send** ile sırayla gönder. Adımlar ve ekran görüntülerinin eşlemesi [Postman kılavuzunda](postman/POSTMAN_GUIDE.md).

Otomatik regresyon testleri için `npm.cmd test` çalıştır. [Postman test sonuçları](docs/test-results.md) · [API sözleşmesi](docs/ShiftCare_API_Specification_v0.2.md)
