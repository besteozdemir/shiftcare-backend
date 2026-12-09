# ShiftCare — Product Backlog & Release Plan

| Doküman | SC-PB-001 |
|---|---|
| Sürüm | 0.2 |
| Tarih | 04.12.2026 |
| Referans | ShiftCare_SRS_v0.4.md |
| Durum | Taslak — planlama onayı bekliyor |
| Hedef | Release 0.1 — ShiftCare backend ve web eğitim teslimi |

## 1. Kapsam ve çalışma yöntemi

Tek geliştirici, iteratif geliştirme, küçük ve test edilebilir iş paketleri. İlk sürüm sentetik verilerle çalışan eğitim demosudur; gerçek hastane kullanımı, otomatik optimizasyon ve tüm aylık kural kontrolleri kapsam dışıdır. Sorumlu hemşire personel havuzuna dahil edilmez ve hemşire kaydında statü alanı bulunmaz. Personel sayısı dinamik olmalıdır. Hizmet yılı bilgi amaçlıdır; planlamayı etkilemez.

Öncelikler **M** (Must), **S** (Should), **C** (Could) ve **L** (sonraki sürüm). Release 0.1 yalnızca ShiftCare backend ve web eğitim teslimini kapsar. PostgreSQL kalıcı veri kaynağıdır. Ayrı NovaStore SQL ve Flutter projeleri ile onay bekleyen opsiyonel işler aktif planın dışındadır.

## 2. Epic kataloğu

| Epic | Ad | Sürüm |
|---|---|---|
| EP-01 | Proje altyapısı | 0.1 |
| EP-02 | Personel yönetimi | 0.1 |
| EP-03 | Vardiya yönetimi | 0.1 |
| EP-04 | Web arayüzü | 0.1 |
| EP-05 | Test ve kalite güvence | 0.1 |
| EP-06 | Dokümantasyon ve teslim | 0.1 |
| EP-07 | İzin ve talep yönetimi | 0.2 |
| EP-08 | Aylık çizelge | 0.2 |
| EP-09 | Çalışma ve ek mesai hesabı | 0.2 |
| EP-10 | Excel çıktısı ve raporlama | 0.2 |
| EP-11 | Otomatik planlama | 1.0 |
| EP-12 | Güvenlik ve yetkilendirme | 1.0 (gerçek veriden önce zorunlu) |

## 3. Release 0.1 — İş listesi

| ID | İş | Epic | Öncelik | Bağımlılık | SRS / yönerge |
|---|---|---|---|---|---|
| TK-01 | Repo, SRS ve geliştirme ortamı | EP-01 | M | — | NFR-004 |
| TK-02 | Mimari, veri modeli, API sözleşmesi | EP-01 | M | TK-01 | Backend aşama 1 |
| TK-03 | Node.js/Express routing ve logger | EP-01 | M | TK-02 | AT-007 |
| US-01 | Hemşire ekleme | EP-02 | M | TK-03 | FR-001/006/023 |
| US-02 | Hemşire listeleme ve detay | EP-02 | M | US-01 | FR-002/003 |
| US-03 | Hemşire güncelleme | EP-02 | M | US-02 | FR-004/006/023 |
| US-04 | Hemşire silme/pasife alma | EP-02 | M | US-02 | FR-005, BR-010 |
| US-05 | Vardiya ataması oluşturma | EP-03 | M | US-01, TK-02 | FR-019, BR-007 |
| US-06 | Vardiya listeleme ve detay | EP-03 | M | US-05 | FR-019 |
| US-07 | Vardiya güncelleme | EP-03 | M | US-06 | FR-011/019 |
| US-08 | Vardiya silme | EP-03 | M | US-06 | FR-019 |
| TK-04 | Veri doğrulama ve hata yönetimi | EP-03 | M | US-01, US-05 | NFR-002, AT-004/006 |
| TK-05 | Web iskeleti, navigasyon ve API istemcisi | EP-04 | M | TK-02 | NFR-001, web yönergesi |
| US-09 | Personel yönetim ekranı | EP-04 | M | TK-05, US-01–04 | AT-008 |
| US-10 | Vardiya yönetim ekranı | EP-04 | M | TK-05, US-05–08 | FR-011/019 |
| US-11 | Ay/yıl filtresi ve tablo | EP-04 | S | US-10 | FR-007/009 |
| US-12 | İzin CRUD | EP-07 | S | US-01 | FR-008 |
| US-13 | Basit nöbet sayısı özeti | EP-04 | S | US-10 | FR-013 |
| TK-06 | Postman CRUD ve hata testleri | EP-05 | M | US-01–08, TK-04 | AT-001–007 |
| TK-07 | Web uçtan uca demo kontrolü | EP-05 | M | US-09/10 | AT-008 |
| TK-08 | Proje tanıtımı, README, ekran görüntüleri | EP-06 | M | TK-02, TK-06/07 | Backend ve web teslim yönergeleri |
| TK-09 | Public repo ve canlı web yayını | EP-06 | M | TK-07 | NFR-003, web yönergesi |
| TK-10 | Teslim kontrolü ve sürüm etiketi | EP-06 | M | TK-08/09 | Teslim yönergeleri |

