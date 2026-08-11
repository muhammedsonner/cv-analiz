"""
Model değerlendirme metrikleri.

Ön hazırlık dokümanı §10.1 — Sıralama Metrikleri:
  - nDCG@10 (Normalized Discounted Cumulative Gain)
  - Precision@K

Ön hazırlık dokümanı §10.3 — Sistem Performans Metrikleri:
  - İşlem süresi
  - Bellek kullanımı
"""
from __future__ import annotations

import math
import time
import logging
from typing import Any

logger = logging.getLogger(__name__)


# ---------------------------------------------------------------------------
# nDCG@K
# ---------------------------------------------------------------------------

def dcg_at_k(relevances: list[float], k: int) -> float:
    """
    DCG@K hesapla.

    relevances: Her önerilen aday için alaka skoru (0=alakasız, 1=alakalı).
    k: Dikkate alınacak ilk K öneri sayısı.
    """
    total = 0.0
    for i, rel in enumerate(relevances[:k], start=1):
        total += rel / math.log2(i + 1)
    return total


def ndcg_at_k(relevances: list[float], k: int) -> float:
    """
    nDCG@K hesapla (ideal DCG ile normalize edilmiş).

    Ön hazırlık dokümanı §10.1: nDCG@10 birincil sıralama metriği.
    Erami et al. (2024): baseline Doc2Vec'e karşı %88.07 nDCG@10.

    Args:
        relevances: Sistemin sıraladığı adayların alaka skorları.
        k: Değerlendirme derinliği (genellikle 10).

    Returns:
        0.0 – 1.0 arasında nDCG skoru.
    """
    if not relevances:
        return 0.0

    actual_dcg = dcg_at_k(relevances, k)

    # İdeal sıralama: en yüksek alaka skorları başa
    ideal_sorted = sorted(relevances, reverse=True)
    ideal_dcg = dcg_at_k(ideal_sorted, k)

    if ideal_dcg == 0:
        return 0.0

    return actual_dcg / ideal_dcg


def precision_at_k(relevances: list[float], k: int, threshold: float = 0.5) -> float:
    """
    Precision@K hesapla.

    Ön hazırlık dokümanı §10.1: İlk K öneri içinde gerçekten uygun adayların oranı.

    Args:
        relevances: Her önerinin alaka skoru.
        k: Değerlendirme derinliği.
        threshold: Bu değerin üzerindeki skorlar "alakalı" sayılır.
    """
    if not relevances or k == 0:
        return 0.0
    top_k = relevances[:k]
    relevant_count = sum(1 for r in top_k if r >= threshold)
    return relevant_count / k


# ---------------------------------------------------------------------------
# Kategori tabanlı alaka skoru hesabı
# ---------------------------------------------------------------------------

def compute_relevances_by_category(
    results: list[dict[str, Any]],
    target_category: str,
) -> list[float]:
    """
    Sıralı sonuçların kategori etiketlerine göre alaka skorunu hesapla.

    Kullanılan yaklaşım: Aday kategorisi iş ilanı kategorisiyle eşleşiyorsa 1.0,
    kısmen eşleşiyorsa 0.5, değilse 0.0.

    Bu yaklaşım Kaggle Resume Dataset'teki 24 kategorik etiket kullanılarak
    ground truth olarak kabul edilmektedir.
    """
    target_lower = target_category.lower().strip()
    relevances = []

    for row in results:
        candidate_category = str(row.get("category", "")).lower().strip()

        if candidate_category == target_lower:
            relevances.append(1.0)
        elif any(word in candidate_category for word in target_lower.split()):
            # Kısmi eşleşme (örn. "Data Scientist" vs "Senior Data Scientist")
            relevances.append(0.5)
        else:
            relevances.append(0.0)

    return relevances


def evaluate_ranking(
    results: list[dict[str, Any]],
    target_category: str,
    k: int = 10,
) -> dict[str, Any]:
    """
    Sıralama sonuçlarını nDCG@K ve Precision@K ile değerlendir.

    Ön hazırlık dokümanı §10 — Beklenen değerler:
      - TF-IDF baseline: ~%60-65 nDCG@10
      - SBERT: ~%80+ nDCG@10
      - Hibrit: SBERT'ten en az %3-5 puan fazla

    Args:
        results: Sıralı aday listesi (rank endpoint çıktısı).
        target_category: Değerlendirme için hedef kategori etiketi.
        k: nDCG ve Precision değerlendirme derinliği.

    Returns:
        {ndcg_at_k, precision_at_k, k, total_results, target_category, relevances}
    """
    if not results:
        return {
            "error": "Sonuç listesi boş",
            "ndcg_at_k": None,
            "precision_at_k": None,
        }

    relevances = compute_relevances_by_category(results, target_category)
    actual_k = min(k, len(results))

    ndcg = ndcg_at_k(relevances, actual_k)
    prec = precision_at_k(relevances, actual_k)

    # Kategorik dağılım özeti
    relevant_total = sum(1 for r in relevances if r >= 0.5)

    return {
        "ndcg_at_k": round(ndcg * 100, 2),    # Yüzde olarak
        "precision_at_k": round(prec * 100, 2),  # Yüzde olarak
        "k": actual_k,
        "total_results": len(results),
        "target_category": target_category,
        "relevant_in_dataset": relevant_total,
        "relevances_preview": relevances[:actual_k],  # İlk K'nın alaka skorları
    }


# ---------------------------------------------------------------------------
# Sistem performans metrikleri
# ---------------------------------------------------------------------------

class PerformanceTimer:
    """
    İşlem süresi ve bellek kullanımını ölçen yardımcı sınıf.

    Ön hazırlık dokümanı §10.3: Sistem Performans Metrikleri.
    """

    def __init__(self):
        self._start: float | None = None
        self._end: float | None = None

    def start(self) -> "PerformanceTimer":
        self._start = time.perf_counter()
        return self

    def stop(self) -> "PerformanceTimer":
        self._end = time.perf_counter()
        return self

    @property
    def elapsed_ms(self) -> float:
        if self._start is None:
            return 0.0
        end = self._end if self._end is not None else time.perf_counter()
        return (end - self._start) * 1000

    @property
    def elapsed_s(self) -> float:
        return self.elapsed_ms / 1000

    def get_memory_mb(self) -> float | None:
        """
        Mevcut sürecin bellek kullanımını MB cinsinden döndür.
        psutil yoksa None döner.
        """
        try:
            import psutil
            import os
            process = psutil.Process(os.getpid())
            return round(process.memory_info().rss / 1024 / 1024, 1)
        except ImportError:
            return None

    def report(self, resume_count: int = 0) -> dict[str, Any]:
        """Performans raporu oluştur."""
        result: dict[str, Any] = {
            "processing_time_ms": round(self.elapsed_ms, 1),
            "processing_time_s": round(self.elapsed_s, 2),
        }

        if resume_count > 0:
            result["resumes_per_second"] = round(
                resume_count / self.elapsed_s if self.elapsed_s > 0 else 0, 1
            )
            # Dokümanda: 100 özgeçmiş 2-3 dakikada işlenmeli
            result["estimated_100_cv_minutes"] = round(
                (100 / resume_count) * self.elapsed_s / 60, 1
            ) if resume_count > 0 else None

        mem = self.get_memory_mb()
        if mem is not None:
            result["memory_usage_mb"] = mem

        return result
