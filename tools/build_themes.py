#!/usr/bin/env python3
"""옴니덱 검증 테마 317종 → 정적 웹앱용 data/themes.js

- 원본: engine/themes.json (217) + engine/themes_gift100.json (100)
- 각 테마의 실제 CSS(static/css/themes/{id}.css) :root 토큰을 읽어
  화면 스와치·미리보기·프롬프트에 쓸 색/폰트/모서리 값을 채운다.
"""
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]          # work/slide-prompt-studio
SRC = ROOT.parent / "omnideck-v1153-review" / "src" / "omnideck-studio"

VARS = {
    "bg": "--bg", "bgSoft": "--bg-soft", "surface": "--surface", "surface2": "--surface-2",
    "border": "--border", "borderStrong": "--border-strong",
    "text": "--text-1", "text2": "--text-2", "text3": "--text-3",
    "accent": "--accent", "accent2": "--accent-2", "accent3": "--accent-3",
    "fontDisplay": "--font-display", "fontSans": "--font-sans", "radius": "--radius",
    "shadow": "--shadow", "grad": "--grad",
}

# 폰트 패밀리 첫 이름 → 사람이 읽는 이름
FONT_LABEL = {
    "Pretendard Variable": "Pretendard", "Pretendard": "Pretendard",
    "GmarketSansBold": "Gmarket Sans", "GmarketSansMedium": "Gmarket Sans",
    "GmarketSansLight": "Gmarket Sans", "NanumSquareNeo-Variable": "나눔스퀘어 네오",
    "NanumSquareNeo": "나눔스퀘어 네오", "Black Han Sans": "검은고딕", "BlackHanSans": "검은고딕",
    "Gothic A1": "Gothic A1", "Noto Sans KR": "Noto Sans KR", "Noto Serif KR": "Noto Serif KR",
    "Nanum Myeongjo": "나눔명조", "NanumMyeongjo": "나눔명조", "Chosunilbo_myungjo": "조선일보명조",
    "Gowun Batang": "고운바탕", "Gowun Dodum": "고운돋움", "Song Myung": "송명",
    "Nanum Pen Script": "나눔손글씨", "Nanum Gothic": "나눔고딕", "NanumGothic": "나눔고딕",
    "Do Hyeon": "도현", "Jua": "주아", "Dongle": "동글", "Gasoek One": "가석",
    "Bagel Fat One": "베이글팻", "Orbit": "오르빗", "Sunflower": "해바라기",
    "Spoqa Han Sans Neo": "스포카 한 산스", "IBM Plex Sans KR": "IBM Plex Sans KR",
    "IBM Plex Mono": "IBM Plex Mono", "JetBrains Mono": "JetBrains Mono",
    "Nanum Gothic Coding": "나눔고딕코딩", "NanumGothicCoding": "나눔고딕코딩",
    "Playfair Display": "Playfair Display", "Space Grotesk": "Space Grotesk",
    "Cormorant Garamond": "Cormorant", "Georgia": "Georgia", "Arial": "Arial",
    "Helvetica Neue": "Helvetica", "Inter": "Inter", "Montserrat": "Montserrat",
    "system-ui": "시스템 고딕", "-apple-system": "시스템 고딕", "serif": "명조 계열",
    "monospace": "고정폭", "sans-serif": "고딕 계열",
}


def font_label(stack: str) -> str:
    if not stack:
        return ""
    first = stack.split(",")[0].strip().strip("'\"")
    if first in FONT_LABEL:
        return FONT_LABEL[first]
    for k, v in FONT_LABEL.items():
        if k.lower() == first.lower():
            return v
    return first


ROOT_RE = re.compile(r":root\s*\{(.*?)\}", re.S)
DECL_RE = re.compile(r"(--[\w-]+)\s*:\s*([^;]+);")


def css_tokens(theme_id: str) -> dict:
    p = SRC / "static" / "css" / "themes" / f"{theme_id}.css"
    if not p.exists():
        return {}
    txt = p.read_text(encoding="utf-8", errors="replace")
    decl = {}
    for block in ROOT_RE.findall(txt):          # :root 블록이 여러 개일 수 있다(토큰 + 폰트 따로)
        for k, v in DECL_RE.findall(block):
            decl.setdefault(k, v.strip())
    out = {}
    for key, var in VARS.items():
        if var in decl:
            out[key] = decl[var]
    return out


