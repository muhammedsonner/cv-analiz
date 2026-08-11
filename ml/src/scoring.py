from __future__ import annotations

from collections import Counter
from dataclasses import dataclass
import math
from typing import Literal

import numpy as np
from tqdm import tqdm

from .config import DEFAULT_SEMANTIC_WEIGHT, DEFAULT_SKILL_WEIGHT, MODEL_NAME
from .preprocess import clean_many
from .skills import build_dynamic_vocabulary, calculate_skill_match, parse_required_skills

Method = Literal["tfidf", "sbert", "hybrid"]


@dataclass
class MatchResult:
    candidate_id: str
    category: str
    tfidf_score: float
    sbert_score: float | None
    skill_score: float
    final_score: float
    common_skills: str

# COSINUS BENZERLİĞİ FONKSİYONU
def cosine_similarity_matrix(a: np.ndarray, b: np.ndarray) -> np.ndarray:
    a_norm = a / np.clip(np.linalg.norm(a, axis=1, keepdims=True), 1e-12, None)
    b_norm = b / np.clip(np.linalg.norm(b, axis=1, keepdims=True), 1e-12, None)
    return a_norm @ b_norm.T

# TF-IDF KULLANIMI
def tfidf_scores(job_text: str, resume_texts: list[str]) -> list[float]:
    try:
        from sklearn.feature_extraction.text import TfidfVectorizer
        from sklearn.metrics.pairwise import cosine_similarity
    except ImportError:
        return _simple_tfidf_scores(job_text, resume_texts)

    corpus = clean_many([job_text] + resume_texts)
    matrix = TfidfVectorizer(stop_words="english", ngram_range=(1, 2)).fit_transform(corpus)
    scores = cosine_similarity(matrix[0:1], matrix[1:]).flatten()
    return [float(score) for score in scores]


def _simple_tfidf_scores(job_text: str, resume_texts: list[str]) -> list[float]:
    corpus = clean_many([job_text] + resume_texts)
    tokenized = [text.split() for text in corpus]
    vocabulary = sorted({token for tokens in tokenized for token in tokens})
    doc_count = len(tokenized)
    document_frequency = {
        token: sum(1 for tokens in tokenized if token in set(tokens))
        for token in vocabulary
    }

    vectors = []
    for tokens in tokenized:
        counts = Counter(tokens)
        total = max(len(tokens), 1)
        vector = []
        for token in vocabulary:
            tf = counts[token] / total
            idf = math.log((1 + doc_count) / (1 + document_frequency[token])) + 1
            vector.append(tf * idf)
        vectors.append(vector)

    job_vector = np.array(vectors[0], dtype=float)
    resume_matrix = np.array(vectors[1:], dtype=float)
    scores = cosine_similarity_matrix(resume_matrix, job_vector.reshape(1, -1)).flatten()
    return [float(score) for score in scores]

# SBERT KULLANIMI
def sbert_scores(job_text: str, resume_texts: list[str], model_name: str = MODEL_NAME, progress_callback=None) -> list[float]:
    try:
        from sentence_transformers import SentenceTransformer
    except ImportError as exc:
        raise RuntimeError("sentence-transformers is required for SBERT scoring.") from exc

    try:
        model = SentenceTransformer(model_name, local_files_only=True)
    except Exception:
        model = SentenceTransformer(model_name)
        
    texts = [job_text] + resume_texts
    if progress_callback:
        batch_size = 64
        embeddings_list = []
        total = len(texts)
        for i in range(0, total, batch_size):
            batch = texts[i:i+batch_size]
            emb = model.encode(batch, normalize_embeddings=True, show_progress_bar=False)
            embeddings_list.append(emb)
            
            # SBERT işlemini progress bar'ın %0 ile %90'ı arasında göster
            progress = int((min(i + batch_size, total) / total) * 90)
            progress_callback(f"Metinler Anlamlandırılıyor (SBERT: {model_name})", progress)
        embeddings = np.vstack(embeddings_list)
    else:
        embeddings = model.encode(texts, normalize_embeddings=True, show_progress_bar=True)
        
    scores = np.asarray(embeddings[1:]) @ np.asarray(embeddings[0])
    return [float(score) for score in scores]


def rank_resumes(
    job_text: str,
    resumes: list[dict],
    method: Method = "hybrid",
    semantic_weight: float = DEFAULT_SEMANTIC_WEIGHT,
    skill_weight: float = DEFAULT_SKILL_WEIGHT,
    required_skills_text: str = "",
    progress_callback=None,
) -> list[MatchResult]:
    resume_texts = [str(item.get("resume_text", "")) for item in resumes]
    tfidf = tfidf_scores(job_text, resume_texts)
    vocabulary = build_dynamic_vocabulary(job_text, resume_texts)
    required_skills = parse_required_skills(required_skills_text)

    sbert: list[float | None]
    if method in {"sbert", "hybrid"}:
        try:
            sbert = sbert_scores(job_text, resume_texts, progress_callback=progress_callback)
        except RuntimeError:
            sbert = [None] * len(resume_texts)
    else:
        sbert = [None] * len(resume_texts)

    results: list[MatchResult] = []
    
    skill_matches = []
    total_resumes = len(resumes)
    for index in tqdm(range(total_resumes), desc="Calculating Skill Matches"):
        if progress_callback and index % max(1, total_resumes // 20) == 0:
            # Yetenek eşleşmesini progress bar'ın %90 ile %100'ü arasında göster
            p = 90 + int((index / total_resumes) * 10)
            progress_callback("Yetenekler Eşleştiriliyor ve Puanlanıyor...", p)
            
        sm = calculate_skill_match(
            job_text,
            resume_texts[index],
            vocabulary=vocabulary,
            required_skills=required_skills,
        )
        skill_matches.append(sm)

    if progress_callback:
        progress_callback("Tamamlandı!", 100)

    # Vectorized final score computation using numpy
    tfidf_arr = np.array(tfidf)
    skill_scores_arr = np.array([sm.score for sm in skill_matches])
    
    if method in {"sbert", "hybrid"} and sbert[0] is not None:
        semantic_scores_arr = np.array(sbert)
    else:
        semantic_scores_arr = tfidf_arr

    if method == "tfidf":
        final_scores_arr = tfidf_arr
    elif method == "sbert":
        final_scores_arr = semantic_scores_arr
    else:
        final_scores_arr = (semantic_weight * semantic_scores_arr) + (skill_weight * skill_scores_arr)

    for index, item in enumerate(resumes):
        results.append(
            MatchResult(
                candidate_id=str(item.get("candidate_id", f"candidate_{index + 1}")),
                category=str(item.get("category", "")),
                tfidf_score=float(tfidf_arr[index]),
                sbert_score=float(sbert[index]) if sbert[index] is not None else None,
                skill_score=float(skill_scores_arr[index]),
                final_score=float(final_scores_arr[index]),
                common_skills=", ".join(sorted(skill_matches[index].common_skills)),
            )
        )

    return sorted(results, key=lambda item: item.final_score, reverse=True)
