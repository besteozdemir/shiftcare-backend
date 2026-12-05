# ShiftCare — Test Plan

| Alan | Değer |
|---|---|
| Doküman kodu | SC-TEST-001 |
| Sürüm | 0.2 |
| Tarih | 04.12.2026 |
| Durum | Taslak; testler henüz uygulanmadı veya çalıştırılmadı |
| Hedef | Release 0.1 — Node.js / Express / PostgreSQL / React |

## 1. Amaç ve kapsam

Amaç, ilk eğitim tesliminin teknik gereksinimlerini ve ShiftCare'in temel personel/vardiya CRUD işlemlerini doğrulamaktır. Testler gerçek hasta veya personel verisi kullanılmadan yapılır. Tam aylık plan, otomatik planlama, izin/talep yönetimi, saat/ek mesai hesabı, Excel ve gerçek hastane kullanımı kapsam dışıdır. Ayrı SQL ve Flutter eğitim teslimleri bu çalışma paketinde yer almaz. Kısmi atamalar onaylanmış çalışma çizelgesi değildir.

Referanslar: `ShiftCare_SRS_v0.4.md`, `ShiftCare_Product_Backlog_v0.2.md`, `ShiftCare_SAD_v0.2.md`, `ShiftCare_Database_Design_v0.2.md` (DBD), `ShiftCare_API_Specification_v0.2.md` (API), `ShiftCare_UI_UX_Design_v0.2.md` (UI). Mevcut API-T01–23, DBT-01–14 ve UI-T01–17 kimlikleri korunur. Bu plan sözleşmeyi değiştirmez. Daha sonraki kullanıcı kararı uyarınca SQL/Flutter ve opsiyonel backlog maddeleri ayrıca onaylanmadan başlanmaz.

## 2. Test stratejisi

| Seviye | Yöntem / önerilen araç | Amaç |
|---|---|---|
| Unit | Node.js `node:test` + `node:assert/strict` | Saf doğrulama ve iş kuralı fonksiyonları; repository bağımlılığı gerektiğinde stub |
| DB integration | Gerçek ayrı PostgreSQL test veritabanı, `pg` | Migration, seed, FK, UNIQUE, transaction, eşzamanlılık |
| API integration | `node:test` + HTTP/fetch (test portunda Express); gerekirse Supertest, onayla | Controller, service, repository zinciri ve HTTP sözleşmesi |
| Postman | Collection + local/test environment | Eğitmen için CRUD ve hata kanıtları |
| UI | Gerçek React tarayıcı testi, gerekiyorsa ileride otomasyon | Form, liste, navigasyon, hata ve erişilebilirlik |
| Deployment smoke | Yayındaki sentetik demo | HTTPS, API bağlantısı, CORS, kalıcılık, doğrudan rota yenileme |

Otomasyon araçları teknik öneridir; paket sürümleri ve komutlar kurulum sırasında doğrulanır. Ağır E2E framework zorunlu değildir. Mock testleri gerçek DB entegrasyon testinin yerine geçmez. Her görevde ilgili testler, her modül sonunda regression ve release öncesi bütün zorunlu kontroller çalıştırılır.

## 3. Test ortamı ve veri yönetimi

