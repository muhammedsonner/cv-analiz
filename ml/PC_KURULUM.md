# PC Uzerinde SBERT Calistirma

Bu klasor artik Colab icin degil, yerel Flask API icin kullanilir.

## Kurulum

Ana proje klasorunde:

```powershell
.\setup_pc.ps1
```

## API Baslatma

```powershell
.\run_api.ps1
```

API:

```text
http://127.0.0.1:5000
```

## CLI ile Test

```powershell
cd "C:\Users\Muhammed\Desktop\CV-Analiz\ml"
.\.venv\Scripts\python.exe -m src.match --job data/sample/job_description.txt --resumes data/sample/resumes.csv --method hybrid
```

## Egitim Meselesi

2500 CV tek basina egitim verisi degildir; cunku modelin neyin dogru neyin yanlis eslesme oldugunu ogrenmesi icin etiket gerekir.

Etiketsiz 2500 CV ile:

- SBERT embedding hesaplanir
- Ilana gore benzerlik bulunur
- Beceri eslesmeleri cikarilir
- Adaylar siralanir

Etiketli veri gelirse:

- `cv_text`
- `job_text`
- `label` veya `score`

alanlariyla SBERT fine-tune edilebilir.
