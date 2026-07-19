"""Shared outbound HTTP for the RAG layer, TLS-config-aware.

All DeepSeek calls (llm / rerank / normalize) go through post() so TLS behavior
is consistent and configured in exactly one place. See config.TLS_RELAX and the
REQUESTS_CA_BUNDLE note in config.py for the corporate-proxy story.
"""
from __future__ import annotations

import requests

from .config import TLS_RELAX

if TLS_RELAX:
    # Dev-only: verification disabled — silence the (correct, expected) warning
    # so it doesn't drown real logs. Never set RAG_TLS_RELAX=1 in production.
    import urllib3

    urllib3.disable_warnings(urllib3.exceptions.InsecureRequestWarning)


def post(url: str, **kwargs) -> requests.Response:
    """requests.post with the layer's TLS policy applied.

    verify defaults to False only when RAG_TLS_RELAX=1; otherwise True (which
    still honors REQUESTS_CA_BUNDLE / SSL_CERT_FILE for the proper corp-CA path).
    """
    kwargs.setdefault("verify", not TLS_RELAX)
    return requests.post(url, **kwargs)