### EP-01 — Altyapı (teknik görevler)

- TK-01: İki yerel repoda `feature/project-setup` branch’ini, ortam sürümlerini ve portları doğrula. `AGENTS.md`, güncel belgeler, `.env.example`, `.gitignore` ve `README.md` dosyalarını hazırla. Varsayılan portlar backend 3001, web 5173 ve PostgreSQL 5432. Yalnızca örnek yapılandırma değerleri kullan.
- TK-02: Modüler mimariyi, PostgreSQL veri modelini ve API sözleşmesini güncel tasarım belgelerinden doğrula. Frontend canlı yayınının veri erişimini planla.
- TK-03: Node.js ve Express projesi, package.json, personel/vardiya routing yapısı ve logger oluştur. Logger her isteğin method, endpoint ve zaman damgasını yazmalı, hassas veri yazmamalı. Başlatma komutu README'de belgelenmeli.

### EP-02 — Personel yönetimi

**US-01 — Hemşire ekleme** (M; FR-001/006/023; AT-001/004)

Bir sorumlu hemşire olarak personelin bilgilerini sisteme eklemek istiyorum, böylece vardiya atamalarında kullanabileyim.

Kabul kriterleri:
- Ad, soyad, hizmet yılı ve 08–17 / 08–21 / 08–08 uygunlukları kaydedilir; benzersiz ID üretilir.
- Statü alanı bulunmaz. Sorumlu hemşire planlama havuzuna alınmaz (ilk sürüm yalnızca planlanacak hemşireleri kaydeder).
- Boş ad/soyad veya negatif/geçersiz hizmet yılı reddedilir. Başarılı kayıt 201, geçersiz giriş 400 döndürür (önerilen sözleşme).
- Kayıt listede görünür, personel sayısı sabit değildir.

Teknik görevler: veri modeli ve saklama işlemi; POST /nurses; doğrulama; başarı ve hata testleri. Hizmet yılı için ilk sürümde negatif olmayan tam sayı önerilir; ayrıntılı hizmet yılı tanımı OI-013 kapsamında açıktır.

**US-02 — Personel listeleme ve detay** (M; FR-002/003; AT-002)

Bir sorumlu hemşire olarak personelleri ve bilgilerini görmek istiyorum, böylece kayıtları kontrol edebileyim.

Kabul kriterleri: liste dinamik kayıtları içerir; boş listede anlaşılır boş durum vardır; detay doğru kaydı gösterir; bulunmayan ID 404 döndürür. Teknik görevler: GET /nurses, GET /nurses/:id, liste ve detay testleri.

**US-03 — Personel güncelleme** (M; FR-004/006/023; AT-002)

Bir sorumlu hemşire olarak personelin bilgilerini ve vardiya uygunluklarını güncellemek istiyorum.

Kabul kriterleri: geçerli alanlar güncellenir; ID değişmez; negatif hizmet yılı reddedilir; bulunmayan kayıt 404 döndürür; uygunluk değişiklikleri mevcut atama kayıtlarını değiştirmez veya silmez. Teknik görevler: PUT /nurses/:id; doğrulama ve testler.

**US-04 — Personel silme veya pasife alma** (M; FR-005, BR-010; AT-003)

Bir sorumlu hemşire olarak ayrılan hemşireyi yeni atamalardan çıkarmak istiyorum.

