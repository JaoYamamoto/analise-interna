"""
data_loader.py  —  Lê CSVs locais em backend/data/.

CSVs esperados:
  articles_data.csv, authors_data.csv, authorships.csv,
  institutions_data.csv, source_data.csv
"""

import csv
import json
import os
import threading
from collections import Counter
from functools import lru_cache
from typing import Optional

DATA_DIR = os.path.join(os.path.dirname(__file__), "data")


# ── Auxiliares de tipo ────────────────────────────────────────────────────────

def _safe_float(value) -> Optional[float]:
    try:
        v = float(value)
        return v if v == v else None
    except (ValueError, TypeError):
        return None


def _safe_int(value) -> Optional[int]:
    try:
        return int(value)
    except (ValueError, TypeError):
        return None


def _safe_bool(value) -> bool:
    if isinstance(value, bool):
        return value
    if isinstance(value, int):
        return value == 1
    if isinstance(value, str):
        return value.strip() in ("1", "true", "True", "TRUE")
    return False


def _safe_json(value) -> Optional[dict]:
    if value is None:
        return None
    if isinstance(value, dict):
        return value
    if not isinstance(value, str) or not value.strip():
        return None
    try:
        return json.loads(value)
    except (json.JSONDecodeError, TypeError):
        return None


# ── Leitura de CSV ────────────────────────────────────────────────────────────

def _read_csv(filename: str) -> list[dict]:
    path = os.path.join(DATA_DIR, filename)
    with open(path, newline="", encoding="utf-8") as f:
        return list(csv.DictReader(f))


# ── Cache de dados brutos ─────────────────────────────────────────────────────

@lru_cache(maxsize=None)
def _load_raw():
    articles_raw     = _read_csv("articles_data.csv")
    authors_raw      = _read_csv("authors_data.csv")
    authorships_raw  = _read_csv("authorships.csv")
    institutions_raw = _read_csv("institutions_data.csv")
    sources_raw      = _read_csv("source_data.csv")

    authors_idx      = {r["author_id"]: r for r in authors_raw}
    institutions_idx = {r["institution_id"]: r for r in institutions_raw}
    sources_idx      = {r["source_id"]: r for r in sources_raw}

    authorships_by_work: dict[str, list[dict]] = {}
    pos_order = {"first": 0, "middle": 1, "last": 2}
    for row in authorships_raw:
        wid = row["work_id"]
        authorships_by_work.setdefault(wid, []).append(row)
    for wid in authorships_by_work:
        authorships_by_work[wid].sort(
            key=lambda r: pos_order.get(r.get("author_position", ""), 99)
        )

    return articles_raw, authors_idx, authorships_by_work, institutions_idx, sources_idx


# ── Constrói objeto de publicação enriquecido ─────────────────────────────────

def _build_publication(
    article: dict,
    authors_idx: dict,
    authorships_by_work: dict,
    institutions_idx: dict,
    sources_idx: dict,
) -> dict:
    work_id = article["work_id"]

    source_raw = sources_idx.get(article.get("source_id", ""))
    source = None
    if source_raw:
        source = {
            "source_id":             source_raw["source_id"],
            "display_name":          source_raw["display_name"],
            "issn_l":                source_raw.get("issn_l"),
            "h_index":               _safe_int(source_raw.get("h_index")),
            "two_yr_mean_citedness": _safe_float(source_raw.get("two_yr_mean_citedness")),
            "is_oa":                 _safe_bool(source_raw.get("is_oa")),
            "is_core":               _safe_bool(source_raw.get("is_core")),
            "is_in_doaj":            _safe_bool(source_raw.get("is_in_doaj")),
            "is_in_scielo":          _safe_bool(source_raw.get("is_in_scielo")),
            "country_code":          source_raw.get("country_code"),
        }

    authors = []
    for ship in authorships_by_work.get(work_id, []):
        author_raw = authors_idx.get(ship["author_id"])
        if not author_raw:
            continue
        inst_raw = institutions_idx.get(ship.get("institution_id", ""))
        institution = None
        if inst_raw:
            institution = {
                "institution_id": inst_raw["institution_id"],
                "display_name":   inst_raw["display_name"],
                "country_code":   inst_raw.get("country_code"),
                "country":        inst_raw.get("country"),
                "city":           inst_raw.get("city"),
                "type":           inst_raw.get("type"),
            }
        authors.append({
            "author_id":    author_raw["author_id"],
            "display_name": author_raw["display_name"],
            "orcid":        author_raw.get("orcid") or None,
            "h_index":      _safe_int(author_raw.get("h_index")),
            "works_count":  _safe_int(author_raw.get("works_count")),
            "position":     ship.get("author_position"),
            "institution":  institution,
        })

    primary_topic = _safe_json(article.get("primary_topic"))
    topic_display = None
    if primary_topic:
        topic_display = {
            "display_name": primary_topic.get("display_name"),
            "subfield":     primary_topic.get("subfield", {}).get("display_name") if isinstance(primary_topic.get("subfield"), dict) else None,
            "field":        primary_topic.get("field", {}).get("display_name") if isinstance(primary_topic.get("field"), dict) else None,
            "domain":       primary_topic.get("domain", {}).get("display_name") if isinstance(primary_topic.get("domain"), dict) else None,
        }

    return {
        "work_id":              work_id,
        "doi":                  article.get("doi"),
        "title":                article.get("title"),
        "year":                 _safe_int(article.get("publication_year")),
        "publication_date":     article.get("publication_date"),
        "language":             article.get("language"),
        "is_oa":                _safe_bool(article.get("is_oa")),
        "oa_status":            article.get("oa_status"),
        "pdf_url":              article.get("pdf_url") or article.get("content_url_pdf") or None,
        "type":                 article.get("type"),
        "fwci":                 _safe_float(article.get("fwci")),
        "cited_by_count":       _safe_int(article.get("cited_by_count")),
        "cnp":                  _safe_float(article.get("citation_normalized_percentile_value")),
        "cnp_is_in_top_1_percent":  _safe_bool(article.get("cnp_is_in_top_1_percent")),
        "cnp_is_in_top_10_percent": _safe_bool(article.get("cnp_is_in_top_10_percent")),
        "abstract":             article.get("abstract_full_text") or None,
        "primary_topic":        topic_display,
        "source":               source,
        "authors":              authors,
        "countries_distinct_count":    _safe_int(article.get("countries_distinct_count")),
        "institutions_distinct_count": _safe_int(article.get("institutions_distinct_count")),
        "metadata_source":             article.get("metadata_source") or None,
    }


