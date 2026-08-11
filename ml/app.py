from __future__ import annotations

import sys
sys.stdout.reconfigure(write_through=True)
sys.stderr.reconfigure(write_through=True)

import logging
from pathlib import Path
from tempfile import TemporaryDirectory
from typing import Any

from flask import Flask, jsonify, request
from flask_cors import CORS
from werkzeug.datastructures import FileStorage

from src.config import MODEL_NAME
from src.io_utils import load_resumes_csv, results_to_dataframe
from src.scoring import Method, rank_resumes
from src.skills import build_dynamic_vocabulary, calculate_skill_match, parse_required_skills
from src.text_extract import extract_text
from src.metrics import evaluate_ranking, PerformanceTimer
from src.ner_skills import get_ner_status, spacy_available
from src.knn_classifier import knn_status, train_knn, predict_single

app = Flask(__name__)
CORS(app, resources={r"/api/*": {"origins": "*"}})

# Sürekli gelen progress ve health isteklerinin konsolu kirletmesini önlemek için filtre
class NoPollFilter(logging.Filter):
    def filter(self, record):
        msg = record.getMessage()
        return "/api/progress" not in msg and "/api/health" not in msg

logging.basicConfig(level=logging.INFO)
logging.getLogger("werkzeug").addFilter(NoPollFilter())
logger = logging.getLogger(__name__)

PROGRESS_STATE = {
    "step": "Boşta",
    "percentage": 0,
    "cancel_requested": False
}

def update_progress(step: str, percentage: int):
    if PROGRESS_STATE.get("cancel_requested"):
        raise InterruptedError("İşlem kullanıcı tarafından iptal edildi.")
    PROGRESS_STATE["step"] = step
    PROGRESS_STATE["percentage"] = percentage


def _json_error(message: str, status: int = 400):
    return jsonify({"error": message}), status


def _method() -> Method:
    method = request.form.get("method", "hybrid")
    if method not in {"tfidf", "sbert", "hybrid"}:
        raise ValueError("method tfidf, sbert veya hybrid olmali.")
    return method


def _save_upload(file: FileStorage, directory: Path) -> Path:
    suffix = Path(file.filename or "").suffix.lower()
    if suffix not in {".txt", ".pdf", ".docx", ".csv"}:
        raise ValueError("Desteklenen dosyalar: .txt, .pdf, .docx, .csv")

    path = directory / f"upload{suffix}"
    file.save(path)
    return path


def _extract_resume_text(file: FileStorage) -> str:
    with TemporaryDirectory(dir=Path(__file__).parent) as tmp:
        path = _save_upload(file, Path(tmp))
        if path.suffix.lower() == ".csv":
            resumes = load_resumes_csv(path)
            if not resumes:
                raise ValueError("CSV icinde CV kaydi bulunamadi.")
            return str(resumes[0].get("resume_text", ""))
        return extract_text(path)


def _result_payload(result, job_text: str, resume_text: str, required_skills_text: str) -> dict[str, Any]:
    required_skills = parse_required_skills(required_skills_text)
    vocabulary = build_dynamic_vocabulary(job_text, [resume_text])
    skill_match = calculate_skill_match(
        job_text,
        resume_text,
        vocabulary=vocabulary,
        required_skills=required_skills,
    )
    missing_skills = sorted(skill_match.job_skills - skill_match.resume_skills)
    score_percent = max(0, min(100, round(result.final_score * 100)))

    if score_percent >= 75:
        verdict = "Güçlü eşleşme"
    elif score_percent >= 55:
        verdict = "Orta seviye eşleşme"
    else:
        verdict = "Geliştirilmesi gereken eşleşme"

    # KNN kategori tahmini (tek CV analizi için)
    knn_predicted_category = predict_single(resume_text)

    return {
        "candidate_id": result.candidate_id,
        "category": result.category,
        "knn_predicted_category": knn_predicted_category,
        "tfidf_score": result.tfidf_score,
        "sbert_score": result.sbert_score,
        "skill_score": result.skill_score,
        "final_score": result.final_score,
        "score_percent": score_percent,
        "verdict": verdict,
        "common_skills": sorted(skill_match.common_skills),
        "missing_skills": missing_skills,
        "job_skills": sorted(skill_match.job_skills),
        "resume_skills": sorted(skill_match.resume_skills),
    }


# ---------------------------------------------------------------------------
# Endpoints
# ---------------------------------------------------------------------------

