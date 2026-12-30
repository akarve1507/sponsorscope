"""Turn the location written in a job post into a US state."""

import re

STATES = {
    "AL": "Alabama", "AK": "Alaska", "AZ": "Arizona", "AR": "Arkansas", "CA": "California", "CO": "Colorado",
    "CT": "Connecticut", "DE": "Delaware", "DC": "Washington, DC", "FL": "Florida", "GA": "Georgia", "HI": "Hawaii",
    "ID": "Idaho", "IL": "Illinois", "IN": "Indiana", "IA": "Iowa", "KS": "Kansas", "KY": "Kentucky",
    "LA": "Louisiana", "ME": "Maine", "MD": "Maryland", "MA": "Massachusetts", "MI": "Michigan", "MN": "Minnesota",
    "MS": "Mississippi", "MO": "Missouri", "MT": "Montana", "NE": "Nebraska", "NV": "Nevada", "NH": "New Hampshire",
    "NJ": "New Jersey", "NM": "New Mexico", "NY": "New York", "NC": "North Carolina", "ND": "North Dakota",
    "OH": "Ohio", "OK": "Oklahoma", "OR": "Oregon", "PA": "Pennsylvania", "RI": "Rhode Island",
    "SC": "South Carolina", "SD": "South Dakota", "TN": "Tennessee", "TX": "Texas", "UT": "Utah", "VT": "Vermont",
    "VA": "Virginia", "WA": "Washington", "WV": "West Virginia", "WI": "Wisconsin", "WY": "Wyoming",
}
CODES = {name.lower(): code for code, name in STATES.items()}
NICKNAMES = {
    "nyc": "New York, NY",
    "sf": "San Francisco, CA",
    "south sf": "South San Francisco, CA",
    "la": "Los Angeles, CA",
}
REMOTE = {"remote", "remote in usa", "remote in us"}
ANYWHERE_IN_US = {"united states", "usa", "us"}


def full_name(place):
    place = place.strip()
    return NICKNAMES.get(place.lower(), re.sub(r"^[^,]+ County, (?=[^,]+,)", "", place))


def state_of(place):
    """Return a state code, 'Remote', 'US' for a job anywhere in the country, or None outside the US."""
    place = full_name(place)
    if place.lower() in REMOTE:
        return "Remote"
    if place.lower() in ANYWHERE_IN_US:
        return "US"
    place = re.sub(r",\s*(USA|United States)$", "", place)
    last_part = place.split(",")[-1].strip()
    if "," in place and last_part in STATES:
        return last_part
    return CODES.get(place.lower()) or CODES.get(last_part.lower())
