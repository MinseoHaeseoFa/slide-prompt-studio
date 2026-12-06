#!/usr/bin/env python3
"""Krocean/ppt-html-100-decks catalog.json → 정적 웹앱용 data/decks.js

- 원본: https://github.com/Krocean/ppt-html-100-decks (catalog.json, release v1.0)
- 10개 분야(A~J) × 10개 = 100개 발표 장르 예제의 제목·장르·결정적 인터랙션 장면·
  잃는 것·참고 기능·예제 주소(view/web_html/pptm)를 그대로 옮긴다.
- 문구는 지어내지 않는다. 원본 catalog.json 의 값만 쓴다.
- features(영문/한글 혼용 태그)는 화면 칩으로 쓰기 좋게 kinds 로 묶는다(원본 문자열도 남긴다).

사용:
  python3 tools/build_decks.py            # 원본을 받아 data/decks.js 생성
  python3 tools/build_decks.py --src tmp/catalog.json   # 받아 둔 사본 사용
"""
import argparse
import json
import re
import sys
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SRC_URL = "https://raw.githubusercontent.com/Krocean/ppt-html-100-decks/main/catalog.json"
CACHE = ROOT / "tmp" / "catalog.json"
OUT = ROOT / "data" / "decks.js"

# features 태그 → 화면·프롬프트에 쓰는 짧은 한국어 이름 (앞의 것이 먼저 걸린다)
KINDS = [
    ("calc", "가정 바꿔 계산", ["whatif", "market", "계산"]),
    ("vote", "투표·집계", ["poll", "표결"]),
    ("drag", "끌어서 조작", ["끌기", "끌어", "범위 입력", "pointer events"]),
    ("type", "입력칸", ["input", "textarea", "숫자 입력", "입력칸", "입력창"]),
    ("zoom", "눌러 확대", ["zoom", "눌러서 확대"]),
    ("jump", "장 건너뛰기", ["gotoslide"]),
    ("keep", "고른 값 남기기", ["ph.keep", "savestate", "localstorage"]),
    ("timer", "타이머", ["ph.timer"]),
    ("stagger", "조각내어 등장", ["ph-frag"]),
    ("motion", "움직이는 그림", ["ph.loop", "캔버스", "canvas", "stroke", "animation", "svg 선", "svg 그래프", "선이 그려"]),
    ("scroll", "장 안에서 스크롤", ["스크롤", "sticky", "scroll"]),
    ("panel", "창·패널", ["dialog", "popover"]),
    ("map", "지도·도해", ["지도", "노선도"]),
    ("flip", "3D 뒤집기", ["3d"]),
    ("swap", "화면 전환", ["viewtransition", "view transitions"]),
    ("pen", "발표 중 고치기", ["펜", "연필"]),
    ("tip", "올리면 설명", ["data-tip"]),
    ("shapes", "쇼 중 도형 만들기", ["addshapes", "toshapes", "pptshapes"]),
    ("show", "장이 뜰 때 시작", ["pptshow", "ppthide", "onshow", "onhide"]),
    ("step", "단계 진행", ["단계 상태"]),
    ("table", "표·정렬", ["table"]),
    ("filter", "유형으로 거르기", ["유형으로 거르기"]),
]
KIND_ORDER = {k: i for i, (k, _, _) in enumerate(KINDS)}
KIND_LABEL = {k: label for k, label, _ in KINDS}
# 화면에 보이는 순서 — 흔한 태그(PH.keep 95개, 연필 37개)를 뒤로 보내 카드마다 다른 장면이 먼저 보이게 한다
DISPLAY = ['calc', 'vote', 'drag', 'filter', 'type', 'map', 'flip', 'panel', 'table', 'step',
           'zoom', 'timer', 'shapes', 'scroll', 'motion', 'swap', 'jump', 'stagger', 'tip', 'pen', 'show', 'keep']
