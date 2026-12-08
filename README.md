# keton

*İzlediğin, sevdiğin ve hatırlamak istediğin filmler için kişisel bir alan.*

**Keton**, kullanıcıların filmleri keşfedebildiği, izledikleri filmleri kaydedebildiği, puanlayabildiği, yorum yazabildiği ve kişisel film koleksiyonlarını oluşturabildiği bir film günlüğü web uygulamasıdır.

Film günlüğü platformlarından ilham alınarak geliştirilen Keton, minimalist ve gotik esintiler taşıyan siyah-beyaz tasarımıyla kişisel bir sinema deneyimi sunmayı amaçlamaktadır.

## Canlı Web Sitesi

**[Keton'u Ziyaret Et](https://keton-t332.netlify.app/)**

## Ekran Görüntüsü

![Keton Uygulama Görünümü](screenshots/01-home.png)

## Özellikler

- **Film Keşfetme:** Haftanın popüler filmlerini, vizyondaki yapımları ve en yüksek puanlı filmleri görüntüleme.
- **Film Arama:** TMDB API aracılığıyla film adına göre arama yapma.
- **Kişisel Film Koleksiyonu:** İzlenen filmleri kaydetme ve listeleme.
- **Film Puanlama:** Filmlere 1 ile 5 yıldız arasında puan verme.
- **Film Yorumları:** Filmler hakkında kişisel yorumlar yazma ve düzenleme.
- **Film Günlüğü (Diary):** İzlenen filmleri tarihleriyle birlikte kaydetme.
- **Etkinlik Geçmişi (Activity):** Film izleme ve diğer kullanıcı işlemlerini görüntüleme.
- **İzleme Listesi (Watchlist):** Daha sonra izlenmek istenen filmleri kaydetme ve listeden çıkarma.
- **Favoriler (Favorites):** Beğenilen filmleri favorilere ekleme ve en sevilen dört filmi belirleme.
- **Kişiselleştirilebilir Profil:** Profil fotoğrafı, kullanıcı adı, biyografi ve web sitesi bilgilerini düzenleme.
- **Yerel Veri Saklama:** Kullanıcı verilerini tarayıcının LocalStorage alanında saklama.

## CRUD İşlemleri

Keton, JavaScript Web Geliştirme proje yönergesinde istenen dört temel CRUD işlemini gerçekleştirmektedir.

| İşlem | Açıklama |
|---|---|
| **CREATE (Ekleme)** | Kullanıcının izleme listesine veya film koleksiyonuna yeni film eklemesi |
| **READ (Listeleme)** | Kaydedilen filmlerin ve kullanıcı bilgilerinin görüntülenmesi |
| **UPDATE (Güncelleme)** | Film puanlarının, yorumların ve profil bilgilerinin değiştirilmesi |
| **DELETE (Silme)** | Filmlerin izleme listesinden veya koleksiyondan çıkarılması |

Bu işlemler, kullanıcı tarafından gerçekleştirilen değişikliklerin LocalStorage üzerinde saklanmasıyla desteklenmektedir.

## Kullanılan Teknolojiler

- **React:** Kullanıcı arayüzünün geliştirilmesi.
- **JavaScript (ES6+):** Uygulama işlevlerinin oluşturulması.
- **Vite:** Proje geliştirme ve derleme ortamı.
- **Tailwind CSS:** Arayüzün tasarlanması ve stillendirilmesi.
- **TMDB API:** Film bilgileri ve afişlerinin alınması.
- **LocalStorage:** Kullanıcı verilerinin tarayıcıda saklanması.
- **Git ve GitHub:** Sürüm kontrolü ve kaynak kodların paylaşılması.
- **Netlify:** Web uygulamasının yayımlanması.

## Kurulum ve Çalıştırma

Projeyi kendi bilgisayarınızda çalıştırmak için aşağıdaki adımları takip edebilirsiniz.

**1. GitHub deposunu klonlayın:**

`git clone https://github.com/btolingblouord/keton.git`

**2. Proje klasörüne geçin:**

`cd keton`

**3. Gerekli bağımlılıkları yükleyin:**

`npm install`

**4. TMDB API anahtarını yapılandırın:**

Projenin ana dizininde `.env.local` adlı bir dosya oluşturun ve aşağıdaki değişkeni ekleyin:

`VITE_TMDB_API_KEY=your_tmdb_api_key`

`your_tmdb_api_key` kısmını kendi TMDB API anahtarınızla değiştirin.

**5. Geliştirme sunucusunu başlatın:**

`npm run dev`

Terminalde gösterilen yerel adres üzerinden uygulamayı tarayıcınızda açabilirsiniz.

## Veri Saklama

Keton, kullanıcıların film koleksiyonlarını, puanlarını, yorumlarını, günlük kayıtlarını, favorilerini ve profil bilgilerini saklamak için tarayıcının **LocalStorage** özelliğini kullanmaktadır.

Uygulama, kullanıcı hesabı oluşturulmasını veya ayrı bir veritabanı kullanılmasını gerektirmemektedir.

Veriler kullanılan tarayıcıya özeldir. Farklı bir tarayıcıda veya cihazda açıldığında mevcut kişisel kayıtlar otomatik olarak aktarılmaz.

## Film Verileri ve API

Uygulamada kullanılan film bilgileri ve afişler, **[The Movie Database (TMDB)](https://www.themoviedb.org/)** üzerinden sağlanmaktadır.

Bu proje TMDB API'sini kullanmaktadır ancak TMDB tarafından desteklenmemekte veya resmî olarak onaylanmamaktadır.

## Proje Hakkında

Keton, **JavaScript Web Geliştirme eğitimi** kapsamında hazırlanmış bir frontend uygulama projesidir.

Projenin amacı; React ve JavaScript kullanarak kullanıcı etkileşimleri oluşturmak, CRUD işlemlerini uygulamak, bir API ile veri alışverişi yapmak, LocalStorage aracılığıyla verileri saklamak ve geliştirilen uygulamayı GitHub ile Netlify üzerinden yayımlamaktır.