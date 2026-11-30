# Internship openings list

Requested November 11, 2026: a searchable internship list Rahil can share with his club, then put on this website.

- `/tools/internships`: search by company or role, filter by field, term and location, sort by check date, deadline or company. Filters are kept in the address, so a filtered view can be shared as a link.
- `/internships`: short link (redirect in `vercel.json`).
- `/tools/internships/data.json`: the list itself.

The page is not linked from the site navigation and carries `noindex`, because it is meant to be shared directly with club members rather than found by search.

## What is published

Only public posting facts: company, role, location, term, field, listed deadline, listed pay, the employer posting link, whether it came from an employer job board or a public list, and the date it was last seen open. Only roles last seen open are included.

The original public list was generated from a private dashboard, excluding private email/referral links, eligibility judgments, resumes, notes, scores and application history. Updates now use only public employer ATS endpoints; no private files are read.

Refresh manually from this checkout:

```sh
python3 scripts/refresh-internships.py
```

The refresher checks Greenhouse, Ashby and Lever boards already represented in the list. A successful response refreshes matching postings and removes missing postings; newly listed internship/co-op titles are added. Passed explicit deadlines and explicitly ended seasonal terms are removed. Failed boards retain their previous listings and dates. Other providers retain their previous dates. It does not claim a complete census or verify eligibility. Fields are approximate; terms are extracted only when stated in titles for new records. Review `refresh.json` for per-board endpoints, outcomes and counts before committing `data.json`. No scheduled automation is installed.

The page calls records “listings”, shows original last-seen dates, and flags checks older than fourteen days. It does not imply all records were checked on the refresh date. Shared hash links reset omitted filters correctly.

Design owner: Proofline 1.0.0, matching the website `DESIGN.md`; the former QSL tool palette is retired. Scripts and styles are inline; licensed Archivo and IBM Plex Mono fonts are served locally. This revision requires exact desktop/phone behavior and layout checks; previous review receipts describe older bytes.

Checks and the exact-artifact review are recorded in `review.json`.
