"""Summarize government visa records by employer and by state.

raw/lca.parquet  Labor Condition Applications decided October 2024 to December 2025, US Department of Labor
raw/uscis.json   new H-1B workers approved per employer, fiscal years 2024 to 2026 (June), USCIS
"""

import gzip
import json
from pathlib import Path

import duckdb

ROOT = Path(__file__).resolve().parent.parent

FILINGS = """
CREATE TABLE filings AS
SELECT
    case_number,
    TRIM(employer_name) AS employer,
    worksite_state AS state,
    annual_wage_from AS pay,
    wage_level = 'Level I' AS entry_level,
    CAST(naics_code AS VARCHAR) LIKE '6113%' AS university,
    CASE
        WHEN REGEXP_MATCHES(LOWER(soc_title), 'data scien|business intelligence|statistic|operations research'
            '|database|data warehous|market research') THEN 'Data'
        WHEN soc_code LIKE '15-%' THEN 'Software'
        WHEN soc_code LIKE '17-%' THEN 'Engineering'
        WHEN soc_code LIKE '13-%' OR soc_title ILIKE '%financial%' THEN 'Business'
        ELSE 'Other'
    END AS field
FROM read_parquet('{path}')
"""

# One application can list several worksites, so it has several rows in the source file.
CASES = """
CREATE TABLE cases AS
SELECT
    case_number,
    ANY_VALUE(employer) AS employer,
    ANY_VALUE(field) AS field,
    MEDIAN(pay) AS pay,
    BOOL_OR(entry_level) AS entry_level,
    BOOL_OR(university) AS university
FROM filings
GROUP BY case_number
"""


def summarize_employers(db, approvals):
    employers = {}
    for name, applications, university in db.sql(
        "SELECT employer, COUNT(*), BOOL_OR(university) FROM cases GROUP BY employer"
    ).fetchall():
        employers[name] = {
            "applications": applications,
            "newWorkers": 0,
            "university": bool(university),
            "fields": {},
            "states": {},
        }
    for name, field, applications, pay in db.sql(
        "SELECT employer, field, COUNT(*), MEDIAN(pay) FROM cases GROUP BY employer, field"
    ).fetchall():
        employers[name]["fields"][field] = [applications, round(pay)]
    for name, state, applications in db.sql(
        "SELECT employer, state, COUNT(DISTINCT case_number) FROM filings "
        "WHERE state IS NOT NULL GROUP BY employer, state"
    ).fetchall():
        employers[name]["states"][state] = applications
    for name, *workers_by_year in approvals:
        employer = employers.setdefault(
            name.strip(), {"applications": 0, "newWorkers": 0, "university": False, "fields": {}, "states": {}}
        )
        employer["newWorkers"] += sum(workers_by_year)
    return employers


def summarize_states(db):
    states = {
        state: {"applications": applications, "entryPay": {}}
        for state, applications in db.sql(
            "SELECT state, COUNT(DISTINCT case_number) FROM filings WHERE state IS NOT NULL GROUP BY state"
        ).fetchall()
    }
    for state, field, applications, pay in db.sql(
        "SELECT state, field, COUNT(DISTINCT case_number), MEDIAN(pay) FROM filings "
        "WHERE state IS NOT NULL AND entry_level GROUP BY state, field"
    ).fetchall():
        if applications >= 10:
            states[state]["entryPay"][field] = round(pay)
    return states


def main():
    db = duckdb.connect()
    db.execute(FILINGS.format(path=ROOT / "raw" / "lca.parquet"))
    db.execute(CASES)
    applications, employer_names = db.sql("SELECT COUNT(*), COUNT(DISTINCT employer) FROM cases").fetchall()[0]
    approvals = json.loads((ROOT / "raw" / "uscis.json").read_text(encoding="utf-8"))["employers"]
    records = {
        "applications": applications,
        "employerNames": employer_names,
        "newWorkers": sum(sum(workers_by_year) for _, *workers_by_year in approvals),
        "employers": summarize_employers(db, approvals),
        "states": summarize_states(db),
    }
    text = json.dumps(records, separators=(",", ":"), ensure_ascii=False, sort_keys=True)
    (ROOT / "data" / "visa_records.json.gz").write_bytes(gzip.compress(text.encode(), mtime=0))
    print(f"{applications:,} applications from {employer_names:,} employer names")


if __name__ == "__main__":
    main()
