# ShiftCare — Software Requirements Specification (SRS)

| Doküman bilgisi | Değer |
|---|---|
| Doküman kodu | SC-SRS-001 |
| Sürüm | 0.4 |
| Tarih | 04.12.2026 |
| Durum | Taslak — paydaş onayı bekliyor |
| Proje adı | ShiftCare (geçici) |
| Kapsam | Diyaliz hemşireleri çalışma ve nöbet çizelgesi |
| İlk sürüm | Release 0.1 — eğitim teslimi |
| Hedef sürüm | Release 1.0 — gerçek kullanım için doğrulanmış ürün |

## 1. Amaç ve kapsam

### 1.1 Problem tanımı
Diyaliz sorumlu hemşiresi aylık çalışma çizelgelerini Excel üzerinde manuel olarak hazırlamaktadır. Günlük vardiya ihtiyaçları, bireysel vardiya uygunluğu, izinler, dinlenme, çalışma saatleri ve adil dağılım kurallarını birlikte değerlendirmek zaman almaktadır.

### 1.2 Ürün amacı
Personel ve vardiya kayıtlarının yönetilebildiği, aylık çalışma çizelgelerinin oluşturulabildiği ve nihai sürümde tanımlı kurallara göre otomatik planlama yapabilen bir sistem geliştirmek. Çıktılar sorumlu hemşirenin kontrol ve onayına sunulacaktır.

### 1.3 Başarı ölçütleri
- Release 0.1: Eğitim yönergesine göre gerekli CRUD, routing, logger, Postman testleri, dokümantasyon ve web yayınlama tamamlanmalıdır.
- Release 1.0: Onaya sunulan çizelge doğrulanmış kesin kurallara uymalı; karşılanamayan ihtiyaçlar açıkça gösterilmelidir. Sorumlu hemşire çizelgeyi kontrol edip düzenleyebilmelidir.
- Manuel hazırlama süresindeki azalma, gerçek kullanım öncesi ve pilot kullanım sırasında ölçülecektir. Sayısal hedef henüz belirlenmemiştir.

## 2. Paydaşlar ve kullanıcılar

| Paydaş | Rol |
|---|---|
| Sorumlu hemşire | İhtiyaç sahibi, çizelge hazırlayan birincil kullanıcı ve nihai onaylayan |
| Personel hemşireleri | Çizelgede yer alan çalışanlar; mobil erişim ileride değerlendirilebilir |
| Geliştirici | Analiz, tasarım, geliştirme, test ve teslim |
| Eğitim programı eğitmenleri | Eğitim teslimlerinin değerlendirilmesi |
| Hastane yönetimi | Gerçek kullanım için potansiyel onay ve yetkilendirme paydaşı |

Hemşire kayıtlarında statü alanı bulunmayacaktır. Sorumlu hemşire çizelgeyi yöneten kullanıcıdır; günlük vardiya ihtiyacına dahil değildir. Kendi çizelge satırının nasıl tutulacağı ayrıca belirlenir. Personel hesabı ilk teslim için zorunlu değildir.

## 3. Mevcut durum ve hedef süreç

**AS-IS:** Personel, izin ve vardiya bilgileri toplanır; aylık Excel çizelgesi manuel hazırlanır ve kontrol edilir.

**TO-BE:** Personel bilgileri güncellenir → ay ve yıl seçilir → izinler ve talepler tanımlanır → kurallar ve saat hedefleri belirlenir → taslak çizelge oluşturulur → kural kontrolü yapılır → sorumlu hemşire düzenler ve onaylar → Excel çıktısı alınır.

İlk eğitim sürümünde otomatik oluşturma ve nihai onay akışı bulunmak zorunda değildir.

## 4. Alan modeli ve iş verileri

Bu tablo mantıksal gereksinimleri tanımlar; fiziksel veri tabanı şeması değildir.

