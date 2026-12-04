# ShiftCare — Coding Agent Instructions

Bu dosya, ShiftCare üzerinde çalışan Codex ve diğer coding agent'lar için proje çalışma kurallarını tanımlar. Release 0.1 eğitim prototipidir; gerçek hastane planlamasında kullanılacak ürün değildir. Mevcut kodu ve belgeleri incelemeden uygulama varsayma.

## 1. Aktif kapsam ve teknoloji

- Yalnız ShiftCare backend + web frontend. Node.js (desteklenen LTS), Express.js, JavaScript, React.js + Vite, Tailwind CSS, PostgreSQL, `pg`, REST JSON, Postman. Spring Boot, TypeScript, ORM, mikroservis, yeni framework veya başka DB'ye kendi başına geçme. Paket sürümlerini uyumluluğa göre seç, lockfile tut.
- Zorunlu: personel CRUD, manuel vardiya CRUD, M/U/N referans verisi, health, logger, temel doğrulama, hata yönetimi, React entegrasyonu, test ve eğitim teslim kanıtları.
- Ayrı NovaStore SQL ve Flutter projeleri şu an kapsam dışı. PostgreSQL migration ve sorguları ise ana projenin zorunlu parçası. Otomatik planlama, izin/talep, aylık çizelge/mesai, tatil takvimi, Excel, auth ve dashboard/opsiyonel filtreler için kullanıcı ayrı görev vermeden geliştirme başlatma.
- Gerçek kişi verisi/hasta verisi kullanma. Sorumlu hemşire planlama havuzunda yer almaz; statü/role kolonu veya form alanı ekleme. Hizmet yılı bilgi amaçlıdır. Ek mesai aylık türetilir; personel alanı değildir.

## 2. Önce oku — kaynak ve karar sırası

Her işten önce ilgili mevcut kaynak kodu ve şu dosyaların geçerli sürümünü oku. Dosyalar `docs/` altında bulunmalı; iki ayrı repoda ortak sürümler aynı tutulur. Ortak üst klasörde çalışıyorsan `shiftcare-backend/docs/` veya `shiftcare-frontend/docs/` yollarını kontrol et. Eksik dosyayı tahmin etme; bildir.

1. `ShiftCare_SRS_v0.4.md` — kullanıcı ihtiyaçları, iş kuralları, açık konular.
2. `ShiftCare_Product_Backlog_v0.2.md` — görev kimlikleri ve kabul kriterleri.
3. `ShiftCare_SAD_v0.2.md` — mimari ve teknoloji.
4. `ShiftCare_Database_Design_v0.2.md` — fiziksel şema, migration, transaction.
5. `ShiftCare_API_Specification_v0.2.md` — HTTP/DTO sözleşmesi (iki repo için ortak).
6. `ShiftCare_UI_UX_Design_v0.2.md` — ekranlar ve tasarım.
7. `ShiftCare_Test_Plan_v0.2.md` — test ve release kriterleri.

Kullanıcının en son açık kararı geçerlidir (şu an SQL eğitimi/Flutter hariç). İş kuralları için SRS, mimari için SAD, fiziksel şema için DBD, HTTP için API, arayüz için UI ve testler için Test Plan esas alınır. Ayrı eğitim iş paketleri ve `Should/Could` maddeleri bu turda aktive edilmez. Belge çelişkisi iş kuralını veya sözleşmeyi etkiliyorsa durumu açıkla, kullanıcıya seçenek sun, onay olmadan değiştirme. Açık gereksinimleri kendin uydurma. Daha yeni onaylı sürüm varsa referansları güncelle. ERD görseli yardımcıdır; fiziksel şemada DBD veri sözlüğü esas.

## 3. Repository ve katmanlar

Yerel üst klasör `ShiftCare/`; iki ayrı Git repository `shiftcare-backend/`, `shiftcare-frontend/`. Bu dosyayı her iki repo kökünde tut. Üst klasör tek Git deposu olmak zorunda değil. İki repo ayrı teslim edilecek. Kullanıcı izin vermeden uzaktan repo oluşturma, push, yayınlama, git geçmişini değiştirme veya destructive işlem yapma.

Backend: `src/routes` → `controllers` → `services` → `repositories` → PostgreSQL. Middleware logger/error/validation; config ve validator ayrı. HTTP yalnız controller/route katmanında; SQL yalnız veri erişim katmanında (migration hariç); iş kuralları service'de. `app.js` uygulama kurar, `server.js` listen. Yeni dosya/klasörü ihtiyaca göre aç, gereksiz soyutlama yok.

