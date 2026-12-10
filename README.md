# 🎭 Radyo Tiyatro — Hayal et, dinle, yaşa…

Hikâyeleri **seslendirme + hayatın sesleri** ile canlandıran radyo tiyatrosu uygulaması.
Anlatıcı konuşurken rüzgâr eser, tren perona girer, kapı gıcırdar, kalabalık uğuldar.
**İnternetsiz çalışır.** Seslendirme Türkçe yapay zekâ sesi [Ahenk Cep](https://github.com/ozguradmin/ahenk-turkish-tts) ile yapılır.

## Neler var?

- **6 hazır oyun:** Sherlock Holmes: Gizemli Vaka, Bir Cumhuriyet Hikâyesi, Uzayda Kaybolan Çocuk, Masal Diyarı, Dostluk Rüzgârı, Şaşkın Postacı
- **43 efekt** (adım, koşu, kapı, korna, tren düdüğü, tren gelişi, vapur, gök gürültüsü, köpek, kedi, kuş, martı, okul zili, alkış, top atışı, roket…)
- **12 ortam sesi** (rüzgâr, yağmur, fırtına, şehir trafiği, tren istasyonu, tren yolculuğu, orman, gece, deniz, kalabalık, şömine, uzay) ve **4 müzik** (masal, gerilim, neşeli, hüzünlü)
- Bütün sesler **kodla üretilir** (Web Audio): ses dosyası, internet ve telif sorunu yok
- Konuşma sırasında ortam sesi ve müzik **otomatik kısılır**
- Karakterler ses perdesi ve hızıyla ayrılır: anlatıcı, kadın, erkek, kalın, çocuk, yaşlı, genç, robot, dev, peri
- Telefon, telsiz, robot, yankı, mağara ses efektleri
- **12 hazır oyun, her biri 10–11 dakika:** Sherlock Holmes: Gizemli Vaka, Bir Cumhuriyet Hikâyesi, Uzayda Kaybolan Çocuk, Masal Diyarı, Dostluk Rüzgârı, Şaşkın Postacı, Kayıp Tren Bileti, Gemiler Karadan Yürüdü, Robot Arkadaşım Bilge, Keloğlan ile Sihirli Kaval, Nasreddin Hoca Fıkraları, Deniz Feneri Bekçisi
- **Stüdyo:** öğrenciler kendi oyunlarını yazar, Ses Atölyesi'nde sesleri dinleyip tek tıkla ekler
- **✨ Otomatik ses:** düz yazılmış bir hikâyeyi yapıştırın; yer, hava, ruh hâli ve olay kelimelerine göre sahneler, arka plan sesleri, müzik, efektler ve karakter sesleri kendiliğinden eklenir
- **Ses karıştırıcı:** ana ekranda Genel, Konuşma, Arka plan, Müzik, Efekt ses düzeyleri ve **konuşma hızı** (0,7× – 1,4×); dinlerken anında değişir
- **Dışa aktarma:** senaryo (.txt, seslerin yerleri içinde), sesli senaryo çizelgesi (.html: her repliğin zamanı ve çalan sesler), ses dosyası (.wav), bütün hikâyeler (.json). Hepsi Stüdyo > İçe aktar ile geri yüklenir
- **İndir:** oyunu tek bir WAV ses dosyası olarak kaydeder (okul radyosu için)
- Favoriler, oynatma listesi, tekrarla, karıştır, kategoriler
- **Telefon, tablet ve akıllı tahta uyumlu**; ana ekrana eklenip internetsiz uygulama gibi kullanılabilir

## Nasıl açılır?

| Bilgisayar | Ne yapılır |
|---|---|
| En kolay | `index.html` dosyasına **çift tıklayın**. Ahenk Türkçe sesi dâhil her şey çalışır, internet gerekmez. |
| Daha hızlı seslendirme | Windows'ta `baslat.bat`, Pardus/Linux'ta `baslat.sh` (Ahenk birden çok işlemci çekirdeği kullanır) |

`baslat` ile açtığınızda tarayıcıda `http://localhost:8123/` açılır. Pencereyi kapatınca uygulama kapanır.

## Telefon ve tablette

Uygulama telefon, tablet ve akıllı tahta ekranına göre kendini düzenler (telefonda alttaki gezinme çubuğu,
tablette yatay kaydırılan oynatma listesi ve kategoriler).

1. Klasörü GitHub'a yükleyip **GitHub Pages**'i açın (Settings → Pages → Branch: main).
2. Telefonda ya da tablette bağlantıyı açın ve **▶** düğmesine basın. Ahenk Türkçe ses modeli (~26 MB) **bir kez** iner.
3. Tarayıcı menüsünden **“Ana ekrana ekle”** deyin. Uygulama artık bir uygulama gibi açılır ve **internetsiz** çalışır
   (uygulama dosyaları da ses modeli de cihazda saklanır).

### Telefonda cızırtı ya da takılma olursa

- **Ayarlar → Hafif mod** açık olsun (telefonda kendiliğinden açılır). Sık tekrarlanan küçük sesler seyreltilir.
- Uzun bir oyunu ilk kez dinlemeden önce **Stüdyo → Seslendirmeyi hazırla** deyin. Telefon sesleri bir kez üretir ve saklar;
  dinlerken işlemci yalnızca sesleri çalar, cızırtı ve bekleme olmaz.
- Ses kendiliğinden durursa (bildirim, ekran kilidi) ekrana bir kez dokunmanız yeterli.

## Ahenk ses modeli

Ahenk Cep'in ses modeli ve onu çalıştıran motor `ahenk/gomulu/` klasöründedir. Ek bir şey indirmeniz gerekmez.
Yer kaplamasın diye tek kopya olarak ve tarayıcının kendisinin açabildiği **gzip** biçiminde sıkıştırılmıştır
(sıkıştırma kayıpsızdır; ses birebir aynıdır). Hem çift tıklamayla hem `baslat` ile hem de GitHub Pages'te aynı kopya kullanılır.

İpucu: Derse girmeden önce **Stüdyo → Seslendirmeyi hazırla** ile oyunu bir kez seslendirin. Seslendirmeler
tarayıcıda saklanır; derste oyun anında başlar.

## Kendi oyununuzu yazın

**En kolay yol:** Stüdyo → **📝 Düz metinden hikâye**. Hikâyenizi olduğu gibi yapıştırın (paragrafları boş satırla
ayırın). Uygulama metne bakıp sesleri kendisi ekler: "istasyon" → gar uğultusu, "yağmur" → yağmur sesi,
"kapıyı çaldı" → kapı vuruşu, "koştu" → koşu adımları, "köpek havladı" → havlama… Sonra etiketleri dilediğiniz gibi
düzeltin. Seslerin yerini elle belirtmek isterseniz aşağıdaki yazımı kullanın.

```text
# Başlık: Kayıp Bilet
# Tür: Macera
# Kategoriler: Macera, Çocuk Oyunları
# Kapak: istasyon
# Açıklama: Ali trene yetişebilecek mi?
# Karakterler: ANLATICI=anlatici, ALİ=cocuk, KONDÜKTÖR=kalin

[sahne: Tren istasyonu | ortam: istasyon | müzik: gerilim]
ANLATICI: Ali koşarak istasyona girdi. {adim 6 tas}
{anons}
ALİ: Biletim! Biletim nerede?
{tren_gelis devam}
ANLATICI: Tam o sırada tren perona yaklaştı.
KONDÜKTÖR (telsiz): Ankara treni kalkıyor!
(2)

[sahne: Trenin içi | ortam: tren_ici | müzik: neseli]
ALİ: Yetiştim! {tren_duduk}
```

| Yazım | Anlamı |
|---|---|
| `# Başlık:` `# Tür:` `# Kategoriler:` `# Açıklama:` `# Kapak:` | Oyun bilgileri. Kapak: sherlock, cumhuriyet, uzay, masal, dostluk, postaci, istasyon, orman, deniz, gece, maske |
| `# Karakterler: ALİ=cocuk` | Ses tipleri: anlatici, kadin, erkek, kalin, cocuk, yasli, genc, robot, dev, peri. Karaktere özel hız: `ALİ=cocuk:1.2`, `DEDE=yasli:0.8` |
| `[sahne: Ad \| ortam: yagmur, sehir \| müzik: gerilim \| yankı]` | Yeni sahne. Ortam sesleri sahne boyunca çalar |
| `ALİ: Merhaba!` | Konuşma. Adı olmayan satırı anlatıcı okur |
| `ALİ (telefon): Alo?` | telefon, telsiz, robot, yankı, fısıltı, mağara |
| `Kapı açıldı. {kapi_ac}` | Efekt cümlenin o noktasında çalar |
| `{adim 6 cakil}` | Tek başına efekt, bitince devam eder. Sayı, zemin (tas/cakil/tahta/kar), uzak, yuksek, sol, sag, uzun |
| `{tren_gelis devam}` | Efekt başlar, beklemeden sonraki satıra geçilir |
| `(2)` | 2 saniye sessizlik |

Yazdığınız oyunlar tarayıcıda saklanır; **⬇ .txt** ile dosya olarak alıp başka bilgisayara **⬆ .txt yükle** ile taşıyabilirsiniz.
Oyunu herkes için kalıcı yapmak isterseniz metni `js/hikayeler.js` dosyasına ekleyin.

## Gerçek ses kayıtları (isteğe bağlı)

Bir efekt için gerçek kayıt kullanmak isterseniz dosyayı `sesler/efektler/` klasörüne koyun ve
`sesler/efektler/liste.js` içine yazın (örnekler dosyanın içinde).

## GitHub'a yükleme

Klasörün içeriğini depoya yükleyin (toplam ~27 MB; en büyük dosya 21 MB); GitHub Pages'te `index.html` doğrudan açılır
ve Ahenk orada da birden çok işlemci çekirdeğiyle çalışır.

`build/` klasörü yalnızca geliştirici içindir (modeli yeniden paketlemek için); silebilirsiniz, uygulama etkilenmez.

## Klasör yapısı

```text
index.html            ana sayfa
css/                  görünüm ve yazı tipleri (Nunito, Pacifico — SIL OFL)
js/sesmotoru.js       efektler, ortam sesleri, müzikler (Web Audio)
js/oynatici.js        hikâye dili, oynatıcı, WAV dışa aktarma
js/seslendirme.js     Ahenk Cep istemcisi, önbellek, yedek tarayıcı sesi
js/hikayeler.js       hazır oyunlar
js/kapaklar.js        kapak çizimleri
js/hikayeler2.js      uzun oyunlar
js/otoses.js          düz metinden otomatik ses ekleme
js/disa.js            dışa / içe aktarma (senaryo, çizelge, paket)
js/app.js             arayüz
ahenk/gomulu/         Ahenk Cep ses modeli + WebAssembly motoru (tek kopya, gzip; build/paketle.py üretir)
ahenk/js, ahenk/ort   Ahenk Cep tarayıcı motoru (Apache-2.0) + onnxruntime-web 1.30.0 (MIT)
build/                geliştirici araçları (paketle.py, modelleri-indir); uygulama için gerekmez
sesler/efektler/      isteğe bağlı gerçek kayıtlar
baslat.bat/.sh        yerel sunucuyu başlatır (sunucu.py / sunucu.ps1)
sw.js                 internetsiz çalışma ve Ahenk hızlandırma (hizmet çalışanı)
manifest.webmanifest  ana ekrana ekleme (telefon/tablet)
```

## Lisans ve atıf

- Seslendirme: **Ahenk (https://github.com/ozguradmin/ahenk-turkish-tts), CC BY 4.0.** Ahenk Cep ağırlıkları CC BY 4.0,
  kodu Apache-2.0 (`ahenk/LICENSE-Apache-2.0.txt`, `ahenk/NOTICE.txt`). Veri atfı: *Alania Turkish Synthetic Speech by PatientDesk AI*
  ve *Alania Turkish Domain Text by PatientDesk AI* (CC BY 4.0). Taban model: EMA Lightning (Apache-2.0).
- **Sentetik ses:** Oyunlardaki konuşmalar yapay zekâ ile üretilir, gerçek bir kişinin sesi değildir.
- onnxruntime-web: Microsoft, MIT (`ahenk/ort/LICENSE-onnxruntime.txt`).
- Yazı tipleri: Nunito, Pacifico — SIL Open Font License (`css/fonts/`).