| Kavram | Tutulması gereken bilgiler |
|---|---|
| Hemşire | Benzersiz kimlik, ad, soyad, hizmet yılı, aktiflik, her vardiya türü için uygunluk |
| Vardiya türü | Tür, başlangıç ve bitiş zamanı, süre |
| Vardiya ataması | Hemşire, başlangıç tarihi, vardiya türü; bitiş zamanı türetilebilir |
| Aylık çizelge | Ay, yıl, ilgili atamalar; nihai üründe durum ve onay bilgisi |
| İzin | Hemşire, başlangıç ve bitiş tarihi; izin türü gerekiyorsa doğrulanacak |
| Personel talebi | Hemşire, tarih veya tarih aralığı, çalışma/çalışmama tercihi |
| Aylık hedef | Ay ve yıl, hafta içi gün sayısı, hafta içine denk gelen tatil indirimi, minimum saat; kişisel izin ve yarım gün düzeltmeleri açık |
| Aylık personel saat özeti | Hemşire, ay/yıl, minimum saat, toplam çalışma saati, ek mesai saati, eksik saat; her ay bağımsız hesaplanır, önceki aydan ek mesai devri yoktur; planlanan ve gerçekleşen saat ayrımı teyit edilecek |
| Resmî tatil | Tarih veya tarih aralığı; saat hedefine etkisi doğrulanacak |

Personel sayısı ve vardiya uygunluklarına göre çalışan sayıları dinamik olarak hesaplanmalıdır; sabit personel sayısı varsayılmaz. Release 0.1’de en az bir vardiya ataması bulunan personel pasife alınır ve mevcut atamaları korunur. Hiç ataması bulunmayan kayıt fiziksel olarak silinebilir. Personelin vardiya uygunluğu güncellendiğinde mevcut atama kayıtları korunur.

### 4.1 Vardiya türleri

| Kod (öneri) | Vardiya | Başlangıç | Bitiş | Süre |
|---|---|---|---|---:|
| M | Normal mesai | 08:00 | 17:00 | 9 saat |
| U | Uzun mesai | 08:00 | 21:00 | 13 saat |
| N | Nöbet | 08:00 | Ertesi gün 08:00 | 24 saat |

Yemek molaları düşülmez. 24 saat nöbetin saatlerinin ay sınırında hangi aya yazılacağı ayrıca doğrulanacaktır.

### 4.2 Günlük vardiya ihtiyacı

Sorumlu hemşire bu sayılara dahil değildir.

| Gün | M | U | N | Toplam |
|---|---:|---:|---:|---:|
| Pazartesi | 8 | 5 | 1 | 14 |
| Salı | 12 | 1 | 1 | 14 |
| Çarşamba | 8 | 5 | 1 | 14 |
| Perşembe | 12 | 1 | 1 | 14 |
| Cuma | 8 | 5 | 1 | 14 |
| Cumartesi | 12 | 1 | 1 | 14 |
| Pazar | 0 | 0 | 1 | 1 |
| Haftalık toplam | 60 | 18 | 7 | 85 |

Bu sayılar vardiyanın başladığı güne göre sayılır. Pazar sabahı önceki nöbet sona erer; yeni nöbet başlar. Bu zaman yorumunun paydaşla teyidi önerilir.

## 5. İş kuralları (Business Rules)

### 5.1 Kesin kurallar (Hard Constraints)

