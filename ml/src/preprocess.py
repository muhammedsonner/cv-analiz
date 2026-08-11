"""
Metin ön işleme yardımcıları.

Ön hazırlık dokümanı §8.1–§8.2:
  - Metin temizleme (satır sonu, boşluk, noktalama)
  - Küçük harfe dönüştürme
  - Stop words kaldırma (TF-IDF aşamasında sklearn üzerinden)
  - Lemmatization: working→work, experienced→experience (spaCy ile)
"""
from __future__ import annotations

import re
from typing import Iterable


def normalize_text(text: str) -> str:
    """Normalize whitespace and casing while keeping useful symbols for skills."""
    text = text or ""
    text = text.replace("\r", " ").replace("\n", " ")
    text = re.sub(r"\s+", " ", text)
    return text.strip()


def clean_for_tfidf(text: str, lemmatize: bool = True) -> str:
    """
    TF-IDF için metin temizle.

    Adımlar (Ön hazırlık §8.1–§8.2):
      1. Normalize_text (satır/boşluk temizleme)
      2. Küçük harfe dönüştürme
      3. Noktalama ve özel karakter kaldırma (+, #, ., - korunur — teknik terimler için)
      4. Lemmatization (spaCy mevcut ise)
      5. Çoklu boşlukları tekleştir

    Args:
        text: Ham metin
        lemmatize: True ise spaCy lemmatization uygulanır (spaCy yoksa atlanır)
    """
    text = normalize_text(text).lower()

    # Noktalama temizleme — teknik becerilerdeki +, #, ., - korunur
    text = re.sub(r"[^a-z0-9+#.\s-]", " ", text)
    text = re.sub(r"\s+", " ", text).strip()

    # Lemmatization (spaCy ile — ön hazırlık §8.2)
    if lemmatize:
        try:
            from .ner_skills import lemmatize_text
            text = lemmatize_text(text)
        except Exception:
            pass  # spaCy yoksa orijinal metni kullan

    return text.strip()


def clean_many(texts: Iterable[str], lemmatize: bool = False) -> list[str]:
    """
    Liste üzerinde clean_for_tfidf uygula.

    Not: Dataset sıralama için lemmatize=False (performans),
    tek CV analizi için lemmatize=True kullanılabilir.
    """
    return [clean_for_tfidf(text, lemmatize=lemmatize) for text in texts]
