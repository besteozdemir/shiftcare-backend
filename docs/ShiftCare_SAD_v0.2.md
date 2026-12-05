# ShiftCare — Software Architecture Document (SAD)

| Doküman bilgisi | Değer |
|---|---|
| Doküman kodu | SC-SAD-001 |
| Sürüm | 0.2 |
| Tarih | 04.12.2026 |
| Durum | Mimari taslak — uygulama öncesi |
| Hedef | Release 0.1 — backend ve frontend eğitim teslimi |
| Referanslar | ShiftCare_SRS_v0.4.md, ShiftCare_Product_Backlog_v0.2.md |

## 1. Amaç ve kapsam

ShiftCare, diyaliz hemşirelerinin kayıtlarını ve vardiya atamalarını yöneten, ileride otomatik aylık nöbet çizelgesi oluşturabilecek bir web uygulamasıdır. Bu belge ilk sürümün teknik mimarisini, sorumluluk sınırlarını ve geliştirme kurallarını tanımlar. Veri tabanı şeması, API sözleşmesi ve ekran tasarımları sonraki tasarım adımlarında ayrıntılandırılacaktır.

**TK-01 kapsam kararı:** Release 0.1, Node.js ve Express.js backend, React web frontend ve kalıcı veri saklama için PostgreSQL’i kapsar. Ayrı NovaStore SQL ve Flutter eğitim teslimleri kapsam dışındadır.

### 1.1 Release 0.1 kapsamı
- Hemşire ekleme, listeleme, detay, güncelleme ve silme/pasife alma.
- Manuel vardiya ataması ekleme, listeleme, detay, güncelleme ve silme.
- PostgreSQL ile kalıcı veri saklama.
- REST API, Express routing, istek logger middleware'i, temel veri doğrulama ve hata yönetimi.
- React web arayüzünden personel ve vardiya yönetimi.
- Postman ile CRUD testleri, proje tanıtımı, README, ekran görüntüleri ve public GitHub teslimleri; frontend canlı demo.
- Ay/yıl filtreleme, izin yönetimi ve basit nöbet sayısı özeti yalnızca zorunlu teslimler tamamlandıktan sonra değerlendirilecek Should Have işleridir.

### 1.2 Kapsam dışı
- Otomatik nöbet planlama, optimizasyon ve nihai aylık çizelge onayı.
- Tam kapsamlı izin/talep yönetimi, aylık saat ve fazla mesai raporları, Excel/PDF dışa aktarma.
- Mobil istemci, ayrı SQL eğitimi teslimi, mikroservisler, mesaj kuyrukları ve Kubernetes.
- Gerçek hastane ortamında kullanım ve gerçek çalışan verisi. Kimlik doğrulama/yetkilendirme ve kurum onayı gerçek kullanımdan önce zorunludur.

## 2. Teknoloji yığını

| Katman | Teknoloji | Karar kaynağı |
|---|---|---|
| Backend runtime | Node.js | Eğitim yönergesi |
| Backend framework | Express.js | Eğitim yönergesi |
| API | REST, HTTP, JSON | Eğitim yönergesi |
| Frontend | React.js | Kullanıcı tercihi; eğitim yönergesine uygun |
| Dil | JavaScript | İlk sürüm tercihi; TypeScript zorunlu değil |
| Veri tabanı | PostgreSQL | Kullanıcı tercihi |
| Veri erişimi | pg (node-postgres), parametreli SQL | TK-01 kararı |
| Frontend araçları | Vite, Tailwind CSS | TK-01 kararı |
| API istemcisi | Tarayıcı fetch API | Mimari öneri; ekstra bağımlılık gerekmez |
| API testi | Postman | Eğitim yönergesi |
| IDE / coding agent | VS Code / Codex | Çalışma tercihi |
| Versiyon kontrolü | Git, GitHub | Eğitim teslimi |
| Frontend hosting | Netlify veya eşdeğeri | Netlify önerisi; sağlayıcı kesin değil |

Node.js için desteklenen bir LTS sürümü kullanılmalı. Paket sürümleri kurulum sırasında uyumluluğa göre seçilmeli, package-lock.json repoya eklenmeli, README'de kullanılan sürümler belirtilmelidir. Backend ve veri tabanı hosting sağlayıcıları henüz seçilmemiştir.

## 3. Mimari yaklaşım

Backend **modüler monolit ve katmanlı mimari** olarak tasarlanır. Tek Express uygulaması içerisinde personel ve vardiya modülleri ayrıştırılır. React ayrı bir istemcidir, PostgreSQL'e doğrudan erişmez. Mikroservislerin dağıtım ve ağ karmaşıklığı ilk sürüm için gerekli değildir.