# ── Constantes e helpers de agregação ────────────────────────────────────────

_EXCLUDED_YEARS = {1973, 1978}


def _build_year_series(pubs: list[dict]) -> tuple[list[dict], list[dict]]:
    year_openalex: Counter = Counter()
    year_other:    Counter = Counter()
    for p in pubs:
        if not p["year"]:
            continue
        if p.get("metadata_source") == "OpenAlex":
            year_openalex[p["year"]] += 1
        else:
            year_other[p["year"]] += 1

    years_sorted = sorted(
        y for y in set(year_openalex.keys()) | set(year_other.keys())
        if y not in _EXCLUDED_YEARS
    )
    pub_year_data = [
        {"year": str(y), "openalex": year_openalex.get(y, 0), "other": year_other.get(y, 0)}
        for y in years_sorted
    ]

    cumulative, running = [], 0
    for item in pub_year_data:
        running += item["openalex"] + item["other"]
        cumulative.append({"year": item["year"], "count": running})

    return pub_year_data, cumulative


# ── API pública ───────────────────────────────────────────────────────────────

@lru_cache(maxsize=None)
def get_all_publications() -> list[dict]:
    articles_raw, authors_idx, authorships_by_work, institutions_idx, sources_idx = _load_raw()
    return [
        _build_publication(a, authors_idx, authorships_by_work, institutions_idx, sources_idx)
        for a in articles_raw
    ]


def get_overview_metrics() -> dict:
    pubs = get_all_publications()

    pub_year_data, cumulative = _build_year_series(pubs)

    ranked = sorted(
        [p for p in pubs if p["cnp"] is not None],
        key=lambda p: (p["cnp"], p["fwci"] or 0),
        reverse=True,
    )[:25]

    top_cited = []
    for p in ranked:
        first_author = next((a["display_name"] for a in p["authors"] if a["position"] == "first"), None)
        top_cited.append({
            "work_id":        p["work_id"],
            "title":          p["title"],
            "authors_label":  f"{first_author} et al." if first_author else "—",
            "year":           p["year"],
            "cnp":            p["cnp"],
            "fwci":           p["fwci"],
            "cited_by_count": p["cited_by_count"],
            "abstract":       p["abstract"],
            "source":         p["source"],
        })

    lang_set       = sorted({p["language"] for p in pubs if p.get("language")})
    author_ids     = {a["author_id"] for p in pubs for a in p.get("authors", [])}
    source_ids     = {p["source"]["source_id"] for p in pubs if p.get("source")}
    country_codes  = {
        a["institution"]["country_code"]
        for p in pubs for a in p.get("authors", [])
        if a.get("institution") and a["institution"].get("country_code")
    }
    institution_ids = {
        a["institution"]["institution_id"]
        for p in pubs for a in p.get("authors", [])
        if a.get("institution")
    }

    return {
        "total_publications":  len(pubs),
        "total_authors":       len(author_ids),
        "total_sources":       len(source_ids),
        "total_countries":     len(country_codes),
        "total_institutions":  len(institution_ids),
        "pub_year_data":       pub_year_data,
        "cumulative_data":     cumulative,
        "top_cited":           top_cited,
        "available_languages": lang_set,
    }


def get_chart_data(language: str = "", core_filter: str = "") -> dict:
    pubs = get_all_publications()

    if language:
        pubs = [p for p in pubs if p.get("language") == language]
    if core_filter == "core":
        pubs = [p for p in pubs if p.get("source") and p["source"].get("is_core")]
    elif core_filter == "not_core":
        pubs = [p for p in pubs if not (p.get("source") and p["source"].get("is_core"))]

    pub_year_data, cumulative = _build_year_series(pubs)
    return {"pub_year_data": pub_year_data, "cumulative_data": cumulative}


