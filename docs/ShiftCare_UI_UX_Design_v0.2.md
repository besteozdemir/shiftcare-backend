# ShiftCare — UI/UX Design Specification

| Alan | Değer |
|---|---|
| Doküman kodu | SC-UX-001 |
| Sürüm | 0.2 |
| Tarih | 04.12.2026 |
| Durum | Taslak — kullanıcı onayı ve uygulama testi bekleniyor |
| Hedef | Release 0.1 — React.js + Vite + JavaScript + Tailwind CSS |

## 1. Amaç ve kapsam

Diyaliz sorumlu hemşiresinin hemşire kayıtlarını ve manuel vardiya atamalarını kolayca yönetebileceği Türkçe web arayüzü. Masaüstü/Excel alışkanlığı öncelikli, küçük ekranlarda da temel işlemler erişilebilir olmalı. İlk sürüm eğitim demosudur; gerçek klinik kullanım için hazır değildir.

Kaynaklar: `ShiftCare_SRS_v0.4.md` (FR-001–006, FR-011, FR-019, FR-023, NFR-001–008), `ShiftCare_Product_Backlog_v0.2.md` (TK-05, US-09, US-10, TK-07), `ShiftCare_SAD_v0.2.md`, `ShiftCare_Database_Design_v0.2.md`, `ShiftCare_API_Specification_v0.2.md` (HTTP sözleşmesi için esas kaynak).

En güncel kapsam: yalnızca ShiftCare backend ve React frontend; PostgreSQL ana uygulamaya dahildir. NovaStore ve Flutter dahil değildir. İzinler, talepler, tatil hesabı, aylık çizelge, ek mesai, Excel, optimizasyon, auth ve gerçek kullanım sonraki sürüm. Önceki SRS/backlog'da opsiyonel bulunan izin ve ay filtreleri bu API sözleşmesinin temel kapsamına alınmamıştır; bağımsız onay olmadan eklenmez. Kullanıcıya tamamlanmamış özellik için sahte düğme, sahte veri veya çalışan servis izlenimi verilmez.

## 2. Kullanıcı ve tasarım ilkeleri

- Birincil kullanıcı: sorumlu hemşire. Sistemde planlanacak hemşirelerden ayrı düşünülür; personel statüsü/rolü alanı yoktur. İlk sürümde hesap veya giriş ekranı yoktur.
- İşlemler açık Türkçe fiillerle adlandırılır: Ekle, Düzenle, Kaydet, Vazgeç, Sil / Pasife al.
- Ad ve tarih gibi önemli bilgiler görünür; yalnız renkle anlam verilmez.
- Gereksiz form alanları yoktur. Hizmet yılı yalnız bilgi amaçlıdır. Nöbet/mesai dağıtımını etkilemez.
- Personel uygunluğu üç bağımsız checkbox'tır. Sorumlu hemşireyi personel havuzuna eklememesi kullanıcıya açıklanır.
- Vardiya listesi tüm atamaları gösterir; onaylı çizelge değildir. Klinik kuralların tamamı ve personel kotaları henüz doğrulanmaz.

## 3. Bilgi mimarisi ve navigasyon

| Route | Sayfa | Öncelik |
|---|---|---|
| `/` | Varsayılan giriş; `/nurses` yönlendirmesi | Must |
| `/nurses` | Personel yönetimi | Must |
| `/shifts` | Vardiya yönetimi | Must |
| `/overview` | İsteğe bağlı basit özet (mevcut GET verisinden) | Could, ayrı onay |
| diğer yollar | Bulunamadı ekranı, personel listesine dön | Must |

İlk iki ekran dışında menü bağlantısı eklenmez. Özet sayfası yapılmazsa giriş personel sayfasıdır. Detay, ekleme, düzenleme ve silme onayları sayfa içi dialog/panel ile sunulabilir; ayrı URL zorunlu değildir. React Router kullanımı öneridir; kullanılırsa Netlify SPA fallback yapılandırması ve deep-link testi yapılır. Router ve UI bağımlılıkları sade tutulur.

