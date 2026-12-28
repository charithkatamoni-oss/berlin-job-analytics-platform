"""English and German title rules and a controlled vocabulary of skills."""
import html
import re
import unicodedata

# Specific titles win over generic developer and IT phrases.
ROLE_RULES = [
    ("Data engineering", r"\b(?:data (?:engineer\w*|platform|infrastructure|architect\w*|warehouse|pipeline\w*)|analytics engineer\w*|etl|datenbank\w*|dateningenieur\w*|dba)\b"),
    ("Data science", r"\b(?:data scien\w*|datenwissenschaft\w*|applied scientist)\b"),
    ("Data analytics & BI", r"\b(?:data analy\w*|business intelligence|datenanaly\w*|bi (?:developer|analyst|engineer|entwickler)|power bi|product analyst|web analytics)\b"),
    ("AI & machine learning", r"\b(?:machine learning|deep learning|computer vision|nlp|mlops|ml engineer\w*|(?:ai|ki|llm) (?:engineer\w*|developer|research\w*|automation|platform|scientist))\b"),
    ("Cybersecurity", r"\b(?:cyber ?security|cybersicherheit\w*|it sicherheit\w*|(?:information|cloud|application|it|network) security|security (?:engineer\w*|analyst\w*|architect\w*)|soc analyst)\b"),
    ("Cloud & DevOps", r"\b(?:devops|devsecops|kubernetes|sre|site reliability|(?:platform|infrastructure) engineer\w*|cloud (?:engineer\w*|architect\w*|developer|operations|monitoring))\b"),
    ("Testing & QA", r"\b(?:quality assurance engineer|qa (?:engineer\w*|automation|tester)|softwaretest\w*|software test\w*|test automation|testautomatisierung|sdet)\b"),
    ("Full stack", r"\bfull ?stack\b"),
    ("Backend", r"\b(?:back ?end|server side|api developer)\b"),
    ("Frontend", r"\b(?:front ?end|webentwick\w*|web developer|react developer)\b"),
    ("Mobile", r"\b(?:ios|android|mobile) (?:engineer\w*|developer\w*|entwickler\w*)\b"),
    ("IT & systems", r"\b(?:it (?:support|operations|helpdesk|infrastructure|infrastruktur|administrator\w*|system\w*|service desk)|systemadministrator\w*|systems? admin\w*|network engineer\w*|fachinformatik\w*|informatik\w*)\b"),
    ("Software development", r"\b(?:software(?:entwick\w*|ingenieur\w*|architekt\w*)|software (?:engineer\w*|develop\w*|architect\w*|entwick\w*|programmer)|(?:java|python|javascript|php|net|embedded|sap|web) (?:developer|engineer\w*|entwickler\w*)|programmierer\w*|swe)\b"),
]
RULES = [(name, re.compile(p)) for name, p in ROLE_RULES]
AMBIGUOUS = re.compile(r"\b(?:it|ki|ai|ml|data|cloud|python|software|analytics|informatik|developer|entwickler\w*|qa|bi|llm|daten\w*|sicherheitstechnik|iot|artificial intelligence)\b")
NONTECH = re.compile(r"\b(?:recruit\w*|talent acquisition|account executive|sales|vertrieb\w*|marketing|business development|legal counsel|hr manager|personalreferent\w*)\b")
WORK = re.compile(r"\b(?:werkstud\w*|working students?|studentische\w* (?:hilfskraft|mitarbeit\w*)|student assistant|student worker|student trainee)\b")
INTERN = re.compile(r"\b(?:interns?|internships?|praktik(?:um|ant\w*|a))\b")
ENTRY = re.compile(r"\b(?:junior|jr|entry level|graduate\w*|new grad|trainee\w*|berufseinst\w*|berufsanfänger\w*)\b")

# A mention does not imply the skill is mandatory. Limit free-text matches
# to a named vocabulary for repeatable comparisons.
SKILL_ALIASES = {
    "postgresql": ["postgres"], "machine learning": ["ml", "machine-learning"],
    "aws": ["amazon web services"], "gcp": ["google cloud", "google cloud platform"],
    "azure": ["microsoft azure"], "node.js": ["nodejs"], "react": ["react.js", "reactjs"],
    "kubernetes": ["k8s"], "power bi": ["powerbi"], "ci/cd": ["ci-cd", "ci cd"],
    "scikit-learn": ["sklearn"], "spark": ["apache spark"], "kafka": ["apache kafka"],
    "airflow": ["apache airflow"], "llm": ["llms", "large language models"],
    "javascript": [], "typescript": [], "mysql": [], "sql": [], "nosql": [],
    "python": [], "java": [], "c++": [], "c#": [], ".net": [], "git": [], "github": [],
    "docker": [], "terraform": [], "linux": [], "fastapi": [], "django": [], "flask": [],
    "pandas": [], "numpy": [], "pytorch": [], "tensorflow": [], "dbt": [], "scala": [],
    "snowflake": [], "tableau": [], "excel": [], "figma": [], "rag": [], "nlp": [],
    "databricks": [], "bigquery": [], "redshift": [], "mongodb": [], "rust": [],
}
ALIASES = {a: name for name, aliases in SKILL_ALIASES.items() for a in [name, *aliases]}
MENTION = re.compile(r"(?<![\w+#])(?:" + "|".join(map(re.escape, sorted(ALIASES, key=len, reverse=True))) + r")(?![\w+#])")

def classify(title):
    key = re.sub(r"[^\w]+|_", " ", title.lower()).strip()
    match = next((name for name, pattern in RULES if pattern.search(key)), None)
    if match and not NONTECH.search(key):
        scope, family = "candidate", match
    elif match or AMBIGUOUS.search(key):
        scope, family = "review", "Needs review"
    else:
        scope, family = "outside", "Other"
    return scope, family, bool(WORK.search(key)), bool(INTERN.search(key)), bool(ENTRY.search(key))


def extract_skills(title, description):
    text = re.sub("<[^>]+>", " ", html.unescape(description))
    normal = " ".join(unicodedata.normalize("NFKC", text).replace(chr(0), " ").split())
    return {ALIASES[hit.group()] for field in (title, normal)
            for hit in MENTION.finditer(field.lower())}
