"""
data_loader.py  —  Lê artigos_equipe_mapbiomas.csv (exportação OpenAlex flat).

Colunas principais:
  id, title, publication_year, authorships (JSON),
  fwci, cited_by_count, full_text_abstract,
  citation_normalized_percentile.value,
  primary_topic.subfield.display_name,
  primary_location.source.*, open_access.*
"""

import ast
import csv
import json
import os
import re
import threading
from collections import Counter
from functools import lru_cache
from typing import Optional

DATA_DIR = os.path.join(os.path.dirname(__file__), "data")
CSV_FILE = "artigos_equipe_mapbiomas.csv"


# ── Auxiliares de tipo ────────────────────────────────────────────────────────

def _safe_float(value) -> Optional[float]:
    try:
        v = float(value)
        return v if v == v else None
    except (ValueError, TypeError):
        return None


def _safe_int(value) -> Optional[int]:
    try:
        return int(float(value))
    except (ValueError, TypeError):
        return None


def _safe_bool(value) -> bool:
    if isinstance(value, bool):
        return value
    if isinstance(value, int):
        return value == 1
    if isinstance(value, str):
        return value.strip().lower() in ("1", "true")
    return False


def _parse_authorships(value) -> list:
    """Parseia coluna authorships — JSON ou repr Python."""
    if not value or not isinstance(value, str) or not value.strip():
        return []
    text = value.strip()
    try:
        return json.loads(text)
    except (json.JSONDecodeError, ValueError):
        pass
    try:
        return ast.literal_eval(text)
    except Exception:
        return []


# ── Leitura do CSV ────────────────────────────────────────────────────────────

def _read_csv(filename: str) -> list[dict]:
    path = os.path.join(DATA_DIR, filename)
    with open(path, newline="", encoding="utf-8") as f:
        return list(csv.DictReader(f))


# ── Cache de dados brutos ─────────────────────────────────────────────────────

@lru_cache(maxsize=None)
def _load_raw() -> list[dict]:
    return _read_csv(CSV_FILE)


# ── Constrói objeto de publicação ─────────────────────────────────────────────

def _build_publication(row: dict) -> dict:
    # Authorships (JSON embutido na coluna)
    ships = _parse_authorships(row.get("authorships", ""))
    pos_order = {"first": 0, "middle": 1, "last": 2}
    ships.sort(key=lambda s: pos_order.get(s.get("author_position", ""), 99))

    authors = []
    for ship in ships:
        author = ship.get("author") or {}
        insts  = ship.get("institutions") or []
        institution = None
        if insts:
            inst = insts[0]
            institution = {
                "institution_id": inst.get("id"),
                "display_name":   inst.get("display_name"),
                "country_code":   inst.get("country_code"),
                "type":           inst.get("type"),
            }
        authors.append({
            "author_id":    author.get("id"),
            "display_name": author.get("display_name"),
            "orcid":        author.get("orcid") or None,
            "position":     ship.get("author_position"),
            "institution":  institution,
        })

    # Revista (colunas flat)
    source_id = row.get("primary_location.source.id") or None
    source = None
    if source_id:
        source = {
            "source_id":    source_id,
            "display_name": row.get("primary_location.source.display_name") or None,
            "issn_l":       row.get("primary_location.source.issn_l") or None,
            "is_oa":        _safe_bool(row.get("primary_location.source.is_oa")),
            "is_core":      _safe_bool(row.get("primary_location.source.is_core")),
            "is_in_doaj":   _safe_bool(row.get("primary_location.source.is_in_doaj")),
        }

    # Tópico primário (colunas flat)
    topic_name = row.get("primary_topic.display_name") or None
    topic_display = None
    if topic_name:
        topic_display = {
            "display_name": topic_name,
            "subfield":     row.get("primary_topic.subfield.display_name") or None,
            "field":        row.get("primary_topic.field.display_name") or None,
            "domain":       row.get("primary_topic.domain.display_name") or None,
        }

    return {
        "work_id":          row.get("id") or "",
        "doi":              row.get("doi") or row.get("ids.doi") or None,
        "title":            row.get("title") or row.get("display_name") or None,
        "year":             _safe_int(row.get("publication_year")),
        "language":         row.get("language") or None,
        "is_oa":            _safe_bool(row.get("open_access.is_oa")),
        "oa_status":        row.get("open_access.oa_status") or None,
        "pdf_url":          row.get("primary_location.pdf_url") or None,
        "type":             row.get("type") or None,
        "fwci":             _safe_float(row.get("fwci")),
        "cited_by_count":   _safe_int(row.get("cited_by_count")),
        "cnp":              _safe_float(row.get("citation_normalized_percentile.value")),
        "cnp_is_in_top_1_percent":  _safe_bool(row.get("citation_normalized_percentile.is_in_top_1_percent")),
        "cnp_is_in_top_10_percent": _safe_bool(row.get("citation_normalized_percentile.is_in_top_10_percent")),
        "abstract":         row.get("full_text_abstract") or None,
        "primary_topic":    topic_display,
        "source":           source,
        "authors":          authors,
        "countries_distinct_count":    _safe_int(row.get("countries_distinct_count")),
        "institutions_distinct_count": _safe_int(row.get("institutions_distinct_count")),
    }


# ── API pública ───────────────────────────────────────────────────────────────

@lru_cache(maxsize=None)
def get_all_publications() -> list[dict]:
    return [_build_publication(row) for row in _load_raw()]


