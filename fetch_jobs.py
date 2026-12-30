"""Download the latest public job lists."""

import json
import urllib.request
from pathlib import Path

RAW = Path(__file__).resolve().parent.parent / "raw"
URL = "https://raw.githubusercontent.com/{repo}/dev/.github/scripts/listings.json"
REQUIRED = {"company_name", "title", "url", "locations", "active"}
LISTS = [
    ("full_time.json", "SimplifyJobs/New-Grad-Positions", 5000),
    ("internships.json", "SimplifyJobs/Summer2027-Internships", 5000),
    ("visa_notes.json", "vanshb03/New-Grad-2027", 1000),
]


def download(repo, minimum):
    with urllib.request.urlopen(URL.format(repo=repo), timeout=120) as response:
        posts = json.load(response)
    if len(posts) < minimum or REQUIRED - posts[0].keys():
        raise ValueError(f"{repo} returned an incomplete list")
    return posts


def main():
    RAW.mkdir(exist_ok=True)
    for filename, repo, minimum in LISTS:
        posts = download(repo, minimum)
        (RAW / filename).write_text(json.dumps(posts), encoding="utf-8")
        print(f"{repo}: {len(posts):,} posts")


if __name__ == "__main__":
    main()