| ID | Kural | Durum |
|---|---|---|
| BR-001 | Her takvim gününde tam bir adet 24 saatlik yeni nöbet başlar. | Paydaş bilgisi |
| BR-002 | Pazartesi, çarşamba ve cuma 8 M, 5 U, 1 N atanır. | Paydaş bilgisi |
| BR-003 | Salı, perşembe ve cumartesi 12 M, 1 U, 1 N atanır. | Paydaş bilgisi |
| BR-004 | Pazar günü planlanan hemşirelere yalnızca 1 N atanır. | Paydaş bilgisi |
| BR-005 | N atanan hemşireye takip eden takvim gününde yeni vardiya atanmaz. Manuel ekleme ve güncellemede önceki gün N ise veya işlemdeki N’nin ertesi gününde mevcut atama varsa işlem reddedilir. Ay ve yıl sınırları dahildir. | Release 0.1 için iki yönlü kontrol onaylandı |
| BR-006 | İzin aralığıyla çakışan vardiya atanmaz. | Paydaş bilgisi; saat sınırı doğrulanacak |
| BR-007 | Hemşireye uygun olmadığı vardiya türü atanmaz. | Paydaş bilgisi |
| BR-008 | Bir hemşireye aynı gün birden fazla yeni vardiya veya çakışan vardiyalar atanmaz. | Önerilen sistem kuralı |
| BR-009 | Bayram ve resmî tatilde günün normal personel ihtiyacı korunur. | Paydaş bilgisi |
| BR-010 | Pasif personel yeni çizelgeye alınmaz. | Önerilen sistem kuralı |
| BR-011 | Sorumlu hemşireye U ve N atanmaz; normal personel planlama havuzu dışında tutulur. | Paydaş bilgisi; ayrı gösterim yöntemi açık |
| BR-012 | Sorumlu hemşire günlük personel ihtiyacı hesabı dışındadır. | Paydaş bilgisi |
| BR-013 | Vardiya sürelerinden yemek molası düşülmez. | Paydaş bilgisi |
| BR-017 | Cumartesi başlayan nöbet, cumartesi çalışma sayısına dahil edilir. | Paydaş bilgisi |
| BR-021 | Her çalışan için minimum aylık çalışma süresi, ayın hafta içi gün sayısının 8 ile çarpımından hafta içine denk gelen resmî tatil saatleri düşülerek hesaplanır. Minimumun üstüne çıkılabilir. | Paydaş bilgisi; yarım gün ve izin düzeltmeleri açık |
| BR-023 | Ek mesai her ay bağımsız hesaplanır, sonraki aya devretmez. | Paydaş bilgisi |
| BR-024 | Hizmet yılı planlama veya nöbet dağılımı kararlarını etkilemez. | Paydaş bilgisi; alan yalnızca bilgi amaçlı |

BR-017 önceki taslakta esnek kurallar arasında yer alıyordu. Bu bir tercih değil, sayım tanımı olduğu için burada kesin kurala taşınmıştır; ID korunmuştur.

### 5.2 Optimizasyon hedefleri (Soft Constraints)

| ID | Kural | Durum |
|---|---|---|
| BR-014 | Nöbetler uygun hemşireler arasında dengeli dağıtılır. | Paydaş bilgisi |
| BR-015 | Uzun mesailer uygun hemşireler arasında dengeli dağıtılır. | Paydaş bilgisi |
| BR-016 | Cumartesi çalışmaları dengeli dağıtılır. | Paydaş bilgisi |
| BR-018 | Pazar nöbetleri ayrıca dengeli dağıtılır. | Paydaş bilgisi |
| BR-019 | Personel yeterliyse U sonrası ertesi gün yeni vardiya verilmez. | Paydaş bilgisi; yetersizlikte atanabilecek vardiyalar açık |
| BR-020 | Çalışma ve çalışmama talepleri mümkün olduğunca karşılanır. | Geçici yorum; kesin/esnek ayrımı doğrulanacak |
| BR-022 | Resmî tatil çalışmaları dengeli dağıtılır. | Teyit bekliyor |

Teorik nöbet dağılımı: D gün ve E uygun personel için kişi başına taban hedef floor(D/E), kalan D mod E kadar kişiye bir ek nöbet. E=0 ise planlama mümkün değildir. İzinler, dinlenme ve diğer kısıtlar teorik dağılımı değiştirebilir. Adalet ölçütleri ve ağırlıklar tasarım aşamasında paydaşla belirlenecektir.

BR-021 minimum saat kuralıdır. Yalnızca pazartesi–cuma günleri hesaba katılır; hafta içine denk gelen tam gün resmî tatiller için 8 saat düşülür. Yarım gün ve kişisel izin düzeltmeleri doğrulanacaktır. Örneğin Aralık 2026 için 23 hafta içi günü ve tam gün tatil olmadığı varsayımıyla minimum 184 saattir. Hafta sonu ve tatilde yapılan çalışmalar toplam çalışma saatine dahil edilir. Ek mesai = max(0, toplam saat − minimum saat); eksik saat = max(0, minimum saat − toplam saat). Her ay bağımsız hesaplanır, ek mesai sonraki aya aktarılmaz (BR-023). Hizmet yılı yalnızca bilgilendirme alanı olarak tutulur, vardiya dağılımını etkilemez (BR-024). Planlanan ve gerçekleşen saat ayrımı açık kalır. Minimumun aşılabilmesi sınırsız çalışma izni anlamına gelmez; geçerli üst sınırlar ve dinlenme kuralları doğrulanmalıdır.

