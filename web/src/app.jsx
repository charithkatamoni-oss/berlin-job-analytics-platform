import React, { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  Activity,
  LayoutDashboard,
  Radio,
  BriefcaseBusiness,
  Bookmark,
  Sun,
  Moon,
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  Search,
  Info,
  Box,
  Building2,
  Code2,
  Wifi,
  Upload,
  ChevronRight,
  ChevronLeft,
  X,
  RotateCcw,
  Play,
  Pause,
  ExternalLink,
  MapPin,
  SlidersHorizontal,
  GraduationCap,
  BookOpen,
  Sprout,
} from "lucide-react";
import "./theme.css";
const offline = typeof __OFFLINE__ !== "undefined" && __OFFLINE__;
const asset = (path) => (offline ? window.pulseAssets[path] : "/" + path);
const date = (s) =>
  !s
    ? "Date unavailable"
    : new Date(s + "T12:00:00").toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric",
      });
const read = (k, f) => {
  try {
    return JSON.parse(localStorage.getItem("pulse." + k)) ?? f;
  } catch {
    return f;
  }
};
const write = (k, x) => {
  try {
    localStorage.setItem("pulse." + k, JSON.stringify(x));
    return true;
  } catch {
    return false;
  }
};
const skill = (s) =>
  ({
    aws: "AWS",
    sql: "SQL",
    "ci/cd": "CI/CD",
    llm: "LLM",
    typescript: "TypeScript",
    javascript: "JavaScript",
    postgresql: "PostgreSQL",
    github: "GitHub",
    gcp: "GCP",
    "node.js": "Node.js",
    rag: "RAG",
    fastapi: "FastAPI",
    mysql: "MySQL",
  })[s] || s.charAt(0).toUpperCase() + s.slice(1);
const safe = (u) =>
  /^https:\/\/www\.arbeitnow\.com\/jobs\/companies\/[\w-]+\/[\w-]+\/?$/.test(u);
