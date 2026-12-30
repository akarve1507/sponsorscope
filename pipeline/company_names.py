"""Match a company's everyday name to the legal names it uses on government forms."""

import json
import re
from collections import defaultdict
from pathlib import Path

DATA = Path(__file__).resolve().parent.parent / "data"
LEGAL_NAMES = json.loads((DATA / "legal_names.json").read_text(encoding="utf-8"))

LEGAL_ENDINGS = {
    "INC", "LLC", "LLP", "CORP", "CORPORATION", "CO", "COMPANY", "LTD", "LIMITED", "LP", "PLC", "PC", "PLLC", "NA",
    "INCORPORATED", "THE",
}
GENERIC_WORDS = LEGAL_ENDINGS | {
    "COMPANIES", "USA", "US", "HOLDINGS", "HOLDING", "GROUP", "AND", "OF", "INTERNATIONAL", "GLOBAL", "AMERICA",
    "AMERICAS", "NORTH", "SERVICES", "TECHNOLOGIES", "TECHNOLOGY", "SOLUTIONS", "SYSTEMS", "LABS", "SA", "AG", "NV",
}
TRADING_AS = re.compile(r"\bD\s?/?\s?B\s?/?\s?A\b|\bDOING BUSINESS AS\b|\bF/K/A\b|\bFKA\b")
UNRELATED = re.compile(
    r"CREDIT UNION|APPLEBEE|APPLE (AMERICAN|SENTITY|TREE|A DAY)|BLOCK (CHAIN|HARBOR|INSTITUTE|SCIENTIFIC)"
    r"|TARGET (HEALTH|LABS|INTEGRATION|BUILDERS)|HP (INFO|ENG|HOOD)"
)


def normalize(name):
    name = re.sub(r"\(.*?\)", " ", name.upper())
    name = name.replace("&", " AND ").replace("'", "").replace("’", "")
    name = re.sub(r"\.COM\b", " COM", name)
    name = re.sub(r"\b([A-Z])\.(?=[A-Z]\b)", r"\1", name)
    name = name.replace(".", " " if ". " in name else "")
    name = re.sub(r"[^A-Z0-9 ]", " ", name)
    name = re.sub(r"\bU S A?\b", "US", name)
    return " ".join(name.split())


def key_words(name):
    """The words of a name without legal endings: 'Qualcomm Incorporated' gives ('QUALCOMM',)."""
    words = normalize(name).split()
    return tuple(word for word in words if word not in LEGAL_ENDINGS) or tuple(words)


def distinctive(words):
    return tuple(word for word in words if word not in GENERIC_WORDS)


class CompanyMatcher:
    def __init__(self, legal_names):
        self.by_first_word = defaultdict(list)
        for legal_name in legal_names:
            for part in TRADING_AS.split(legal_name.upper()):
                if part.strip():
                    words = key_words(part)
                    self.by_first_word[words[0]].append((words, legal_name))

    def find(self, company):
        if company in LEGAL_NAMES:
            prefixes = [key_words(prefix) for prefix in LEGAL_NAMES[company]]
            matches = {name for prefix in prefixes for name in self._starting_with(prefix)}
        else:
            matches = self._similar_to(key_words(company))
        return {name for name in matches if not UNRELATED.search(normalize(name))}

    def _starting_with(self, prefix):
        return {name for words, name in self.by_first_word[prefix[0]] if words[: len(prefix)] == prefix}

    def _similar_to(self, wanted):
        core = distinctive(wanted)
        matches = set()
        for words, name in self.by_first_word[wanted[0]]:
            starts_the_same = words[: len(wanted)] == wanted
            differs_only_in_generic_words = bool(core) and starts_the_same and distinctive(words) == core
            long_name_matches = len(core) >= 2 and (starts_the_same or distinctive(words) == core)
            if words == wanted or differs_only_in_generic_words or long_name_matches:
                matches.add(name)
        return matches