Ortak düzen: sol menü (desktop), üst başlık, ana içerik; küçük ekranda menü erişilebilir açılır/kapanır. Her sayfada başlık, kısa açıklama ve birincil işlem düğmesi. Üst/alt alanda kalıcı 'Eğitim demosu • Örnek veriler • Onaylı çalışma çizelgesi değildir' uyarısı. Auth veya kullanıcı adı menüsü yok.

## 4. Tasarım sistemi (önerilen token'lar)

| Token | Değer | Kullanım |
|---|---|---|
| primary | #0F766E | Birincil buton, seçili navigasyon |
| primary-hover | #115E59 | Hover |
| sidebar | #0F172A | Sol menü |
| background | #F8FAFC | Sayfa zemini |
| surface | #FFFFFF | Kart, tablo, dialog |
| text | #0F172A | Ana metin |
| muted-text | #475569 | İkincil metin |
| border | #CBD5E1 | Bölücü, input kenarı |
| focus | #0F766E | Belirgin klavye odak halkası |
| success | #15803D | Başarılı bildirim |
| error | #B91C1C | Hata, yıkıcı işlem |
| regular-bg / text | #DCFCE7 / #166534 | M — Normal mesai |
| extended-bg / text | #FEF3C7 / #92400E | U — Uzun mesai |
| oncall-bg / text | #EDE9FE / #5B21B6 | N — 24 saat nöbet |

Tipografi: Inter (varsa yerel/uygun şekilde sağlanan font) veya sistem sans-serif; başlık 24–28 px, bölüm 18–20 px, gövde 14–16 px. Spacing: 4/8/12/16/24/32 px, temel ritim 8 px. Kart köşesi 12 px, form 8 px, hafif gölge, belirgin sınır. Birincil buton minimum 44 px yüksekliğinde, dokunmatik hedefler yaklaşık 44×44 px. Renk, metin ve klavye erişimini uygulama sırasında doğrula; bu taslak erişilebilirlik sertifikası değildir. Harici font veya görsel zorunlu değil. Tailwind token'ları tek yerde tanımla; rastgele renkler ekleme.

## 5. Personel yönetimi — US-09

### 5.1 Liste wireframe (temsili)

```text
┌───────────────┬───────────────────────────────────────────────────┐
│ ShiftCare     │ Personel yönetimi             [+ Hemşire ekle]    │
│               │ Hemşireleri ve çalışma uygunluklarını yönetin.    │
│ > Personel    │ [Tümü ▾]                                          │
│   Vardiyalar  │ Ad Soyad | Hizmet yılı | 08–17 | 08–21 | Nöbet    │
│               │ Ayşe Y.  | 5           | Evet  | Evet  | Hayır    │
│               │ Aktif · [Detay] [Düzenle] [Sil / pasife al]        │
│               │ ...                                               │
│ Eğitim demosu │ Örnek veriler — gerçek personel bilgisi girmeyin.  │
└───────────────┴───────────────────────────────────────────────────┘
```

Liste ilk açılışta `GET /nurses?status=all`; filtre Tümü/Aktif/Pasif için aynı endpoint `status=all|active|inactive`. Kolonlar: Ad Soyad, Hizmet yılı, 08–17 uygunluğu, 08–21 uygunluğu, 24 saat nöbet uygunluğu, Durum, İşlemler. Uygunluk metin veya erişilebilir ikon+metin; pasif kayıt görünür ve düzenlenebilir. ID kullanıcıya birincil bilgi olarak gösterilmez; React key olarak ID kullanılır. İsimler benzersiz olmayabilir. Sıralama API'nin id ASC sırasıdır. İlk sürümde arama, sayfalama veya desteklenmeyen query parametresi yoktur.

### 5.2 Form (ekleme / düzenleme)

| Görünen alan | API alanı | Kontrol ve doğrulama |
|---|---|---|
| Ad | firstName | Text; trim sonrası 1–100 karakter |
| Soyad | lastName | Text; trim sonrası 1–100 karakter |
| Hizmet yılı | yearsOfService | Number, zorunlu, 0..2147483647 tam sayı; boşu 0 sayma |
| 08.00–17.00 | canWorkRegular | Checkbox, boolean |
| 08.00–21.00 | canWorkExtended | Checkbox, boolean |
| 24 saat nöbet | canWorkOnCall | Checkbox, boolean |
| Aktif personel | isActive | Eklemede default true, düzenlemede mevcut değer; boolean |

