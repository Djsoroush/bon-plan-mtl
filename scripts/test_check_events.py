"""Tests for check_events.py: each test makes one mistake in a small, correct example.

    python3 scripts/test_check_events.py
"""
import copy
import datetime as dt
import unittest

from check_events import check

TODAY = dt.date(2027, 1, 10)


def both(en, fr=None):
    return {"en": en, "fr": fr or en}


GOOD = {
    "updated": "2027-01-10",
    "festivals": [{"id": "fest", "name": both("Fest"), "short": both("Fest"), "desc": both("Music"), "where": "TOHU", "start": "2027-02-01",
                   "end": "2027-02-03", "deals": [both("Early price")], "url": "https://example.com/fest", "added": "2027-01-02"}],
    "events": [
        {"id": "ballet", "category": "shows", "title": both("Ballet"), "desc": both("A ballet"), "where": "Place des Arts (big hall)",
         "start": "2027-03-09", "end": "2027-03-10", "recurring": None, "when": both("Tue–Wed, Mar 9–10 · 8 p.m.", "Mar. et mer., 9–10 mars · 20 h"),
         "price": both("$77–167", "77–167 $"), "min": 77, "tag": "popular", "lang": None, "url": "https://example.com/ballet",
         "added": "2027-01-05", "image": None, "times": ["20:00"]},
        {"id": "fest-show", "category": "free", "title": both("Show"), "desc": both("A show"), "where": "TOHU", "start": "2027-02-01",
         "end": "2027-02-01", "recurring": None, "when": both("Mon, Feb 1", "Lun. 1er févr."), "price": both("Free", "Gratuit"), "min": 0,
         "tag": "free", "lang": "fr", "url": "https://example.com/show", "added": "2027-01-05", "image": None, "festival": "fest"},
    ],
    "codes": [{"org": "Opera", "offer": both("$34"), "note": both("Ages 18–34"), "url": "https://example.com", "code": None, "ends": None}],
    "sales": [{"when": both("Late Sept"), "name": both("Harvest"), "note": both("Selected seats")}],
    "venues": {"Place des Arts": [45.5081, -73.5669], "TOHU": [45.5617, -73.6186]},
}


class CheckEvents(unittest.TestCase):
    def run_with(self, change, before=None):
        data = copy.deepcopy(GOOD)
        change(data)
        return check(data, TODAY, before)

    def stops(self, message, change, before=None):
        errors, _ = self.run_with(change, before)
        self.assertTrue(any(message in e for e in errors), f"{message!r} not in {errors}")

    def event(self, message, **fields):
        self.stops(message, lambda d: d["events"][0].update(fields))

    def test_correct_data_passes(self):
        self.assertEqual(check(GOOD, TODAY, GOOD), ([], []))

    def test_dates(self):
        self.event("start must be YYYY-MM-DD", start=None)
        self.event("end is before start", end="2027-01-01")
        self.event("is the year right?", start="2072-03-09", end="2072-03-10")
        self.event("outside start–end", dates=["2027-05-01"])
        self.event("use dates or closed", dates=["2027-03-09"], closed=["mon"])
        self.stops("updated is in the future", lambda d: d.update(updated="2027-06-01"))

    def test_times(self):
        self.event("real 24-hour times", times=["29:99"])
        self.event("real 24-hour times", times=["8 p.m."])

    def test_prices(self):
        self.event("min must be a number", min=-5)
        self.event("marked as free", min=0)
        self.event("marked as free", tag="free")

    def test_my_price(self):
        self.assertEqual(self.run_with(lambda d: d["events"][0].update(rates={"young": both("$34", "34 $")}))[0], [])
        self.event("rates may only have", rates={"senior": both("$20")})
        self.event("young needs non-empty", rates={"young": {"en": "$34"}})

    def test_sale_reminders(self):
        self.assertEqual(self.run_with(lambda d: d["sales"][0].update(id="harvest", remind="09-20"))[0], [])
        self.stops("remind must be MM-DD", lambda d: d["sales"][0].update(id="harvest", remind="late Sept"))
        self.stops("needs an id", lambda d: d["sales"][0].update(remind="09-20"))

    def test_text(self):
        self.event("title needs non-empty", title={"en": "Ballet"})
        self.event("HTML", title=both("<b>Ballet</b>"))
        self.event("email address", desc=both("Write to me@example.com"))
        self.event("unknown field 'prise'", prise=1)

    def test_ids_and_links(self):
        self.event("id may only have", id="a/b c")
        self.event("duplicate id", id="fest-show")
        self.event("url must start with https://", url="http://example.com")
        self.event("general listing page", url="https://example.com/programming/")
        self.stops("same title, place, date and time", lambda d: d["events"].append({**d["events"][0], "id": "copy"}))

    def test_festivals(self):
        self.event("is not in the 'festivals' list", festival="other")
        self.stops("has no shows yet", lambda d: d["events"].pop(1))

    def test_top_level(self):
        self.stops("missing top-level 'venues'", lambda d: d.pop("venues"))
        self.stops("must be a list", lambda d: d.update(events={}))
        self.stops("ends must be YYYY-MM-DD", lambda d: d["codes"][0].update(ends="soon"))

    def test_nothing_is_deleted(self):
        self.stops("1 events deleted: ballet", lambda d: d["events"].pop(0), GOOD)
        self.stops("1 festivals deleted: fest", lambda d: d.update(events=[], festivals=[]), GOOD)
        self.stops("promo code was deleted", lambda d: d["codes"].clear(), GOOD)

    def test_wrong_month_in_the_text_only_warns(self):
        errors, notes = self.run_with(lambda d: d["events"][0]["when"].update(en="Sun, May 9 · 8 p.m."))
        self.assertEqual(errors, [])
        self.assertEqual(len(notes), 2)


if __name__ == "__main__":
    unittest.main()
