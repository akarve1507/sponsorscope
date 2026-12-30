"""Join open jobs with visa records and write the data files the website loads."""

import gzip
import hashlib
import json
import re
from collections import Counter, defaultdict
from pathlib import Path

from company_names import LEGAL_NAMES, CompanyMatcher
from places import STATES, full_name, state_of

ROOT = Path(__file__).resolve().parent.parent
SAME_COMPANY = json.loads((ROOT / "data" / "same_company.json").read_text(encoding="utf-8"))

FREQUENT_SPONSOR = 25
EXTRA_EMPLOYERS = 3000
SECONDS_PER_DAY = 86400
ROLES = {
    "AI/ML/Data": "Data",
    "Data Science, AI & Machine Learning": "Data",
    "Software": "Software",
    "Software Engineering": "Software",
    "Hardware": "Hardware",
    "Product": "Product",
    "Product Management": "Product",
    "Quant": "Finance",
}
ANSWERS = {
    "Offers Sponsorship": "yes",
    "Does Not Offer Sponsorship": "no",
    "U.S. Citizenship is Required": "citizensOnly",
}
CITIZENS_ONLY = re.compile(r"\b(u\.?s\.? citizen|citizenship required|clearance|ts/sci|secret)\b", re.I)
TRACKING = re.compile(r"[?&](utm_source|ref|gh_src)=[^&]*")
SHORT_WORDS = {
    "SAN", "NEW", "AIR", "THE", "AND", "OF", "FOR", "ONE", "SUN", "BAY", "OLD", "RED", "BIG", "ART", "CAR", "ICE",
    "OIL", "GAS", "KEY", "SEA", "SKY", "ALL", "LOS", "LAS", "DE", "AT", "IN", "ST", "JR",
}


def load_posts(filename):
    posts = json.loads((ROOT / "raw" / filename).read_text(encoding="utf-8"))
    return [post for post in posts if post.get("is_visible", True)]


def clean(text):
    return " ".join(re.sub("[🎓🛂🇺🇸]", "", text).split())


def company_name(text):
    name = clean(text)
    return SAME_COMPANY.get(name, name)


def readable_name(legal_name):
    """'SAN DIEGO STATE UNIVERSITY' becomes 'San Diego State University'."""
    name = re.split(r" D ?B ?A | D/B/A ", legal_name.upper())[-1].strip()
    name = re.sub(r",? (INC|LLC|LLP|CORP|CORPORATION|L\.?P|N\.?A)\.?$", "", name)
    words = [word.capitalize() if len(word) > 3 or word in SHORT_WORDS else word for word in name.split()]
    linking = {"Of", "And", "The", "For", "At", "In", "De"}
    words = [word.lower() if position and word in linking else word for position, word in enumerate(words)]
    return company_name(" ".join(words))


def combine(legal_names, employers):
    """Add up the records of every legal name that belongs to one company."""
    records = [employers[name] for name in legal_names]
    by_field = defaultdict(list)
    states = Counter()
    for record in records:
        states.update(record["states"])
        for field, (applications, pay) in record["fields"].items():
            by_field[field].append((applications, pay))
    fields = {}
    for field, parts in by_field.items():
        total = sum(applications for applications, _ in parts)
        fields[field] = [total, round(sum(applications * pay for applications, pay in parts) / total)]
    return {
        "newWorkers": sum(record["newWorkers"] for record in records),
        "applications": sum(record["applications"] for record in records),
        "university": any(record["university"] for record in records),
        "fields": fields,
        "states": states,
    }


def record_level(company):
    if company["newWorkers"] >= FREQUENT_SPONSOR:
        return "often"
    return "some" if company["newWorkers"] or company["applications"] else "none"


class Directory:
    """Every company on the website, with its visa records and what its job posts said."""

    def __init__(self, employers):
        self.employers = employers
        self.matcher = CompanyMatcher(employers)
        self.companies = {}

    def get(self, name):
        if name not in self.companies:
            self.add(name, self.matcher.find(name))
        return self.companies[name]

    def add(self, name, legal_names):
        if name in self.companies:
            legal_names = {*legal_names, *self.companies[name]["legalNames"]}
        company = combine(legal_names, self.employers)
        company["legalNames"] = sorted(legal_names, key=self.size, reverse=True)
        company["answers"] = self.companies.get(name, {}).get("answers", Counter())
        company["lastAnswer"] = self.companies.get(name, {}).get("lastAnswer", 0)
        self.companies[name] = company

    def size(self, legal_name):
        record = self.employers[legal_name]
        return record["newWorkers"] * 3 + record["applications"], legal_name

    def add_answers(self, posts):
        for post in posts:
            answer = ANSWERS.get(post.get("sponsorship"))
            if answer:
                company = self.get(company_name(post["company_name"]))
                company["answers"][answer] += 1
                company["lastAnswer"] = max(company["lastAnswer"], post["date_posted"])

    def add_largest_employers(self):
        for name, prefixes in LEGAL_NAMES.items():
            if prefixes:
                self.get(company_name(name))
        known = {name for company in self.companies.values() for name in company["legalNames"]}
        others = sorted((name for name in self.employers if name not in known), key=self.size, reverse=True)
        for legal_name in others[:EXTRA_EMPLOYERS]:
            self.add(readable_name(legal_name), {legal_name})


