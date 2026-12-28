"""Small public dataset and a short-lived source feed. Never persist full descriptions."""
from datetime import datetime, timezone
from .rules import classify, extract_skills
import json
from pathlib import Path
import re
import threading
import time
import httpx

ROOT = Path(__file__).resolve().parents[1]
SNAPSHOT = ROOT / "api/berlin.json"
BOARD = "https://www.arbeitnow.com/api/job-board-api"
LINK = re.compile(r'https://www\.arbeitnow\.com/jobs/companies/[\w-]+/[\w-]+/?', re.ASCII)

def normalise(row):
    if not isinstance(row, dict):
        return
    url = row.get("url")
    if not isinstance(url,str) or len(url)>1024 or not LINK.fullmatch(url):
        return
    def clean(key):
        raw = row.get(key)
        return ' '.join(raw.split())[:220] if isinstance(raw, str) else ''
    title, company, location = map(clean, ('title','company_name','location'))
    if not title or not company or not re.search(r'\bBerlin\b', location, re.I):
        return
    if re.search(r'\b(training environment|test company|demo company)\b', company,re.I):
        return
    scope, role, student, internship, entry = classify(title)
    if scope != 'candidate':
        return
    try:
        posted = datetime.fromtimestamp(int(row['created_at']),timezone.utc).date().isoformat()
    except (KeyError, ValueError, TypeError, OverflowError, OSError):
        return
    desc = row.get('description')
    skills = extract_skills(title, desc[:60000] if isinstance(desc,str) else '')
    return dict(title=title,company=company,location=location,url=url,date=posted,
                role=role,student=student,internship=internship,entry=entry,
                remote=row.get('remote') is True,skills=sorted(skills))

def prepare(records):
    unique = {item['url']: item for row in records if (item:=normalise(row))}
    return sorted(unique.values(), key=lambda item:item['date'], reverse=True)

def get_page(page):
    response = httpx.get(BOARD,params={'page':page},timeout=6.0,follow_redirects=False)
    response.raise_for_status()
    rows = response.json()['data']
    if not isinstance(rows,list):
        raise ValueError('Malformed response')
    return rows[:500]

_lock = threading.Lock()
_cache = None
_next = 0

def recent():
    global _cache, _next
    with _lock:
        if time.monotonic() >= _next:
            try:
                rows = get_page(1)
                _cache = {'items':prepare(rows),'at':datetime.now(timezone.utc).isoformat(),'stale':False}
                _next = time.monotonic()+1800
            except (ImportError,httpx.HTTPError,ValueError,TypeError,KeyError):
                if _cache:
                    _cache = {**_cache, 'stale':True}
                _next = time.monotonic()+90
        return _cache

if __name__ == '__main__':
    import argparse
    parser = argparse.ArgumentParser(description='Build a frozen set of Berlin tech listings')
    parser.add_argument('--folder',type=Path, help='Directory of downloaded page*.json responses')
    parser.add_argument('--pages',type=int,default=20,choices=range(1,21))
    args = parser.parse_args()
    rows = []
    for i in range(1,args.pages+1):
        if args.folder:
            page = json.loads((args.folder/f'page{i}.json').read_text())['data']
        else:
            page = get_page(i)
            time.sleep(2)
        if not page:
            break
        rows.extend(page)
    items = prepare(rows)
    if not items:
        raise SystemExit('No matches. Existing snapshot preserved.')
    doc = {'collected':datetime.now(timezone.utc).date().isoformat(),'input':len(rows),'items':items}
    tmp = SNAPSHOT.with_suffix('.tmp')
    tmp.write_text(json.dumps(doc,ensure_ascii=False,indent=2)+'\n')
    tmp.replace(SNAPSHOT)
    print(len(items), 'unique Berlin tech postings in',len(rows),'records')