## 6. Fonksiyonel gereksinimler (Functional Requirements)

M = İlk eğitim tesliminde zorunlu; S = süre kalırsa; L = sonraki sürüm. Önceki FR kimlikleri korunmuştur.

| ID | Sistem gereksinimi | Sürüm |
|---|---|---|
| FR-001 | Sorumlu kullanıcı hemşire ekleyebilmelidir. | M |
| FR-002 | Hemşireler listelenebilmelidir. | M |
| FR-003 | Hemşire detayları görüntülenebilmelidir. | M |
| FR-004 | Hemşire bilgileri güncellenebilmelidir. | M |
| FR-005 | Hemşire silinebilmeli veya geçmiş kayıtlarını koruyacak şekilde pasife alınabilmelidir. | M |
| FR-006 | Her hemşirenin vardiya uygunlukları kaydedilebilmelidir; statü alanı bulunmaz. | M |
| FR-007 | Aylık çalışma planı için ay ve yıl seçilebilmelidir. | S |
| FR-008 | İzinler eklenebilmeli, listelenebilmeli, düzenlenebilmeli ve silinebilmelidir. | S |
| FR-009 | Seçilen ay için vardiya atamaları çizelge halinde görüntülenebilmelidir. | S |
| FR-010 | Tanımlı kurallara göre otomatik vardiya ataması yapılabilmelidir. | L |
| FR-011 | Kullanıcı taslak vardiyaları manuel düzenleyebilmelidir. | M (temel atama düzenleme) |
| FR-012 | Sistem kural ihlallerini ve eksik personel ihtiyacını gösterebilmelidir. | L (temel giriş kontrolü M) |
| FR-013 | Personel bazında nöbet sayısı gösterilebilmelidir. | S |
| FR-014 | Cumartesi çalışma sayıları gösterilebilmelidir. | L |
| FR-015 | Aylık minimum, toplam, ek ve eksik çalışma saatleri personel bazında hesaplanıp gösterilebilmelidir. | L; hafta içi hesabı doğrulandı, yarım gün ve kişisel izin düzeltmeleri açık |
| FR-016 | Geçmiş çizelgeler korunmalı ve görüntülenebilmelidir. | L |
| FR-017 | Çizelge Excel formatında dışa aktarılabilmelidir. | L; gerçek ürün için önerilen temel çıktı |
| FR-018 | PDF çıktısı alınabilmelidir. | L; isteğe bağlı |
| FR-019 | Vardiya ataması eklenebilmeli, listelenebilmeli, detayı görüntülenebilmeli, güncellenebilmeli ve silinebilmelidir. | M |
| FR-020 | Personel çalışma/çalışmama talepleri kaydedilebilmelidir. | L |
| FR-021 | Sorumlu hemşire taslağı kontrol edip onaylayabilmelidir. | L |
| FR-022 | Geçerli plan bulunamadığında sistem eksik ihtiyacı veya çakışan kuralları bildirmeli; geçersiz planı onaylı olarak sunmamalıdır. | L |
| FR-023 | Her hemşirenin hizmet yılı bilgi amaçlı kaydedilebilmeli, güncellenebilmeli ve görüntülenebilmelidir; planlama kararlarını etkilemez. | M; doğrudan yıl veya başlangıç tarihi seçimi açık |

## 7. Fonksiyonel olmayan gereksinimler (Non-functional Requirements)