- Ayrı DB örneği: `shiftcare_test`; demo ve geliştirme DB'lerinden ayrı. `TEST_DATABASE_URL` önerilir. Test runner hedefin test DB olduğunu doğrulamadan temizleme veya migration çalıştırmaz; gerçek/üretim DB'sinde destructive test yasaktır.
- Desteklenen Node.js LTS, PostgreSQL, npm, Postman ve güncel tarayıcı. Gerçek sürümler README ve test raporunda kaydedilir.
- Boş test DB'sine DBD migration'ları sıralı uygulanır. M/U/N seed kayıtları: 9/13/24 saat; N ertesi gün biter. Test verisi her senaryoda kontrollü kurulur; testlerin sırası ve önceki çalıştırmalar sonucu etkilemez.
- Yerel API `http://localhost:3001/api/v1`, frontend `http://localhost:5173`, PostgreSQL portu `5432`. Otomatik testler ayrı geçici port kullanabilir. Postman `baseUrl` ve frontend `VITE_API_BASE_URL` aynı API adresini kullanır. Üretilen ID’ler collection değişkenleriyle aktarılır. Gerçek env dosyaları, şifreler ve dump’lar repoya konmaz.
- Sentetik fixture: H1 (M/U/N uygun), H2 (M/U uygun), H3 (yalnız M), H4 (pasif, M/U/N uygun), H5 (üçü de false). Geçerli ad/soyad ve negatif olmayan tam sayı hizmet yılı; statü alanı yok. İsimler benzersiz olmak zorunda değildir. Fixture ID'leri response'tan alınır; sabit ID varsayılmaz.
- Tarihler: 2026-12-07 ve 08; ay sınırı 2026-12-31 → 2027-01-01; geçersiz tarih 2026-02-30. Aynı testte bir hemşirenin mevcut kayıtları bilinçli hazırlanır. Temizlik yalnız test fixture'larına uygulanır.

## 4. DB ve API test senaryoları

Aşağıdaki tablo, API sözleşmesindeki 23 senaryoyu adım ve beklenen sonuçlarla uygular. Tümünün başlangıç durumu `Not Run`.

| ID | İşlem / test verisi | Beklenen sonuç |
|---|---|---|
| API-T01 | GET /health, DB erişilebilir ve erişilemez | 200, status=ok/database=up; kontrollü DB kesintisinde 503, sır yok |
| API-T02 | GET /shift-types | 200, tam M/U/N; 9/13/24 saat, N endsNextDay=true |
| API-T03 | POST /nurses, geçerli H1 | 201, Location, pozitif id, isActive=true; GET ile kalıcılık |
| API-T04 | GET /nurses ve /nurses/:id; boş DB ve status filtreleri | 200 data dizisi/nesnesi; boş []; default active, all/inactive doğru |
| API-T05 | PUT /nurses/:id, bütün yazılabilir alanlar | 200; ID ve createdAt korunur, yeni değerler ve updatedAt |
| API-T06 | Eksik/boş isim, 101 karakter, negatif/ondalık kıdem, string boolean, role, eksik PUT alanı | Her biri 400 VALIDATION_ERROR; kayıt oluşmaz/değişmez |
| API-T07 | Referanssız hemşire DELETE | 204, boş gövde; GET 404 NURSE_NOT_FOUND |
| API-T08 | POST /shifts, H1 + U + 2026-12-07 | 201, Location, JOIN DTO, durationHours=13; tarih kayması yok |
| API-T09 | GET /shifts ve /shifts/:id | 200, doğru nurse/shiftType, tarih ve id sırası; boş [] |
| API-T10 | PUT /shifts/:id, kendi ID ile aynı tarih veya geçerli yeni vardiya | 200; kendi kaydı çakışma sayılmaz; ID/createdAt değişmez |
| API-T11 | DELETE /shifts/:id | 204 boş; sonraki GET 404 SHIFT_NOT_FOUND; hemşire korunur |
| API-T12 | Olmayan hemşire, 2026-02-30, bilinmeyen vardiya kodu | Sırasıyla 404 NURSE_NOT_FOUND, 400, 400; kayıt yok |
| API-T13 | H2'ye N, H4'e M, H5'e herhangi vardiya | 409 SHIFT_NOT_ALLOWED / NURSE_INACTIVE; kayıt yok |
| API-T14 | H1'e aynı tarihte ikinci atama | 409 DUPLICATE_ASSIGNMENT; tek kayıt |
| API-T15 | N sonrası ertesi gün M/U/N; 31 Aralık → 1 Ocak | 409 POST_CALL_REST_CONFLICT; ikinci kayıt yok |
| API-T16 | Ertesi gün M mevcutken önceki güne N ekle | 409 POST_CALL_REST_CONFLICT; ekleme sırasından bağımsız |
| API-T17 | Mevcut shift’i PUT ile güncelleyerek aynı güne veya iki yönden birinde N sonrası dinlenmeye aykırı atama oluştur | 409; GET ile eski kaydın değişmediğini doğrula |
| API-T18 | En az bir shift'i bulunan hemşire DELETE | 200, data.action=deactivated; eski shift korunur; default listede yok |
| API-T19 | Pasif hemşireyi tam PUT ile isActive=true yap | 200; default aktif listede görünür |
| API-T20 | Hemşire ve vardiya detayında biçimsel olarak geçersiz ID (`abc`, `0`, `-1`) ve bulunmayan geçerli ID. Ayrıca yanlış route. | Sırasıyla 400, 404 ve 404. Standart hata gövdesi. |
| API-T21 | Bozuk JSON, JSON olmayan POST; limit aşımı | 400 INVALID_JSON / 415 / 413; parser hatası logger'da görünür |
| API-T22 | Aynı hemşireye eşzamanlı N ve ertesi gün M; aynı güne iki istek | Her iki istek birlikte başarılı olamaz; DB'de geçersiz çift yok |
| API-T23 | Başarılı, hatalı ve bilinmeyen route isteği | Method, endpoint ve UTC timestamp loglanır; body, parola, query değerleri yok |