DISPLAY_ORDER = {k: i for i, k in enumerate(DISPLAY)}


def classify(features):
    kinds = []
    for f in features:
        low = str(f).lower()
        for key, _label, pats in KINDS:
            if key in kinds:
                continue
            if any(p in low for p in pats):
                kinds.append(key)
                break
    kinds.sort(key=lambda k: DISPLAY_ORDER.get(k, 99))
    return kinds[:6]


def load(src):
    p = Path(src)
    if p.exists():
        return json.loads(p.read_text(encoding="utf-8")), str(p)
    CACHE.parent.mkdir(parents=True, exist_ok=True)
    with urllib.request.urlopen(SRC_URL, timeout=40) as r:
        raw = r.read().decode("utf-8")
    CACHE.write_text(raw, encoding="utf-8")
    return json.loads(raw), SRC_URL


def js(obj):
    return json.dumps(obj, ensure_ascii=False, separators=(",", ":"))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--src", default=str(CACHE))
    args = ap.parse_args()
    cat, used = load(args.src)

    decks_raw = cat["decks"]
    fields = cat["fields"]
    assert cat.get("count") == len(decks_raw) == 100, f"count mismatch: {cat.get('count')} / {len(decks_raw)}"
    per = {}
    for d in decks_raw:
        per[d["field"]] = per.get(d["field"], 0) + 1
    assert all(per.get(f["id"]) == 10 for f in fields), f"field counts: {per}"
    assert len(fields) == 10

    decks = []
    kind_count = {}
    for d in decks_raw:
        kinds = classify(d.get("features") or [])
        for k in kinds:
            kind_count[k] = kind_count.get(k, 0) + 1
        decks.append({
            "id": d["id"],
            "slug": d["slug"],
            "field": d["field"],
            "genre": d["genre"],
            "title": re.sub(r"\s+", " ", d["title"]).strip(),
            "pages": d["pages"],
            "titles": d["page_titles"],
            "topic": d["topic"],
            "audience": d["audience"],
            "goal": d["goal"],
            "scene": d["scene"],
            "lost": d["lost_if_static"],
            "kinds": kinds,
            "feats": d["features"],
            "view": d["view"],
            "web": d["web_html"],
            "pptm": d["pptm"],
            "source": d["folder"],
        })

    data = {
        "version": "1.0",
        "name": cat["name"],
        "repo": cat["repo"],
        "skill": cat["skill"],
        "release": cat["release"],
        "fetched": "2026-12-07",
        "total": len(decks),
        "fields": [{"id": f["id"], "name": f["name"], "nameEn": f["name_en"], "n": per[f["id"]]} for f in fields],
        "kinds": [{"key": k, "label": KIND_LABEL[k], "n": kind_count.get(k, 0)} for k in KIND_ORDER if kind_count.get(k)],
        "decks": decks,
    }

    body = ";window.DECK_DATA=" + js(data) + ";"
    header = (
        "/* 발표 장르 100 · 결정적 인터랙션 장면 — build_decks.py 가 만든 파일. 직접 고치지 말 것.\n"
        "   원본: " + data["repo"] + " (catalog.json, " + data["release"] + ")  받은 날: " + data["fetched"] + " */\n"
    )
    OUT.write_text(header + body + "\n", encoding="utf-8")

    print(f"wrote {OUT.relative_to(ROOT)} ← {used}")
    print(f"decks: {len(decks)} · fields: {len(data['fields'])} · scenes: {sum(1 for d in decks if d['scene'])}")
    print(f"size: {OUT.stat().st_size:,} bytes")
    for f in data["fields"]:
        print(" ", f["id"], f["name"], f["n"])
    print(" kinds:", ", ".join(f"{k['label']} {k['n']}" for k in data["kinds"]))
    missing = [d["slug"] for d in decks if not (d["scene"] and d["view"] and d["pptm"])]
    if missing:
        print("!! incomplete:", missing, file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