| ID | Gereksinim | Kabul ölçütü / durum |
|---|---|---|
| NFR-001 | Kullanılabilirlik | Türkçe arayüz önerilir. Personel ekleme, düzenleme ve atama işlemleri anlaşılır ekranlardan yapılabilir olmalıdır. |
| NFR-002 | Veri bütünlüğü | Geçersiz hizmet yılı/tarih/uygunluk girişleri reddedilmeli; olmayan personele atama yapılamamalıdır. |
| NFR-003 | Gizlilik | Public repository, Postman ekranları ve herkese açık demo yalnızca sentetik veriler içermelidir. Hasta verisi kapsam dışıdır. |
| NFR-004 | Bakım yapılabilirlik | Personel ve vardiya işlevleri ayrı modüller halinde organize edilmeli; çalıştırma adımları belgelenmelidir. |
| NFR-005 | Test edilebilirlik | Temel CRUD işlemleri başarı ve ilgili hata senaryolarıyla test edilebilmelidir. |
| NFR-006 | Güvenlik | Gerçek personel verisi işlenmeden önce erişim kontrolü, uygun saklama, kurum onayı ve gizlilik değerlendirmesi tamamlanmalıdır. |
| NFR-007 | Performans | Planlama süresi ve hedef kullanıcı/personel ölçeği pilot gereksinimleriyle belirlenecek; henüz sayısal SLA yoktur. |
| NFR-008 | Güvenilirlik | Nihai planlama motoru, kesin kural ihlallerini gizlememeli; taslak ve onaylı plan durumları ayrı tutulmalıdır. |

Eğitim demosu, gerçek hastane kullanımına hazır veya çalışma mevzuatına uyumlu bir sistem olarak sunulmayacaktır. Bu uyum ve klinik hizmet kapasitesinin doğrulanması ayrıca gerekir.

## 8. Kullanım senaryoları (Use Cases)

### UC-01 — Personel ekleme (Release 0.1)
- Aktör: Sorumlu hemşire rolündeki demo kullanıcısı.
- Akış: Personel formunu açar; ad, soyad, hizmet yılı ve vardiya uygunluğunu girer; kaydeder; yeni kayıt listede görünür.
- Alternatif: Zorunlu alan eksikse veya hizmet yılı geçersizse açıklama gösterilir, geçersiz kayıt yapılmaz.
- İlgili: FR-001, FR-002, FR-006, FR-023.

### UC-02 — Personel güncelleme veya silme (Release 0.1)
- Akış: Kullanıcı kayıt seçer, düzenler veya silme/pasife alma işlemi yapar; liste güncellenir.
- Alternatif: Mevcut vardiya ataması bulunan personel pasife alınır ve atamalar korunur. Ataması bulunmayan personel fiziksel olarak silinebilir.
- İlgili: FR-004, FR-005, BR-010.

### UC-03 — Manuel vardiya atama (Release 0.1)
- Akış: Kullanıcı aktif hemşire, tarih ve vardiya türü seçer; kaydeder; atama listede görünür; detay, düzenleme ve silme işlemleri yapılabilir.
- Alternatif: Geçersiz tarih, olmayan personel, vardiya uygunluğu ihlali veya iki yönlü nöbet sonrası dinlenme çakışması reddedilir. İlk sürüm tüm aylık kuralları kontrol etmez; eksik plan taslak/demo olarak değerlendirilir.
- İlgili: FR-011, FR-019, BR-007, BR-011.

### UC-04 — İzin ve talepleri tanımlama (Sonraki sürüm / izin modülü süreye bağlı)
- Akış: Hemşire ve tarih aralığı seçilir, izin veya tercih kaydedilir; planlamaya girdi olur.
- Alternatif: Bitiş başlangıçtan önce olamaz. Kesin izin ve esnek tercih birbirinden ayrılır.
- İlgili: FR-008, FR-020, BR-006, BR-020.

### UC-05 — Otomatik aylık plan oluşturma (Release 1.0)
- Ön koşul: Personel uygunlukları, izinler, aylık hedefler, önceki ayın ilgili vardiya bilgileri ve doğrulanmış kurallar mevcuttur.
- Akış: Ay seçilir; otomatik planlama çalıştırılır; kesin kuralları sağlayan taslak ve tercih/adalet ölçütleri gösterilir; kullanıcı düzenler, tekrar kontrol eder ve onaylar.
- Alternatif: Uygun plan bulunamazsa karşılanamayan gereksinimler gösterilir; sistem sessizce kural gevşetmez.
- İlgili: FR-007, FR-009, FR-010, FR-012, FR-021, FR-022.