_STOPWORDS = {
    "a", "an", "the", "and", "or", "but", "in", "on", "at", "to", "for",
    "of", "with", "by", "from", "as", "is", "was", "are", "were", "be",
    "been", "being", "have", "has", "had", "do", "does", "did", "will",
    "would", "could", "should", "may", "might", "shall", "can", "not",
    "no", "nor", "so", "yet", "both", "either", "neither", "each", "few",
    "more", "most", "other", "some", "such", "than", "then", "there",
    "these", "those", "through", "during", "before", "after", "above",
    "below", "between", "out", "off", "over", "under", "again", "further",
    "once", "here", "when", "where", "why", "how", "all", "any", "its",
    "it", "this", "that", "which", "who", "whom", "whose", "what",
    "about", "into", "up", "down", "onto", "within", "without", "however",
    "also", "although", "while", "since", "until", "whether", "because",
    "if", "unless", "therefore", "thus", "hence", "whereas", "despite",
    "regarding", "including", "among", "across", "per", "via", "vs",
    "et", "al", "due", "two", "three", "four", "five", "six", "seven",
    "eight", "nine", "ten", "one", "first", "second", "third", "last",
    "different", "various", "large", "small", "same", "many", "much",
    "very", "well", "often", "even", "just", "only", "s", "t", "re",
    "ve", "ll", "d", "new", "high", "low", "us", "our", "we", "they",
    "them", "their", "he", "she", "his", "her", "my", "me", "i", "you",
    "your", "its", "our", "was", "were", "been", "being",
    "study", "paper", "research", "analysis", "results", "data", "method",
    "methods", "approach", "model", "models", "show", "shows", "showed",
    "shown", "suggest", "suggests", "indicate", "indicates", "findings",
    "found", "find", "present", "presents", "revealed", "reveals",
    "demonstrate", "demonstrates", "demonstrated", "identified", "identify",
    "provide", "provides", "provided", "evaluate", "evaluates", "evaluated",
    "assess", "assesses", "assessed", "review", "reviews", "reviewed",
    "estimate", "estimates", "estimated", "compare", "compared", "comparison",
    "using", "used", "use", "uses", "based", "related", "significant",
    "significantly", "total", "number", "result", "type", "types", "area",
    "areas", "level", "levels", "information", "case", "cases", "set",
    "sets", "term", "terms", "effect", "effects", "factor", "factors",
    "important", "potential", "possible", "specific", "general", "main",
    "major", "key", "given", "known", "considered", "observed", "reported",
    "showed", "measured", "estimated", "calculated", "obtained", "found",
    "a", "ao", "aos", "aquela", "aquelas", "aquele", "aqueles", "aquilo",
    "as", "ate", "com", "como", "da", "das", "de", "dela", "delas",
    "dele", "deles", "depois", "do", "dos", "e", "ela", "elas", "ele",
    "eles", "em", "entre", "essa", "essas", "esse", "esses", "esta",
    "estao", "estas", "este", "estes", "eu", "foi", "foram", "para",
    "pela", "pelas", "pelo", "pelos", "por", "qual", "quando", "que",
    "quem", "se", "sem", "ser", "seu", "seus", "so", "sua", "suas",
    "tambem", "te", "tem", "ter", "um", "uma", "voce", "voces",
    "na", "nas", "no", "nos", "num", "numa", "nao", "mais", "mas",
    "ja", "ha", "isso", "isto", "mesmo", "muito", "bem", "pode",
    "podem", "seria", "sao", "esta", "foram", "isso", "aqui",
    "al", "ante", "bajo", "con", "contra", "del", "desde", "durante",
    "el", "la", "las", "lo", "los", "mediante", "o", "sin", "sobre",
    "tras", "un", "una", "unos", "unas", "y", "en", "que", "se",
    "su", "sus", "por", "para", "como", "con", "este", "esta",
    "estos", "estas", "es", "son", "fue", "han", "ser", "hay",
}


def _tokenize(text: str) -> list[str]:
    import re
    words = re.findall(r"[a-záàâãéèêíïóôõöúüçñ']+", text.lower())
    return [w for w in words if len(w) >= 4 and w not in _STOPWORDS]


def get_wordcloud_data(source: str = "title", limit: int = 100) -> list[dict]:
    pubs = get_all_publications()
    counts: Counter = Counter()

    for pub in pubs:
        if source == "abstract":
            text = pub.get("abstract") or ""
        else:
            text = pub.get("title") or ""
        counts.update(_tokenize(text))

    return [
        {"text": word, "value": count}
        for word, count in counts.most_common(limit)
    ]


# ── Warmup e refresh — simplificados para staging ────────────────────────────

def warmup() -> None:
    def _run():
        try:
            _load_raw()
            get_all_publications()
        except Exception:
            pass
    threading.Thread(target=_run, daemon=True, name="csv-warmup").start()


def start_background_refresh() -> None:
    pass  # dados congelados — sem refresh periódico
