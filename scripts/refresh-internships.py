"""Refresh public ATS boards represented in the club list; never reads private exports.
Run manually: python3 scripts/refresh-internships.py. Failed boards retain original dates.
"""
import collections
import concurrent.futures
import datetime
import json
import re
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / 'public/tools/internships/data.json'
TODAY = datetime.date.today().isoformat()
INTERN = re.compile(r'\bintern(?:ship)?s?\b|\bco[ -]?op\b', re.I)
FIELDS = [('AI / ML', r'machine learning|artificial intelligence|\bai\b|\bml\b'),
          ('Hardware', r'hardware|electrical|mechanical'), ('Product', r'product manag'),
          ('Quant', r'quant|trading'), ('Data', r'data|analytics'),
          ('Software', r'software|developer|security|\bit\b'), ('Finance', r'finance|accounting|investment'),
          ('Design', r'design'), ('Marketing', r'marketing'), ('People / HR', r'human resources|recruit'),
          ('Operations', r'operations|supply chain'), ('Sales', r'sales'), ('Strategy', r'strategy')]


def board(url):
    u = urllib.parse.urlsplit(url)
    parts = u.path.strip('/').split('/')
    host = (u.hostname or '').lower()
    for domain, kind in [('greenhouse.io', 'greenhouse'), ('ashbyhq.com', 'ashby'), ('lever.co', 'lever')]:
        if host == domain or host.endswith('.' + domain):
            if parts[0] and parts[0] not in ('embed', 'jobs'):
                return kind, parts[0]
    return None


def identity(url):
    u = urllib.parse.urlsplit(url)
    return (u.path.rstrip('/').split('/')[-1] or '', dict(urllib.parse.parse_qsl(u.query)).get('gh_jid', ''))


def fetch(key):
    kind, slug = key
    endpoint = {'greenhouse': f'https://boards-api.greenhouse.io/v1/boards/{slug}/jobs',
                'ashby': f'https://api.ashbyhq.com/posting-api/job-board/{slug}',
                'lever': f'https://api.lever.co/v0/postings/{slug}?mode=json'}[kind]
    try:
        req = urllib.request.Request(endpoint, headers={'User-Agent': 'InternshipClubList/1.0 public-board-refresh'})
        with urllib.request.urlopen(req, timeout=20) as response:
            payload = json.load(response)
        jobs = payload if kind == 'lever' else payload['jobs']
        if not isinstance(jobs, list):
            raise ValueError('Expected job list')
        out = []
        for job in jobs:
            if kind == 'greenhouse':
                title, url, loc = job['title'], job['absolute_url'], job['location']['name']
            elif kind == 'ashby':
                if job.get('isListed') is False:
                    continue
                title, url, loc = job['title'], job['jobUrl'], job.get('location', '')
            else:
                title, url, loc = job['text'], job['hostedUrl'], job.get('categories', {}).get('location', '')
            if not isinstance(title, str) or not isinstance(loc, str) or not url.startswith('https://'):
                raise ValueError('Invalid public job fields')
            out.append((title, url, loc))
        return key, out, {'board': list(key), 'endpoint': endpoint, 'status': 'ok', 'jobs': len(jobs)}
    except Exception as error:
        return key, None, {'board': list(key), 'endpoint': endpoint, 'status': 'failed', 'error': str(error)[:180]}


def past_term(title, term):
    pairs = re.findall(r'(Winter|Spring|Summer|Fall)\s+(20\d\d)', term or title, re.I)
    ends = {'winter': '-03-20', 'spring': '-06-20', 'summer': '-09-22', 'fall': '-12-21'}
    return bool(pairs) and all(y + ends[season.lower()] < TODAY for season, y in pairs)


def main():
    data = json.loads(DATA.read_text())
    rows = [dict(zip(('company', 'role', 'location', 'term', 'field', 'deadline', 'pay', 'url', 'kind', 'seen'),
                     [data['companies'][r[0]], *r[1:8], data['kinds'][r[8]], r[9]])) for r in data['roles']]
    boards = collections.defaultdict(list)
    for row in rows:
        if key := board(row['url']):
            boards[key].append(row)
    results, logs = {}, []
    with concurrent.futures.ThreadPoolExecutor(max_workers=8) as pool:
        for key, jobs, log in pool.map(fetch, boards):
            logs.append(log)
            if jobs is not None:
                results[key] = jobs
    kept, removed, checked, added = [], 0, 0, 0
    for row in rows:
        jobs = results.get(board(row['url']))
        if jobs is not None:
            match = next((j for j in jobs if identity(j[1]) == identity(row['url'])), None)
            if match is None:
                removed += 1
                continue
            row.update(role=match[0], location=match[2], seen=TODAY)
            checked += 1
        # A passed application deadline is explicit evidence that a listing is obsolete.
        if row['deadline'] and row['deadline'] < TODAY:
            removed += 1
            continue
        kept.append(row)
    seen = {(r['company'].casefold(), r['role'].casefold(), r['location'].casefold()) for r in kept}
    urls = {r['url'] for r in kept}
    for key, jobs in results.items():
        company = collections.Counter(r['company'] for r in boards[key]).most_common(1)[0][0]
        for title, url, loc in jobs:
            unique = (company.casefold(), title.casefold(), loc.casefold())
            if not INTERN.search(title) or unique in seen or url in urls:
                continue
            terms = re.findall(r'(Winter|Spring|Summer|Fall)\s+(20\d\d)', title, re.I)
            term = ' / '.join(dict.fromkeys(s.title() + ' ' + y for s, y in terms))
            field = next((name for name, pattern in FIELDS if re.search(pattern, title, re.I)), 'Other')
            kept.append(dict(company=company, role=title, location=loc, term=term, field=field,
                             deadline='', pay='', url=url, kind='Employer job board', seen=TODAY))
            seen.add(unique)
            urls.add(url)
            added += 1
    outdated = sum(past_term(r['role'], r['term']) for r in kept)
    kept = [r for r in kept if not past_term(r['role'], r['term'])]
    companies = sorted({r['company'] for r in kept}, key=str.lower)
    kinds = sorted({r['kind'] for r in kept})
    cidx = {c: i for i, c in enumerate(companies)}
    order = ('role', 'location', 'term', 'field', 'deadline', 'pay', 'url')
    data.update(companies=companies, kinds=kinds,
                roles=[[cidx[r['company']], *(r[k] for k in order), kinds.index(r['kind']), r['seen']] for r in kept],
                fields=sorted({r['field'] for r in kept}),
                terms=sorted({t for r in kept for t in r['term'].split(' / ') if t and not past_term('', t)},
                             key=lambda t: (t[-4:], ['Winter', 'Spring', 'Summer', 'Fall'].index(t.split()[0]))),
                built=TODAY, newest=max(r['seen'] for r in kept if r['seen']))
    summary = dict(date=TODAY, boards_checked=len(results), boards_failed=len(boards)-len(results),
                   existing_rechecked=checked, added=added, removed=removed, past_terms_removed=outdated, total=len(kept), sources=logs)
    DATA.write_text(json.dumps(data, ensure_ascii=False, separators=(',', ':')) + '\n')
    (ROOT / 'docs/internships/refresh.json').write_text(json.dumps(summary, indent=2) + '\n')
    print(json.dumps({k: v for k, v in summary.items() if k != 'sources'}), flush=True)


if __name__ == '__main__':
    main()