@app.get("/api/health")
def health():
    try:
        import sentence_transformers  # noqa: F401
        sbert_available = True
    except ImportError:
        sbert_available = False

    ner_info = get_ner_status()
    knn_info = knn_status()

    return jsonify({
        "ok": True,
        "model": MODEL_NAME,
        "sbert_available": sbert_available,
        "message": "Local CV analiz API calisiyor.",
        # Ön hazırlık §6.4: NER durumu
        "spacy_available": ner_info["spacy_available"],
        "ner_model_loaded": ner_info["ner_model_loaded"],
        "ner_model_name": ner_info["model_name"],
        # Ön hazırlık §6.3: KNN durumu
        "knn_trained": knn_info["knn_trained"],
        "knn_category_count": knn_info["knn_category_count"],
    })


@app.get("/api/progress")
def get_progress():
    return jsonify(PROGRESS_STATE)


@app.post("/api/cancel")
def cancel_process():
    PROGRESS_STATE["cancel_requested"] = True
    return jsonify({"message": "İptal isteği alındı"})


@app.post("/api/analyze")
def analyze_cv():
    """
    Tek CV analizi.

    Ön hazırlık dokümanı §9: Özgeçmiş → iş ilanı uyum skoru.
    Yeni: KNN kategori tahmini + performans loglama.
    """
    timer = PerformanceTimer().start()
    try:
        job_text = request.form.get("job_text", "").strip()
        required_skills_text = request.form.get("required_skills", "")
        resume_file = request.files.get("resume_file")
        if not job_text:
            return _json_error("Is ilani metni bos olamaz.")
        if resume_file is None or not resume_file.filename:
            return _json_error("CV dosyasi yuklenmeli.")

        resume_text = _extract_resume_text(resume_file).strip()
        if not resume_text:
            return _json_error("CV metni okunamadi.")

        resume = {
            "candidate_id": Path(resume_file.filename).stem,
            "resume_text": resume_text,
            "category": "Kisisel CV",
        }
        method = _method()
        result = rank_resumes(
            job_text,
            [resume],
            method=method,
            required_skills_text=required_skills_text,
        )[0]

        timer.stop()
        perf = timer.report(resume_count=1)
        logger.info("Tek CV analizi: %.0fms", perf["processing_time_ms"])

        return jsonify({
            "method": method,
            "model": MODEL_NAME,
            "result": _result_payload(result, job_text, resume_text, required_skills_text),
            # Ön hazırlık §10.3: Sistem performans metrikleri
            "performance": perf,
        })
    except Exception as exc:
        return _json_error(str(exc), 500)


