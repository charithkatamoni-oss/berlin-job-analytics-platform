"""Public read-only FastAPI app. Browser preferences never leave the device."""
import json
from fastapi.middleware.gzip import GZipMiddleware
from typing import Annotated
import duckdb
from fastapi import FastAPI, HTTPException, Query
from fastapi.staticfiles import StaticFiles
from .data import ROOT, SNAPSHOT, recent

app = FastAPI(title="Berlin Tech Pulse", version="1.0", docs_url=None, redoc_url=None)
app.add_middleware(GZipMiddleware,minimum_size=2048)
data = json.loads(SNAPSHOT.read_text())
db = duckdb.connect(config={'threads':2,'memory_limit':'128MB'})
db.execute('CREATE TABLE jobs AS SELECT unnest(items,recursive:=true) FROM read_json_auto(?)',[str(SNAPSHOT)])
if db.execute("SELECT count(DISTINCT url) FROM jobs").fetchone()[0] != len(data["items"]):
    raise RuntimeError("Duplicate or missing URL in snapshot")

@app.middleware('http')
async def guard(request, call_next):
    response = await call_next(request)
    response.headers.update({
        "Content-Security-Policy":"default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; object-src 'none'; frame-ancestors 'none'; base-uri 'none'",
        "X-Content-Type-Options":"nosniff","Referrer-Policy":"no-referrer",
        "Permissions-Policy":"camera=(), microphone=(), geolocation=()"
    })
    return response

@app.get('/api/health')
def health():
    return {"ok": True, "sample": len(data["items"]), "collected": data["collected"]}


@app.get('/api/snapshot')
def snapshot():
    return data


@app.get('/api/jobs')
def search(q: Annotated[str, Query(max_length=100)] = '',
           skill: Annotated[str, Query(max_length=60)] = '',
           remote: bool = False, limit: Annotated[int, Query(ge=1, le=100)] = 50):
    with db.cursor() as cur:
        matches=cur.execute("""SELECT * FROM jobs
          WHERE contains(lower(title || ' ' || company),lower(?))
            AND (?='' OR list_contains(skills,lower(?)))
            AND (NOT ? OR remote)
          ORDER BY date DESC, url LIMIT ?""",[q,skill,skill,remote,limit])
        names=[field[0] for field in matches.description]
        return {'items':[dict(zip(names,row)) for row in matches.fetchall()]}

@app.get('/api/live')
def live():
    feed = recent()
    if feed is None:
        raise HTTPException(503,"The feed is temporarily unavailable.")
    return feed

if (ROOT/"build").exists():
    app.mount("/",StaticFiles(directory=ROOT/"build",html=True),name="web")