Öneri: ilk açılan yeni formda üç uygunluk da false olsun, kullanıcı bilinçli seçsin. Hiçbiri seçilmemesi API tarafından kabul edilir; 'Bu personele vardiya atanamaz' açıklaması göster. İşe giriş tarihi, statü, ek mesai alanları eklenmez. Ekleme `POST /nurses`; düzenleme öncesi `GET /nurses/:id` ile güncel detay, ardından tüm yazılabilir alanlarla `PUT /nurses/:id`. Salt okunur id/createdAt/updatedAt gönderilmez. Kaydet sırasında çift tıklama engellenir, işlem sonucu bildirilir; başarısızsa form değerleri korunur. Kaydet sonrası liste tazelenir. Liste yenileme başarısız olursa kayıt işleminin başarılı olduğunu, listenin güncellenemediğini ayrı bildir; POST'u otomatik yeniden deneme.

Detay: ad soyad, hizmet yılı, üç uygunluk, aktiflik; düzenle butonu. Pasif kişiyi yeniden aktif etmek PUT ile `isActive:true`.

### 5.3 Silme / pasife alma

Onay dialog: 'Bu hemşirenin vardiya geçmişi varsa kayıt pasife alınacak ve vardiyalar korunacaktır. Geçmişi yoksa kalıcı olarak silinecektir. Devam etmek istiyor musunuz?' İptal varsayılan güvenli eylem. `DELETE /nurses/:id` dönüşü 204 ise 'Personel silindi'; 200 ve `data.action === "deactivated"` ise 'Personel pasife alındı. Vardiyaları korundu.' Her iki durumda listeyi yenile. 404 durumunda kayıt artık bulunmadığını bildir ve listeyi tazele. Eski vardiyalar isim/uygunluk değişikliğinde yeniden yazılmaz; geçmişin güncel personel bilgisiyle görüntülenebileceği ve mevcut atamaların yeni uygunlukla çelişebileceği açıklanır.

## 6. Vardiya yönetimi — US-10

### 6.1 Liste wireframe (temsili)

```text
┌──────────────────────────────────────────────────────────────────┐
│ Vardiya yönetimi                           [+ Vardiya ata]       │
│ Taslak atamalar — onaylı aylık çizelge değildir.                 │
│ Tarih       | Hemşire    | Vardiya        | Süre  | İşlemler     │
│ 07.12.2026  | Ayşe Y.    | 08:00–17:00 M  | 9 sa  | Detay  ...   │
│ 07.12.2026  | Elif D.    | 08:00–08:00 N* | 24 sa | Detay  ...   │
│ * Ertesi gün 08.00'de biter.                                    │
└──────────────────────────────────────────────────────────────────┘
```

`GET /shifts` (parametresiz, shiftDate ASC/id ASC). Kolonlar: Tarih, Hemşire, Vardiya adı/saatleri, Süre, İşlemler. Pasif hemşire atamaları korunur ve pasif olduğu gösterilir. N bitiş günü açıkça belirtilir. Tarih gösterimi DD.MM.YYYY, API değeri YYYY-MM-DD. İş günü için JS UTC dönüşümü yapma; yerel tarih string'ini koru. Süre API'deki `shiftType.durationHours` alanından gösterilir. Günlük kotaları dolmuş veya geçerli olarak gösterme. Ay filtresi daha sonra sözleşme güncellemesi ile eklenebilir; şimdilik `/shifts?month=...` çağırma.

### 6.2 Vardiya ekleme/düzenleme formu

| Alan | Kaynak | Kontrol |
|---|---|---|
| Hemşire | GET /nurses?status=active | Select, nurseId pozitif integer; ad soyad aynıysa ID ile ayırt et |
| Vardiya tarihi | Kullanıcı | Date input, gerçek takvim günü, YYYY-MM-DD |
| Vardiya türü | GET /shift-types | Select, M/U/N; seçilen kişinin uygun olmadığı seçenek disabled ve açıklamalı |
| Süre | shiftType.durationHours | Salt okunur; request'te bulunmaz |