const total = (rows, key) => new Set(rows.map((x) => x[key])).size;
function groups(rows, key) {
  const counts = new Map();
  for (const j of rows)
    for (const k of [].concat(j[key])) counts.set(k, (counts.get(k) || 0) + 1);
  return [...counts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
}
function Spark({ numbers }) {
  if (!numbers.length) return null;
  const max = Math.max(1, ...numbers);
  const d = numbers.map((v, i) => [
    4 + (i * 102) / Math.max(1, numbers.length - 1),
    38 - (32 * v) / max,
  ]);
  return (
    <svg
      viewBox="0 0 110 44"
      className="spark"
      role="img"
      aria-label={"Daily counts " + numbers.join(", ")}
    >
      <path
        d={"M" + d.join(" L") + " V43H4Z"}
        fill="currentColor"
        opacity=".07"
      />
      <polyline
        points={d.join(" ")}
        stroke="currentColor"
        strokeWidth="2"
        fill="none"
        strokeLinejoin="round"
      />
      <circle cx={d.at(-1)[0]} cy={d.at(-1)[1]} r="3" fill="currentColor" />
    </svg>
  );
}
function Charts({ items, open }) {
  const [group, change] = useState("role");
  const series = groups(items, group).slice(0, 6),
    skills = groups(items, "skills").slice(0, 6),
    n = items.filter((j) => j.skills.length).length;
  const byDay = new Map();
  for (const j of items)
    if (j.date) {
      if (!byDay.has(j.date)) byDay.set(j.date, []);
      byDay.get(j.date).push(j);
    }
  const days = [...byDay.keys()].sort().slice(-14);
  const metrics = [
    ["Tech postings", BriefcaseBusiness, (a) => a.length, {}],
    [
      "Companies",
      Building2,
      (a) =>
        total(
          a.filter((j) => j.company !== "Unknown employer"),
          "company",
        ),
      { sort: "company" },
    ],
    [
      "Remote jobs",
      Wifi,
      (a) => a.filter((j) => j.remote).length,
      { type: "remote" },
    ],
    [
      "Working students",
      GraduationCap,
      (a) => a.filter((j) => j.student).length,
      { type: "student" },
    ],
    [
      "Internships",
      BookOpen,
      (a) => a.filter((j) => j.internship).length,
      { type: "internship" },
    ],
    [
      "Entry-level jobs",
      Sprout,
      (a) => a.filter((j) => j.entry).length,
      { type: "entry" },
    ],
  ];
  return (
    <>
      <div className="metrics">
        {metrics.map(([label, Icon, count, f]) => (
          <button className="tile" key={label} onClick={() => open(f)}>
            <span>
              <i>
                <Icon />
              </i>
              {label}
              <ArrowUpRight />
            </span>
            <strong>
              {count(items).toLocaleString("en-US")}
              <Spark numbers={days.map((d) => count(byDay.get(d)))} />
            </strong>
          </button>
        ))}
      </div>
      <div className="charts">
        <section>
          <div className="row">
            <h2>Market breakdown</h2>
            <div className="segment">
              {["role", "company"].map((k) => (
                <button
                  key={k}
                  aria-pressed={group === k}
                  onClick={() => change(k)}
                >
                  {k === "role" ? "Roles" : "Companies"}
                </button>
              ))}
            </div>
          </div>
          {series.map(([k, v]) => (
            <button
              className="bar"
              key={k}
              onClick={() => open({ [group]: k })}
            >
              <span title={k}>{k}</span>
              <b>
                <i style={{ width: (100 * v) / series[0][1] + "%" }} />
              </b>
              <strong>{v}</strong>
            </button>
          ))}
        </section>
        <section>
          <div className="row">
            <h2>Top skills</h2>
            <small>{n} posts with skill data</small>
          </div>
          {skills.map(([k, v]) => (
            <button
              key={k}
              className="bar skill"
              onClick={() => open({ skill: k })}
            >
              <span>{skill(k)}</span>
              <b>
                <i style={{ width: (100 * v) / n + "%" }} />
              </b>
              <strong>{v}</strong>
              <small>{((100 * v) / n).toFixed(1)}%</small>
            </button>
          ))}
        </section>
      </div>
    </>
  );
}
function Modal({ title, close, children, wide = false }) {
  const ref = useRef();
  useEffect(() => {
    const el = ref.current;
    el.showModal();
    return () => el.close();
  }, []);
  return (
    <dialog
      className={wide ? "wide" : ""}
      ref={ref}
      aria-label={title}
      onCancel={close}
      onClick={(e) => e.target === ref.current && close()}
    >
      <article>
        <div className="row">
          <h2>{title}</h2>
          <button className="icon" aria-label="Close" onClick={close}>
            <X />
          </button>
        </div>
        {children}
      </article>
    </dialog>
  );
}
function Berlin() {
  const canvas = useRef(),
    scene = useRef(),
    play = useRef(matchMedia("(prefers-reduced-motion: reduce)").matches);
  const [paused, set] = useState(play.current),
    [status, info] = useState("Loading 3D view…");
  useEffect(() => {
    let active = true;
    import("./berlin.js")
      .then(({ city }) => {
        if (active) {
          scene.current = city(canvas.current, play);
          info("");
        }
      })
      .catch(() =>
        info("3D is unavailable in this browser. The dashboard still works."),
      );
    return () => {
      active = false;
      scene.current?.destroy();
    };
  }, []);
  return (
    <>
      <div className="model">
        <canvas ref={canvas} aria-label="Stylised 3D model of Berlin" />
        {status && <p>{status}</p>}
      </div>
      {!status && (
        <div className="tools">
          Drag to rotate
          <button
            className="icon"
            aria-label="Rotate left"
            onClick={() => scene.current.view(-0.61)}
          >
            <ChevronLeft />
          </button>
          <button
            className="icon"
            aria-label="Reset camera"
            onClick={() => scene.current.reset()}
          >
            <RotateCcw />
          </button>
          <button
            className="icon"
            aria-label="Rotate right"
            onClick={() => scene.current.view(0.61)}
          >
            <ChevronRight />
          </button>
          <button
            className="icon"
            aria-label={paused ? "Play" : "Pause"}
            onClick={() => {
              play.current = !play.current;
              set(play.current);
              scene.current.wake();
            }}
          >
            {paused ? <Play /> : <Pause />}
          </button>
        </div>
      )}
    </>
  );
}
const types = {
  all: "All postings",
  student: "Working student",
  internship: "Internship",
  entry: "Entry-level",
  remote: "Remote jobs",
};
const brand = "Berlin Tech Pulse";
// Map common English and German job-track names to the same flags as the cards.
// Strip the track from mixed queries so "workstudent data" still searches for data.
const trackTerms = [
  ["student", /\b(?:(?:work(?:ing)?|werk)[\s-]*student(?:s|en|[:*]?in(?:nen)?)?|student assistants?)\b/gi],
  ["internship", /\b(?:intern(?:ship)?s?|praktikum|praktika|praktikant(?:en|[:*]?in(?:nen)?)?)\b/gi],
  ["entry", /\b(?:entry[\s-]*level|berufseinstieg)\b/gi],
];

function postingText(job) {
  return [job.title, job.company, job.role, ...job.skills].join(" ").toLowerCase();
}

// Optimal string alignment distance. An adjacent swap counts as one typo.
function typoDistance(a, b) {
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  let before;
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    for (let j = 1; j <= b.length; j++) {
      row[j] = Math.min(row[j - 1] + 1, prev[j] + 1,
        prev[j - 1] + Number(a[i - 1] !== b[j - 1]));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1])
        row[j] = Math.min(row[j], before[j - 2] + 1);
    }
    before = prev;
    prev = row;
  }
  return prev[b.length];
}

