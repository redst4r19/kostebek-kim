# Köstebek Kim? — Aile & Çocuk Kelime Oyunu

Tek telefonla elden ele oynanan, çevrimdışı çalışan, yaş gruplarına ayrılmış **Köstebek Kim?** oyunu. GitHub Pages üzerinden hemen PWA olarak dağıtılabilir ve Capacitor ile Android APK / Google Play paketine dönüştürülebilir.

## Öne Çıkan Özellikler

- **Yaş grubu seçimi:** `Tüm Yaşlar`, `6–8 Yaş`, `9–12 Yaş`, `13+ / Aile`
- **6 kelime kategorisi:** Yiyecek, Hayvanlar, Eşya & Okul, Doğa & Gezi, Oyun & Spor, Bilim & Kültür (toplam 200'den fazla yakın kelime çifti)
- **Gizlilik esaslı 3D kart:** Varsayılan olarak köstebek bile rolünü bilmez, sadece yakın kelimeyi görür; istenirse "Köstebek kendini bilsin" açılabilir
- **Mobil hazır:** Çevrimdışı çalışma (`sw.js`), ana ekran ikonu (`manifest.json`), ekranın kapanmaması (Wake Lock) ve ses/titreşim efektleri
- **Online moda hazır mimari:** `www/js/transport.js` ve `www/js/engine.js` ayrımı sayesinde ileride oda kodlu online mod kolayca eklenebilir

## 1. GitHub'a Yükleme ve Hemen Dağıtma (PWA)

1. GitHub hesabınızda **yeni bir repo** oluşturun (ör. `kostebek-kim`).
2. Bu klasörün içindeki tüm dosyaları `main` dalına yükleyin.
3. GitHub repo ayarlarında **Settings → Pages → Build and deployment → Source** bölümünü **GitHub Actions** olarak seçin.
4. `.github/workflows/deploy-pages.yml` otomatik çalışır ve size bir bağlantı verir (ör. `https://kullaniciadiniz.github.io/kostebek-kim/`).
5. Bağlantıyı telefonunuzda açıp **Ana Ekrana Ekle** diyerek uygulama gibi kullanabilirsiniz (internet olmadan da açılır).

## 2. Kendiniz İçin Android APK Üretme

1. GitHub'da **Actions → Android APK Derle (Capacitor) → Run workflow** butonuna tıklayın.
2. İşlem bitince oluşan **kostebek-kim-debug-apk** dosyasını indirip Android telefona kurabilirsiniz.

## 3. İleride Google Play'de Yayınlama

1. `capacitor.config.json` içindeki `appId` alanını kendinize özel bir kimlikle güncelleyin (ör. `com.adiniz.kostebekkim`).
2. Bilgisayarınızda:
   ```bash
   npm install
   npx cap add android
   npx cap sync android
   npx cap open android
   ```
3. Android Studio'da **Build → Generate Signed Bundle / APK → Android App Bundle (AAB)** seçip imzalı `.aab` dosyasını oluşturun ve Google Play Console'a yükleyin.

## 4. İleride Online Mod Ekleme

Oyun mantığı `www/js/engine.js` içinde, bağlantı katmanı ise `www/js/transport.js` içindedir. Online çok oyunculu mod eklerken `OnlineRoomTransport` sınıfını Firebase Realtime Database, Supabase Realtime veya WebSocket sunucusuna bağlamanız yeterlidir. Gizlilik için her oyuncuya kelimesi sunucu/kural katmanından ayrı ayrı gönderilmelidir.