Ekleme `POST /shifts` yalnız `nurseId`, `shiftDate`, `shiftTypeCode`. Detay `GET /shifts/:id`. Düzenleme `PUT /shifts/:id` aynı üç alanın tamamı. Pasif mevcut personel detayda görünür ama yeni hedef olarak seçilemez; aktif uygun kişi seçilebilir. Aktif hemşire yoksa veya seçilen kişi hiçbir vardiyaya uygun değilse kaydetme kapalı ve açıklama görünür. Vardiya tipi kaynağı yüklenemiyorsa kayıt oluşturma kapalı ve tekrar dene sunulur. Form seçimleri değişirken önceki uyumsuz vardiya seçimini temizle. Tarih ve uygunluk UX kontrolü backend doğrulamasının yerine geçmez. Aynı güne ikinci atama ve nöbet sonrası dinlenme (önceki N/sonraki atama çakışması) backend'de kesin kontrol edilir. Backend 409 mesajı formda görünür; kullanıcı girişleri korunur. Başarısız PUT eski veriyi korur, UI optimistik değişiklik yapmaz.

Detay: hemşire adı ve aktiflik, vardiya tarihi, tür adı, başlangıç/bitiş, süre, N için ertesi gün bilgisi. Silme dialog'unda kişi/tarih/tür göster, 'Bu vardiya ataması silinecek' mesajı. `DELETE /shifts/:id` 204; personel silinmez. Onaydan sonra listeyi yenile. Silme hata verirse dialog ve kayıt korunur, hata gösterilir.

## 7. Kullanıcı akışları

```mermaid
flowchart TD
 A[Personel sayfası] --> B[Yeni hemşire]
 B --> C[Formu doldur]
 C --> D{Giriş geçerli mi?}
 D -->|Hayır| C
 D -->|Evet| E[POST nurses]
 E --> F{Başarılı mı?}
 F -->|Hayır| G[Hata göster ve formu koru]
 G --> C
 F -->|Evet| H[Listeyi yenile ve bildirim göster]
 H --> I[Vardiya sayfası]
 I --> J[Hemşire tarih tür seç]
 J --> K[POST shifts]
 K --> L{API kabul etti mi?}
 L -->|Hayır| M[Hata göster ve seçimleri koru]
 M --> J
 L -->|Evet| N[Vardiya listesini yenile]
```

Ekleme/düzenleme dialog kapatılmadan önce kaydedilmemiş değişiklik varsa onay iste. Escape/İptal ile vazgeçilebilir; kaydetme devam ederken çift işlem engellenir. Liste satırı seçimi, form ve bildirim arasında klavye odağı yönetilir.

## 8. Ortak ekran durumları ve hata yönetimi

| Durum | UI davranışı |
|---|---|
| İlk yükleme | Skeleton veya metin; henüz sonuç yokken boş liste gösterme |
| Boş personel listesi | 'Henüz hemşire eklenmedi' ve Ekle; filtre boşsa filtreye özel açıklama |
| Boş vardiya listesi | 'Henüz vardiya atanmadı' ve Vardiya ata |
| Başarılı işlem | Kısa durum bildirimi, `role=status` veya uygun live region |
| 400 | Alan details varsa ilgili alan altına; genel hata üstte |
| 404 | Kaydın bulunamadığını bildir, liste yenileme seçeneği |
| 409 | API error.message; form değerleri korunur, çakışmayı kullanıcı düzeltir |
| 413/415 | İstek formatı veya boyutu için anlaşılır hata |
| 500/503 / ağ kesintisi | 'Sunucuya ulaşılamadı / işlem tamamlanamadı', GET için tekrar dene; yazmayı körlemesine yeniden gönderme |
| 204 | Response body parse etme |

API hata kodları API §7'deki şekliyle korunur; `SHIFT_NOT_ALLOWED`, `DUPLICATE_ASSIGNMENT`, `POST_CALL_REST_CONFLICT`, `NURSE_INACTIVE`, `CONCURRENT_MODIFICATION` özel durumları kullanıcıya anlaşılır şekilde sunulur. Beklenmeyen sunucu yanıtında SQL/stack trace göstermeden genel mesaj. GET filtre değişiminde eski isteğin yeni yanıtı ezmesini engelle (AbortController veya istek kimliği). Yükleme hatası gerçek veriyi sahte başarılı kayıtla değiştirmez. Ağ kesintisinde yazmanın sonucu belirsizse yeniden kayıt açmadan listeyi kontrol etmesini iste.