function searchPostings(source, input = "") {
  const direct = source.filter(postingSearch(input));
  if (direct.length || !source.length || input.trim().length < 4)
    return { results: direct };

  // Keep suggestions inside this view. Never broaden a filter or add fake jobs.
  const words = new Set([
    "working", "student", "students", "workstudent", "werkstudent", "workingstudent",
    "werkstudentin", "werkstudenten", "intern", "interns", "internship", "internships",
    "praktikum", "praktika", "praktikant", "praktikantin", "entry", "level", "entrylevel",
    "berufseinstieg",
  ]);
  for (const job of source) {
    for (const word of postingText(job).match(/[\p{L}\p{N}]+/gu) || [])
      if (word.length >= 4) words.add(word);
  }
  function nearest(term) {
    if (words.has(term) || term.length < 4 || term.length > 32) return term;
    const limit = term.length >= 8 ? 2 : 1;
    let best = Infinity, match = term;
    for (const word of words) {
      if (Math.abs(term.length - word.length) > limit) continue;
      const d = typoDistance(term, word);
      if (d > limit) continue;
      // Break ties by the fraction of characters that need editing.
      const cost = d + d / Math.max(term.length, word.length);
      if (cost < best) {
        best = cost;
        match = word;
      } else if (cost === best) {
        match = term; // Avoid guessing between equally close alternatives.
      }
    }
    return match;
  }
  const query = input.trim().toLowerCase();
  const corrected = query.replace(/[\p{L}\p{N}]+/gu, nearest);
  if (corrected === query) return { results: direct };
  const results = source.filter(postingSearch(corrected, true));
  return { results, suggestion: results.length ? corrected : undefined };
}

function postingSearch(input = "", allowSeparated = false) {
  const query = input.trim().toLowerCase().replace(/\s+/g, " ");
  const tracks = [];
  let rest = query;
  for (const [key, pattern] of trackTerms) {
    rest = rest.replace(pattern, () => {
      tracks.push(key);
      return " ";
    });
  }
  const terms = rest.split(/\s+/).filter(Boolean);
  return (job) => {
    const text = postingText(job);
    if (text.includes(query)) return true;
    return (tracks.length > 0 || allowSeparated) && tracks.every((key) => job[key]) &&
      terms.every((term) => text.includes(term));
  };
}

