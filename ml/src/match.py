import argparse
import json
from pathlib import Path

from .io_utils import load_resumes_csv, results_to_dataframe
from .scoring import rank_resumes
from .skills import parse_required_skills
from .text_extract import extract_text


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Rank resumes for a job description.")
    parser.add_argument("--job", required=True, help="Path to job description TXT/DOCX/PDF file.")
    parser.add_argument("--resumes", required=True, help="CSV file with candidate_id,resume_text,category columns.")
    parser.add_argument("--method", choices=["tfidf", "sbert", "hybrid"], default="hybrid")
    parser.add_argument("--skills", default="", help="Optional comma-separated required skills.")
    parser.add_argument("--output", help="Optional output CSV path.")
    parser.add_argument("--metadata-output", help="Optional output JSON path for job context metadata.")
    return parser.parse_args()


def main() -> None:
    args = parse_args()
    job_text = extract_text(args.job)
    resumes = load_resumes_csv(args.resumes)
    results = rank_resumes(job_text, resumes, method=args.method, required_skills_text=args.skills)
    df = results_to_dataframe(results)

    if args.output:
        output_path = Path(args.output)
        df.to_csv(output_path, index=False)
        print(f"Saved results to {output_path}")
    else:
        print(df.to_string(index=False))

    if args.metadata_output:
        metadata = {
            "job_file": str(args.job),
            "method": args.method,
            "required_skills": sorted(parse_required_skills(args.skills)),
            "job_text": job_text,
            "resume_count": len(resumes),
        }
        Path(args.metadata_output).write_text(json.dumps(metadata, ensure_ascii=False, indent=2), encoding="utf-8")
        print(f"Saved metadata to {args.metadata_output}")


if __name__ == "__main__":
    main()
