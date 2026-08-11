"""
KNN tabanlı özgeçmiş kategorilendirme.

SBERT embedding + sklearn KNN ile özgeçmişlerin hangi iş kategorisine
ait olduğunu tahmin eder.

Ön hazırlık dokümanı §6.3: KNN ile Özgeçmiş Kategorilendirme
(Pawar et al. 2024: K=3, %94 doğruluk).
"""
from __future__ import annotations

import time
import logging
from typing import Iterable

logger = logging.getLogger(__name__)

# Modül seviyesinde cache — model bir kez yüklenir
_knn_model = None
_knn_categories: list[str] = []
_knn_trained = False


def _get_sbert():
    """SentenceTransformer'ı yükle (cache'li)."""
    try:
        from sentence_transformers import SentenceTransformer
        from .config import MODEL_NAME
        return SentenceTransformer(MODEL_NAME, local_files_only=True)
    except Exception:
        try:
            from sentence_transformers import SentenceTransformer
            from .config import MODEL_NAME
            return SentenceTransformer(MODEL_NAME)
        except Exception:
            return None


def train_knn(
    resume_texts: list[str],
    categories: list[str],
    k: int = 3,
) -> bool:
    """
    Verilen özgeçmişler ve kategorilerle KNN modelini eğit.

    Ön hazırlık dokümanı §6.3: K=3 ile %94 doğruluk hedefi.

    Returns:
        True — eğitim başarılı
        False — sklearn/SBERT yoksa
    """
    global _knn_model, _knn_categories, _knn_trained

    if not resume_texts or not categories:
        return False

    try:
        from sklearn.neighbors import KNeighborsClassifier
    except ImportError:
        logger.warning("sklearn bulunamadı; KNN kategorilendirme devre dışı.")
        return False

    model = _get_sbert()
    if model is None:
        logger.warning("SBERT bulunamadı; KNN kategorilendirme devre dışı.")
        return False

    try:
        t0 = time.time()
        logger.info("KNN eğitimi başlıyor: %d özgeçmiş, k=%d", len(resume_texts), k)

        # SBERT ile embed et
        embeddings = model.encode(
            resume_texts,
            batch_size=64,
            show_progress_bar=False,
            normalize_embeddings=True,
        )

        # KNN eğit
        actual_k = min(k, len(resume_texts))
        clf = KNeighborsClassifier(n_neighbors=actual_k, metric="cosine")
        clf.fit(embeddings, categories)

        _knn_model = clf
        _knn_categories = list(set(categories))
        _knn_trained = True

        elapsed = time.time() - t0
        logger.info("KNN eğitimi tamamlandı: %.1fs, %d kategori", elapsed, len(_knn_categories))
        return True

    except Exception as exc:
        logger.error("KNN eğitim hatası: %s", exc)
        return False


def predict_categories(resume_texts: list[str]) -> list[str | None]:
    """
    Eğitilmiş KNN ile kategori tahmin et.

    Returns:
        Her özgeçmiş için tahmin edilen kategori (model yoksa None listesi).
    """
    if not _knn_trained or _knn_model is None:
        return [None] * len(resume_texts)

    model = _get_sbert()
    if model is None:
        return [None] * len(resume_texts)

    try:
        embeddings = model.encode(
            resume_texts,
            batch_size=64,
            show_progress_bar=False,
            normalize_embeddings=True,
        )
        predictions = _knn_model.predict(embeddings)
        return list(predictions)
    except Exception as exc:
        logger.error("KNN tahmin hatası: %s", exc)
        return [None] * len(resume_texts)


def predict_single(resume_text: str) -> str | None:
    """Tek bir özgeçmiş için kategori tahmin et."""
    results = predict_categories([resume_text])
    return results[0] if results else None


def evaluate_knn(
    test_texts: list[str],
    true_categories: list[str],
) -> dict:
    """
    KNN'in test seti üzerindeki performansını hesapla.

    Ön hazırlık dokümanı §10.2: Sınıflandırma metrikleri.
    Döner: accuracy, precision, recall, f1 (macro), confusion_matrix özeti.
    """
    if not _knn_trained:
        return {"error": "KNN modeli henüz eğitilmedi"}

    try:
        from sklearn.metrics import (
            accuracy_score,
            classification_report,
            confusion_matrix,
        )
    except ImportError:
        return {"error": "sklearn bulunamadı"}

    predicted = predict_categories(test_texts)
    if any(p is None for p in predicted):
        return {"error": "Tahmin başarısız"}

    acc = accuracy_score(true_categories, predicted)
    report = classification_report(
        true_categories, predicted, output_dict=True, zero_division=0
    )
    cm = confusion_matrix(true_categories, predicted, labels=_knn_categories)

    return {
        "accuracy": round(acc, 4),
        "macro_precision": round(report["macro avg"]["precision"], 4),
        "macro_recall": round(report["macro avg"]["recall"], 4),
        "macro_f1": round(report["macro avg"]["f1-score"], 4),
        "categories": _knn_categories,
        "confusion_matrix": cm.tolist(),
        "sample_count": len(test_texts),
    }


def knn_status() -> dict:
    """API health endpoint için KNN durumunu raporla."""
    return {
        "knn_trained": _knn_trained,
        "knn_categories": _knn_categories,
        "knn_category_count": len(_knn_categories),
    }