## 9. Responsive ve erişilebilirlik

- Desktop ≥1024 px: sidebar yaklaşık 220–240 px, ana alan geniş tablo, üstte birincil buton.
- Tablet 768–1023 px: daha dar veya açılır navigasyon; tablo konteyneri kendi içinde kayabilir.
- Mobil <768 px: menü açılır; liste kart düzeni veya etiketli yatay scroll, form tek kolon ve dialog tam genişliğe yakın. Ana sayfa taşmaz; tüm CRUD işlemleri erişilebilir.
- Semantik main/nav/form/table, başlık hiyerarşisi, form label/id, tablo th scope, icon button aria-label; renk tek bilgi kaynağı olmasın.
- Modal açıldığında odak ilk uygun alana, Tab dialog içinde, Escape/İptal kapatır, kapanınca odak tetikleyiciye döner. Ekran okuyuculara hata/başarı duyurulur; silme onayı erişilebilir.
- 200% yakınlaştırma ve klavye ile test; hedef WCAG AA düzeyinde kontrast ve erişilebilir etkileşim (uygulama sonrası doğrulanacak).

## 10. React bileşen planı

```text
src/
  components/
    layout/ AppLayout.jsx, Sidebar.jsx, PageHeader.jsx
    common/ Button.jsx, FormField.jsx, CheckboxField.jsx,
            StatusBadge.jsx, ShiftBadge.jsx, Dialog.jsx,
            ConfirmDialog.jsx, EmptyState.jsx, ErrorState.jsx,
            LoadingState.jsx, Toast.jsx
    nurses/ NurseTable.jsx, NurseForm.jsx, NurseDetail.jsx
    shifts/ ShiftTable.jsx, ShiftForm.jsx, ShiftDetail.jsx
  pages/ NursesPage.jsx, ShiftsPage.jsx, NotFoundPage.jsx
  services/ apiClient.js, nursesApi.js, shiftsApi.js, shiftTypesApi.js
  hooks/ (yalnız tekrarlanan mantık oluşursa)
  App.jsx
  main.jsx
```

Bu hedef yapıdır, tüm küçük bileşenleri ayırmak zorunlu değil. React fonksiyonel bileşenler, useState/useEffect yeterli; Redux veya ağır UI kit ekleme. React Router öneri niteliğindedir. `apiClient` VITE_API_BASE_URL (`http://localhost:3001/api/v1`) okur; fetch, JSON, hata envelope, 204 ayrımı. Nurse formunda string inputları JSON sayı ve boolean'a doğru dönüştür; boş sayıyı 0 yapma. API DTO'larına fazladan alan ekleme. CSS Tailwind, tutarlı token'lar. API bağlantısı kurulduğunda LocalStorage veri kaynağı olarak kullanılmaz; state geçici görünüm içindir, PostgreSQL kalıcı kaynaktır.

## 11. Frontend kabul testleri (plan; henüz çalıştırılmadı)

