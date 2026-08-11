from pathlib import Path

import pandas as pd


def load_resumes_csv(path: str | Path) -> list[dict]:
    df = pd.read_csv(path)
    
    # Handle Resume.csv format
    if "ID" in df.columns and "Resume_str" in df.columns:
        df = df.rename(columns={"ID": "candidate_id", "Resume_str": "resume_text", "Category": "category"})
    
    # Handle resume_data_byai.csv format
    elif "career_objective" in df.columns and "skills" in df.columns:
        df["candidate_id"] = df.index
        # Combine some useful text fields
        text_cols = ["career_objective", "skills", "responsibilities", "job_position_name"]
        df["resume_text"] = df[[col for col in text_cols if col in df.columns]].fillna("").agg(" ".join, axis=1)
        if "job_position_name" in df.columns:
            df["category"] = df["job_position_name"]
        elif "﻿job_position_name" in df.columns: # sometimes has BOM
            df["category"] = df["﻿job_position_name"]
            
    required = {"candidate_id", "resume_text"}
    missing = required - set(df.columns)
    if missing:
        raise ValueError(f"Missing required columns: {', '.join(sorted(missing))}")
    if "category" not in df.columns:
        df["category"] = ""
    return df[["candidate_id", "resume_text", "category"]].fillna("").to_dict("records")


def results_to_dataframe(results) -> pd.DataFrame:
    return pd.DataFrame([result.__dict__ for result in results])