Frontend: `src/pages`, `components/layout`, `components/common`, `components/nurses`, `components/shifts`, `services`, `hooks`; sade React state/effect ve fetch. API erişimi merkezi client ve resource servisleri üzerinden. Tailwind tema değerleri UI belgesinde. Türkçe arayüz, İngilizce kod isimleri. Veri tabanına tarayıcıdan doğrudan erişme. Redux ve gereksiz bağımlılık ekleme.

## 4. Backend / database değişmezleri

- Yalnız `nurses`, `shift_types`, `shift_assignments` tabloları. DBD'deki alanlar ve kısıtlar; SQL snake_case, JSON camelCase. Identity ID, FK, UNIQUE(nurse_id, shift_date), ON DELETE RESTRICT. Parametreli pg sorguları. Sırları SQL ve kod içine gömme.
- M 08:00–17:00 = 9, U 08:00–21:00 = 13, N 08:00–ertesi gün 08:00 = 24. Mola düşülmez. `shiftDate` yerel iş günü `YYYY-MM-DD`; UTC dönüşümüyle gün kayması yaratma. Vardiya süresini client belirlemez.
- Yeni/güncellenen atamada hemşire aktif ve ilgili vardiyaya uygun olmalı. Aynı güne tek atama. Önceki gün N ise yeni vardiya yasak; yeni/güncellenen N'nin ertesi gününde atama varsa yasak. Ay/yıl sınırı ve kayıt sırası fark etmez. PUT sırasında kendi ID'sini hariç tut.
- DBD §7.1: bütün ilgili yazmalarda tek transaction client, ilgili hemşire satır(lar)ını ID sırasıyla `FOR UPDATE` kilitle, atamayı tekrar oku ve doğrula, commit; hatada rollback ve finally release. Silme, güncelleme ve vardiya taşıma yolları dahil. Geçersiz çift kayıt oluşmamalı. Doğrudan DB yazmalarının service kontrollerini atlayabileceğini unutma.
- Referanssız hemşire silinir (204); referanslı pasife alınır (200 action=deactivated), eski atama kalır. Pasif kişi yeniden etkinleştirilebilir. Eski kayıtlar uygunluk/isim değişince otomatik silinmez; tarihsel snapshot yok. Vardiya silme yalnız ilgili atamayı siler.
- Kısmi taslak atamalar kabul edilir; günlük 14/1 kota ve aylık minimum bu sürümde nihai çizelge doğrulaması olarak uygulanmaz. Arayüz taslak olduğuna dair uyarı verir.
- Migration'ları sıralı ve izlenebilir yürüt; uygulanmış migration'ı değiştirme. Test ve demo verisini ayır. Yalnız sentetik seed verileri.

## 5. API ve hata yönetimi

- Base `/api/v1`, varsayılan geliştirme portu 3001 (env ile değişebilir). `/nurses` ve `/shifts` POST/GET/GET:id/PUT/DELETE, ayrıca GET `/shift-types` ve `/health`. DTO ve field validation API belgesine birebir uyar. PUT tam yazılabilir alan setidir, PATCH yok. POST 201 Location, GET/PUT 200, DELETE 204 boş veya belgelenmiş 200 pasife alma. Hata `{error:{code,message,details?}}`, başarı `{data:...}`. 204 body parse etme.
- `/nurses?status=active|inactive|all`, default active. `/shifts` tarih/id artan; ay filtresi henüz opsiyonel, sözleşme revizyonu olmadan ekleme. Bilinmeyen query/field ve geçersiz tarih reddedilir. Boolean/string coercion yapma. Hataları sözleşmedeki 400/404/409/413/415/500/503 kodlarıyla eşle.
- Logger, JSON parser'dan önce; method, endpoint, UTC timestamp (önerilen status/elapsedMs). Body, secret, query değerleri veya gerçek kişisel veri loglama. Merkezi hata middleware en sonda. Stack trace/SQL detayı dışarı dönmez.

## 6. Frontend davranış kuralları

- İlk iki ekran personel ve vardiyalar. CRUD işlemleri gerçek API ile. Personel yönetim listesi status=all, vardiya seçiminde active. M/U/N isim ve saatle gösterilir; renk tek bilgi kaynağı değildir. Formda statü/ek mesai yok; hizmet yılı tam sayı, üç uygunluk bağımsız.
- Yükleniyor, boş, hata, başarı durumlarını ayrı göster. Başarısız işlemde form değerini ve önceki kaydı koru. Kaydetme sırasında çift tıklamayı önle. Silmeden önce onay al. Pasife alma ve fiziksel silme bildirimlerini ayır. 409 mesajlarını kullanıcıya anlaşılır göster.
- API'yi değiştirmeden entegre et. Mock gerekiyorsa açıkça etiketle; teslimde gerçek API ve DB bağlantısını kanıtla. Aylık çizelge/otomatik plan butonu gibi çalışmayan özellikleri bitmiş gösterme.

