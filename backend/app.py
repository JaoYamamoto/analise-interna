"""
app.py  —  Backend Flask REST para Análise Interna
"""

import os

from dotenv import load_dotenv
load_dotenv()
load_dotenv(".env.local", override=True)

from flask import Flask, jsonify, request
from flask_cors import CORS
from data_loader import (
    get_overview_metrics, get_articles_list, get_wordcloud_data,
    warmup, start_background_refresh,
)

app = Flask(__name__)
CORS(app)

if not app.debug or os.environ.get("WERKZEUG_RUN_MAIN") == "true":
    warmup()
    start_background_refresh()


def _err(e: Exception, status: int = 500):
    return jsonify({"error": str(e)}), status


@app.get("/health")
def health():
    return jsonify({"status": "ok"})


@app.get("/api/metrics/overview")
def overview():
    try:
        return jsonify(get_overview_metrics())
    except Exception as e:
        return _err(e)


@app.get("/api/articles")
def articles():
    try:
        q = request.args.get("q", "").strip().lower()
        result = get_articles_list()
        if q:
            result = [
                a for a in result
                if q in (a.get("title") or "").lower()
                or q in (a.get("authors_label") or "").lower()
                or q in (a.get("source_name") or "").lower()
            ]
        return jsonify(result)
    except Exception as e:
        return _err(e)


@app.get("/api/metrics/wordcloud")
def wordcloud():
    try:
        source = request.args.get("source", "title").strip()
        if source not in ("title", "abstract"):
            return _err(ValueError("source deve ser 'title' ou 'abstract'"), 400)
        limit = min(int(request.args.get("limit", 100)), 200)
        return jsonify(get_wordcloud_data(source=source, limit=limit))
    except Exception as e:
        return _err(e)


if __name__ == "__main__":
    app.run(debug=True, port=5000)