@app.post("/api/rank")
def rank_dataset():
    """
    CSV dataset sıralama.

    Yeni özellikler:
    - KNN eğitimi (dataset yüklendikten sonra otomatik)
    - Performans loglama (işlem süresi, bellek)
    - nDCG@10 / Precision@K metrikleri (isteğe bağlı target_category parametresi)

    Ön hazırlık §9.2–§10.
    """
    timer = PerformanceTimer().start()
    try:
        job_text = request.form.get("job_text", "").strip()
        required_skills_text = request.form.get("required_skills", "")
        target_category = request.form.get("target_category", "").strip()
        resumes_file = request.files.get("resumes_csv")
        if not job_text:
            return _json_error("Is ilani metni bos olamaz.")
        if resumes_file is None or not resumes_file.filename:
            return _json_error("CV CSV dosyasi yuklenmeli.")

        with TemporaryDirectory(dir=Path(__file__).parent) as tmp:
            path = _save_upload(resumes_file, Path(tmp))
            if path.suffix.lower() != ".csv":
                return _json_error("Dataset siralama icin CSV dosyasi yuklenmeli.")
            resumes = load_resumes_csv(path)

        method = _method()

        # Analiz basladiginda progressi sifirla
        PROGRESS_STATE["cancel_requested"] = False
        update_progress("Analiz Başlatılıyor...", 0)

        results = rank_resumes(
            job_text,
            resumes,
            method=method,
            required_skills_text=required_skills_text,
            progress_callback=update_progress,
        )
        df = results_to_dataframe(results)

        # ---------------------------------------------------------------
        # KNN Eğitimi (Ön hazırlık §6.3)
        # Dataset yüklendikten sonra kategorileri kullanarak KNN eğit
        # ---------------------------------------------------------------
        update_progress("KNN Modeli Eğitiliyor...", 100)
        resume_texts = [r.get("resume_text", "") for r in resumes]
        categories = [r.get("category", "Unknown") for r in resumes]

        knn_trained = train_knn(resume_texts, categories, k=3)
        if knn_trained:
            logger.info("KNN eğitimi başarılı: %d özgeçmiş", len(resumes))
        else:
            logger.warning("KNN eğitimi atlandı (SBERT veya sklearn eksik)")

        # ---------------------------------------------------------------
        # Değerlendirme Metrikleri (Ön hazırlık §10.1)
        # ---------------------------------------------------------------
        ranking_metrics = None
        results_as_dicts = df.to_dict("records")

        if target_category:
            # Kullanıcı hedef kategoriyi belirttiyse nDCG@10 hesapla
            ranking_metrics = evaluate_ranking(results_as_dicts, target_category, k=10)
            logger.info(
                "Değerlendirme — nDCG@10: %.1f%%, Precision@10: %.1f%%",
                ranking_metrics.get("ndcg_at_k", 0),
                ranking_metrics.get("precision_at_k", 0),
            )
        else:
            # Hedef kategori belirtilmediyse en yaygın kategoriye göre hesapla
            if categories:
                from collections import Counter
                most_common_cat = Counter(categories).most_common(1)[0][0]
                ranking_metrics = evaluate_ranking(results_as_dicts, most_common_cat, k=10)
                ranking_metrics["auto_detected"] = True

        # ---------------------------------------------------------------
        # Performans raporu (Ön hazırlık §10.3)
        # ---------------------------------------------------------------
        timer.stop()
        perf = timer.report(resume_count=len(resumes))
        logger.info(
            "Dataset analizi tamamlandı: %d CV, %.1fs, %.1f CV/s",
            len(resumes),
            perf["processing_time_s"],
            perf.get("resumes_per_second", 0),
        )

        # Bittiğinde %100 yap
        update_progress("İşlem Tamamlandı", 100)

        return jsonify({
            "method": method,
            "model": MODEL_NAME,
            "resume_count": len(resumes),
            "results": results_as_dicts,
            # Ön hazırlık §10.1: nDCG@10, Precision@K
            "ranking_metrics": ranking_metrics,
            # Ön hazırlık §10.3: Performans metrikleri
            "performance": perf,
            # Ön hazırlık §6.3: KNN durumu
            "knn_trained": knn_trained,
        })
    except InterruptedError as exc:
        return _json_error(str(exc), 499)
    except Exception as exc:
        logger.exception("rank_dataset hatası")
        return _json_error(str(exc), 500)


@app.get("/api/metrics")
def get_metrics():
    """
    Değerlendirme metrikleri endpoint'i.

    GET /api/metrics?target_category=Data+Scientist&k=10
    Sıralı sonuçlar bellekte olmadığı için bu endpoint KNN durumunu
    ve sistem bilgilerini döndürür.

    Ön hazırlık §10: Model Değerlendirme Ölçütleri.
    """
    ner_info = get_ner_status()
    knn_info = knn_status()

    timer = PerformanceTimer()
    mem = timer.get_memory_mb()

    return jsonify({
        # Ön hazırlık §6.3: KNN
        "knn": knn_info,
        # Ön hazırlık §6.4: NER
        "ner": ner_info,
        # Ön hazırlık §10.3: Sistem
        "system": {
            "memory_usage_mb": mem,
            "spacy_available": spacy_available(),
        },
        "info": (
            "nDCG@10 ve Precision@K metrikleri /api/rank sonucunda otomatik hesaplanır. "
            "target_category form alanı ile hedef kategori belirtilebilir."
        ),
    })


@app.post("/api/evaluate")
def evaluate_results():
    """
    Dış kaynaktan gelen sıralama sonuçlarını değerlendir.

    POST body (JSON):
      {
        "results": [...],         # rank endpoint çıktısındaki results dizisi
        "target_category": "...", # ground truth kategori
        "k": 10                   # opsiyonel
      }

    Ön hazırlık §10.1: nDCG@10, Precision@K.
    """
    try:
        data = request.get_json(force=True)
        results = data.get("results", [])
        target_category = data.get("target_category", "")
        k = int(data.get("k", 10))

        if not results:
            return _json_error("results dizisi boş")
        if not target_category:
            return _json_error("target_category belirtilmeli")

        metrics = evaluate_ranking(results, target_category, k=k)
        return jsonify(metrics)
    except Exception as exc:
        return _json_error(str(exc), 500)


if __name__ == "__main__":
    app.run(host="127.0.0.1", port=5000, debug=True)