## 7. Güvenlik ve ortam

Yerel geliştirme portları backend 3001, frontend 5173, PostgreSQL 5432. Grafana ve yapılandırması korunur. PowerShell `npm.ps1` çalıştırmayı engellerse `npm.cmd` kullan. Git sahiplik uyarısında yalnız ilgili depo için komut düzeyinde `-c safe.directory=<mutlak-repo-yolu>` kullan. Global Git güvenlik ayarlarını değiştirme.
- Backend `PORT`, `DATABASE_URL`, `CORS_ORIGIN`, `NODE_ENV`; test için ayrı `TEST_DATABASE_URL` (öneri). Frontend `VITE_API_BASE_URL` tam base URL. `.env.example` yalnız örnek/placeholder. `.env`, node_modules, gerçek DB dump ve secret'lar git dışı. Gerçek veri veya kimlik bilgisi isteme, üretme veya paylaşma. Frontend env'leri gizli değildir, DB URL'yi frontend'e koyma. CORS auth değildir. Yayın öncesi sentetik DB, erişim sınırları, HTTPS ve kötüye kullanım önlemleri değerlendirilmeli. Kullanıcının açık onayı olmadan deploy etme veya gerçek veriye dokunma. Gerçek kullanım öncesi auth, audit, yedek, kurum ve iş kuralı doğrulaması zorunlu.

## 8. Çalışma döngüsü ve test

1. Kullanıcının verdiği backlog ID'sini belirle. İlgili belgeleri/kodu oku, kapsam ve bağımlılığı kısa özetle. Yalnız o görevi tamamla; sonraki işi otomatik başlatma.
2. Mevcut kullanıcı değişikliklerini koru (`git status` ve diff incele). Önce küçük bir uygulama planı, sonra ilgili değişiklikler. Geniş refactor veya yeni bağımlılık gerektiriyorsa gerekçelendir; sözleşme/teknoloji değişiminde onay al.
3. İlgili unit/integration testleri yaz ve çalıştır. Test DB hedefini doğrula. Backend ve frontend kurulum/çalıştırma komutları henüz mevcut değilse önce setup görevinde belirle; var olmayan script'i çalıştırılmış gösterme. Postman tesliminde personel ve vardiya modüllerinin beşer temel CRUD isteği için toplam 10 gerçek ekran görüntüsü gerekir. GUI görüntülerini uydurma; kullanıcı manuel alabilir.
4. Test Plan'a göre sonuçları gerçekçi kaydet: Pass/Fail/Blocked/Not Run. Gerekli README ve ilgili dokümanı güncelle. Kod diff'ini kontrol et, secret taraması yap. Testi geçirtmek için kuralı/testi sessizce gevşetme.
5. Her görev sonunda Türkçe kısa rapor: backlog ID, tamamlananlar, değişen dosyalar, çalıştırılan tam komutlar ve gerçek sonuçlar, çalıştırılmayanlar/engeller, kabul kriterlerinin durumu, önerilen sonraki görev. Commit ve push kullanıcı talimatı ile; DoD'de Git kaydı henüz yoksa bunu açıkça belirt.

## 9. İlk görev ve tamamlanma ölçütü

İlk görev TK-01: mevcut ortamı ve klasörleri incele, Node/npm/Git/PostgreSQL durumunu kontrol et; iki repo yerel başlangıç yapısı ve dokümanlar, gitignore ve env örneği. Henüz CRUD yazma. Kurulum/yetki/DB parolası gibi engelleri bildir; sistemde destructive kurulum yapma. TK-02 tasarım belgelerini referans al, yalnız açık çelişkileri kaydet. Daha sonra TK-03 ve migration/seed altyapısı, US-01–04, US-05–08, TK-04, TK-05/US-09–10, TK-06/07 ve teslim görevleri ayrı talimatlarla. DoD: kabul kriteri, çalışan ilgili test, review, dokümantasyon ve Git kaydı; teslim için kanıtlar ve yayın bağlantıları. İlk sürüm taslak eğitim prototipidir; otomatik nöbet planı değildir.
