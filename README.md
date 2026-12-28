# Berlin Tech Pulse

[**Open the live dashboard**](https://berlin-tech-pulse.onrender.com/)

**Which Berlin tech postings mention Python, and what else do those employers ask for?** Explore a dated sample, open the listings behind each chart and compare the results with your own skills.

[**Download the interactive preview (ZIP)**](https://github.com/charithkatamoni-oss/berlin-job-analytics-platform/raw/refs/heads/berlin-tech-pulse/docs/Berlin-Tech-Pulse.zip)  ·  [**72-second walkthrough (MP4)**](https://github.com/charithkatamoni-oss/berlin-job-analytics-platform/raw/refs/heads/berlin-tech-pulse/docs/walkthrough.mp4)  ·  [Run with Docker](#run-with-docker)

Unzip the preview and open **Berlin-Tech-Pulse.html** in a desktop browser. It includes the data, charts, filters and 3D skyline. Use the hosted dashboard or Docker to see the separate live feed.

![Berlin Tech Pulse dashboard showing 45 postings, 31 employers, 8 remote jobs, 1 working-student posting, 1 internship and 2 entry-level postings](docs/overview.webp)

## Explore career tracks

Select **Working students**, **Internships** or **Entry-level jobs** to open the corresponding results. Each count is calculated from the selected snapshot. A title can qualify for more than one track.

## What the sample shows

On 27 December 2026, the pipeline filtered 3,555 source records to **45 distinct Berlin tech posting URLs from 31 employers**. Two postings had no recognised skill mentions. That changes how we read the Python count.

| Question | Answer |
| --- | ---: |
| How often does Python appear across all sampled postings? | 22 of 45 · 48.9% |
| How often does Python appear among postings with a recognised skill? | 22 of 43 · 51.2% |
| How many mention Python, AWS or SQL at least once? | 32 of 45 · 71.1% |

Select the **Python** bar and open the site reliability role at Nebius. Its listing also mentions Kubernetes, machine learning and Terraform. Choose **Upload skills** to try [the one-column example](web/public/skills.csv). Matching requires one shared term. A mention can describe an optional skill.

The figures describe this sample. Job boards can list the same vacancy at multiple URLs, and multi-city listings can include Berlin. Availability changes over time. Employer search provides a fallback when a listing expires.

## How it works

```mermaid
flowchart LR
    A[Arbeitnow API] --> B[Python filters and skill extraction]
    B --> C[Snapshot JSON]
    C --> D[(DuckDB)]
    D --> E[FastAPI search]
    C --> F[Snapshot endpoint]
    B --> G[Live feed cache]
    G --> H[React dashboard]
    F --> H
    E --> I[API clients]
    H --> J[Three.js skyline]
    K[Skills CSV] -->|In browser| H
```

- **Data processing** uses English and German job-title rules, normalises skill aliases and deduplicates by posting URL. The snapshot omits full descriptions. [Review the classifier](api/rules.py).
- **Search** uses parameterised DuckDB queries. The dashboard filters a fetched snapshot in memory so chart selections update immediately.
- **Freshness** is explicit. Live jobs checks the first page of [Arbeitnow’s job board API](https://www.arbeitnow.com/blog/job-board-api) on demand, with a 30-minute cache. If a refresh fails, the last result is labelled or the API returns 503. The snapshot stays usable.
- **Privacy** keeps uploaded skills in the tab and bookmarks in browser storage. The dashboard requires no sign-in. WebGL is optional.

<details>
<summary>Dark mode and the interactive Berlin skyline</summary>

![Dark theme](docs/night.webp)

![Illustrative 3D skyline with camera controls](docs/skyline.webp)

</details>

## Run with Docker

```bash
git clone --branch berlin-tech-pulse --single-branch https://github.com/charithkatamoni-oss/berlin-job-analytics-platform.git berlin-tech-pulse
cd berlin-tech-pulse
docker build -t berlin-tech-pulse .
docker run --rm -p 127.0.0.1:8082:8080 berlin-tech-pulse
```

Open `http://127.0.0.1:8082` on the machine running Docker. The container uses one HTTP port for the API and frontend. It runs as a non-root user and checks `/api/health`. No keys or database setup are required.

| GET path | Response |
| --- | --- |
| `/api/health` | Readiness, snapshot date and count |
| `/api/snapshot` | Sample metadata and postings |
| `/api/jobs?skill=python&limit=5` | Filtered rows. Also supports `q` for title or employer and `remote=true` |
| `/api/live` | Recent Berlin tech postings, fetch time and stale flag |

## Develop and test

Use Python 3.12 and Node 22. From the repository root run

```bash
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
python -m unittest discover -s tests -v
(cd web && npm ci && npm run build)
python -m uvicorn api.main:app --host 127.0.0.1 --port 8082
```

The test suite covers URL validation, duplicate handling, query parameters, HTTP headers and feed outages. To regenerate the single-file preview after building, run `(cd web && node preview.mjs)` and then `(cd docs && python -m zipfile -c Berlin-Tech-Pulse.zip Berlin-Tech-Pulse.html)`. To rebuild the sample from saved responses, run `python -m api.data --folder /path/to/pages` with `page1.json` through `page20.json`. This replaces the snapshot, so update the example counts and preview if the inputs change.

Source data comes from [Arbeitnow](https://www.arbeitnow.com/). The skyline is decorative. The interactive scene uses Three.js, and the light and dark illustrations are AI-generated.