```mermaid
flowchart TD
    U["Sorumlu hemşire / demo kullanıcısı"] --> F["React.js + Vite + Tailwind CSS"]
    F <-->|"HTTP REST / JSON"| R["Express routes ve istek middleware"]
    R --> C["Controllers"]
    C --> S["Services: Nurse / Shift"]
    S --> P["Repositories"]
    P <-->|"pg / parametreli SQL"| D[(PostgreSQL)]
    R -.-> E["Merkezi hata yönetimi"]
    C -.-> E
```

### 3.1 Katman sorumlulukları

| Katman | Sorumluluk | Yapmaması gereken |
|---|---|---|
| Routes | HTTP method ve path eşleştirme, middleware bağlama | SQL veya iş kuralı yazmak |
| Middleware | Logger, istek doğrulama, CORS, merkezi hata yakalama | Modüle özel iş mantığını üstlenmek |
| Controllers | HTTP girdisini almak, service çağırmak, response üretmek | Doğrudan veri tabanı sorgulamak |
| Services | İş kuralları, uygunluk, çakışma kontrolü, işlem koordinasyonu | HTTP response veya UI üretmek |
| Repositories | Parametreli sorgular, kayıt okuma/yazma, transaction desteği | HTTP ve ekran mantığı içermek |
| Config | Ortam değişkenleri, bağlantı havuzu ve uygulama ayarları | Gizli bilgileri kaynak koda yazmak |
| Frontend | Formlar, tablolar, navigasyon, hata/yüklenme/boş durumları | Veri tabanına doğrudan erişmek; sunucu doğrulamasını ikame etmek |

Bağımlılık yönü: routes → controllers → services → repositories → PostgreSQL. Modüller birbirinin HTTP controller'larını çağırmamalıdır. Ortak iş kuralları service seviyesinde tutulur.

## 4. Bileşen ve modül tasarımı

| Modül | Sorumluluk | Hedef |
|---|---|---|
| Nurse Management | Hemşire CRUD, aktiflik, vardiya uygunluğu, hizmet yılı | 0.1 |
| Shift Management | Manuel vardiya CRUD, hemşire referansı, tarih ve tür kontrolü | 0.1 |
| Leave / Preference | İzinler ve personel talepleri | 0.2; basit izin CRUD 0.1 için isteğe bağlı |
| Schedule Management | Aylık taslaklar, düzenleme ve onay | 0.2+ |
| Working Hours / Reporting | Minimum ve toplam saat, ek mesai, Excel | 0.2+ |
| Scheduling Engine | Kesin/esnek kısıtlarla otomatik çizelge | 1.0 |
| Authentication / Authorization | Erişim kontrolü | Gerçek veri öncesi zorunlu |

Planlama motoru ileride ayrı bir service/modül olarak eklenebilir. Girdi olarak ay, uygun personeller, vardiya ihtiyaçları, izinler, talepler ve geçmiş ay sınır bilgileri alacaktır. Çıktısı taslak atamalar ve kural ihlali raporudur; başarısız bir planı onaylı olarak saklamamalıdır. Algoritma ve varsa ayrı optimizasyon servisi henüz seçilmemiştir.

## 5. Veri mimarisi (ön tasarım)

| Mantıksal varlık | Temel veriler |
|---|---|
| Nurse | ID, ad, soyad, hizmet yılı, aktiflik, üç vardiya için uygunluk |
| ShiftType | M: 08–17 / 9 saat; U: 08–21 / 13 saat; N: 08–08 / 24 saat |
| ShiftAssignment | ID, hemşire referansı, başlangıç tarihi, vardiya türü |

Bir hemşire birden çok vardiya atamasına sahip olabilir. Bir atama tek hemşireye ve tek vardiya türüne bağlıdır. Vardiya türleri PostgreSQL’de `shift_types` referans tablosunda saklanır. Fiziksel şema ve migration sırası Database Design belgesinde tanımlıdır.