function App() {
  const [night, theme] = useState(read("night", false)),
    [doc, setDoc] = useState(null),
    [error, fail] = useState(false),
    [tab, setTab] = useState("Overview"),
    [feed, setFeed] = useState(null),
    [attempt, retry] = useState(0),
    [filter, F] = useState({}),
    [modal, show] = useState(null),
    [page, P] = useState(1),
    [saved, S] = useState(() =>
      read("bookmarks", []).filter((j) => safe(j.url)),
    ),
    [mine, M] = useState([]),
    [msg, note] = useState(""),
    [warn, W] = useState("");
  const home = tab === "Overview",
    live = tab === "Live jobs",
    book = tab === "Saved";
  useEffect(() => {
    document.documentElement.dataset.theme = night ? "night" : "day";
    write("night", night);
  }, [night]);
  useEffect(() => {
    let on = true;
    if (offline) {
      setDoc(window.pulseSnapshot);
      return;
    }
    fetch("/api/snapshot")
      .then((r) => {
        if (!r.ok) throw Error();
        return r.json();
      })
      .then((x) => on && setDoc(x))
      .catch(() => on && fail(true));
    return () => (on = false);
  }, []);
  useEffect(() => {
    if (!live) return;
    let on = true;
    setFeed(null);
    fetch("/api/live")
      .then((r) => {
        if (!r.ok) throw Error();
        return r.json();
      })
      .then((x) => on && setFeed(x))
      .catch(() => on && setFeed({ failed: true, items: [] }));
    return () => (on = false);
  }, [live, attempt]);
  function go(t, f = {}) {
    setTab(t);
    F(f);
    P(1);
    show(null);
    window.scrollTo(0, 0);
  }
  const open = (f) => go("Explore jobs", f),
    close = () => show(null);
  function has(j) {
    return saved.some((x) => x.url === j.url);
  }
  function toggle(j) {
    const next = has(j) ? saved.filter((x) => x.url !== j.url) : [j, ...saved];
    S(next);
    if (!write("bookmarks", next))
      W("Browser storage is unavailable. Changes last for this visit only.");
  }
  if (!doc || error)
    return (
      <main className="loading">
        {error ? (
          <button onClick={() => location.reload()}>Reload snapshot</button>
        ) : (
          "Loading Berlin Tech Pulse…"
        )}
      </main>
    );
  const items = doc.items,
    source = home
      ? items.slice(0, 5)
      : book
        ? saved
        : live
          ? feed?.items || []
          : items;
  const eligible = source.filter(
    (j) =>
      (!filter.type || filter.type === "all" || j[filter.type]) &&
      (!filter.role || j.role === filter.role) &&
      (!filter.company || filter.company === j.company) &&
      (!filter.skill || j.skills.includes(filter.skill)) &&
      (!filter.matched || mine.some((s) => j.skills.includes(s))),
  );
  const { results, suggestion } = searchPostings(eligible, filter.q);
  if (filter.sort === "company")
    results.sort((a, b) => a.company.localeCompare(b.company));
  const update = (k, v) => {
    F({ ...filter, [k]: v });
    P(1);
  };
  function select(key, label, values) {
    return (
      <select
        aria-label={label}
        value={filter[key] || ""}
        onChange={(e) => update(key, e.target.value)}
      >
        <option value="">{label}</option>
        {values.map(([k, v]) => (
          <option key={k} value={k}>
            {v}
          </option>
        ))}
      </select>
    );
  }
  function search(hero) {
    return (
      <form
        role="search"
        className="search"
        onSubmit={(e) => {
          e.preventDefault();
          if (hero) open({ q: e.currentTarget.elements.query.value.trim() });
          else document.getElementById("list").scrollIntoView();
        }}
      >
        <Search />
        <input
          name="query"
          maxLength="100"
          aria-label="Search postings"
          placeholder="Search role, company or skill"
          {...(hero
            ? {}
            : {
                value: filter.q || "",
                onChange: (e) => update("q", e.target.value),
              })}
        />
        <button className="solid" aria-label="Search">
          <ArrowRight />
        </button>
      </form>
    );
  }
  async function upload(file) {
    if (!file) return;
    try {
      if (file.size > 16384) throw Error();
      const lines = (await file.text())
        .trim()
        .split(/\r?\n/)
        .map((x) => x.trim().toLowerCase())
        .filter(Boolean);
      if (
        lines.shift() !== "skill" ||
        !lines.length ||
        lines.length > 100 ||
        lines.some((s) => !/^[a-z0-9.][a-z0-9. +#\/-]{0,48}$/.test(s))
      )
        throw Error();
      const list = [...new Set(lines)];
      M(list);
      note("");
      open({ matched: true });
    } catch {
      note(
        "Use a CSV up to 16 KB with a skill header and 1–100 skills, one per line.",
      );
    }
  }
  const menu = [
    ["Overview", LayoutDashboard],
    ...(offline ? [] : [["Live jobs", Radio]]),
    ["Explore jobs", BriefcaseBusiness],
    ["Saved", Bookmark],
  ];
  const built = date(doc.collected);
  return (
    <>
      <header>
        <nav className="wrap">
          <button className="brand" onClick={() => go("Overview")}>
            <Activity />
            Berlin Tech <span>Pulse</span>
          </button>
          <div className="tabs">
            {menu.map(([key, I]) => (
              <button
                key={key}
                aria-current={tab === key ? "page" : undefined}
                onClick={() => go(key)}
              >
                <I />
                {key}
                {key === "Saved" && saved.length > 0
                  ? " (" + saved.length + ")"
                  : ""}
              </button>
            ))}
          </div>
          <div className="right">
            <button
              className="icon"
              aria-label={night ? "Light mode" : "Dark mode"}
              title={night ? "Light mode" : "Dark mode"}
              onClick={() => theme(!night)}
            >
              {night ? <Sun /> : <Moon />}
            </button>
            <button
              className="outline"
              onClick={() => {
                note("");
                show("upload");
              }}
            >
              <Upload />
              Upload skills
            </button>
          </div>
        </nav>
      </header>
      <main className="wrap">
        <div className={home ? "hero" : "compact"}>
          {home && (
            <>
              <img
                className="sky"
                src={asset(night ? "night.webp" : "day.webp")}
                alt="Miniature Berlin skyline with the Brandenburg Gate, TV Tower and Berlin Cathedral"
              />
              <button className="view" onClick={() => show("city")}>
                <Box />
                View in 3D
              </button>
            </>
          )}
          <div className="copy">
            <div className="eyebrow">Berlin, Germany</div>
            <h1>
              {home ? (
                <>
                  Berlin’s tech
                  <br />
                  <span>job market</span>
                </>
              ) : (
                tab
              )}
            </h1>
            <div className="meta">
              <CalendarDays />
              {live
                ? "Arbeitnow feed"
                : book
                  ? "In this browser"
                  : "Snapshot · " + built}
              <b>/</b>
              <button onClick={() => show("notes")}>
                Data notes <Info />
              </button>
            </div>
            {home && search(true)}
          </div>
        </div>
        {home ? (
          <Charts items={items} open={open} />
        ) : (
          <section className="filters">
            <div className="filtersGrid">
              {search(false)}
              {select("type", "All tracks", Object.entries(types).slice(1))}
              {select(
                "role",
                "All roles",
                groups(source, "role").map(([k]) => [k, k]),
              )}
              {select(
                "skill",
                "All skills",
                groups(source, "skills").map(([k]) => [k, skill(k)]),
              )}
              {select(
                "company",
                "All companies",
                groups(source, "company").map(([k]) => [k, k]),
              )}
            </div>
            <div className="row filterEnd">
              <button
                onClick={() => {
                  F({});
                  P(1);
                }}
              >
                <RotateCcw />
                Reset filters
              </button>
              {!!mine.length && (
                <button
                  aria-pressed={!!filter.matched}
                  onClick={() => update("matched", !filter.matched)}
                >
                  My skills · {mine.length}
                </button>
              )}
              <button
                onClick={() => update("sort", filter.sort ? "" : "company")}
              >
                <SlidersHorizontal />
                {filter.sort
                  ? "Company A–Z"
                  : book
                    ? "Saved order"
                    : "Newest first"}
              </button>
            </div>
            {filter.matched && (
              <p>Matching any of your skills · {mine.map(skill).join(", ")}</p>
            )}
            {live && (
              <p>
                {!feed
                  ? "Requesting the latest feed…"
                  : feed.failed
                    ? "The feed is unavailable."
                    : (feed.stale ? "Last successful update" : "Fetched") +
                      " · " +
                      new Date(feed.at).toLocaleString("en-GB") +
                      " · Berlin tech roles on the latest feed page. Cached up to 30 minutes."}{" "}
                <button className="accent" onClick={() => retry(attempt + 1)}>
                  Refresh
                </button>
              </p>
            )}
          </section>
        )}
        <section id="list">
          <div className="row">
            <h2>
              {home
                ? "Recent postings"
                : results.length +
                  (results.length === 1 ? " posting" : " postings")}
            </h2>
            {home ? (
              <button className="accent" onClick={() => open({})}>
                Explore all <ArrowRight />
              </button>
            ) : (
              <a
                href="https://www.arbeitnow.com/"
                target="_blank"
                rel="noreferrer"
              >
                Arbeitnow <ExternalLink />
              </a>
            )}
          </div>
          {suggestion && (
            <p role="status" style={{ overflowWrap: "anywhere" }}>
              Showing results for <strong>“{suggestion}”</strong>.{" "}
              <button className="accent" onClick={() => update("q", suggestion)}>
                Use this spelling
              </button>
            </p>
          )}
          {warn && <p role="alert">{warn}</p>}
          {results.slice((page - 1) * 10, page * 10).map((j) => (
            <div key={j.url} className="job">
              <button onClick={() => show(j)} className="details">
                <i>{j.company.slice(0, 2).toUpperCase()}</i>
                <span>
                  <strong>{j.title}</strong>
                  <small>
                    {j.company} · {j.location}
                    {j.remote ? " · Remote flagged" : ""}
                  </small>
                </span>
                <em>{j.role}</em>
                <small>{date(j.date)}</small>
              </button>
              <button
                className="icon"
                aria-label={has(j) ? "Remove bookmark" : "Save job"}
                onClick={() => toggle(j)}
              >
                {<Bookmark fill={has(j) ? "currentColor" : "none"} />}
              </button>
            </div>
          ))}
          {!results.length && (!live || feed) && (
            <p>
              {book && !saved.length
                ? "Use the bookmark icon on a posting to save it here."
                : live && !source.length
                  ? "No matches in the latest feed."
                  : "No matches. Try a wider search."}{" "}
              <button className="accent" onClick={() => open({})}>
                Explore snapshot
              </button>
            </p>
          )}
          {results.length > 10 && (
            <div className="tools">
              <button
                disabled={page === 1}
                onClick={() => {
                  P(page - 1);
                  scrollTo(0, 0);
                }}
              >
                <ChevronLeft />
                Previous
              </button>
              {page} / {Math.ceil(results.length / 10)}
              <button
                disabled={page * 10 >= results.length}
                onClick={() => {
                  P(page + 1);
                  scrollTo(0, 0);
                }}
              >
                Next
                <ChevronRight />
              </button>
            </div>
          )}
        </section>
        <footer>
          <span>
            {book ? (
              "Saved in this browser"
            ) : (
              <>
                Jobs via{" "}
                <a
                  href="https://www.arbeitnow.com/"
                  target="_blank"
                  rel="noreferrer"
                >
                  Arbeitnow
                </a>
              </>
            )}{" "}
            · Availability can change
          </span>
          <button onClick={() => show("notes")}>Data notes</button>
          <a
            href="https://github.com/charithkatamoni-oss/berlin-job-analytics-platform/tree/berlin-tech-pulse"
            target="_blank"
            rel="noreferrer"
          >
            Source on GitHub <ExternalLink />
          </a>
        </footer>
      </main>
      {modal === "city" ? (
        <Modal title="Berlin in 3D" close={close} wide>
          <Berlin />
        </Modal>
      ) : modal === "notes" ? (
        <Modal title="About the data" close={close}>
          <h3>Snapshot · {built}</h3>
          <p>
            We filtered {doc.input.toLocaleString("en-US")} records from the{" "}
            <a
              href="https://www.arbeitnow.com/blog/job-board-api"
              target="_blank"
              rel="noreferrer"
            >
              Arbeitnow API
            </a>{" "}
            by location and technology job title. The result is {items.length}{" "}
            distinct posting URLs. Multi-city roles can include Berlin. A
            posting can expire or represent the same vacancy as another listing.
          </p>
          <h3>Reading the charts</h3>
          <p>
            Lines show daily counts for up to 14 recent dates with postings,
            each on its own scale. Company counts use distinct names. Working
            student, internship and entry-level flags are checked separately
            using the title. A posting can match more than one card. The remote
            flag comes from the source.
          </p>
          <p>
            Skill shares use postings with at least one recognised skill. A
            mention can be optional. Select a bar to see the underlying jobs.
          </p>
          <h3>{offline ? "Offline preview" : "Live jobs"}</h3>
          <p>
            {offline
              ? "Live jobs are available when you run the Docker app."
              : "The latest feed page is separate from the snapshot."}{" "}
            Check the listing before applying. Bookmarks stay in this browser
            and uploaded skills clear on reload.
          </p>
        </Modal>
      ) : modal === "upload" ? (
        <Modal title="Match your skills" close={close}>
          <p>
            Choose a one-column CSV with the header <strong>skill</strong> and
            one skill per row. Up to 100 skills or 16 KB. Your file stays in
            this tab.
          </p>
          <a download="my-skills.csv" href={asset("skills.csv")}>
            Download example CSV <ArrowUpRight />
          </a>
          <label className="drop">
            <Upload />
            Choose a CSV
            <input
              aria-label="Skills CSV"
              type="file"
              accept=".csv"
              onChange={(e) => upload(e.target.files[0])}
            />
          </label>
          {msg && <p role="alert">{msg}</p>}
          {!!mine.length && (
            <button
              onClick={() => {
                M([]);
                open({});
              }}
            >
              Clear my skills
            </button>
          )}
        </Modal>
      ) : (
        modal && (
          <Modal title="Posting details" close={close}>
            <h3 className="title">{modal.title}</h3>
            <p>
              Arbeitnow · {modal.company} · {date(modal.date)}
            </p>
            <p>
              <MapPin /> {modal.location} ·{" "}
              {modal.remote ? "Remote flagged" : "Remote not indicated"}
            </p>
            <p>
              {modal.role}
              {modal.student ? " · Working student" : ""}
              {modal.internship ? " · Internship" : ""}
              {modal.entry ? " · Entry-level" : ""}
            </p>
            <h3>Skills mentioned</h3>
            <div className="chips">
              {modal.skills.length
                ? modal.skills.map((k) => (
                    <button
                      key={k}
                      onClick={() => {
                        if (book || live) go(tab, { skill: k });
                        else open({ skill: k });
                      }}
                    >
                      {skill(k)}
                    </button>
                  ))
                : "No recognised skills"}
            </div>
            <p>
              Availability may have changed. Check the source before applying.
            </p>
            <div className="links">
              {safe(modal.url) && (
                <a
                  className="solid"
                  href={modal.url}
                  target="_blank"
                  rel="noreferrer"
                >
                  View on Arbeitnow <ExternalLink />
                </a>
              )}
              <button onClick={() => toggle(modal)}>
                <Bookmark />
                {has(modal) ? "Remove bookmark" : "Save job"}
              </button>
            </div>
            <a
              className="fallback"
              href={
                "https://www.google.com/search?q=" +
                encodeURIComponent(
                  modal.title + " " + modal.company + " Berlin careers",
                )
              }
              rel="noreferrer"
              target="_blank"
            >
              Search employer and role <ExternalLink />
            </a>
          </Modal>
        )
      )}
    </>
  );
}
createRoot(document.getElementById("root")).render(<App />);
