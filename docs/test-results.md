# TK-06 — Postman kapanış raporu

**Tarih** 05.12.2026 · **Çalışma ağacı** `test/postman-collection`, taban commit `2315a68` · **Ortam** Postman Desktop, Newman 6.2.2, Node.js 22.18.0 ve PostgreSQL 17.5 üzerinde `shiftcare_test`.

| Kontrol | Durum | Gerçek sonuç ve kanıt |
|---|---|---|
| Postman Desktop Collection Runner | Pass | Kullanıcının bildirdiği sonuç 85/85 assertion, 0 failed, 0 skipped. |
| Manuel demo CRUD | Pass | 10/10 istek ve 20/20 assertion. Her görüntüde `2/2` test sonucu görüldü. [Postman kılavuzu ve kanıt eşlemesi](../postman/POSTMAN_GUIDE.md) |
| Ekran görüntüleri | Pass, görüntüleme notuyla | 10 PNG açıldı. Dosya numaraları, istek sırası, metotlar, URL’ler, HTTP durumları ve yanıt bölmeleri eşleşti. 05 ve 08 numaralı görüntülerde vardiya DTO’sunun alt alanları ekran dışında. İki `204` görüntüsünde yanıt gövdesi boş. [Ekran görüntüleri](../postman/screenshots/) |
| Demo koleksiyonu | Pass | SHA-256 `F03E48269622B6CB55E648DC2495BB9870A288F097C9A4D54470EF6BE7B84CE3`. 10 CRUD isteği, temiz başlangıç değişkenleri, çözümlenmiş URL desteği ve test veritabanı kontrolü doğrulandı. [Demo koleksiyonu](../postman/ShiftCare_Demo_Collection.json) |
| Test verisinin temizliği | Pass | Önce vardiya 119, ardından personel 152 için `204` görüldü. Salt okunur SQL kontrolünde her iki kayıt ve personel 152’ye bağlı atamalar bulunamadı. Test veritabanında toplam 0 personel ve 0 atama vardı. |
| Test API’sini kapatma | Pass | 3001’deki test sunucusu health başlığı ve PID ile doğrulandı, ardından durduruldu. 3001 boşaldı. Grafana 3000 ve PostgreSQL 5432 aynı süreçlerde çalışmaya devam etti. |
| `npm.cmd test` | Pass | 28/28, 0 failed, 0 skipped. |
| `npm.cmd run test:db` | Pass | 19/19, 0 failed, 0 skipped. Yalnızca `shiftcare_test`. |
| Newman health `503` (API-T01) | Not Run | Newman çalıştırması sağlıklı test veritabanında yapıldı. |

TK-06 çalışma ağacı incelemeye hazır. Commit, push ve merge yapılmadı.