def _build_year_series(pubs: list[dict]) -> tuple[list[dict], list[dict]]:
    year_counts: Counter = Counter()
    for p in pubs:
        if p["year"]:
            year_counts[p["year"]] += 1
    years_sorted  = sorted(year_counts)
    pub_year_data = [{"year": str(y), "count": year_counts[y]} for y in years_sorted]
    cumulative, running = [], 0
    for item in pub_year_data:
        running += item["count"]
        cumulative.append({"year": item["year"], "count": running})
    return pub_year_data, cumulative


def get_overview_metrics() -> dict:
    pubs = get_all_publications()

    pub_year_data, cumulative = _build_year_series(pubs)

    # Top 25 por CNP (desempate: FWCI)
    ranked = sorted(
        [p for p in pubs if p["cnp"] is not None],
        key=lambda p: (p["cnp"], p["fwci"] or 0),
        reverse=True,
    )[:25]
    top_cited = []
    for p in ranked:
        first = next((a["display_name"] for a in p["authors"] if a["position"] == "first"), None)
        top_cited.append({
            "work_id":        p["work_id"],
            "title":          p["title"],
            "authors_label":  f"{first} et al." if first else "—",
            "year":           p["year"],
            "cnp":            p["cnp"],
            "fwci":           p["fwci"],
            "cited_by_count": p["cited_by_count"],
            "abstract":       p["abstract"],
            "source":         p["source"],
        })

    # Conjuntos únicos
    author_ids = {
        a["author_id"] for p in pubs
        for a in p.get("authors", []) if a.get("author_id")
    }
    source_ids = {p["source"]["source_id"] for p in pubs if p.get("source")}
    country_codes = {
        a["institution"]["country_code"]
        for p in pubs for a in p.get("authors", [])
        if a.get("institution") and a["institution"].get("country_code")
    }
    institution_ids = {
        a["institution"]["institution_id"]
        for p in pubs for a in p.get("authors", [])
        if a.get("institution") and a["institution"].get("institution_id")
    }

    # Open Access
    oa_count = sum(1 for p in pubs if p["is_oa"])
    oa_data = [
        {"name": "Open Access",   "value": oa_count},
        {"name": "Closed Access", "value": len(pubs) - oa_count},
    ]

    # % em revistas core
    total_with_source = sum(1 for p in pubs if p.get("source"))
    core_count = sum(1 for p in pubs if p.get("source") and p["source"].get("is_core"))
    pct_core = round(core_count / total_with_source * 100) if total_with_source else 0

    lang_set = sorted({p["language"] for p in pubs if p.get("language")})

    # Citações recebidas por ano (agregado de counts_by_year de cada artigo)
    cit_by_year: Counter = Counter()
    for row in _load_raw():
        parsed = _parse_authorships(row.get("counts_by_year", ""))
        if isinstance(parsed, list):
            for entry in parsed:
                y = entry.get("year")
                c = entry.get("cited_by_count", 0)
                if y and c:
                    cit_by_year[int(y)] += int(c)
    citations_by_year = [
        {"year": str(y), "count": cit_by_year[y]}
        for y in sorted(cit_by_year)
    ]
    citations_cumulative, running = [], 0
    for item in citations_by_year:
        running += item["count"]
        citations_cumulative.append({"year": item["year"], "count": running})

    return {
        "total_publications":  len(pubs),
        "total_authors":       len(author_ids),
        "total_sources":       len(source_ids),
        "total_countries":     len(country_codes),
        "total_institutions":  len(institution_ids),
        "pub_year_data":       pub_year_data,
        "cumulative_data":     cumulative,
        "citations_by_year":      citations_by_year,
        "citations_cumulative":   citations_cumulative,
        "top_cited":           top_cited,
        "available_languages": lang_set,
        "oa_data":             oa_data,
        "pct_core":            pct_core,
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


def get_articles_list() -> list[dict]:
    """Lista compacta de artigos para exibição em cards."""
    pubs = get_all_publications()
    result = []
    for p in pubs:
        first = next(
            (a["display_name"] for a in p.get("authors", []) if a.get("position") == "first"),
            None,
        )
        result.append({
            "work_id":       p["work_id"],
            "title":         p["title"],
            "authors_label": f"{first} et al." if first else "—",
            "year":          p["year"],
            "abstract":      p["abstract"],
            "source_name":   (p.get("source") or {}).get("display_name"),
            "doi":           p.get("doi"),
            "is_oa":         p["is_oa"],
        })
    # Ordena por ano decrescente
    result.sort(key=lambda x: x["year"] or 0, reverse=True)
    return result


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
    "your", "was", "were", "been", "being",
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
    words = re.findall(r"[a-záàâãéèêíïóôõöúüçñ']+", text.lower())
    return [w for w in words if len(w) >= 4 and w not in _STOPWORDS]


def get_wordcloud_data(source: str = "abstract", limit: int = 100) -> list[dict]:
    pubs = get_all_publications()
    counts: Counter = Counter()
    for pub in pubs:
        text = (pub.get("abstract") if source == "abstract" else pub.get("title")) or ""
        counts.update(_tokenize(text))
    return [{"text": w, "value": c} for w, c in counts.most_common(limit)]


# ── Warmup ────────────────────────────────────────────────────────────────────

def warmup() -> None:
    def _run():
        try:
            _load_raw()
            get_all_publications()
        except Exception:
            pass
    threading.Thread(target=_run, daemon=True, name="csv-warmup").start()


def start_background_refresh() -> None:
    pass