Kabul kriterleri: referansı olmayan kayıt fiziksel olarak silinir (204). Vardiya ataması bulunan personel pasife alınır (200) ve mevcut atamaları korunur. Pasif kişi yeni atama seçimlerinde görünmez. Geçersiz ID biçimi 400, geçerli fakat bulunamayan ID 404 döndürür. Teknik görevler: DELETE /nurses/:id, aktiflik güncellemesi, referans kontrolü, test.

### EP-03 — Vardiya yönetimi

**US-05 — Manuel vardiya oluşturma** (M; FR-019, BR-007; AT-005/006)

Bir sorumlu hemşire olarak bir hemşireye belirli bir tarihte vardiya atamak istiyorum.

Kabul kriterleri:
- Aktif hemşire, geçerli tarih ve vardiya türü seçilir: M=08–17, U=08–21, N=08–ertesi gün 08.
- Süreler 9/13/24 saattir; türden türetilir. Vardiyaya uygun olmayan veya bulunmayan kişiye atama yapılmaz.
- Aynı hemşireye aynı başlangıç gününde iki kayıt verilmez. Önceki gün N varsa veya yeni N’nin ertesi günü mevcut atama varsa kayıt reddedilir. Kontrol iki yönlüdür ve ay/yıl sınırında da uygulanır. Günlük kotalar ve aylık ihtiyaç nihai çizelge doğrulamasına aittir.
- Başarılı atama listede görülür. Eksik aylık çizelge geçerli/onaylı çalışma planı olarak sunulmaz.

Teknik görevler: ShiftAssignment modeli, POST /shifts, personel referansı/uygunluk ve tarih kontrolü, Postman testleri.

**US-06 — Vardiya listeleme ve detay** (M; FR-019; AT-005)

Kullanıcı mevcut atamaları görmek ister. Kabul kriterleri: atama ID, hemşire, başlangıç tarihi, tür ve süre gösterilir; boş liste yönetilir; biçimsel olarak geçersiz ID için 400, geçerli fakat bulunamayan ID için 404. Teknik görevler: GET /shifts, GET /shifts/:id, testler.

**US-07 — Vardiya güncelleme** (M; FR-011/019; AT-005/006)

Kullanıcı yanlış atamayı düzenlemek ister. Kabul kriterleri: personel, tarih ve tür değişebilir; oluşturmadaki kontroller güncellemede de geçerlidir; başarısız işlem önceki kaydı bozmaz. Teknik görevler: PUT /shifts/:id, doğrulama, testler.

**US-08 — Vardiya silme** (M; FR-019; AT-005)

Kullanıcı hatalı atamayı silmek ister. Kabul kriterleri: kayıt silinir ve listede görünmez; diğer kayıtlar değişmez; bulunmayan ID 404 döndürür. Teknik görevler: DELETE /shifts/:id, testler.

**TK-04 — Temel doğrulama:** tüm yazma işlemlerinde geçersiz veri reddedilir, anlaşılır hata yanıtı verilir. Gelişmiş validation middleware yönergede opsiyoneldir; basit kontroller bizim veri bütünlüğü hedefimizdir.

### EP-04 — Web uygulaması

**TK-05:** React, Vite, JavaScript ve Tailwind CSS ile web iskeleti, ortak sayfa düzeni ve API erişim katmanı. Yükleniyor, hata ve boş durumlarını ayrı göster.

**US-09 — Personel ekranı** (M; FR-001–006/023; AT-008)

Kullanıcı bir web ekranından hemşire kayıtlarını yönetmek ister. Kabul kriterleri: liste, ekleme, detay/düzenleme, silme veya pasife alma; hizmet yılı ve uygunluklar gösterilir; statü alanı yoktur; işlem sonrası liste güncellenir; hata açıklanır. Teknik görevler: liste, form, silme onayı, API bağlantısı, responsive temel görünüm ve demo testi.

**US-10 — Vardiya ekranı** (M; FR-011/019)

Kullanıcı manuel atamaları yönetmek ister. Kabul kriterleri: hemşire, tarih ve tür seçimi; liste, detay, düzenleme ve silme; geçersiz girişin açıklanması; yalnızca taslak/demo gösterimi. Teknik görevler: liste, form, API bağlantısı, hata ve boş durum, demo testi.