### UC-06 — Excel çıktısı alma (Release 1.0)
- Akış: Kullanıcı aylık çizelgeyi seçer, Excel çıktısı oluşturur ve indirir. Personel, hizmet yılı, tarihler, vardiyalar ve minimum/toplam/ek/eksik saat özetleri gösterilir.
- Çıktı düzeni, anonimleştirilmiş mevcut Excel örneği incelendikten sonra kesinleşecektir.
- İlgili: FR-017.

## 9. İlk eğitim teslimi kapsamı (Release 0.1)

### Must Have
- Node.js + Express.js REST API: personel ve vardiya yönetimi; temel CRUD, routing ve method/endpoint/zaman damgası içeren logger.
- Postman ile hemşire ve vardiya modüllerinin ekleme, listeleme, detay, güncelleme ve silme testleri. Modül başına beş, toplam 10 temel CRUD ekran görüntüsü.
- Modern JavaScript framework ile web arayüzü; ekleme, listeleme, güncelleme ve silme. Seçilecek CSS yöntemi yönergeye uygun olmalıdır.
- PostgreSQL ile kalıcı veri saklama, temel giriş doğrulama, sentetik demo verisi, çalıştırma dokümantasyonu ve teslim kaynak kodları.
- Backend için 1–2 sayfalık proje tanıtımı, veri modeli ve API tasarım çıktıları, README, Postman ekranları, package.json dahil public GitHub repo.
- Frontend için public GitHub repo, en az bir ekran görüntüsü ve Netlify veya muadili canlı yayın. Gerçek backend bağlantısı hedeflenir; canlı demo mimarisi daha sonra belirlenir.

### Should Have / Could Have
- İzin yönetimi, ay/yıl filtresi, aylık tablo görünümü, temel çalışma saati veya nöbet özeti.
- Ek dashboard, ileri filtreleme veya raporlama; yalnızca süre yeterliyse.

### Won't Have This Release
- Otomatik çizelge optimizasyonu; adalet hedeflerinin matematiksel modeli; aylar arası optimizasyon; gerçek personel verisiyle kullanım; kapsamlı yetkilendirme.
- Nihai Excel/PDF rapor biçimi; gerçek hastane entegrasyonu.

### Eğitim programının diğer teslimleri

NovaStore SQL ve Flutter, Release 0.1 çalışma paketinin dışında kalan ayrı eğitim projeleridir. Proje sahibi, eğitmenin backend eğitim tesliminde TaskFlow yerine ShiftCare senaryosuna izin verdiğini bildirdi (OI-011, **Closed**).

## 10. Kabul kriterleri ve gereksinim izlenebilirliği