| ID | Senaryo | Beklenen |
|---|---|---|
| UI-T01 | Navigasyon personel/vardiya | Doğru sayfa, aktif bağlantı, yenileme çalışır |
| UI-T02 | Personel oluşturma | API 201; liste güncel; rol alanı yok |
| UI-T03 | Eksik ad, negatif/ondalık/boş hizmet yılı | Alan hatası, kayıt oluşturulmaz |
| UI-T04 | Personel detay ve güncelleme | GET/PUT doğru, ID değişmez, güncel bilgi |
| UI-T05 | Referanssız personel silme | Onay, 204, listeden kaldırma |
| UI-T06 | Referanslı personel silme | 200 pasif, eski vardiya görünür, aktif seçimden çıkar |
| UI-T07 | Aktif/pasif/tümü ve yeniden etkinleştirme | Doğru status query, liste güncellenir |
| UI-T08 | Vardiya tipi ve süre | M/U/N; 9/13/24 saat, N ertesi gün |
| UI-T09 | Vardiya ekleme ve detay | 201/200, doğru tarih ve DTO |
| UI-T10 | Vardiya düzenleme/silme | PUT/204, doğru liste, personel korunur |
| UI-T11 | Uygunsuz/pasif hemşire ve çakışmalar | Uygun form kontrolü ve 409 mesajı, eski kayıt korunur |
| UI-T12 | Ağ hatası/500/503, tekrar deneme | Açık hata; form kaybolmaz, sahte başarı yok |
| UI-T13 | Boş liste ve yükleniyor durumları | Doğru ayrım, erişilebilir geri bildirim |
| UI-T14 | Kaydet iki kez tıklama / silme iptal | Çift request yok; iptalde veri değişmez |
| UI-T15 | Mobil/tablet/desktop, klavye, dialog odak | Temel işlemler erişilebilir; taşma kontrolü |
| UI-T16 | Canlı demo ve sayfa yenileme | API bağlantısı, CORS, kalıcı test verisi, deep-link |
| UI-T17 | Kamuya açık teslim denetimi | Sadece sentetik veri; sırlar ve gerçek personel yok; demo uyarısı |

İzlenebilirlik: US-09 → UI-T02–07; US-10 → UI-T08–11; TK-05/TK-07 → UI-T01,12–15; TK-09 → UI-T16–17. Frontend yönergesinin ekleme, listeleme, güncelleme, silme, screenshot, public GitHub ve yayın gereksinimlerini teslimde doğrula.

## 12. Yayın ve geliştirme talimatları

- İlk olarak uygulama kabuğu, sonra personel ekranı, sonra vardiya ekranı, ardından entegrasyon ve hata durumları. API tamamlanmadan UI prototipi geliştirilecekse mock veriyi açıkça etiketle; teslimde kalıcı veri gerçek API ile doğrulanır.
- Yerel Vite portu `5173`, API `http://localhost:3001/api/v1`. Tarayıcı istekleri için backend `CORS_ORIGIN=http://localhost:5173` kullanır.
- Yalnız örnek/sentetik personel ve vardiyalar. Demo API ayrı DB ve kötüye kullanıma karşı erişim sınırı gerektirir. CORS tek başına güvenlik değildir. Gerçek kayıtlarla public CRUD hizmeti sunulmaz; güvenli demo hosting yöntemi henüz açık.
- Codex önce SRS/SAD/DBD/API ve bu dosyayı okusun. API sözleşmesini değiştirmesin. Gelecek modülleri başlatmasın. Görevleri küçük commit'lerle ilerletsin; gerçekten çalıştırılan testleri raporlasın. Frontend ekran görüntülerini gerçek çalışan uygulamadan, sentetik verilerle al; taslak wireframe'i uygulama kanıtı sayma.
- İlk teslimde uygulamayı çalıştırma README'si, gerekli env örneği, en az bir ekran görüntüsü, GitHub ve Netlify veya muadili URL. Backend konu değişikliği onayı ayrı açık konudur.

## 13. Açık kararlar ve sürüm geçmişi

Tasarım önerileri: renk paleti, tipografi, desktop önceliği, sidebar, dialog formu, default uygunluk false, rota isimleri ve bileşen yapısı. Sorumlu hemşire ile kullanım testi henüz yapılmadı. Figma tasarımı, gerçek ekran görüntüsü veya çalışan React kodu oluşturulmadı; bu belge metin tabanlı wireframe ve uygulama sözleşmesidir. Özet sayfası yalnız süre yeterli ve onay varsa, mevcut API verileriyle yapılabilir; ayrı rapor uçları gerektirmez. Gelecek aylık çizelge ekranı Excel benzeri olabilir ama kesin düzen örnek gerçek çizelgenin anonimleştirilmiş halinden sonra seçilecek.

v0.1 — İlk UI/UX tasarım taslağı; 2 temel ekran, kullanıcı akışları, tasarım sistemi, responsive, API entegrasyonu, 17 kabul testi.

v0.2 (04.12.2026, TK-01) — Yerel frontend, API ve CORS adresleri güncellendi. Başvurulan proje belgeleri güncel sürümlerine bağlandı.