- Personel sayısı dinamik olmalıdır; sabit hemşire sayısı veya isim listesi kodlanmaz.
- Hemşire statüsü alanı yoktur; sorumlu hemşire planlama havuzunda bulunmaz. Kendi Excel satırı gerekip gerekmediği açıktır.
- Hizmet yılı bilgi amaçlıdır ve vardiya adaletini etkilemez. İlk sürümde negatif olmayan tam sayı önerilir.
- Vardiya ataması bulunan personel pasife alınır ve atamaları korunur. Referanssız personel fiziksel olarak silinir. Personel uygunluğunu değiştirmek mevcut atama kayıtlarını değiştirmez.
- Foreign key, NOT NULL, CHECK ve uygun UNIQUE kısıtlarıyla veri bütünlüğü korunmalı; aynı kişi/tarih için mükerrer vardiya engellenmelidir. Eşzamanlı isteklerde veri tabanı kısıtları kullanılmalıdır.
- Tarih/saat işlemlerinde vardiyanın yerel başlangıç tarihi korunur. 24 saat nöbet ertesi gün 08:00'de biter. İş takvimi Europe/Istanbul olarak önerilir; log zaman damgaları UTC olabilir.
- pg Pool kullanılmalı; birden fazla ilişkili yazma işlemi gerektiğinde transaction uygulanmalıdır. Şema değişiklikleri sürümlenmiş SQL migration dosyalarıyla yönetilmelidir.
- Planlanan ek mesai hemşirenin sabit alanı değildir; ay bazlı hesaplanır. Ayrıntılı saat raporu ilk sürümde kapsam dışıdır.

### 5.1 İş kuralları ve ilk sürümün sınırı

SRS'deki vardiya türleri ve bireysel uygunluk, aktif personel ve aynı güne tek atama kuralları ilk sürümün veri doğrulamasına temel oluşturur. Manuel vardiya ekleme ve güncellemede önceki gün N varsa veya işlemdeki N’nin ertesi gününde mevcut atama varsa işlem reddedilir. Bu kontrol ay ve yıl sınırları dahil iki yönlü uygulanır. Günlük kota, tüm aylık minimum saat ve adalet kuralları nihai planlama aşamasında uygulanır. Release 0.1, kısmi manuel atamaları içerebilir; tamamlanmış ve doğrulanmış hastane çizelgesi olarak sunulmaz.

Nihai üründe hafta içi gün sayısı × 8 saatten hafta içine denk gelen resmî tatil saatleri düşülür. Minimum aşılabilir; ek mesai her ay bağımsızdır. İzinlerin ve yarım gün tatillerin etkisi, ay sınırında nöbet saatleri, çalışma üst sınırları ve diğer açık noktalar SRS'de teyit beklemektedir. Codex bunlar hakkında kendi başına kural uydurmamalıdır.

## 6. API mimarisi

Base path `/api/v1`. Varsayılan yerel API adresi `http://localhost:3001/api/v1`. Uçların istek ve yanıt şemaları API Specification belgesinde tanımlıdır.

| Method | Path | İşlem |
|---|---|---|
| GET | /api/v1/health | Uygulama sağlık kontrolü |
| GET | /api/v1/shift-types | M/U/N referans verisi |
| POST | /api/v1/nurses | Hemşire ekle |
| GET | /api/v1/nurses | Hemşire listele |
| GET | /api/v1/nurses/:id | Hemşire detay |
| PUT | /api/v1/nurses/:id | Hemşire güncelle |
| DELETE | /api/v1/nurses/:id | Hemşire sil/pasife al |
| POST | /api/v1/shifts | Vardiya ata |
| GET | /api/v1/shifts | Atamaları listele |
| GET | /api/v1/shifts/:id | Atama detay |
| PUT | /api/v1/shifts/:id | Atama güncelle |
| DELETE | /api/v1/shifts/:id | Atama sil |

Önerilen HTTP durum kodları: 200 başarılı okuma/güncelleme, 201 oluşturma, 204 başarılı silme (gövdesiz), 400 geçersiz girdi, 404 bulunamayan kayıt, 409 çakışma, 500 beklenmeyen hata. Hata yanıtlarının tutarlı JSON formatı ve pasife alma yanıtı API sözleşmesinde netleştirilir. Logger method, endpoint (hassas query değerleri olmadan) ve zaman damgasını kaydeder; istek gövdelerini, kişisel bilgileri veya sırları loglamaz.

## 7. Frontend mimarisi

React fonksiyonel bileşenleri ve hooks ile ilerlenir. İlk sürüm için useState/useEffect gibi yerleşik durum yönetimi yeterlidir; global state kütüphanesi ancak ihtiyaç oluşursa değerlendirilir.

| Sayfa / bileşen | Sorumluluk |
|---|---|
| Personel yönetimi | Liste, ekleme/düzenleme formu, silme veya pasifleştirme |
| Vardiya yönetimi | Atama listesi, personel/tarih/tür seçimi, ekleme/düzenleme/silme |
| Ortak bileşenler | Navigasyon, tablo, form, onay diyaloğu, hata bildirimi |
| API services | fetch çağrıları, base URL, JSON yanıt ve hata yönetimi |