**US-11 (S):** Ay/yıl seçildiğinde sadece ilgili ayın başlangıç tarihli atamalarını göster. Tam Excel benzeri çizelge sonraki sürüme bırakılabilir.

**US-12 (S):** İzin kayıtlarını ekle/listele/düzenle/sil; geçerli personel ve tarih aralığını doğrula. Kesin izin ve esnek talepler farklı kavramlardır. Tam planlama entegrasyonu sonraki sürümde.

**US-13 (S):** Seçilen ayda personel başına N başlangıçlarını say ve göster; geçmiş ay adaleti veya otomatik dağıtım yapma.

### EP-05/06 — Test ve teslim görevleri

- TK-06: Postman’da hemşire ve vardiya modüllerinin POST, GET liste, GET detay, PUT ve DELETE başarı senaryolarını çalıştır. Modül başına beş, toplam 10 temel CRUD ekran görüntüsü al. Geçersiz hizmet yılı, olmayan/uygunsuz hemşire ve logger kontrollerini de test et. Postman collection dışa aktarımı önerilir.
- TK-07: Web üzerinde personel dört CRUD işlemi ve vardiya ekranını dene. Form hataları, boş liste, API hatası, canlı URL ve sayfa yenileme sonrası davranışı kontrol et. Yalnızca sentetik veriler.
- TK-08: Backend 1–2 sayfa proje tanıtımı, veri modeli ve API tasarımı, README, Postman ekranları; web README ve en az bir ekran görüntüsü. Gerçekleşen işlevleri yaz, henüz olmayan optimizasyonu tamamlanmış gösterme.
- TK-09: Backend kaynak kodu/package.json/dokümanları public GitHub reposunda; web kaynak kodu public GitHub ve Netlify veya muadili canlı yayın. Entegre web demo için erişilebilir demo API planla; backend yayını yönergenin ayrı zorunluluğu değil, gerçek entegrasyon için teknik gereklilik olabilir. Sırlar ve gerçek veri yok; public yazma uçları gerçek kullanıma açılmaz.
- TK-10: Teslim bağlantıları, dosyalar, yönerge kontrolü, temiz kurulum testi, v0.1.0 etiketi (öneri).

## 4. Sonraki sürümler — Yüksek seviyeli backlog

