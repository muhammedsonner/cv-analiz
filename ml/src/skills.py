"""
NER tabanlı beceri çıkarımını mevcut regex yaklaşımına entegre et.
"""
from __future__ import annotations

import re
from dataclasses import dataclass
from typing import Iterable

from .config import TECH_SKILLS
from .preprocess import normalize_text


@dataclass(frozen=True)
class SkillMatch:
    job_skills: set[str]
    resume_skills: set[str]
    common_skills: set[str]
    score: float


def extract_skills(text: str, vocabulary: Iterable[str] = TECH_SKILLS) -> set[str]:
    """
    Metinden beceri çıkar.

    Önce spaCy NER (ner_skills modülü), sonra regex tabanlı tarama.
    spaCy yoksa sadece regex kullanılır.

    Ön hazırlık dokümanı §6.4: NER ile Yetenek Çıkarımı (özgün katkı).
    """
    try:
        from .ner_skills import extract_skills_ner
        return extract_skills_ner(text, vocabulary)
    except Exception:
        # Fallback: saf regex
        return _extract_skills_regex(text, vocabulary)


def _extract_skills_regex(text: str, vocabulary: Iterable[str] = TECH_SKILLS) -> set[str]:
    """Orijinal regex tabanlı beceri çıkarma (fallback)."""
    normalized = normalize_text(text).lower()
    found: set[str] = set()
    for skill in vocabulary:
        skill_lower = skill.lower()
        if skill_lower in normalized:
            pattern = r"(?<![a-z0-9])" + re.escape(skill_lower) + r"(?![a-z0-9])"
            if re.search(pattern, normalized):
                found.add(skill)
    return found


def parse_required_skills(skills_text: str) -> set[str]:
    parts = re.split(r"[,;\n]+", skills_text or "")
    return {part.strip().lower() for part in parts if part.strip()}


def build_dynamic_vocabulary(job_text: str, resume_texts: Iterable[str]) -> set[str]:
    vocabulary = set(TECH_SKILLS)
    vocabulary.update(_extract_candidate_phrases(job_text))
    # Önemli Optimizasyon: Bütün özgeçmişlerden kelime öbeği çıkarmıyoruz.
    # Çünkü iş ilanıyla eşleşecek her öbek zaten iş ilanında (job_text) geçmek zorundadır.
    # Özgeçmişlerdeki tüm gereksiz kelimeleri eklemek vocabulary'i 100.000 kelimeye çıkarıp sistemi yavaşlatıyor.
    return {item for item in vocabulary if len(item) > 1}


def _extract_candidate_phrases(text: str) -> set[str]:
    normalized = normalize_text(text).lower()
    phrase_pattern = r"\b[a-z][a-z0-9+#.]*(?:\s+[a-z][a-z0-9+#.]*){0,2}\b"
    phrases = set(re.findall(phrase_pattern, normalized))
    stop_phrases = {
        "and", "or", "the", "with", "for", "to", "in", "of",
        "a", "an", "is", "are", "will", "should", "candidate",
        "experience", "role",
    }
    phrases.difference_update(stop_phrases)
    return phrases


def calculate_skill_match(
    job_text: str,
    resume_text: str,
    vocabulary: Iterable[str] | None = None,
    required_skills: Iterable[str] | None = None,
) -> SkillMatch:
    skill_vocabulary = set(vocabulary or TECH_SKILLS)
    manual_required = {skill.strip().lower() for skill in (required_skills or set()) if skill.strip()}

    job_skills = manual_required or extract_skills(job_text, skill_vocabulary)

    # Sadece iş ilanındaki becerileri CV'de arıyoruz (Çünkü sadece kesişim lazım, bu da 100 kat hızlandırır)
    resume_skills = extract_skills(resume_text, job_skills)

    common = job_skills & resume_skills
    score = len(common) / len(job_skills) if job_skills else 0.0
    return SkillMatch(job_skills, resume_skills, common, score)