Türkçe arayüz önerilir. Form etiketleri, klavye erişimi ve anlaşılır hata mesajları sağlanır. Frontend doğrulaması kullanıcı deneyimi içindir; son doğrulama backend'de yapılır. API URL ortam değişkeninden okunmalı (`VITE_API_BASE_URL`); frontend değişkenlerinde sır saklanmamalıdır. Navigasyon ve wireframe detayları UI/UX tasarımında belirlenir.

## 8. Repository ve klasör yapısı

İki ayrı Git repository önerilir; yerel çalışma alanı ortak üst klasördür. Aşağıdaki şema hedef yapıdır, oluşturulmuş dosyaları ifade etmez.

```text
ShiftCare/
├── shiftcare-backend/             # ayrı Git repository
│   ├── src/
│   │   ├── config/
│   │   ├── routes/
│   │   ├── controllers/
│   │   ├── services/
│   │   ├── repositories/
│   │   ├── middlewares/
│   │   ├── validators/
│   │   ├── app.js
│   │   └── server.js
│   ├── database/
│   │   ├── migrations/
│   │   └── seeds/
│   ├── tests/
│   ├── postman/
│   ├── docs/
│   ├── .env.example
│   ├── .gitignore
│   ├── package.json
│   ├── package-lock.json
│   └── README.md
└── shiftcare-frontend/            # ayrı Git repository
    ├── src/
    │   ├── components/
    │   ├── pages/
    │   ├── services/
    │   ├── hooks/
    │   ├── assets/
    │   ├── App.jsx
    │   └── main.jsx
    ├── docs/
    ├── .env.example
    ├── .gitignore
    ├── package.json
    ├── package-lock.json
    └── README.md
```

`app.js` Express uygulamasını kurar, `server.js` sunucuyu başlatır. Bu ayrım test edilebilirliği artırır. SRS, backlog ve SAD belgeleri backend `docs/` altında ana referans olarak tutulabilir; frontend `docs/` içinde ilgili referansların aynı sürümleri veya bağlantıları bulunmalıdır. İki repo arasında API sözleşmesi ortak kaynak kabul edilir. Gereksiz boş klasörler veya modüller ilk aşamada oluşturulmak zorunda değildir.

## 9. Güvenlik, yapılandırma ve yayınlama

- Varsayılan yerel portlar backend `3001`, frontend `5173`, PostgreSQL `5432`. Backend ayarları `PORT`, `DATABASE_URL`, `CORS_ORIGIN` ve `NODE_ENV`. Yerel CORS origin’i `http://localhost:5173`. `.env` Git dışında tutulur ve `.env.example` yalnızca örnek değerler içerir.
- SQL injection'a karşı parametreli sorgular kullanılır. Veri tabanı erişimi yalnızca backend üzerinden ve sınırlı yetkili kullanıcıyla yapılır.
- CORS yalnızca gerekli web origin'lerine izin verir; CORS bir kimlik doğrulama mekanizması değildir.
- Public repo, ekran görüntüleri ve demo yalnızca sentetik veriler kullanır. Hasta verisi hiçbir sürümde bu kapsamda değildir. Kamuya açık yazılabilir demo ayrı test veri tabanıyla sınırlandırılmalı, mümkünse erişim kısıtı ve istek sınırlandırması uygulanmalıdır.
- Frontend statik yayın (Netlify veya eşdeğeri), backend Node.js çalıştırabilen bir hosting ortamı, PostgreSQL ise backend'in erişebildiği bir veri tabanı hizmeti gerektirir. Yerel PostgreSQL tek başına canlı frontend için yeterli değildir.
- HTTPS, production bağlantı güvenliği, gizli ortam değişkenleri ve canlı API erişimi dağıtım aşamasında doğrulanır. Backend/DB sağlayıcısı, maliyet ve demo erişim yöntemi henüz açık kararlardır.
- Gerçek kullanım öncesi kimlik doğrulama/yetkilendirme, audit, yedekleme ve geri yükleme, veri saklama/koruma, çalışma kurallarının teyidi ve kurum onayı tamamlanmalıdır.

## 10. Test ve eğitim teslimi

| Test seviyesi | Kapsam |
|---|---|
| Service testleri | Vardiya uygunluğu, geçersiz giriş ve çakışma kuralları |
| Repository/API entegrasyon | PostgreSQL üzerinde CRUD, ilişkiler ve hata yanıtları |
| Postman | Personel ve vardiya için create, list, detail, update, delete; başarılı ve hatalı örnekler |
| Web demo | Formdan kayıt, düzenleme, listeleme, silme ve hata/boş durumları |

Test verileri üretim veya gerçek personel verilerinden ayrı olmalıdır. Testler çalıştırılmadan başarılı olarak işaretlenmez.

