# 🧩 Fotoğraf Yapboz Oyunu

Kullanıcıların kendi fotoğraflarını yükleyerek tarayıcı üzerinde oynayabileceği, mobil ve masaüstü uyumlu interaktif yapboz oyunu.

## 🌐 Canlı Önizleme
Oyunu hemen denemek için: [puzzle-vercel-chi.vercel.app](https://puzzle-vercel-chi.vercel.app/)

## ✨ Özellikler
* **Özel Görsel Desteği:** Kendi fotoğrafınızı yükleyerek anında yapboza dönüştürme veya hazır görselle başlama.
* **Geniş Zorluk Aralığı:** 3x3'ten (9 parça) 12x12'ye (144 parça) kadar 10 farklı seviye seçeneği.
* **Akıllı Oyun Mekanikleri:** Yerleşmiş parçaları bozmadan kalanları dağıtan *Karıştır* butonu, basılı tutunca açılan *İpucu* modu ve süre/hamle sayacı.
* **Ses ve Görsel Geri Bildirim:** Arka plan müziği kontrolü, parça oturma sesi ve tamamlama anında konfeti animasyonu.
* **Mobil Uyumlu:** Dokunmatik sürükle-bırak desteği ve küçük ekranlara uygun arayüz.

## 🛠️ Kullanılan Teknolojiler
* **HTML5** & **Canvas API** (Parça kesimi, eğriler ve konfeti animasyonu)
* **CSS3** (Esnek yerleşim, koyu tema ve `@media` ile mobil uyumluluk)
* **Vanilla JavaScript** (Sürükle-bırak, Web Audio API ses efektleri ve oyun mantığı)
* **Vercel** (Canlıya alma ve barındırma)

## 📂 Dosya Yapısı
```text
├── index.html   # Sayfa iskeleti ve kontroller
├── style.css    # Tasarım, koyu tema ve mobil uyum kuralları
├── script.js    # Canvas yapboz motoru, sesler ve sürükle-bırak mantığı
└── README.md    # Proje açıklaması