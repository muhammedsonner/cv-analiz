"""
NER tabanlı beceri çıkarımı — spaCy ile.

spaCy kurulu ve modeli indirilmişse gerçek NER kullanılır.
Değilse regex tabanlı yaklaşıma (skills.py) fallback yapılır.

Ön hazırlık dokümanı §6.4: spaCy NER ile teknik beceri çıkarımı (özgün katkı).
"""
from __future__ import annotations

import re
from typing import Iterable

from .config import TECH_SKILLS
from .preprocess import normalize_text

# spaCy isteğe bağlı — yoksa regex fallback kullanılır
_nlp = None
_spacy_available = False


def _load_spacy() -> bool:
    """spaCy modelini bir kez yükle, başarı durumunu döndür."""
    global _nlp, _spacy_available
    if _spacy_available:
        return True
    try:
        import spacy  # noqa: F401
        # Küçük İngilizce model tercih edilir; yoksa blank oluştur
        try:
            import spacy
            _nlp = spacy.load("en_core_web_sm") #spaCy'nin hafif ingilizce dil modeli burda entegre ediyoruz
            _spacy_available = True
        except OSError:
            # Model indirilmemiş; blank model ile lemmatization yapabiliriz
            import spacy
            _nlp = spacy.blank("en")
            _spacy_available = True
    except ImportError:
        _spacy_available = False
    return _spacy_available


def spacy_available() -> bool:
    """Dışarıya spaCy durumunu raporla."""
    _load_spacy()
    return _spacy_available


def lemmatize_text(text: str) -> str:
    """
    Metni lemmatize et (working→work, experienced→experience).
    spaCy yoksa metni olduğu gibi döndür.

    Ön hazırlık dokümanı §8.2: Lemmatization.
    """
    if not _load_spacy() or _nlp is None:
        return text

    try:
        doc = _nlp(text[:50_000])  # Çok uzun metinleri kırp
        lemmas = []
        for token in doc:
            if not token.is_space:
                lemmas.append(token.lemma_.lower() if token.lemma_ != "-PRON-" else token.lower_)
        return " ".join(lemmas)
    except Exception:
        return text


def extract_skills_ner(text: str, vocabulary: Iterable[str] = TECH_SKILLS) -> set[str]:
    """
    spaCy NER + regex hibrit ile beceri çıkar.

    1. spaCy'nin ORG/PRODUCT entity'lerini kontrol et (Python, AWS gibi teknoloji isimleri)
    2. Vocabulary listesini regex ile de tara (mevcut yaklaşım)
    3. İkisinin birleşimini döndür

    Ön hazırlık dokümanı §6.4: NER ile Yetenek Çıkarımı.
    """
    normalized = normalize_text(text).lower()
    found: set[str] = set()

    # --- Aşama 1: spaCy NER (varsa) ---
    if _load_spacy() and _nlp is not None:
        try:
            doc = _nlp(text[:50_000])
            # ORG, PRODUCT, GPE entity'leri teknik araç/platform olabilir
            ner_entities = {
                ent.text.lower().strip()
                for ent in doc.ents
                if ent.label_ in {"ORG", "PRODUCT", "GPE", "WORK_OF_ART"}
            }
            # Vocabulary ile kesişimi al
            vocab_lower = {v.lower() for v in vocabulary}
            for entity in ner_entities:
                if entity in vocab_lower:
                    found.add(entity)
        except Exception:
            pass  # NER başarısız olursa regex'e devret

    # --- Aşama 2: Regex tabanlı (mevcut sistem) ---
    for skill in vocabulary:
        skill_lower = skill.lower()
        if skill_lower in normalized:
            pattern = r"(?<![a-z0-9])" + re.escape(skill_lower) + r"(?![a-z0-9])"
            if re.search(pattern, normalized):
                found.add(skill_lower)

    return found


def get_ner_status() -> dict:
    """API health endpoint için NER durumunu döndür."""
    available = _load_spacy()
    has_model = False
    model_name = None

    if available and _nlp is not None:
        try:
            meta = _nlp.meta
            model_name = meta.get("name", "blank")
            has_model = model_name != "blank" and "_" in model_name
        except Exception:
            pass

    return {
        "spacy_available": available,
        "ner_model_loaded": has_model,
        "model_name": model_name,
    }