| Test ID | Senaryo | Beklenen sonuç | İzlenebilirlik | Sürüm |
|---|---|---|---|---|
| AT-001 | Geçerli hemşire ekle | Kayıt oluşur ve listede görünür. | FR-001/002 | 0.1 |
| AT-002 | Hemşire detayını aç, güncelle | Değişiklik yeniden listelendiğinde görülür. | FR-003/004 | 0.1 |
| AT-003 | Hemşireyi sil/pasifleştir | Yeni atamalara uygun personel listesinden çıkar. | FR-005, BR-010 | 0.1 |
| AT-004 | Negatif hizmet yılı ile hemşire ekle | Geçersiz giriş reddedilir. | FR-023, NFR-002 | 0.1 |
| AT-005 | Geçerli vardiya ekle, listele, detay aç, güncelle, sil | Beş CRUD işlemi başarıyla gösterilir. | FR-019 | 0.1 |
| AT-006 | Olmayan veya uygun olmayan personele atama yap | Atama kaydedilmez, anlaşılır hata döner. | BR-007, NFR-002 | 0.1 |
| AT-007 | API isteği gönder | Method, endpoint ve zaman damgası loglanır. | Eğitim logger şartı | 0.1 |
| AT-008 | Yayındaki web demosunda personel CRUD işlemlerini yap | Dört işlem çalışır; demo verisi gerçek kişi içermez. | FR-001/002/004/005, NFR-003 | 0.1 |
| AT-009 | Pazartesi ve salı için nihai planı doğrula | Sırasıyla 8/5/1 ve 12/1/1 atama vardır. | BR-002/003 | 1.0 |
| AT-010 | Pazar gününü ve tatil gününü doğrula | Pazar tek yeni nöbet; tatil gününün normal ihtiyacı korunur. | BR-004/009 | 1.0 |
| AT-011 | Nöbet sonrası ertesi güne atama yap | Plan geçersiz olarak işaretlenir. | BR-005 | 1.0 |
| AT-012 | İzinle çakışan vardiya planla | Çakışma engellenir. | BR-006 | 1.0 |
| AT-013 | Cumartesi nöbeti ata | Cumartesi çalışma sayısı bir artar. | BR-017 | 1.0 |
| AT-014 | Sorumlu hemşirenin ayrı çizelge bilgisini göster (gerekiyorsa) | Günlük personel ihtiyacı sayımı değişmez; U/N atanmaz. | BR-011/012 | 1.0 |
| AT-015 | İhtiyacı karşılamaya yetersiz personelle planla | Geçerli plan yoksa sorun bildirilir; geçersiz plan onaylanmaz. | FR-022 | 1.0 |
| AT-016 | Aynı çizelgeyi Excel'e aktar | Onaylanan kayıtlarla çıktı eşleşir. | FR-017 | 1.0 |
| AT-017 | Minimum saat için 20 hesaba dahil gün, 176 toplam saat gir | Minimum 160, ek mesai 16, eksik saat 0 gösterilir (önerilen hesap). | FR-015, BR-021 | 1.0 |
| AT-018 | Minimum saat için 20 hesaba dahil gün, 150 toplam saat gir | Minimum 160, eksik saat 10 gösterilir; nihai plan minimumu karşılamadan geçerli sayılmaz. | FR-015, BR-021 | 1.0 |
| AT-019 | Ayda 23 hafta içi günü ve 1 tam gün hafta içi tatili bulunur | Minimum 176 saat olur; hafta sonları hedefi artırmaz. | BR-021 | 1.0 |
| AT-020 | Önceki ay 16 saat ek mesai, yeni ay minimuma eşit toplam çalışma | Yeni ay ek mesai 0 gösterilir. | BR-023, FR-015 | 1.0 |
| AT-021 | Yalnızca hizmet yılı farklı iki hemşirenin planlama girdilerini karşılaştır | Hizmet yılı nedeniyle ayrı öncelik veya muafiyet uygulanmaz. | BR-024, FR-023 | 1.0 |
| AT-022 | Manuel atama ekle veya güncelle. Önceki gün N ya da seçilen N’nin ertesi gününde atama bulunsun. | Her iki yönde ve ay/yıl sınırında istek reddedilir. Başarısız güncelleme mevcut atamayı korur. | BR-005, FR-019 | 0.1 |

Bu kriterler taslak test hedefleridir; henüz testler çalıştırılmamış ve uygulama geliştirilmemiştir.

## 11. Açık konular (Open Issues Log)

