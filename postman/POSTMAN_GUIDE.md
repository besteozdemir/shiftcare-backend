# TK-06 — Postman test kılavuzu

Koleksiyon, [API Specification v0.2](../docs/ShiftCare_API_Specification_v0.2.md) içindeki 12 ucu ve [Test Planı](../docs/ShiftCare_Test_Plan_v0.2.md) senaryolarını kullanır.

## Test API’sini başlat

Backend kökünde `shiftcare_test` migration’larının uygulanmış ve yerel `.env` dosyasındaki `TEST_DATABASE_URL` değerinin tanımlanmış olması gerekir. 3001 portunda çalışan geliştirme API’si varsa kendi terminalinden kapat. Test API’sini ayrı bir terminalde başlat.

```powershell
node --env-file-if-exists=.env postman/start-test-api.js
```

Başlatıcı PostgreSQL oturumunun `shiftcare_test` ve test uygulama rolüyle eşleştiğini doğrular. Koleksiyon her isteğin öncesinde health yanıtındaki `X-ShiftCare-Test-Database: shiftcare_test` başlığını kontrol eder. PostgreSQL bağlantı bilgileri yerel `.env` dosyasında kalır.

## İçe aktar ve sırayla çalıştır

1. Postman Desktop’ta **Import** ile `ShiftCare_Postman_Collection.json` dosyasını seç. Koleksiyonun **Variables** sekmesinde `baseUrl` varsayılanı `http://localhost:3001/api/v1`. Environment alanını boş bırak. [Koleksiyon](ShiftCare_Postman_Collection.json) · [Postman içe aktarma kılavuzu](https://learning.postman.com/docs/getting-started/importing-and-exporting/importing-data/)
2. Koleksiyonda **Run → Functional → Local** seç. İterasyon sayısını **1** bırak. Yanıt ayrıntılarını saklamak için **Persist responses for a session**, yarıda kesilirse test ID’lerini görebilmek için **Keep variable values** seç. [Postman çalıştırma ayarları](https://learning.postman.com/docs/tests-and-scripts/running-collections/intro-to-collection-runs/configure-collection-run/)
3. Klasörleri şu sırayla çalıştır. **Health Check → Nurse Management → Shift Management → Shift Types → Error & Business Rule Tests**. İlk health isteği çalışma etiketini başlatır. POST yanıtları `nurseId`, `shiftId` ve yardımcı ID’leri otomatik kaydeder.
4. **Nurse Management** içindeki `05` isteği yalnızca atamasız yardımcı personeli siler. Ana personel vardiya senaryolarında kullanılır. Son klasör, pasife alma ve yeniden etkinleştirme sonrasında kalan vardiyaları siler, ardından ana personeli siler.

Çalıştırma kesilirse kayıtlı ID’ler için önce **Cleanup - Delete year-end N shift**, **Cleanup - Delete following M shift** ve gerekiyorsa **10 - Delete shift** isteklerini gönder. Sonra **Cleanup - Delete main nurse after shifts** ve gerekiyorsa **05 - Delete unassigned nurse** isteklerini gönder. Yalnızca koleksiyonun kendi çalıştırmasında oluşturduğu kayıtları temizle. Başarılı silme, kullanılan canlı ID değişkenini kaldırır.

## Teslim için 10 ekran görüntüsü

Teslim kanıtı için [demo koleksiyonunu](ShiftCare_Demo_Collection.json) içe aktar ve 01–10 numaralı istekleri **Send** ile sırayla gönder. Koleksiyon sentetik örnekle başlar ve oluşturulan ID’leri saklar. Her görüntüde **HTTP metodu, çözümlenmiş URL, yanıt durumu ve yanıt gövdesi** yer alsın. `204` yanıtlarında boş gövdeyi göster. Görüntüler [screenshots](screenshots/) klasöründedir.

| Dosya adı | Koleksiyondaki istek | Beklenen durum |
|---|---|---|
| [01-create-nurse.png](screenshots/01-create-nurse.png) | 01 - Create nurse | `201 Created` |
| [02-list-nurses.png](screenshots/02-list-nurses.png) | 02 - List nurses | `200 OK` |
| [03-get-nurse-detail.png](screenshots/03-get-nurse-detail.png) | 03 - Get nurse detail | `200 OK` |
| [04-update-nurse.png](screenshots/04-update-nurse.png) | 04 - Update nurse | `200 OK` |
| [05-create-shift.png](screenshots/05-create-shift.png) | 05 - Create shift | `201 Created` |
| [06-list-shift.png](screenshots/06-list-shift.png) | 06 - List shifts | `200 OK` |
| [07-get-shift-detail.png](screenshots/07-get-shift-detail.png) | 07 - Get shift detail | `200 OK` |
| [08-update-shift.png](screenshots/08-update-shift.png) | 08 - Update shift | `200 OK` |
| [09-delete-shift.png](screenshots/09-delete-shift.png) | 09 - Delete shift | `204 No Content` |
| [10-delete-nurse.png](screenshots/10-delete-nurse.png) | 10 - Delete nurse | `204 No Content` |

## Komut satırından doğrulama

Test API’si çalışırken ikinci terminalde aşağıdaki komut koleksiyonu Newman ile çalıştırır. Newman, backend bağımlılıklarına eklenmez. [Newman kılavuzu](https://learning.postman.com/docs/collections/using-newman-cli/installing-running-newman)

```powershell
npm.cmd exec --yes --cache .npm --package newman@6.2.2 -- newman run postman/ShiftCare_Postman_Collection.json --ignore-redirects --timeout-request 5000 --timeout-script 5000
```

Doğrulama 05.12.2026 tarihinde `test/postman-collection` branch’indeki `2315a68` tabanlı yerel çalışma kopyasında, Node.js 22.18.0 ve PostgreSQL 17.5 ile yapıldı.

| Kontrol | Sonuç |
|---|---|
| Newman 6.2.2, `shiftcare_test` | Pass · 42 koleksiyon isteği, 42 health ön kontrolü ve 85 assertion. |
| Newman tekrar çalıştırma | Pass · Aynı çalıştırmada iki iterasyon, 170/170 assertion. |
| Veritabanı temizliği ve logger (API-T23) | Pass · Test öncesi ve sonrası kayıt sayıları eşleşti. Logger method, uç şablonu, UTC zaman damgası ve durum kodunu yazdı. |
| Test API’si ön kontrolü | Pass · Test başlığı olmadığında Newman POST isteğini göndermedi. |
| Paralel atama (API-T22) | Pass · `npm.cmd run test:db` içinde; PostgreSQL entegrasyon paketi 19/19. |
| Health `503` (API-T01) | Not Run · Newman çalıştırması sağlıklı test veritabanına bağlıydı. |
| Postman Desktop Collection Runner | Pass · Kullanıcının çalıştırması 85/85 assertion, 0 failed, 0 skipped. |
| Postman Desktop manuel demo | Pass · 10/10 CRUD, 20/20 assertion. Personel 152 ve vardiya 119. |
| Postman Desktop ekran görüntüleri | 10/10 dosya, metot, URL, durum ve yanıt bölmesi incelendi. 05 ve 08 numaralı yanıtların alt alanları ekran dışında. |

Kapanış kontrolleri ve kayıt temizliği [test raporunda](../docs/test-results.md).

