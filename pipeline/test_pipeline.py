import re
import unittest

from build_site import FREQUENT_SPONSOR, build, readable_name
from company_names import CompanyMatcher, key_words
from places import full_name, state_of


class CompanyNameTests(unittest.TestCase):
    def setUp(self):
        self.matcher = CompanyMatcher(
            [
                "VISA U.S.A. INC.",
                "VISAM TECHNOLOGIES INC",
                "PEOPLE CENTER INC D B A RIPPLING",
                "BOEING EMPLOYEES CREDIT UNION",
                "THE BOEING COMPANY",
            ]
        )

    def test_legal_endings_are_ignored(self):
        self.assertEqual(key_words("Qualcomm"), key_words("QUALCOMM INCORPORATED"))

    def test_similar_names_stay_apart(self):
        self.assertEqual(self.matcher.find("Visa"), {"VISA U.S.A. INC."})
        self.assertEqual(self.matcher.find("Boeing"), {"THE BOEING COMPANY"})

    def test_trading_name_is_found(self):
        self.assertEqual(self.matcher.find("Rippling"), {"PEOPLE CENTER INC D B A RIPPLING"})

    def test_unknown_company_has_no_match(self):
        self.assertEqual(self.matcher.find("Zzyzx Labs"), set())

    def test_readable_name(self):
        self.assertEqual(readable_name("SAN DIEGO STATE UNIVERSITY"), "San Diego State University")


class PlaceTests(unittest.TestCase):
    def test_state_of(self):
        expected = {
            "San Jose, CA": "CA",
            "NYC": "NY",
            "LA": "CA",
            "Monroe, LA": "LA",
            "Texas": "TX",
            "Washington": "WA",
            "Washington, DC": "DC",
            "Remote in USA": "Remote",
            "United States": "US",
            "Toronto, ON, Canada": None,
            "Ontario, Canada": None,
            "London, UK": None,
            "Remote in Canada": None,
        }
        for place, state in expected.items():
            with self.subTest(place=place):
                self.assertEqual(state_of(place), state)

    def test_full_name(self):
        self.assertEqual(full_name("SF"), "San Francisco, CA")
        self.assertEqual(full_name("Clackamas County, OR"), "Clackamas County, OR")
        self.assertEqual(full_name("Arlington County, Arlington, VA"), "Arlington, VA")


class SiteTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.site = build()

    def test_jobs_are_complete(self):
        jobs = self.site["jobs"]
        self.assertGreater(len(jobs), 1000)
        self.assertEqual(len({job["id"] for job in jobs}), len(jobs))
        for job in jobs:
            self.assertIn(job["company"], self.site["companies"])
            self.assertTrue(re.match(r"https?://", job["url"]))
            self.assertTrue(job["title"] and job["places"] and job["states"])

    def test_record_labels(self):
        for name, company in self.site["companies"].items():
            with self.subTest(company=name):
                often = company["newWorkers"] >= FREQUENT_SPONSOR
                self.assertEqual(company["record"] == "often", often)
                self.assertEqual(company["record"] == "none", not company["newWorkers"] + company["applications"])

    def test_state_counts(self):
        for code, state in self.site["states"].items():
            self.assertEqual(state["openJobs"], sum(code in job["states"] for job in self.site["jobs"]))


if __name__ == "__main__":
    unittest.main()