| ID | Açık konu | Etkisi / çözüm aşaması |
|---|---|---|
| OI-001 | Geçerli çalışma üst sınırları neler? | Hafta içi gün hesabı doğrulandı; üst sınırlar açık |
| OI-002 | Yarım gün resmî tatiller ve kişisel izinler minimum saat hedefini nasıl etkiler? | Tam gün hafta içi tatil indirimi ve aylık hesap doğrulandı; ayrıntılar açık |
| OI-003 | Ardışık çalışma günü sınırı ve diğer zorunlu dinlenme koşulları neler? | Gerçek planlama öncesi |
| OI-004 | U sonrası yetersizlikte M, U veya N atanabilir mi? | Vardiya uygunluğu |
| OI-005 | Sorumlu hemşire Excel çıktısında ayrı satır olarak gösterilecek mi; çalışma düzeni nedir? | Personel statüsü yok; ana planlama havuzu dışında |
| OI-006 | Ayı aşan 24 saatlik nöbetin saatleri iki aya nasıl dağıtılıyor ve gösteriliyor? | Saat özeti; manuel atamada N sonrası dinlenme ay sınırında uygulanır |
| OI-007 | Yetersiz personel durumunda iş akışı ve yetkili karar mekanizması nedir? | Geçersiz plan onaylanmaz; kesin kural gevşetilmez |
| OI-008 | Tatil dağılımı, geçmiş ayların adaleti ve hedeflerin öncelikleri nasıl hesaplanır? | Optimizasyon |
| OI-009 | Personel tercihleri ne zaman kesin kısıt olur? | Talep yönetimi |
| OI-010 | Anonimleştirilmiş Excel çizelgesinin biçimi ve kullanılan kodlar nelerdir? | Excel çıktısı ve doğrulama |
| OI-011 | Backend için TaskFlow yerine ShiftCare kabul ediliyor mu? | **Closed** · Proje sahibi, eğitmenin ShiftCare senaryosuna izin verdiğini bildirdi. |
| OI-012 | Gerçek kullanımın kurum onayı ve geçerli çalışma kuralları nasıl sağlanacak? | Canlı kullanım öncesi |
| OI-013 | Hizmet yılı kurumda mı, meslekte mi geçen süre? Doğrudan yıl mı, işe/mesleğe başlama tarihi mi tutulacak? | Personel modeli |
| OI-014 | Ek mesai planlanan mı gerçekleşen çalışma üzerinden mi raporlanır? | Aylık bağımsız hesap ve hizmet yılının planlamaya etkisizliği doğrulandı |

Personel sayısı ve uygunluk sayıları açık gereksinim değildir; sistem girdileridir. Mevcut sayılar yalnızca gerçekçi kapasite testi sırasında gerekecektir.

## 12. Kaynaklar ve varsayımlar

- İhtiyaç sahibi görüşmesi: Kullanıcının aktardığı diyaliz çalışma kuralları ve ek cevaplar (04.12.2026).
- Backend Geliştirme Proje Yönergesi, TaskFlow, s. 4–7, 12–15.
- Web Geliştirme; Javascript Proje Hakkında.2026, s. 1–2.
- Veri Tabanı ve SQL Proje Yönergesi NovaStore, s. 1–5.
- Mobil Uygulama Geliştirme; Android / iOS Proje Yönergesi, s. 1–5.
- TK-01’de onaylanan ilk sürüm kapsamı ve manuel atama kuralları bu revizyona işlendi. Açık paydaş ve eğitmen kararları için §11 geçerlidir.
- Teknoloji zorunlulukları dışında mimari, veri depolama ve algoritma seçimi bu dokümanın kapsamı dışındadır.

## 13. Sürüm geçmişi

| Sürüm | Tarih | Değişiklik |
|---|---|---|
| 0.1 | 04.12.2026 | İlk yazılı SRS: paydaş ihtiyaçları, iş kuralları, eğitim kapsamı, kabul kriterleri ve açık konular. |
| 0.2 | 04.12.2026 | Statü alanı kaldırıldı; sorumlu hemşire ana planlama havuzu dışında. Hizmet yılı ve minimum/ek mesai hesabı eklendi. Gün hesabı ve ek mesai ayrıntıları açık bırakıldı. |
| 0.3 | 04.12.2026 | Minimum saat hesabında hafta içi günleri doğrulandı; ek mesai aylar arasında devretmez; hizmet yılı planlamayı etkilemez. BR-023/024 ve AT-019–021 eklendi. |
| 0.4 | 04.12.2026 | TK-01. Release 0.1 kapsamı, PostgreSQL kalıcılığı, iki yönlü nöbet sonrası dinlenme, personel kayıtlarının korunması ve Postman kanıtları güncellendi. |
| 0.4 | 05.12.2026 | Proje sahibinin bildirdiği eğitmen teyidi kayda alındı. OI-011 kapatıldı. |