def build_jobs(posts, job_type, directory):
    jobs = {}
    for post in posts:
        us_places = [place for place in post["locations"] if state_of(place)]
        if not post["active"] or not us_places or not post["url"].startswith(("https://", "http://")):
            continue
        name = company_name(post["company_name"])
        directory.get(name)
        title = clean(post["title"])
        answer = ANSWERS.get(post.get("sponsorship"))
        if not answer and CITIZENS_ONLY.search(title):
            answer = "citizensOnly"
        terms = [term for term in post.get("terms", []) if term != "N/A"]
        jobs[name, title, tuple(sorted(us_places))] = {
            "id": hashlib.sha1(post["id"].encode()).hexdigest()[:10],
            "company": name,
            "title": title,
            "places": [full_name(place) for place in us_places],
            "states": sorted({state_of(place) for place in us_places}),
            "role": ROLES.get(post.get("category"), "Other"),
            "type": job_type,
            "terms": ", ".join(terms),
            "posted": post["date_posted"],
            "url": TRACKING.sub("", post["url"]),
            "answer": answer,
        }
    return list(jobs.values())


def describe_companies(directory, jobs):
    open_jobs = Counter(job["company"] for job in jobs)
    return {
        name: {
            "record": record_level(company),
            "newWorkers": company["newWorkers"],
            "applications": company["applications"],
            "university": company["university"],
            "fields": company["fields"],
            "states": dict(company["states"].most_common(5)),
            "answers": dict(company["answers"]),
            "lastAnswer": company["lastAnswer"],
            "legalNames": company["legalNames"][:6],
            "openJobs": open_jobs[name],
        }
        for name, company in directory.companies.items()
    }


def describe_states(records, directory, jobs):
    employers_by_state = defaultdict(Counter)
    for name, company in directory.companies.items():
        for state, applications in company["states"].items():
            employers_by_state[state][name] += applications
    open_jobs = Counter(state for job in jobs for state in job["states"])
    return {
        code: {
            "name": name,
            "applications": records["states"][code]["applications"],
            "entryPay": records["states"][code]["entryPay"],
            "openJobs": open_jobs[code],
            "topEmployers": employers_by_state[code].most_common(6),
        }
        for code, name in STATES.items()
        if code in records["states"]
    }


def summarize_answers(companies):
    """Of the frequent sponsors that gave a clear answer in a post, how many said no at least once?"""
    clear = [
        company["answers"]
        for company in companies.values()
        if company["record"] == "often" and ({"yes", "no"} & company["answers"].keys())
    ]
    return {"frequentSponsors": len(clear), "saidNo": sum("no" in answers for answers in clear)}


def build():
    records = json.loads(gzip.decompress((ROOT / "data" / "visa_records.json.gz").read_bytes()))
    full_time, internships = load_posts("full_time.json"), load_posts("internships.json")
    directory = Directory(records["employers"])
    directory.add_answers(load_posts("visa_notes.json") + full_time + internships)
    jobs = build_jobs(full_time, "Full-time", directory) + build_jobs(internships, "Internship", directory)
    jobs.sort(key=lambda job: job["posted"], reverse=True)
    directory.add_largest_employers()
    companies = describe_companies(directory, jobs)
    summary = {
        "updated": max(post["date_updated"] for post in full_time + internships),
        "applications": records["applications"],
        "employerNames": records["employerNames"],
        "newWorkers": records["newWorkers"],
        **summarize_answers(companies),
    }
    states = describe_states(records, directory, jobs)
    return {"jobs": jobs, "companies": companies, "states": states, "summary": summary}


def main():
    folder = ROOT / "site" / "data"
    folder.mkdir(exist_ok=True)
    site = build()
    for name, content in site.items():
        text = json.dumps(content, separators=(",", ":"), ensure_ascii=False)
        (folder / f"{name}.js").write_text(f"export default {text};\n", encoding="utf-8")
    print(f"{len(site['jobs']):,} jobs, {len(site['companies']):,} companies")


if __name__ == "__main__":
    main()