| ID | Özellik | SRS | Hedef |
|---|---|---|---|
| US-14 | İzin yönetimi (0.1'de yetişmezse), çalışma/çalışmama talepleri | FR-008/020 | 0.2 |
| US-15 | Aylık çizelge, tarih seçimi ve geçmiş kayıt modeli | FR-007/009/016 | 0.2–1.0 |
| US-16 | Minimum saat, toplam saat, ek/eksik mesai | FR-015, BR-021/023 | 0.2 |
| US-17 | Nöbet, cumartesi, pazar, uzun mesai özetleri | FR-013/014 | 0.2 |
| US-18 | Excel dışa aktarma; PDF isteğe bağlı | FR-017/018 | 0.2+ |
| US-19 | Tüm kesin kuralların kontrolü, eksik ihtiyaç bildirimi | FR-012/022 | 0.2–1.0 |
| US-20 | Otomatik vardiya üretme ve adalet optimizasyonu | FR-010, BR-014–020/022 | 1.0 |
| US-21 | Taslak düzenleme, yeniden doğrulama ve onay | FR-011/021/022 | 1.0 |
| TK-11 | Erişim kontrolü, güvenlik, kurum onayı ve kullanıcı kabul testi | NFR-003/006/008 | Gerçek kullanım öncesi |

US-16 için doğrulanmış kural: hafta içi gün sayısı × 8 eksi hafta içine denk gelen resmî tatil saatleri; vardiya süreleri 9/13/24; ek mesai her ay bağımsız; hizmet yılı optimizasyonu etkilemez. Yarım gün/kişisel izin, ay sınırı ve çalışma üst sınırları açık olduğundan gerçek kullanım için hesaplama doğrulanmalıdır.

US-20 için günlük ihtiyaçlar: Pzt/Çrş/Cuma 8 M + 5 U + 1 N; Sal/Per/Cmt 12 M + 1 U + 1 N; Pazar 1 N. Sorumlu hemşire hariç. İzin, uygunluk, nöbet sonrası dinlenme, minimum saat ve adalet kuralları SRS'deki gibi uygulanacak. Kuralları karşılayamayan plan onaylanmayacak. Algoritma seçimi henüz yapılmadı.

## 5. Ayrı eğitim iş paketleri

Önceki sürümdeki NovaStore SQL ve Flutter iş paketleri ayrı eğitim projeleridir. Proje sahibi, eğitmenin backend eğitim tesliminde TaskFlow yerine ShiftCare senaryosuna izin verdiğini bildirdi (OI-011, **Closed**).

## 6. Release 0.1 uygulama sırası

Bölüm 3’teki görev bağımlılıkları geçerlidir. TK-01 ortam hazırlığını, TK-02 tasarım kontrolü izler. Backend ve frontend geliştirme, test ve teslim işleri ilgili görevlerde yürütülür. Süre planı, eğitim teslim kapsamı ve geliştirici kapasitesi üzerinden ayrıca teyit edilir.

## 7. Definition of Done (DoD)

Bir iş Done durumuna yalnızca kabul kriterleri sağlandığında, ilgili testler çalıştırılıp başarılı olduğunda, değişiklikler gözden geçirildiğinde ve Git'e kaydedildiğinde alınır. Gerekliyse README/API dokümanı güncellenmiş olmalıdır. Kullanıcıya açık ekranda hata ve boş durumlar yönetilmeli; gerçek veriler ve sırlar public repoda bulunmamalı. Teslim işlerinde istenen dosya ve erişilebilir bağlantılar doğrulanmalıdır.

GitHub Projects önerilen sütunlar: Backlog, Ready, In Progress, Review/Test, Done. Her issue başlığında ID, açıklamada story/teknik görev, kabul kriterleri, SRS referansı, bağımlılık ve öncelik. Önerilen WIP limiti: aynı anda bir geliştirme işi.

## 8. Risk ve karar kayıtları

| ID | Risk / karar | Önlem |
|---|---|---|
| R-01 | Backend eğitim senaryosu onayı (OI-011) | **Closed** · Eğitmenin ShiftCare senaryosuna izin verdiği proje sahibi tarafından bildirildi. |
| R-02 | Eğitim teslim takvimi ve çalışma kapasitesi | Önceliği Release 0.1 Must işlerine ver |
| R-03 | Hosting ve demo erişimi | İlgili teslim görevinde yayın ve API erişimini doğrula |
| R-04 | Personel bilgileri public ortama sızabilir | Yalnızca sentetik kayıtlar; sırları commit etme |
| R-05 | Gerçek planlama kuralları eksik | SRS açık konularını koru, gerçek ürün olarak kullanma |
| R-06 | Web ve API farklı ortamlarda erişim sorunu | CORS ve yayın mimarisi TK-02/TK-09'da ele alınacak |
| D-01 | API kaynak adları /nurses ve /shifts | API sözleşmesinde tanımlı |
| D-02 | Hizmet yılı tam sayı | İlk sürüm önerisi; OI-013 açık |
| D-03 | İki repo, PostgreSQL, Express ve React/Vite/Tailwind CSS | TK-01’de onaylandı |

## 9. Kaynaklar

- ShiftCare_SRS_v0.4.md, özellikle bölüm 4–11.
- Backend Geliştirme Proje Yönergesi (TaskFlow), s. 4–7, 12–15.
- Web Geliştirme; Javascript Proje Hakkında.2026, s. 1.
- ShiftCare_API_Specification_v0.2.md ve ShiftCare_Test_Plan_v0.2.md.

## 10. Sürüm geçmişi

| Sürüm | Tarih | Değişiklik |
|---|---|---|
| 0.1 | 04.12.2026 | İlk iş listesi ve dört eğitim teslimi için taslak takvim. |
| 0.2 | 04.12.2026 | TK-01. Aktif kapsam yalnız ShiftCare backend/web olarak güncellendi. PostgreSQL ve yerel portlar kayda alındı. US-03–06 ve TK-06 kabul ölçütleri API ve Test Planı ile eşleştirildi. |
| 0.2 | 05.12.2026 | Proje sahibinin bildirdiği eğitmen teyidiyle R-01 kapatıldı (OI-011). |