def radius_px(v: str) -> int:
    m = re.match(r"\s*(-?\d+(?:\.\d+)?)\s*px", v or "")
    return int(float(m.group(1))) if m else 0


def main():
    base = json.loads((SRC / "engine" / "themes.json").read_text(encoding="utf-8"))
    gift = json.loads((SRC / "engine" / "themes_gift100.json").read_text(encoding="utf-8"))

    themes = []
    for i, t in enumerate(base + gift):
        tok = css_tokens(t["id"])
        group = ("디자인 시스템 100" if t["id"] in {g["id"] for g in gift}
                 else ("KITECH 공용" if t["id"] == "kitech" else "기본 217"))
        display = tok.get("fontDisplay") or t.get("font_display") or ""
        sans = tok.get("fontSans") or t.get("font_sans") or ""
        item = {
            "id": t["id"],
            "name": t["name"],
            "category": t.get("category") or "기타",
            "style": t.get("style") or "",
            "styleLabel": t.get("style_label") or "",
            "styleDesc": t.get("style_desc") or "",
            "dark": bool(t.get("dark")),
            "group": group,
            "cat": t.get("cat") or "",
            "bg": tok.get("bg") or t.get("bg"),
            "bgSoft": tok.get("bgSoft") or t.get("soft") or tok.get("surface") or t.get("bg"),
            "surface": tok.get("surface") or t.get("surface") or t.get("bg"),
            "surface2": tok.get("surface2") or t.get("surface_2") or t.get("bg"),
            "border": tok.get("border") or t.get("border") or "",
            "text": tok.get("text") or t.get("text"),
            "text2": tok.get("text2") or t.get("text_2") or "",
            "accent": tok.get("accent") or t.get("accent"),
            "accent2": tok.get("accent2") or t.get("accent2"),
            "accent3": tok.get("accent3") or t.get("accent_3") or "",
            "fontDisplay": display,
            "fontSans": sans,
            "fontLabel": font_label(display or sans),
            "radius": radius_px(tok.get("radius", "")) if tok.get("radius") else int(t.get("_radius") or 0),
            "badge": t.get("badge") or "",
            "dens": t.get("dens") or "",
        }
        for k in ("bg", "surface", "text", "accent", "accent2"):
            if not item[k]:
                item[k] = {"bg": "#ffffff", "surface": "#f5f5f7", "text": "#111111",
                           "accent": "#2f5fe0", "accent2": "#7a5cff"}[k]
        themes.append(item)

    # 같은 파일명 = 같은 id (중복 없음 확인)
    ids = [t["id"] for t in themes]
    assert len(ids) == len(set(ids)) == 317, (len(ids), len(set(ids)))

    cats, styles, groups = {}, {}, {}
    for t in themes:
        cats[t["category"]] = cats.get(t["category"], 0) + 1
        styles[t["styleLabel"]] = styles.get(t["styleLabel"], 0) + 1
        groups[t["group"]] = groups.get(t["group"], 0) + 1

    payload = {
        "version": "1.0.0",
        "total": len(themes),
        "themes": themes,
        "categories": [{"name": k, "n": v} for k, v in sorted(cats.items(), key=lambda x: -x[1])],
        "styles": [{"name": k, "n": v} for k, v in sorted(styles.items(), key=lambda x: -x[1])],
        "groups": [{"name": k, "n": v} for k, v in groups.items()],
    }
    out = ROOT / "data" / "themes.js"
    body = json.dumps(payload, ensure_ascii=False, separators=(",", ":"))
    out.write_text("/* 옴니덱 검증 테마 317종 — build_themes.py 가 만든 파일. 직접 고치지 말 것. */\n"
                   "window.THEME_DATA=" + body + ";\n", encoding="utf-8")
    print(f"themes={len(themes)} categories={len(cats)} styles={len(styles)} groups={groups}")
    print(f"{out} {out.stat().st_size/1024:.0f}KB")
    missing = [t["id"] for t in themes if not t["fontDisplay"]]
    print("font 없음:", len(missing), missing[:8])


if __name__ == "__main__":
    main()