Ek regression kontrolleri: Türkçe karakterler korunur; isim SQL injection benzeri metin içerse de sorgu yapısı değişmez; bilinmeyen query parametresi 400; 204 JSON parse edilmez; 500 yanıtında stack/SQL/secret yok. 200/201 JSON `{data: ...}`, hatalar `{error:{code,message}}`. PUT atomik olmalı. Pasif eski atama aktif başka hemşireye taşınabilir; pasif hedef reddedilir. Henüz tamamlanmamış günlük kota taslak kaydını engellemez; günlük kota/aylık saat uygunluğu testi bu sürümün onay koşulu değildir.

### DB test izlenebilirliği

| DBD ID | Beklenen davranış | İlgili API testi |
|---|---|---|
| DBT-01 | Identity PK, aktif varsayılanı | T03 |
| DBT-02 | Boş isim/negatif yıl reddi | T06 |
| DBT-03 | Sabit M/U/N ve süreler | T02 |
| DBT-04 | Geçersiz FK reddi (doğrudan test SQL'i) | T12 |
| DBT-05 | Pasif ve uygun olmayan atama service reddi | T13 |
| DBT-06 | UNIQUE + paralel aynı gün kaydı | T14, T22 |
| DBT-07 | N sonrası gün, ay sınırı | T15 |
| DBT-08 | Ters sırada N ekleme | T16 |
| DBT-09 | Kendi kaydı dışlama ve rollback | T10, T17 |
| DBT-10 | Referanslı fiziksel silme FK ile engellenir; API pasife alır | T18 |
| DBT-11 | Referanssız fiziksel silme | T07 |
| DBT-12 | Shift silme diğer kaydı korur | T11 |
| DBT-13 | DATE kayması yok; ay filtresi yalnız onaylanıp uygulanırsa | T08, T09 |
| DBT-14 | N ve ertesi gün M eşzamanlılığı | T22 |

DBT-04,06,10 DB kısıtları doğrudan SQL ile de sınanır. Eşzamanlılık testleri gerçekten paralel transaction/HTTP istekleriyle yapılır ve son DB durumu okunur. DBD §7.1 kilitleme protokolü ve hata halinde rollback/client release kod incelemesinde de doğrulanır. Uygunluk güncelleme eski vardiyaları otomatik değiştirmez; bu sınırlama korunur.

## 5. Frontend kabul testleri

| ID | Kullanıcı işlemi | Beklenen |
|---|---|---|
| UI-T01 | Personel/vardiya navigasyonu ve yenileme | Doğru rota, aktif link, yenileme |
| UI-T02 | Yeni hemşire formu | 201; liste güncel; statü alanı yok |
| UI-T03 | Boş ad/negatif/ondalık/boş yıl | Açık alan hatası, kayıt yok |
| UI-T04 | Detay görüntüle ve güncelle | GET/PUT, doğru alanlar; ID aynı |
| UI-T05 | Referanssız hemşire sil | Onay, 204; listeden çıkar |
| UI-T06 | Referanslı hemşire sil | 200 pasif; eski vardiyalar durur, yeni seçimde yok |
| UI-T07 | Aktif/pasif/tümü ve yeniden etkinleştir | Filtre ve PUT doğru |
| UI-T08 | M/U/N seç | 9/13/24 ve N ertesi gün; süre salt okunur |
| UI-T09 | Vardiya oluştur ve detay aç | 201/200, doğru tarih, isim ve süre |
| UI-T10 | Vardiya düzenle/sil | PUT/204; liste doğru, hemşire korunur |
| UI-T11 | Uygunsuz/pasif/çakışan atama | 409 Türkçe açıklama; form/eski kayıt korunur |
| UI-T12 | Ağ yok/500/503, tekrar dene | Hata görünür, form kaybolmaz; sahte başarı yok |
| UI-T13 | Boş liste ve yükleniyor | Durumlar ayrılır, anlaşılır geri bildirim |
| UI-T14 | Kaydet çift tıklama/silmeyi iptal | Çift istek yok; iptalde kayıt değişmez |
| UI-T15 | Masaüstü/tablet/mobil genişlik, klavye ve dialog | Taşma yönetimi, label/focus, renk dışında yazılı durum |
| UI-T16 | Canlı demo ve doğrudan rota yenileme | API/CORS çalışır, test verisi kalıcı, deep-link |
| UI-T17 | Public repo/demo/kanıt incele | Gerçek kişi/sır yok, demo uyarısı var |

UI-T01–15 yerel gerçek API ile yürütülür; ağ hata testi kontrollü bağlantı kesintisi veya açıkça etiketli test interception ile yapılabilir. UI-T16–17 teslim aşaması. Mock verisi gerçek API başarı kanıtı değildir.

## 6. Postman teslim kanıtları

Collection `ShiftCare API v1`, her istek için status ve uygun alan testleri. CRUD sırasında kayıttan dönen ID'yi kullan. Referanslı silme senaryosundan önce vardiya oluştur. Temel 10 başarılı CRUD isteğinin her birinde method, URL, response status ve gövdeyi gösteren ekran görüntüsü al; 204'te boş gövde. Ek hata ve logger görüntüsü önerilir. Postman export'larında secret bulunmamalı.

Önerilen dosya yapısı (henüz oluşturulmadı):

```text
shiftcare-backend/
  tests/
    unit/
    integration/
  postman/
    ShiftCare_API_v1.postman_collection.json
    local.postman_environment.json
  docs/
    ShiftCare_Test_Plan_v0.2.md
    test-results.md
    screenshots/postman/
shiftcare-frontend/
  docs/
    screenshots/
```

Backend eğitmeni için kaynak kod, package.json, 1–2 sayfalık proje tanıtımı, README, Postman kanıtları ve public repo. Frontend için çalışan CRUD, en az bir gerçek ekran görüntüsü, public repo ve Netlify veya eşdeğeri canlı bağlantı. Taslak wireframe ekran görüntüsü sayılmaz. Canlı demo yalnız ayrı sentetik DB ve uygun erişim/kötüye kullanım önlemleriyle yayınlanır.

## 7. Hata yönetimi ve test raporu

Her test kaydı: ID, tarih, commit, ortam/sürüm, fixture/ön koşul, adımlar, beklenen/gerçek sonuç, status (`Not Run`, `Pass`, `Fail`, `Blocked`), kanıt ve varsa issue ID. Hata kaydı: başlık, adımlar, beklenen/gerçek, severity, priority, ekran/log kanıtı (sır yok), düzeltme ve yeniden test.

- Critical: veri kaybı, güvenlik sızıntısı, geçersiz çakışma kaydı.
- High: temel CRUD, logger, migration veya API entegrasyonu çalışmıyor.
- Medium: hata durumları, filtre, erişilebilirlik veya layout sorunu.
- Low: küçük görsel/dokümantasyon kusuru.

Kritik/yüksek hata varken release tamamlanmış sayılmaz. Engelli zorunlu test başarı değildir. Test kanıtı yoksa `Not Run` veya `Blocked`. Test sonucu raporu şablonu:

| Test ID | Ortam / commit | Gerçek sonuç | Durum | Kanıt / issue |
|---|---|---|---|---|
| API-T03 | TBD | — | Not Run | — |

## 8. Entry/Exit Criteria ve görev ilişkisi

Entry: SRS/SAD/DBD/API/UI erişilebilir; ilgili özellik uygulanmış; bağımsız test DB ve migration hazır; fixture sentetik. Exit: v0.1 zorunlu kabul kriterleri ve ilgili regression başarılı; kritik/yüksek açık hata yok; tüm zorunlu teslim kanıtları hazır; clean checkout ile README adımları denenmiş; public içerik kontrol edilmiş; eğitmenin konu onayı ve canlı demo erişimi teyit edilmiş (aksi halde teslim riski açıkça raporlanır).

| Backlog | Test / kanıt |
|---|---|
| TK-01 | İki repoda aktif branch, belge sürümü ve kopya eşliği, örnek env değerleri ve Git ignore kuralları |
| TK-03/04 | API-T01,02,06,12–17,20–23 |
| US-01–04 | API-T03–07,18–19; DBT-01/02/10/11 |
| US-05–08 | API-T08–17,22; DBT-03–09/12–14. SRS AT-022 için API-T15–17,22. |
| TK-05, US-09/10, TK-07 | UI-T01–15 |
| TK-06 | Postman CRUD, hata ve logger kanıtları |
| TK-08/09/10 | UI-T16–17, README, repo ve teslim kontrolü |

## 9. Gelecek sürümler ve açık riskler

Tam günlük kota, izin çakışması, eşit dağılım, hafta içi × 8 eksi tatil saatleri, aylık bağımsız ek mesai, Excel ve güvenlik/onay akışları sonraki sürümün test planına aittir. Ayı aşan nöbetin saat hesabı, yarım gün tatiller, kişisel izin etkisi ve üst sınırlar açık; gerçek kullanım öncesi paydaş/kurum doğrulaması şarttır. Sorumlu hemşire planlama havuzuna dahil değildir. Hizmet yılı optimizasyon girdisi değildir. Hosting ve gerçek çalışma ortamı henüz doğrulanmadı. Bu dosya bir test planıdır, yürütme raporu değildir.

OI-011 (**Closed**). Proje sahibi, eğitmenin backend eğitim tesliminde TaskFlow yerine ShiftCare senaryosuna izin verdiğini bildirdi.

## 10. Sürüm geçmişi

| Sürüm | Tarih | Değişiklik |
|---|---|---|
| 0.1 | 04.12.2026 | İlk API, DB, UI ve teslim test planı. |
| 0.2 | 04.12.2026 | TK-01. Yerel portlar ve belge referansları güncellendi. İki yönlü dinlenme, 400/404 ayrımı ve kurulum doğrulaması açıkça kaydedildi. On temel CRUD ekran görüntüsü teslim kapsamına işlendi. |
| 0.2 | 05.12.2026 | Proje sahibinin bildirdiği eğitim senaryosu onayı kayda alındı (OI-011). |
