# SponsorScope

Entry-level jobs and internships in the United States, checked against government visa records, for international students.

- **Jobs:** filter by state, role, job type, visa record and universities.
- **Companies:** see how many visa workers a company hired, what they do, what they earn and what its job posts said.
- **States:** compare open jobs, visa applications and first-job pay on a map.
- **My list:** save jobs and track applications. The list stays in the browser.

## Main finding

A large visa employer can still say no. Of 48 companies that hired 25 or more new visa workers in about three years and gave a clear answer in an entry-level post, 27 said "no sponsorship" at least once. The notes on job posts cover March 2025 to December 2026. They are written by volunteers, and most posts have none, so the result describes these 48 companies only.

## Data

| Data | Source | Size |
| --- | --- | --- |
| Visa applications decided October 2024 to December 2025 | US Department of Labor, through [Pranav Ongole's copy](https://github.com/pranavongole/Project-00) (CC BY 4.0) | 609,947 applications |
| New H-1B workers approved October 2023 to June 2026 | USCIS H-1B Employer Data Hub, through [this copy](https://github.com/jbimard/jbimard.github.io) | 338,867 approvals |
| Open jobs | Simplify [new grad](https://github.com/SimplifyJobs/New-Grad-Positions) and [internship](https://github.com/SimplifyJobs/Summer2027-Internships) lists | updated four times a day |
| What job posts say about visas | [vanshb03/New-Grad-2027](https://github.com/vanshb03/New-Grad-2027) | 429 posts with a note |

## Pipeline

1. `build_records.py` uses SQL (DuckDB) to count each visa application once and summarize it by employer, field, state and pay.
2. `fetch_jobs.py` downloads the job lists and stops if a list is incomplete.
3. `company_names.py` matches everyday names to legal names. Rippling, for example, files as "People Center, Inc."
4. `build_site.py` joins jobs, companies and visa records into the files the website loads.

GitHub Actions runs steps 2 to 4 and the tests, then publishes the website. Step 1 runs only when new visa records come out.

## Limits

- Past sponsorship does not mean a new job will be sponsored.
- Some company names are matched wrongly or not at all. Each company page lists the legal names it counted.
- Pay comes from visa applications, not from job posts.

## Run it locally

```bash
python pipeline/fetch_jobs.py
python pipeline/build_site.py
python -m unittest discover pipeline
python -m http.server -d site
```