Backend yönergesi: ihtiyaç analizi, veri modeli ve API tasarım çıktıları; Node.js/Express, routing, CRUD, logger; Postman ekran görüntüleri, 1–2 sayfalık proje tanıtımı, README ve public kaynak kod deposu (`package.json` dahil). Proje sahibi, eğitmenin TaskFlow yerine ShiftCare senaryosuna izin verdiğini bildirdi (OI-011, **Closed**). Frontend yönergesi: React gibi bir JS kütüphanesi, CSS, ekle/listele/güncelle/sil, en az bir ekran görüntüsü, public repo ve canlı yayın. Vardiya yönetimi teknik olarak bu ölçütleri karşılayabilir.

## 11. Mimari karar kayıtları (ADR özeti)

| ID | Karar | Durum / gerekçe |
|---|---|---|
| ADR-001 | Node.js + Express | Eğitim gereksinimi |
| ADR-002 | React.js | Kullanıcı kararı |
| ADR-003 | PostgreSQL | Kullanıcı kararı; kalıcı ilişkisel veri |
| ADR-004 | Yalnızca backend/frontend çalışma kapsamı | Kullanıcı kararı; ayrı SQL ve Flutter teslimleri ertelendi |
| ADR-005 | Modüler monolit + katmanlı yapı | Öneri; tek geliştirici için sadelik |
| ADR-006 | JavaScript + Vite + Tailwind + pg | TK-01’de onaylandı |
| ADR-007 | İki ayrı repository | TK-01’de mevcut yapı doğrulandı |
| ADR-008 | API v1 ve REST CRUD | HTTP ayrıntıları güncel API Specification belgesinde tanımlı |
| ADR-009 | Sentetik demo ve gerçek kullanımın ayrılması | Gizlilik ve güvenlik gereksinimi |

## 12. Codex geliştirme talimatları

1. Görevden önce güncel SRS, Product Backlog ve SAD belgelerini oku. ADR-004 kapsam kararını uygula.
2. Yalnızca istenen backlog görevini geliştir. Tüm ürünü tek seferde oluşturma. Otomatik planlama, mobil veya ayrı SQL eğitim projesi ekleme.
3. Veri tabanı ve API tasarım dokümanları hazırlandığında onları kullan. Kesin olmayan şema veya sözleşme kararlarını kendiliğinden kesinleştirme; öneriyi ve varsayımı belirt.
4. Mevcut mimari katmanları koru; service kurallarını controller veya frontend'e taşıma. Gerçek personel isimlerini ve sırları örnek verilere ekleme.
5. Her değişiklik için ilgili backlog/SRS kimliğini, değiştirilen dosyaları, testleri ve test sonuçlarını raporla. Çalıştırılmayan testleri açıkça belirt. İlgisiz refactoring veya bağımlılık ekleme yapma.
6. Kullanıcının açık onayı olmadan canlı ortama yayınlama, public repo oluşturma veya gerçek veriyi işleme. Önce yerel demo ve teslim kriterlerini doğrula.

## 13. Açık teknik kararlar ve sonraki aşama

- Hosting ve paket sürümleri: ortam kurulumu ve deployment planında seçilecek.
- Eğitmen konu teyidi ve SRS'deki algoritma belirsizlikleri açık kalmaktadır.

**Sonraki adım:** TK-02’de güncel fiziksel veri modeli, API sözleşmesi ve UI tasarım belgelerinin tutarlılığını doğrula.

## 14. Referanslar ve sürüm geçmişi

- ShiftCare_SRS_v0.4.md — ürün gereksinimleri ve iş kuralları.
- ShiftCare_Product_Backlog_v0.2.md — iş paketleri ve kabul kriterleri; güncel kapsam değişikliği bu SAD'de belirtilmiştir.
- Backend Geliştirme Proje Yönergesi — TaskFlow, s. 4–7 ve 12–15.
- Web Geliştirme; Javascript Proje Yönergesi, s. 1–2.

| Sürüm | Değişiklik |
|---|---|
| 0.1 | İlk mimari taslak; Node.js/Express, React.js, PostgreSQL; backend/frontend kapsamı; katmanlar, güvenlik, teslim ve Codex çalışma kuralları |
| 0.2 | 04.12.2026, TK-01. Onaylanan teknoloji ve yerel portlar kayda alındı. Vardiya referansı, dinlenme ve personel davranışları güncel tasarımla eşleştirildi. |
| 0.2 | 05.12.2026. Proje sahibinin bildirdiği eğitim senaryosu onayı kayda alındı (OI-011). |
