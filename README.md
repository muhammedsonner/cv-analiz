# CV ve İş İlanı Eşleştirme Sistemi (Yapay Zeka Destekli)

Sayın Hocam, bu proje Yapay Zeka (Doğal Dil İşleme) tabanlı bir CV ve İş İlanı uygunluk analizi sistemidir. 

Proje temel olarak, verilen bir iş ilanının metnini ve adayların CV'lerini analiz ederek, adayın söz konusu iş ilanına ne kadar uygun olduğunu anlamsal (semantic) ve anahtar kelime bazlı olarak skorlamaktadır.

## 📌 Proje Özeti
Bu proje, makine öğrenmesi modellerini bir araya getirerek adayların işe uygunluğunu tespit etmeyi amaçlar. Sistem, modelin hazır eğitilmiş ağırlıklarını kullanarak önceden eğitilmiş bir NLP modeli olan **SBERT** (Sentence-BERT) ile anlamsal eşleştirme yapar. Buna ek olarak **TF-IDF** ve **Beceri Eşleştirme (Skill Matching)** yöntemleriyle sonuçları hibrit bir skorlamayla sunar. 

Eskiden Colab üzerinde çalışan mimari, bu versiyonda tamamen **yerel bilgisayarda (PC)** çalışabilen bir **Flask API (Backend)** ve **React + Vite (Frontend)** mimarisine dönüştürülmüştür.

## 🛠 Kullanılan Teknolojiler
- **Makine Öğrenmesi & NLP:** SBERT (Sentence-BERT), TF-IDF
- **Backend (API):** Python, Flask
- **Frontend (Arayüz):** React.js, Vite

## 📂 Klasör Yapısı
- `ml/`: Yapay zeka modellerinin, veri işleme fonksiyonlarının ve Flask API'nin bulunduğu arka uç (backend) klasörü.
- `web/`: Kullanıcıların iş ilanı metni girip CV yükleyebildiği ve sonuçları gördüğü React tabanlı ön yüz (frontend) klasörü.
- `Resume_dataset_1.csv`: Sistemde toplu analiz yapabilmek için kullanılan 2500 CV'den oluşan örnek veri seti.
- `CV_Is_Ilani_Eslestirme_On_Hazirlik.docx`: Projenin hazırlık ve detay raporu.

## ⚙️ Kurulum ve Çalıştırma Talimatları (Yerel Ortam)

Sistemi bilgisayarınızda test etmek için aşağıdaki adımları sırasıyla uygulayabilirsiniz:

### 1. Tek Seferlik Kurulum
Projenin ihtiyaç duyduğu Python ve Node.js paketlerinin kurulması için PowerShell'i açıp projenin ana dizinine (`CV-Analiz` klasörüne) gidin ve aşağıdaki komutu çalıştırın:
```powershell
.\setup_pc.ps1
```
*(Bu işlem Python sanal ortamını oluşturacak ve gerekli kütüphaneleri yükleyecektir.)*

### 2. Uygulamayı Başlatma
Sistemi ayağa kaldırmak için projenin ana dizininde bulunan **`baslat.bat`** dosyasına çift tıklayabilirsiniz. 
Alternatif olarak manuel başlatmak isterseniz:

**Backend (API) İçin (Projenin ana dizininde):**
```powershell
.\run_api.ps1
```

**Frontend (Arayüz) İçin (Yeni bir PowerShell penceresinde, yine projenin ana dizininde):**
```powershell
.\run_web.ps1
```

Sistem çalıştıktan sonra tarayıcınızdan **`http://127.0.0.1:5173`** adresine giderek arayüzü kullanabilirsiniz.

## 🧠 Model Skoru Nasıl Hesaplanır?

Sistem, adayın uygunluğunu belirlerken üç temel metriği kullanır:
1. **SBERT (Anlamsal Benzerlik):** Adayın tecrübelerinin iş ilanıyla anlamsal olarak örtüşüp örtüşmediğini ölçer.
2. **TF-IDF (Anahtar Kelime Benzerliği):** İlanda geçen önemli terimlerin CV'de geçme sıklığını kontrol eder.
3. **Beceri (Skill) Skoru:** İlanda özellikle vurgulanan yeteneklerin CV'de tam olarak bulunup bulunmadığını kontrol eder.

**Varsayılan Ağırlıklandırma:**
- Anlamsal Skor (Semantic) Etkisi: `%75`
- Beceri (Skill) Etkisi: `%25`

*(İlk çalıştırmada SBERT modeli internet üzerinden indirileceği için kısa bir süre bekletebilir, sonraki çalıştırmalarda yerel önbellek kullanılacaktır.)*
