#!/usr/bin/env python3
"""SlidePrompt Studio 검수 (Playwright / Chromium).

- 390×844 · 800×900 · 1280×800 전수 촬영 + 가로 넘침 0 + 콘솔 에러/경고 0
- E2E: 테마 검색·필터·선택 → 미리보기 반영, 대상 AI 변경 → .md 변경,
       느낌 말 통역 → 반영, 5줄 기획 반영, 복사, .md 다운로드
- 보안: CSP(unsafe-inline 제거)·Permissions-Policy·postMessage origin·.vercelignore(tests 404)
- 버그: 누른 복사 버튼만 바뀜, 복사/파일 글자 수 일치·즉시 갱신, 형식별 파일명·확장자,
        Gamma 안내문 = 허용 형식, 검색 동의어, 더 보기 문구 초기화
- NotebookLM: 대상 AI 추가, HTML 형식 잠금, 소스 .md + Studio 지시문 2갈래, 외부 전송 안내
결과: shots/ · downloads/sps-v2-*.png · report.json
"""
import json
import os
import re
import sys
import urllib.error
import urllib.request
from pathlib import Path

from playwright.sync_api import sync_playwright

BASE = os.environ.get("SPS_BASE", "http://127.0.0.1:8791/").rstrip("/") + "/"
ROOT = Path(__file__).resolve().parents[1]
REPO = Path(__file__).resolve().parents[2]
WS = Path(__file__).resolve().parents[3]
SHOTS = ROOT / "shots"
SHOTS.mkdir(exist_ok=True)
OUT = Path(os.environ.get("SPS_OUT", str(WS / "downloads")))
OUT.mkdir(parents=True, exist_ok=True)
LIVE = BASE.startswith("https://")

VIEWPORTS = [
    ("mobile", 390, 844),
    ("fold", 800, 900),
    ("desktop", 1280, 800),
]

report = {"base": BASE, "live": LIVE, "static": {}, "http": {}, "viewports": {}, "e2e": {}, "console": []}


def collect(page, bucket):
    def on_console(m):
        if m.type in ("error", "warning"):
            bucket.append({"type": m.type, "text": m.text})
    page.on("console", on_console)
    page.on("pageerror", lambda e: bucket.append({"type": "pageerror", "text": str(e)}))


def metrics(page):
    return page.evaluate("""() => {
        const de = document.documentElement;
        const over = [];
        function inScroller(el) {
            for (let p = el.parentElement; p; p = p.parentElement) {
                const cs = getComputedStyle(p);
                if (cs.overflowX === 'auto' || cs.overflowX === 'scroll' || cs.overflow === 'hidden' || cs.overflowX === 'hidden') return true;
            }
            return false;
        }
        document.querySelectorAll('body *').forEach(el => {
            const r = el.getBoundingClientRect();
            if (r.width > 0 && (r.right > window.innerWidth + 1 || r.left < -1)) {
                const cs = getComputedStyle(el);
                if (cs.position === 'fixed' || cs.visibility === 'hidden' || cs.display === 'none') return;
                if (el.classList.contains('skip') || inScroller(el)) return;
                over.push({tag: el.tagName, cls: (el.className||'').toString().slice(0,40), right: Math.round(r.right), left: Math.round(r.left)});
            }
        });
        return {
            scrollWidth: de.scrollWidth,
            innerWidth: window.innerWidth,
            overflowPx: Math.max(0, de.scrollWidth - window.innerWidth),
            overflowing: over.slice(0, 12),
            themeCards: document.querySelectorAll('.tcard').length,
            mdChars: (document.getElementById('mdOut').textContent || '').length,
            themeName: document.getElementById('pvName').textContent,
            file: document.getElementById('fileName').textContent
        };
    }""")


def file_text(p):
    return (ROOT / p).read_text(encoding="utf-8")


def static_checks():
    """배포 파일 자체를 읽어 보는 검사 — 브라우저 없이도 성립한다."""
    c = {}
    idx = file_text("index.html")
    prev = file_text("preview.html")
    appjs = file_text("assets/app.js")
    prevjs = file_text("assets/preview.js")
    promptjs = file_text("data/prompt.js")
    vercel = json.loads(file_text("vercel.json"))
    headers = vercel["headers"][0]["headers"]
    hmap = {h["key"]: h["value"] for h in headers}
    csp = hmap.get("Content-Security-Policy", "")
    pp = hmap.get("Permissions-Policy", "")

    # 1) 인라인 스크립트 외부화
    c["preview.html 인라인 <script> 없음"] = ("<script>" not in prev) and ('<script src="assets/preview.js">' in prev)
    c["assets/preview.js 존재"] = (ROOT / "assets" / "preview.js").stat().st_size > 800
    # 2) CSP — script-src 'unsafe-inline' 제거, style-src는 유지
    c["CSP script-src 'self' (unsafe-inline 없음)"] = ("script-src 'self';" in csp) and ("script-src 'self' 'unsafe-inline'" not in csp)
    c["CSP style-src 'unsafe-inline' 유지"] = "style-src 'self' 'unsafe-inline'" in csp
    c["index.html meta CSP도 script-src 'self'"] = ("script-src 'self'" in idx) and ("script-src 'self' 'unsafe-inline'" not in idx)
    c["CSP frame-ancestors 'self' 유지"] = "frame-ancestors 'self'" in csp
    # 3) Permissions-Policy
    c["Permissions-Policy interest-cohort 제거"] = "interest-cohort" not in pp
    c["Permissions-Policy 기본 5종 유지"] = all(k in pp for k in ("camera=()", "microphone=()", "geolocation=()", "payment=()", "usb=()"))
    # 4) postMessage origin
    c["postMessage에 '*' 없음"] = not re.search(r"postMessage\([^;]{0,160}?'\*'", appjs + prevjs)
    c["부모→미리보기 location.origin"] = "postMessage(msg, ORIGIN)" in appjs or "postMessage(msg, location.origin)" in appjs
    c["미리보기→부모 location.origin"] = "postMessage(msg, ORIGIN)" in prevjs or "postMessage(msg, location.origin)" in prevjs
    c["수신 측 origin·source 검증"] = ("ev.origin !== ORIGIN" in appjs and "ev.source !== pv.contentWindow" in appjs
                                and "ev.origin !== ORIGIN" in prevjs and "ev.source !== window.parent" in prevjs)
    # 5) .vercelignore
    vignore = (ROOT / ".vercelignore")
    c[".vercelignore에 tests/ 포함"] = vignore.exists() and re.search(r"^tests/?$", vignore.read_text(encoding="utf-8"), re.M) is not None
    # 6) 표 셀 이스케이프
    c["buildDoc 파이프 이스케이프(mdCell)"] = "function mdCell" in promptjs and "replace(/\\|/g, '\\\\|')" in promptjs
    # 7) 형식별 파일명
    c["형식별 확장자 표(FILE_KINDS)"] = "FILE_KINDS" in promptjs and "'script', ext: 'txt'" in promptjs
    # 7b) SLIDESIGN v2.0 규격
    c["prompt.js에 SPEC v2.0"] = "var SPEC = {" in promptjs and "'v2.0'" in promptjs
    c["프롬프트에 1600×900 기준 없음"] = "1600×900" not in promptjs
    c["인쇄 형식이 출처·쪽번호 유지"] = "출처 줄과 쪽번호는 인쇄 PDF에서도 반드시 남긴다" in promptjs
    c["화면에 설계 규칙 패널"] = 'id="specBox"' in idx and 'id="specTypes"' in idx and 'id="specLimits"' in idx
    c["설계 패널이 SPEC을 읽음"] = "function renderSpec()" in appjs and "S.SPEC" in appjs
    # 8) NotebookLM
    c["NotebookLM 대상 추가"] = "notebooklm:" in promptjs and "NotebookLM (Gemini Notebook)" in promptjs
    c["NotebookLM 외부 전송 안내 문구"] = "Google 계정으로 전송·저장" in promptjs
    c["NotebookLM Studio 지시문 생성기"] = "buildStudioInstruction" in promptjs
    # 9) 인터랙션 장면 100 · PPHTML-BD
    decksjs = file_text("data/decks.js")
    appcss = file_text("assets/app.css")
    c["data/decks.js = 100장면"] = ('"total":100' in decksjs) and (decksjs.count('"scene":') == 100)
    c["index가 themes→decks→prompt 순서"] = (idx.find('data/themes.js') < idx.find('data/decks.js') < idx.find('data/prompt.js'))
    c["화면에 장면 섹션"] = all(k in idx for k in ('id="sec-scene"', 'id="deckGrid"', 'id="scenePick"', 'id="interaction"', 'id="fieldChips"'))
    c["화면에 PPHTML 안내 박스"] = 'id="pphtmlBox"' in idx and ".pphtml-box" in appcss
    c["prompt.js에 pphtml 형식·지시문"] = ("pphtml: {" in promptjs) and ("function pphtmlBlock" in promptjs) and ("PPHTML-BD" in promptjs)
    c["prompt.js에 장면 블록"] = ("function sceneBlock" in promptjs) and ("인터랙션 장면 — 발표 장르 100" in promptjs)
    c["장면·PPHTML 원본 주소"] = ("github.com/Krocean/ppt-html-100-decks" in promptjs) and ("github.com/Krocean/PPHTML-BD" in promptjs)
    c["외부 이미지·iframe 없음(CSP 유지)"] = ("<img" not in idx) and ("preview.jpg" not in appjs) and ("img-src 'self' data:" in csp)
    # 10) 22종 6단 램프 팔레트 · 2026-12-26 레이아웃 기준 프리셋
    paljs = file_text("data/palettes.js")
    c["data/palettes.js = 22종 (UI 16 · 자연 6)"] = ("count: 22" in paljs) and (paljs.count("group: 'ui'") == 16) and (paljs.count("group: 'nature'") == 6)
    c["팔레트 역할 6개 = 배경/서피스/잉크/강조/틴트/딥"] = all(k in paljs for k in ("bg:", "surface:", "ink:", "accent:", "tint:", "deep:")) and ("roleOrder" in paljs)
    c["index가 decks→palettes→prompt 순서"] = (idx.find('data/decks.js') < idx.find('data/palettes.js') < idx.find('data/prompt.js'))
    c["화면에 팔레트 섹션"] = all(k in idx for k in ('id="sec-palette"', 'id="palGrid"', 'id="palDetail"', 'id="palGroupChips"'))
    c["prompt.js에 paletteBlock·layoutBlock"] = ("function paletteBlock" in promptjs) and ("function layoutBlock" in promptjs) and ("var LAYOUTS" in promptjs)
    c["레이아웃 프리셋 4종 규칙"] = all(k in promptjs for k in ("key: 'decision'", "key: 'timing'", "key: 'ring'", "key: 'steps'", "Needs you N", "●●●○"))
    c["화면에 레이아웃 프리셋"] = ('id="layoutGrid"' in idx) and (".layout-grid" in appcss)
    report["static"] = c
    return c


def http_checks():
    """실서버 헤더·차단 경로 — 라이브에서만 판정한다(로컬 http.server는 헤더가 없다)."""
    c = {}
    if not LIVE:
        c["로컬 모드 — 헤더/차단 경로 검사 생략"] = True
        report["http"] = c
        return c
    req = urllib.request.Request(BASE, headers={"User-Agent": "sps-verify/2.0"})
    try:
        with urllib.request.urlopen(req, timeout=20) as r:
            h = {k.lower(): v for k, v in r.headers.items()}
            status = r.status
    except urllib.error.HTTPError as e:
        h = {k.lower(): v for k, v in e.headers.items()}
        status = e.code
    csp = h.get("content-security-policy", "")
    pp = h.get("permissions-policy", "")
    c["라이브 200"] = status == 200
    c["라이브 CSP script-src 'self'"] = ("script-src 'self';" in csp) and ("'unsafe-inline'" not in csp.split("script-src")[1].split(";")[0])
    c["라이브 CSP style-src 'unsafe-inline' 유지"] = "style-src 'self' 'unsafe-inline'" in csp
    c["라이브 Permissions-Policy에 interest-cohort 없음"] = "interest-cohort" not in pp
    c["라이브 X-Content-Type-Options"] = h.get("x-content-type-options") == "nosniff"
    c["라이브 frame-ancestors 'self'"] = "frame-ancestors 'self'" in csp
    for path in ("tests/verify.py", "vercel.json", ".git/HEAD"):
        try:
            req2 = urllib.request.Request(BASE + path, headers={"User-Agent": "sps-verify/2.0"})
            with urllib.request.urlopen(req2, timeout=20) as r2:
                code = r2.status
        except urllib.error.HTTPError as e:
            code = e.code
        except Exception:
            code = -1
        c["라이브 /%s 차단(%s)" % (path, code)] = code in (403, 404)
    report["http"] = c
    return c


def run_static(browser, name, w, h):
    ctx = browser.new_context(viewport={"width": w, "height": h}, device_scale_factor=1,
                              permissions=["clipboard-read", "clipboard-write"])
    page = ctx.new_page()
    logs = []
    collect(page, logs)
    page.goto(BASE, wait_until="load")
    page.wait_for_timeout(1200)
    m = metrics(page)
    page.screenshot(path=str(SHOTS / f"{name}-full.png"), full_page=True)
    page.screenshot(path=str(SHOTS / f"{name}-fold.png"))
    fr = page.frame_locator("#pv")
    slide_bg = fr.locator("html").evaluate("el => getComputedStyle(el).getPropertyValue('--bg').trim()")
    slide_h1 = fr.locator("#pvTitle").inner_text()
    report["viewports"][name] = {"w": w, "h": h, "metrics": m, "console": logs,
                                 "preview": {"bg": slide_bg, "h1": slide_h1}}
    if name == "desktop":
        page.screenshot(path=str(OUT / "sps-v2-1280.png"))
    if name == "mobile":
        page.screenshot(path=str(OUT / "sps-v2-390.png"))
    ctx.close()


def run_actions(browser, name, w, h):
    """해상도마다 실제 조작 — 테마 선택 → 복사 → .md 다운로드까지 확인한다."""
    ctx = browser.new_context(viewport={"width": w, "height": h}, device_scale_factor=1,
                              permissions=["clipboard-read", "clipboard-write"], accept_downloads=True)
    page = ctx.new_page()
    logs = []
    collect(page, logs)
    page.goto(BASE, wait_until="load")
    page.wait_for_timeout(1000)
    r = {}
    tid = page.locator(".tcard").first.get_attribute("data-id")
    page.click('.tcard[data-id="%s"]' % tid)
    page.wait_for_timeout(900)
    r["theme"] = page.inner_text("#pvName")
    r["selected"] = page.locator('.tcard[data-id="%s"]' % tid).first.get_attribute("aria-selected")
    page.click("#copyBtn")
    page.wait_for_timeout(400)
    clip = page.evaluate("() => navigator.clipboard.readText()")
    r["clip_chars"] = len(clip)
    r["clip_has_spec"] = "[설계 규격 — SLIDESIGN.md v2.0" in clip
    r["status"] = page.inner_text("#status")
    with page.expect_download() as dl:
        page.click("#dlBtn")
    d = dl.value
    path = SHOTS.parent / "downloads" / ("%s-%s" % (name, d.suggested_filename or "out.md"))
    path.parent.mkdir(exist_ok=True)
    d.save_as(str(path))
    r["file"] = d.suggested_filename
    r["file_has_spec"] = "[설계 규격 — SLIDESIGN.md v2.0" in path.read_text(encoding="utf-8")
    r["console"] = logs
    report["viewports"][name]["actions"] = r
    ctx.close()


def capture_spec_shot(browser):
    """대표 스크린샷 — 설계 규칙 패널과 내보내기 규격 안내가 함께 보이는 화면."""
    ctx = browser.new_context(viewport={"width": 1280, "height": 800}, device_scale_factor=1)
    page = ctx.new_page()
    logs = []
    collect(page, logs)
    page.goto(BASE, wait_until="load")
    page.wait_for_timeout(1200)
    page.fill("#title", "2026년 4분기 품질 개선 성과 보고")
    page.wait_for_timeout(500)
    page.locator("#specBox").scroll_into_view_if_needed()
    page.wait_for_timeout(400)
    page.screenshot(path=str(OUT / "slide-prompt-studio-v2.png"))
    report["e2e"]["spec_shot"] = {"console": logs,
                                  "file": str(OUT / "slide-prompt-studio-v2.png")}
    ctx.close()


def run_e2e(browser):
    ctx = browser.new_context(viewport={"width": 1280, "height": 800},
                              permissions=["clipboard-read", "clipboard-write"], accept_downloads=True)
    page = ctx.new_page()
    logs = []
    collect(page, logs)
    page.goto(BASE, wait_until="load")
    page.wait_for_timeout(900)
    e = {}

    # 1) 검색
    page.fill("#q", "다크")
    page.wait_for_timeout(350)
    e["search_dark_count"] = page.locator(".tcard").count()
    page.fill("#q", "KITECH")
    page.wait_for_timeout(350)
    e["search_kitech_count"] = page.locator(".tcard").count()
    page.fill("#q", "")
    page.wait_for_timeout(300)

    # 1b) 검색 동의어 — 파랑↔블루, 어두운↔다크
    page.fill("#q", "블루")
    page.wait_for_timeout(300)
    blue = page.locator(".tcard").count()
    page.fill("#q", "파랑")
    page.wait_for_timeout(300)
    e["syn_blue"] = {"블루": blue, "파랑": page.locator(".tcard").count()}
    page.fill("#q", "어두운")
    page.wait_for_timeout(300)
    e["syn_dark"] = {"어두운": page.locator(".tcard").count()}
    page.fill("#q", "")
    page.wait_for_timeout(250)

    # 2) 카테고리 필터
    page.click('#catChips [data-cat="럭셔리·프리미엄"]')
    page.wait_for_timeout(350)
    e["cat_luxury_count"] = page.locator(".tcard").count()
    page.click('#catChips [data-cat=""]')
    page.wait_for_timeout(250)

    # 2b) 더 보기
    before = page.locator(".tcard").count()
    page.click("#moreBtn")
    page.wait_for_timeout(400)
    e["more_shown"] = [before, page.locator(".tcard").count()]

    # 3) 스타일 필터 + 다크 토글
    page.select_option("#styleSel", "네온 나이트")
    page.wait_for_timeout(300)
    e["style_neon_count"] = page.locator(".tcard").count()
    page.select_option("#styleSel", "")
    page.check("#darkOnly")
    page.wait_for_timeout(300)
    e["dark_only_count"] = page.locator(".tcard").count()
    e["dark_only_all_dark"] = page.evaluate("""() => [...document.querySelectorAll('.tcard')].every(c => {
        const t = window.THEME_DATA.themes.find(x => x.id === c.dataset.id); return t && t.dark; })""")
    page.uncheck("#darkOnly")
    page.wait_for_timeout(250)

    # 4) 테마 선택 → 미리보기 반영 (검색으로 찾아 선택 — 48개씩 더 보기 구조)
    page.fill("#q", "벨럼")
    page.wait_for_timeout(400)
    e["search_g189_count"] = page.locator(".tcard").count()
    page.click('.tcard[data-id="g189"]')
    page.wait_for_timeout(1200)
    th = page.evaluate("() => window.THEME_DATA.themes.find(t => t.id === 'g189')")
    fr = page.frame_locator("#pv")
    bg = fr.locator("html").evaluate("el => getComputedStyle(el).getPropertyValue('--bg').trim()")
    e["selected_theme"] = {"name": page.inner_text("#pvName"), "expected_bg": th["bg"], "preview_bg": bg}
    e["preview_bg_matches"] = bg.lower() == th["bg"].lower()
    page.screenshot(path=str(SHOTS / "e2e-theme-selected.png"))

    # 4b) 테마를 연속으로 바꿔도 미리보기 테마 link가 새 파일로 정확히 하나만 남는지
    page.fill("#q", "KITECH")
    page.wait_for_timeout(300)
    page.click('.tcard[data-id="kitech"]')
    page.wait_for_timeout(1200)
    e["preview_theme_links"] = fr.locator("link#themeCss").count()
    e["preview_bg_after_back"] = fr.locator("html").evaluate("el => getComputedStyle(el).getPropertyValue('--bg').trim()")
    th = page.evaluate("() => window.THEME_DATA.themes.find(t => t.id === 'kitech')")   # 이후 검사는 현재 테마(KITECH) 기준
    page.fill("#q", "")
    page.wait_for_timeout(250)

    # 5) 미리보기 장 넘김
    page.click("#pvNext")
    page.wait_for_timeout(400)
    e["preview_slide_after_next"] = page.inner_text("#pvIdx")

    # 5b) 상황 프리셋
    page.select_option("#preset", "plan")
    page.wait_for_timeout(300)
    e["preset"] = {"slides": page.input_value("#slides"), "who": page.input_value("#briefWho"),
                   "purpose": page.input_value("#purpose")}

    # 6) 5줄 기획 + 주제 (표를 깨는 문자가 들어가도 .md 표가 유지되는지)
    page.fill("#title", "2026년 4분기 품질 개선 | 성과 보고")
    page.fill("#briefWho", "본부장·임원 | 예산 승인")
    page.fill("#briefFirst", "불량률을 절반으로 - 상세 보기")
    page.fill("#briefOrder", "개요, 성과, 비교, 계획")
    page.fill("#briefStyle", "남색 하나, 고딕, 은은한 페이드")
    page.fill("#briefDrop", "그라데이션, 영문 꼬리표")
    page.wait_for_timeout(400)
    e["brief_count"] = page.inner_text("#planCount")
    md = page.text_content("#mdOut") or ""
    e["table_escape"] = {
        "topic_row": "| 주제 | 2026년 4분기 품질 개선 \\| 성과 보고 |" in md,
        "brief_row": "| 5줄 기획 · 보는 사람·목표 | 본부장·임원 \\| 예산 승인 |" in md,
        "raw_pipe_cell": "| 2026년 4분기 품질 개선 | 성과 보고 |" in md,
    }

    # 7) 느낌 말 통역 → 반영
    page.fill("#feelInput", "고급스럽게 해줘")
    page.click("#feelBtn")
    page.wait_for_timeout(300)
    e["feel_lines"] = page.locator("#feelCard li").count()
    e["feel_titles"] = page.inner_text("#feelCard h4")
    page.click("#feelApply")
    page.wait_for_timeout(300)
    e["feel_applied_density"] = page.input_value("#density")

    # 8) 세부 옵션 변경
    page.select_option("#slides", "12")
    page.select_option("#mood", "spec")
    page.select_option("#elements", "rich")
    page.select_option("#audience", "executive")
    page.check("#footnotes")
    page.click('#shapeChips [data-shape="비교표"]')
    page.wait_for_timeout(400)

    # 8b) 복사 안내 숫자 = 실제 글자 수, 바꾸면 즉시 갱신
    def nums(sel):
        txt = page.inner_text(sel)
        return [int(x.replace(",", "")) for x in re.findall(r"[\d,]+(?=자)", txt)]

    page.click('#aiGrid [data-target="claude"]')
    page.wait_for_timeout(400)
    meta_before = nums("#copyMeta")
    page.select_option("#slides", "5")          # 글자 수가 실제로 달라지는 값으로 바꿔 본다
    page.wait_for_timeout(500)
    meta_after = nums("#copyMeta")
    page.select_option("#slides", "12")
    page.wait_for_timeout(500)
    e["chars_update"] = {"before": meta_before, "after": meta_after, "changed": meta_before != meta_after}

    # 9) 대상 AI 5종 전부 .md 생성 확인
    ai = {}
    for tid in ["claude", "chatgpt", "gemini", "gamma", "markdown"]:
        page.click(f'#aiGrid [data-target="{tid}"]')
        page.wait_for_timeout(350)
        md = page.text_content("#mdOut") or ""
        ai[tid] = {
            "chars": len(md),
            "has_marker": ("Artifact" in md) or ("코드 블록" in md) or ("Canvas" in md) or ("Gamma 테마" in md) or ("디자인 토큰" in md),
            "has_contract": "C1." in md and "C5." in md,
            "has_brief": "불량률을 절반으로" in md,
            "has_feel": "고급스럽게" in md,
            "has_tokens": th["accent"] in md,
            "has_12": "12장" in md,
        }
    e["ai"] = ai

    # 9b) Gamma 안내문 = 실제 허용 형식 · script_txt 허용 · HTML 형식은 잠김
    page.click('#aiGrid [data-target="gamma"]')
    page.wait_for_timeout(400)
    gamma_note = page.inner_text("#fmtNote")
    e["gamma_note"] = gamma_note
    e["gamma_note_formats"] = {
        "발표 대본": "발표 대본" in gamma_note,
        "MD 개요": "Markdown 개요" in gamma_note,
        "PPTX": "PPTX" in gamma_note,
        "HTML 언급 없음": "HTML 슬라이드" not in gamma_note,
    }
    e["gamma_script_enabled"] = page.evaluate("""() => {
        const b = document.querySelector('#fmtGrid [data-format="script_txt"]');
        return !!b && b.getAttribute('aria-disabled') !== 'true'; }""")
    page.click('#fmtGrid [data-format="script_txt"]')
    page.wait_for_timeout(400)
    e["gamma_script_checked"] = page.evaluate("""() => document.querySelector('#fmtGrid [data-format="script_txt"]').getAttribute('aria-checked')""")
    # 잠긴 형식은 눌러도 바뀌지 않아야 한다 (Playwright는 aria-disabled를 눌러 주지 않으므로 이벤트를 직접 보낸다)
    page.dispatch_event('#fmtGrid [data-format="html_report"]', 'click')
    page.wait_for_timeout(300)
    e["gamma_html_locked"] = page.evaluate("""() => document.querySelector('#fmtGrid [data-format="html_report"]').getAttribute('aria-checked')""")
    gmd = page.text_content("#mdOut") or ""
    e["gamma_no_html"] = ("<section class=" not in gmd) and ("발표 대본" in gmd)
    e["gamma_filename"] = page.inner_text("#fileName")

    # 9c) 형식별 파일명·확장자
    page.click('#aiGrid [data-target="claude"]')
    page.wait_for_timeout(400)
    names = {}
    for fmt, expect in [("html_slide", "-slides.md"), ("html_report", "-report.md"),
                        ("html_print", "-print.md"), ("pptx_text", "-pptx.md"),
                        ("md_outline", "-prompt.md"), ("pphtml", "-pphtml.md"),
                        ("script_txt", "-script.txt")]:
        page.click(f'#fmtGrid [data-format="{fmt}"]')
        page.wait_for_timeout(300)
        names[fmt] = page.inner_text("#fileName")
        names[fmt + "_ok"] = names[fmt].endswith(expect)
    e["filenames"] = names

    # 9d) 발표 대본 다운로드 = .txt, 머리말은 마크다운이 아닌 텍스트
    with page.expect_download() as dl:
        page.click("#dlBtn")
    d = dl.value
    txt_path = SHOTS.parent / "downloads" / (d.suggested_filename or "out.txt")
    txt_path.parent.mkdir(exist_ok=True)
    d.save_as(str(txt_path))
    body = txt_path.read_text(encoding="utf-8")
    e["script_download"] = {"name": d.suggested_filename, "has_md_section": "## 3." in body,
                            "first_line": body.splitlines()[0][:60], "bytes": len(body.encode("utf-8"))}

    # 9e) SLIDESIGN v2.0 — 선언한 개수와 실제 항목 수, 말줄임·인쇄 규칙
    sp = page.evaluate("""() => {
        const P = window.SPS.SPEC;
        return { version: P.version, types: P.types.length, limits: P.limits.length, components: P.components.length,
                 motions: P.motions.length, tokens: P.motionTokens.length, pages: P.pages.length, donts: P.donts.length,
                 canvas: P.canvas.w + 'x' + P.canvas.h,
                 specRows: document.querySelectorAll('.spec-row').length,
                 facts: document.querySelectorAll('.spec-fact').length,
                 specNote: document.getElementById('specNote').textContent };
    }""")
    script_md = page.text_content("#mdOut") or ""
    e["spec"] = {"counts": sp, "script_has_block": "[설계 규격" in script_md,
                 "script_note": sp["specNote"]}
    page.click('#aiGrid [data-target="claude"]')
    page.wait_for_timeout(300)
    page.click('#fmtGrid [data-format="html_slide"]')
    page.wait_for_timeout(600)
    e["spec"]["note_html"] = page.inner_text("#specNote")
    e["spec"]["html_prompt"] = page.evaluate("""() => {
        const t = document.getElementById('mdOut').textContent || '';
        const i = t.indexOf('```text'); const j = t.indexOf('```', i + 7);
        return t.slice(i + 7, j);
    }""")
    pr = e["spec"]["html_prompt"]
    e["spec"]["has"] = {k: (k in pr) for k in [
        "[설계 규격 — SLIDESIGN.md v2.0 (universal-slides)]", "1280×720", "12열 그리드", "60-30-10",
        "display 56–64px", "title 34–36px", "metric 56–64px", "17px 미만 금지",
        "말줄임", "text-overflow:ellipsis", "18~24자", "26~32자", "45~70자", "12~24자",
        "구성 요소 9종", "엔진 12종", "모션 토큰 6값", "장 유형 10종", "하지 말 것 9",
        "prefers-reduced-motion", "@page{size:1280px 720px", "출처(#footer)", "자체 검수 — 9항목"]}
    e["spec"]["absent"] = {k: (k not in pr) for k in ["1600×900", "120px 이상", "카드 8개", "표 8행", "불릿 6개까지"]}
    e["spec"]["counts_in_text"] = page.evaluate("""() => {
        const P = window.SPS.SPEC;
        const t = document.getElementById('mdOut').textContent || '';
        const i = t.indexOf('```text'); const j = t.indexOf('```', i + 7);
        const pr = t.slice(i + 7, j);
        const sect = (head, next) => {
            const a = pr.indexOf(head); const b = pr.indexOf(next, a + 1);
            return pr.slice(a, b > a ? b : pr.length);
        };
        const comp = sect('· 구성 요소', '· 모션');
        const mot = sect('· 모션', '· 장 유형');
        const pag = sect('· 장 유형', '· 하지 말 것');
        const cnt = (body, names) => names.filter(n => body.indexOf(n) >= 0).length;
        return {
            components: cnt(comp, P.components.map(x => x[0])),
            motions: cnt(mot, P.motions.map(x => x[0])),
            pages: cnt(pag, P.pages.map(x => x[0])),
            donts: (sect('· 하지 말 것', '[내용 계약').match(/^\\d\\) /gm) || []).length,
            typeLines: (sect('· 타입', '· 부품별').match(/^- (display|title|subtitle|body|caption|metric) /gm) || []).length,
            limitLines: (sect('· 부품별', '· 구성 요소').match(/^- /gm) || []).length
        };
    }""")
    page.click('#aiGrid [data-target="gamma"]')
    page.wait_for_timeout(500)
    lite = page.text_content("#mdOut") or ""
    e["spec"]["lite"] = {"lite_block": "[설계 규격 — SLIDESIGN v2.0]" in lite,
                         "no_full_block": "[설계 규격 — SLIDESIGN.md v2.0 (universal-slides)]" not in lite,
                         "has_limits": "18~24자" in lite and "45~70자" in lite}
    page.click('#aiGrid [data-target="claude"]')
    page.wait_for_timeout(500)

    # 10) 복사 — 사이드 버튼을 눌러도 메인 버튼 문구는 그대로
    page.click('#fmtGrid [data-format="html_slide"]')
    page.wait_for_timeout(400)
    main_before = page.inner_text("#copyBtn")
    page.click("#copyBtn2")
    page.wait_for_timeout(400)
    e["copy_btn_isolation"] = {
        "main_before": main_before,
        "main_after": page.inner_text("#copyBtn"),
        "side_after": page.inner_text("#copyBtn2"),
    }
    clip = page.evaluate("() => navigator.clipboard.readText()")
    e["clipboard_chars"] = len(clip)
    e["clipboard_starts"] = clip[:60]
    e["clipboard_has_contract"] = "C1." in clip
    e["status_after_copy"] = page.inner_text("#status")
    nums_now = nums("#copyMeta")
    e["char_match"] = {
        "meta": nums_now,
        "clip": len(clip),
        "file_chars": len(page.text_content("#mdOut") or ""),
        "prompt_matches": bool(nums_now) and nums_now[0] == len(clip),
        "file_matches": len(nums_now) > 1 and nums_now[1] == len(page.text_content("#mdOut") or ""),
        "status_mentions_prompt": str(len(clip)) in page.inner_text("#status").replace(",", ""),
    }

    # 11) .md 다운로드
    with page.expect_download() as dl:
        page.click("#dlBtn")
    d = dl.value
    path = SHOTS.parent / "downloads" / (d.suggested_filename or "out.md")
    path.parent.mkdir(exist_ok=True)
    d.save_as(str(path))
    body = path.read_text(encoding="utf-8")
    e["download"] = {"name": d.suggested_filename, "bytes": len(body.encode("utf-8")),
                     "lines": body.count("\n") + 1, "has_prompt": "## 3. 프롬프트 전문" in body,
                     "saved": str(path)}

    # 12) NotebookLM — 두 갈래 출력 · HTML 잠금 · 외부 전송 안내
    page.click('#aiGrid [data-target="notebooklm"]')
    page.wait_for_timeout(700)
    e["nlm"] = {
        "box_visible": page.is_visible("#nlmBox"),
        "main_actions_hidden": page.is_hidden("#mainActions"),
        "disabled_formats": page.evaluate("""() => [...document.querySelectorAll('#fmtGrid .pick')].filter(b => b.getAttribute('aria-disabled') === 'true').map(b => b.dataset.format)"""),
        "notice_visible": page.is_visible("#nlmNotice"),
        "notice_text": page.inner_text("#nlmNotice"),
        "card_notice": page.inner_text('#aiGrid [data-target="notebooklm"] .pick-warn') if page.locator('#aiGrid [data-target="notebooklm"] .pick-warn').count() else "",
        "foot_note": page.inner_text("#footNote"),
        "src_has_sections": ("## 1. 한눈에 보기" in (page.text_content("#nlmSrcOut") or "")) and ("## 3. 덱 기획서 전문" in (page.text_content("#nlmSrcOut") or "")),
        "src_has_instr_section": "## 5. Studio 지시문" in (page.text_content("#nlmSrcOut") or ""),
        "instr": page.text_content("#nlmInstrOut") or "",
        "file": page.inner_text("#fileName"),
    }
    e["nlm"]["instr_sentences"] = len([s for s in e["nlm"]["instr"].strip().split(". ") if s.strip()])
    e["nlm"]["src_copy"] = None
    page.click("#nlmSrcCopy")
    page.wait_for_timeout(400)
    clip_src = page.evaluate("() => navigator.clipboard.readText()")
    e["nlm"]["src_copy"] = {"len": len(clip_src),
                            "matches_pre": len(clip_src) == len(page.text_content("#nlmSrcOut") or ""),
                            "btn": page.inner_text("#nlmSrcCopy")}
    page.click("#nlmInstrCopy")
    page.wait_for_timeout(400)
    clip_instr = page.evaluate("() => navigator.clipboard.readText()")
    e["nlm"]["instr_copy"] = {"equal": clip_instr == (page.text_content("#nlmInstrOut") or "").strip(),
                              "btn": page.inner_text("#nlmInstrCopy")}
    with page.expect_download() as dl:
        page.click("#nlmSrcDl")
    d = dl.value
    npath = SHOTS.parent / "downloads" / (d.suggested_filename or "nlm.md")
    d.save_as(str(npath))
    nbody = npath.read_text(encoding="utf-8")
    e["nlm"]["download"] = {"name": d.suggested_filename, "has_source": "NotebookLM 소스" in nbody,
                            "has_instr": "## 5. Studio 지시문" in nbody,
                            "bytes": len(nbody.encode("utf-8"))}
    # 12b) Claude로 돌아오면 원래대로
    page.click('#aiGrid [data-target="claude"]')
    page.wait_for_timeout(500)
    e["nlm"]["back_format"] = page.evaluate("""() => [...document.querySelectorAll('#fmtGrid .pick')].find(b => b.getAttribute('aria-checked') === 'true').dataset.format""")
    e["nlm"]["main_actions_back"] = page.is_visible("#mainActions")
    e["nlm"]["foot_note_back"] = page.inner_text("#footNote")

    e["console"] = logs
    page.screenshot(path=str(SHOTS / "e2e-final.png"), full_page=True)
    report["e2e"] = e
    ctx.close()


def run_nlm_mobile(browser):
    """390px에서 NotebookLM 패널을 펼친 상태의 가로 넘침·버튼 크기 확인."""
    ctx = browser.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=1)
    page = ctx.new_page()
    logs = []
    collect(page, logs)
    page.goto(BASE, wait_until="load")
    page.wait_for_timeout(800)
    page.click('#aiGrid [data-target="notebooklm"]')
    page.wait_for_timeout(700)
    m = metrics(page)
    page.screenshot(path=str(SHOTS / "nlm-mobile.png"), full_page=True)
    report["e2e"]["nlm_mobile"] = {
        "overflowPx": m["overflowPx"], "overflowing": m["overflowing"], "console": logs,
        "instr_visible": page.is_visible("#nlmInstrOut"),
    }
    ctx.close()


def run_decks(browser):
    """인터랙션 장면 100 + PPHTML-BD — 검색→선택→5줄 기획 반영→.md에 장면·PPHTML 지시문까지."""
    ctx = browser.new_context(viewport={"width": 1280, "height": 800}, device_scale_factor=1)
    page = ctx.new_page()
    logs = []
    collect(page, logs)
    page.goto(BASE, wait_until="load")
    page.wait_for_timeout(1000)
    d = {}

    # 원본 catalog.json 값이 그대로 들어왔는지 (지어낸 항목 0)
    d["data"] = page.evaluate("""() => {
        const K = window.DECK_DATA;
        return { total: K.total, decks: K.decks.length, fields: K.fields.length,
                 kinds: K.kinds.length, repo: K.repo, skill: K.skill,
                 per_field: K.fields.map(f => f.n),
                 complete: K.decks.every(x => x.scene && x.lost && x.view && x.web && x.pptm && x.titles.length),
                 scenes_unique: new Set(K.decks.map(x => x.scene)).size };
    }""")
    d["cards_first"] = page.locator(".dcard").count()
    d["field_chips"] = page.locator("#fieldChips .chip").count()
    d["total_label"] = page.inner_text("#sceneCount")

    # 검색·분야 필터·더 보기
    page.fill("#deckQ", "투표")
    page.wait_for_timeout(350)
    d["search_vote"] = page.locator(".dcard").count()
    page.fill("#deckQ", "지도")
    page.wait_for_timeout(350)
    d["search_map"] = page.locator(".dcard").count()
    page.fill("#deckQ", "없는장면검색어")
    page.wait_for_timeout(350)
    d["search_empty"] = page.is_visible("#deckEmpty")
    page.fill("#deckQ", "")
    page.wait_for_timeout(250)
    page.click('#fieldChips [data-field="I"]')
    page.wait_for_timeout(300)
    d["field_I"] = page.locator(".dcard").count()
    d["field_I_label"] = page.inner_text("#sceneCount")
    page.click('#fieldChips [data-field=""]')
    page.wait_for_timeout(250)
    before_more = page.locator(".dcard").count()
    page.click("#deckMore")
    page.wait_for_timeout(350)
    d["more"] = [before_more, page.locator(".dcard").count()]

    # 장면 선택 → 상세 패널·실제 예제 링크
    page.click('.dcard[data-deck="1"]')
    page.wait_for_timeout(400)
    d["pick"] = {
        "visible": page.is_visible("#scenePick"),
        "badge": page.inner_text("#spBadge"),
        "title": page.inner_text("#spTitle"),
        "scene": page.input_value("#interaction"),
        "kinds": page.locator("#spKinds .dkind").count(),
        "lost": page.inner_text("#spLost"),
        "view": page.get_attribute("#spView", "href"),
        "pptm": page.get_attribute("#spPptm", "href"),
        "web": page.get_attribute("#spWeb", "href"),
        "rel": page.get_attribute("#spView", "rel"),
    }

    # 5줄 기획 반영 → 되돌리기
    page.click("#spApply")
    page.wait_for_timeout(400)
    d["apply"] = {
        "who": page.input_value("#briefWho"), "first": page.input_value("#briefFirst"),
        "order": page.input_value("#briefOrder"), "count": page.inner_text("#planCount"),
        "status": page.inner_text("#spStatus"), "undo_visible": page.is_visible("#spUndo"),
    }
    page.click("#spUndo")
    page.wait_for_timeout(350)
    d["undo"] = {"who": page.input_value("#briefWho"), "first": page.input_value("#briefFirst"),
                  "hidden": page.is_hidden("#spUndo"), "count": page.inner_text("#planCount")}
    page.click("#spApply")
    page.wait_for_timeout(300)

    # PPHTML-BD 형식 → 지시문·파일명·자체 검수 개수
    page.fill("#title", "2026년 감사 결과 보고")
    page.click('#fmtGrid [data-format="pphtml"]')
    page.wait_for_timeout(700)
    d["pphtml"] = {
        "box": page.is_visible("#pphtmlBox"),
        "checked": page.evaluate("""() => document.querySelector('#fmtGrid [data-format=\"pphtml\"]').getAttribute('aria-checked')"""),
        "file": page.inner_text("#fileName"),
        "note": page.inner_text("#specNote"),
        "fmt_note": page.inner_text("#fmtNote"),
    }
    md = page.text_content("#mdOut") or ""
    d["md"] = {k: (k in md) for k in [
        "[인터랙션 장면 — 발표 장르 100 레퍼런스에서 고른 장면]",
        "[인터랙션 요구 — 이 장은 가만히 있으면 안 된다]",
        "krocean.github.io/ppt-html-100-decks/view.html?d=001-pilates-loan-plan",
        "[배포 · PPHTML-BD — PowerPoint 안에서 움직이는 HTML]",
        "pptHtml.next() / prev() / gotoSlide(n)",
        "html2ppt.ps1", "smooth.ps1", "page_slide_NN.png",
        "출력 전 자체 검수 — 12항목", "| 인터랙션 장면 |", "| 배포 형식 | PPHTML-BD",
    ]}
    d["md_checks"] = page.evaluate("""() => {
        const t = document.getElementById('mdOut').textContent || '';
        const i = t.indexOf('```text'); const j = t.indexOf('```', i + 7);
        const pr = t.slice(i + 7, j);
        return { has_interaction_block: pr.indexOf('[인터랙션 요구 — 이 장은 가만히 있으면 안 된다]') >= 0,
                 has_truth: pr.indexOf('정지 슬라이드로 두면 잃는 것') >= 0,
                 has_scene_url: pr.indexOf('https://krocean.github.io/ppt-html-100-decks/view.html?d=') >= 0,
                 has_pphtml: pr.indexOf('[배포 · PPHTML-BD') >= 0,
                 pphtml_items: pr.slice(pr.indexOf('[배포 · PPHTML-BD'), pr.indexOf('[디자인 —', pr.indexOf('[배포 · PPHTML-BD'))).split(String.fromCharCode(10)).filter(l => l[0] >= '0' && l[0] <= '9' && (l[1] === ')' || (l[1] >= '0' && l[1] <= '9' && l[2] === ')'))).length,
                 has_layout: pr.indexOf('[레이아웃 규격') >= 0,
                 scene_after_brief: pr.indexOf('[5줄 기획') < pr.indexOf('[인터랙션 장면') };
    }""")
    d["chars"] = page.inner_text("#mdCount")

    # 해제 → 프롬프트에서 장면 블록만 빠지고 PPHTML 지시문은 남는다
    page.click("#spClear")
    page.wait_for_timeout(400)
    md2 = page.text_content("#mdOut") or ""
    d["clear"] = {"panel_hidden": page.is_hidden("#scenePick"),
                  "scene_gone": "[인터랙션 장면 — 발표 장르 100" not in md2,
                  "pphtml_still": "[배포 · PPHTML-BD" in md2,
                  "interaction_cleared": page.input_value("#interaction") == ""}
    d["console"] = logs
    page.screenshot(path=str(SHOTS / "decks-1280.png"), full_page=True)
    report["e2e"]["decks"] = d
    ctx.close()


def run_decks_mobile(browser):
    """390px에서 장면을 고른 상태 — 가로 넘침 0·버튼 크기 확인."""
    ctx = browser.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=1)
    page = ctx.new_page()
    logs = []
    collect(page, logs)
    page.goto(BASE, wait_until="load")
    page.wait_for_timeout(900)
    page.click('.dcard[data-deck="8"]')
    page.wait_for_timeout(400)
    page.click("#spApply")
    page.wait_for_timeout(300)
    m = metrics(page)
    small = page.evaluate("""() => [...document.querySelectorAll('#scenePick .btn, #scenePick a.btn')]
        .map(b => { const r = b.getBoundingClientRect(); return Math.round(r.height); })""")
    page.screenshot(path=str(SHOTS / "decks-390.png"), full_page=True)
    report["e2e"]["decks_mobile"] = {"overflowPx": m["overflowPx"], "overflowing": m["overflowing"],
                                     "console": logs, "panel": page.is_visible("#scenePick"),
                                     "btn_heights": small}
    ctx.close()


def capture_pphtml_shots(browser):
    """대표 스크린샷 — 장면을 고르고 PPHTML-BD로 내보내는 화면 (1280×800 · 390×844)."""
    for name, w, h in [("1280x800", 1280, 800), ("390x844", 390, 844)]:
        ctx = browser.new_context(viewport={"width": w, "height": h}, device_scale_factor=1)
        page = ctx.new_page()
        logs = []
        collect(page, logs)
        page.goto(BASE, wait_until="load")
        page.wait_for_timeout(1000)
        page.fill("#title", "2026년 감사 결과 보고")
        page.click('.dcard[data-deck="3"]')
        page.wait_for_timeout(400)
        page.click("#spApply")
        page.click('#fmtGrid [data-format="pphtml"]')
        page.wait_for_timeout(500)
        # 섹션 머리부터 (sticky 헤더 64px 아래로)
        page.evaluate("() => { const el = document.getElementById('sec-scene'); window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 64); }")
        page.wait_for_timeout(400)
        path = OUT / ("slide-prompt-pphtml-%s.png" % name)
        page.screenshot(path=str(path))
        # 고른 장면 상세
        page.evaluate("() => { const el = document.getElementById('scenePick'); window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 84); }")
        page.wait_for_timeout(350)
        page.screenshot(path=str(SHOTS / ("scene-pick-%s.png" % name)))
        # PPHTML-BD 내보내기 패널
        page.evaluate("() => { const el = document.getElementById('sec-export'); window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 64); }")
        page.wait_for_timeout(350)
        page.screenshot(path=str(SHOTS / ("pphtml-export-%s.png" % name)))
        report["e2e"].setdefault("shots", {})[name] = {"file": str(path), "console": logs}
        ctx.close()


def run_palette_layout(browser):
    """6단 램프 팔레트 22종 · 레이아웃 기준 프리셋 4종 — 선택 → .md 반영 → 해제."""
    ctx = browser.new_context(viewport={"width": 1280, "height": 800}, device_scale_factor=1)
    page = ctx.new_page()
    logs = []
    collect(page, logs)
    page.goto(BASE, wait_until="load")
    page.wait_for_timeout(900)
    r = {}
    r["data"] = page.evaluate("""() => {
        const P = window.SPS_PALETTES;
        const roles = ['bg','surface','ink','accent','tint','deep'];
        return { count: P.count, palettes: P.palettes.length,
                 ui: P.palettes.filter(p => p.group === 'ui').length,
                 nature: P.palettes.filter(p => p.group === 'nature').length,
                 unique: new Set(P.palettes.map(p => p.id)).size,
                 allHex: P.palettes.every(p => p.ramp.length >= 6 && roles.every(k => /^#[0-9A-Fa-f]{6}$/.test(p.roles[k]))),
                 allRampHex: P.palettes.every(p => p.ramp.every(h => /^#[0-9A-Fa-f]{6}$/.test(h))),
                 names: P.palettes.map(p => p.name) };
    }""")
    r["cards"] = page.locator(".pal-card").count()
    r["layout_cards"] = page.locator(".lay-card").count()
    page.click('#palGroupChips [data-palgroup="nature"]')
    page.wait_for_timeout(250)
    r["nature_cards"] = page.locator(".pal-card").count()
    page.click('#palGroupChips [data-palgroup=""]')
    page.wait_for_timeout(250)
    pal = page.evaluate("() => window.SPS_PALETTES.palettes.find(p => p.id === 'pink-hibiscus')")
    page.click('.pal-card[data-pal="pink-hibiscus"]')
    page.wait_for_timeout(500)
    md = page.text_content("#mdOut") or ""
    r["selected"] = {
        "detail": page.is_visible("#palDetail"), "name": page.inner_text("#palDetailName"),
        "count": page.inner_text("#paletteCount"),
        "block": "[팔레트 — 6단 램프: Pink Hibiscus" in md,
        "role_rows": all(("`" + pal["roles"][k] + "`") in md for k in ("bg", "surface", "ink", "accent", "tint", "deep")),
        "role_labels": all(t in md for t in ("배경 (background)", "서피스 (surface)", "잉크 (ink)", "강조 (accent)", "틴트 (tint)", "딥 (deep)")),
        "meta": ("- 팔레트: Pink Hibiscus" in md),
        "selected_card": page.locator('.pal-card[data-pal="pink-hibiscus"]').get_attribute("aria-selected"),
    }
    fr = page.frame_locator("#pv")
    r["preview_bg"] = fr.locator("html").evaluate("el => getComputedStyle(el).getPropertyValue('--bg').trim()")
    lays = {"decision": "Needs you N", "timing": "●●●○", "ring": "자리별 박스", "steps": "3점 스텝"}
    got = {}
    for k, needle in lays.items():
        page.click('#layoutGrid [data-layout="%s"]' % k)
        page.wait_for_timeout(280)
        m = page.text_content("#mdOut") or ""
        got[k] = [needle in m and "[레이아웃 기준 프리셋" in m,
                  page.locator('#layoutGrid [data-layout="%s"]' % k).get_attribute("aria-pressed")]
    r["layouts"] = got
    md4 = page.text_content("#mdOut") or ""
    r["layout_count_4"] = "[레이아웃 기준 프리셋 — 2026-12-26 검증 4종]" in md4
    for k in lays:
        page.click('#layoutGrid [data-layout="%s"]' % k)
        page.wait_for_timeout(150)
    page.click("#palClear")
    page.wait_for_timeout(400)
    md0 = page.text_content("#mdOut") or ""
    r["cleared"] = {
        "palette_gone": "[팔레트 —" not in md0,
        "layout_gone": "[레이아웃 기준 프리셋" not in md0,
        "count": page.inner_text("#paletteCount"),
    }
    r["preview_bg_cleared"] = fr.locator("html").evaluate("el => getComputedStyle(el).getPropertyValue('--bg').trim()")
    r["console"] = logs
    page.screenshot(path=str(SHOTS / "palette-layout-1280.png"), full_page=True)
    report["e2e"]["palette_layout"] = r
    ctx.close()


def run_palette_layout_mobile(browser):
    """390px에서 팔레트·레이아웃을 고른 상태 — 가로 넘침 0 · 콘솔 0."""
    ctx = browser.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=1)
    page = ctx.new_page()
    logs = []
    collect(page, logs)
    page.goto(BASE, wait_until="load")
    page.wait_for_timeout(900)
    page.click('.pal-card[data-pal="glacier-blue"]')
    page.wait_for_timeout(300)
    page.click('#layoutGrid [data-layout="timing"]')
    page.wait_for_timeout(300)
    m = metrics(page)
    heights = page.evaluate("""() => [...document.querySelectorAll('#palGrid .pal-card, #layoutGrid .lay-card, #palClear')].slice(0, 6).map(b => Math.round(b.getBoundingClientRect().height))""")
    page.screenshot(path=str(SHOTS / "palette-layout-390.png"), full_page=True)
    report["e2e"]["palette_layout_mobile"] = {"overflowPx": m["overflowPx"], "overflowing": m["overflowing"],
                                              "console": logs, "detail": page.is_visible("#palDetail"), "heights": heights}
    ctx.close()


def judge():
    ok = True
    for name, v in report["viewports"].items():
        m = v["metrics"]
        line = f"[{name} {v['w']}x{v['h']}] 넘침 {m['overflowPx']}px · 콘솔 {len(v['console'])} · 테마카드 {m['themeCards']} · 파일 {m['mdChars']}자 · 미리보기bg {v['preview']['bg']}"
        print(line)
        a = v.get("actions") or {}
        print(f"   ↳ 조작: 테마 {a.get('theme')} · 복사 {a.get('clip_chars')}자(spec {a.get('clip_has_spec')}) · 파일 {a.get('file')}(spec {a.get('file_has_spec')}) · 콘솔 {len(a.get('console') or [])}")
        if not (a.get("selected") == "true" and a.get("clip_chars", 0) > 5000 and a.get("clip_has_spec")
                and (a.get("file") or "").endswith(".md") and a.get("file_has_spec") and not a.get("console")):
            ok = False
            print("   ↳ 조작 실패:", a)
        if m["overflowPx"] > 0 or v["console"]:
            ok = False
            print("   ↳ 넘침 요소:", m["overflowing"])
            print("   ↳ 콘솔:", v["console"][:3])
    e = report["e2e"]
    checks = {
        "검색(다크) 결과 있음": e["search_dark_count"] > 0,
        "KITECH 검색 = 1": e["search_kitech_count"] == 1,
        "카테고리 필터": e["cat_luxury_count"] > 0,
        "스타일 필터": e["style_neon_count"] > 0,
        "다크만 필터": e["dark_only_count"] > 0 and e["dark_only_all_dark"],
        "검색 동의어(파랑=블루)": e["syn_blue"]["파랑"] > 0 and e["syn_blue"]["파랑"] == e["syn_blue"]["블루"],
        "검색 동의어(어두운>0)": e["syn_dark"]["어두운"] > 0,
        "테마 선택 → 미리보기 배경 일치": e["preview_bg_matches"],
        "테마 link 하나만 유지": e["preview_theme_links"] == 1 and e["preview_bg_after_back"].lower() == "#ffffff",
        "장 넘김": e["preview_slide_after_next"].startswith("2"),
        "5줄 기획 5/5": "5/5" in e["brief_count"],
        "표 셀 파이프 이스케이프": e["table_escape"]["topic_row"] and e["table_escape"]["brief_row"] and not e["table_escape"]["raw_pipe_cell"],
        "느낌 통역 3줄 이상": e["feel_lines"] >= 3,
        "느낌 반영(밀도=여백)": e["feel_applied_density"] == "light",
        "글자 수 즉시 갱신": e["chars_update"]["changed"],
        "대상 AI 5종 모두 계약·토큰 포함": all(v["has_contract"] and v["has_tokens"] and v["has_brief"] and v["has_12"] for v in e["ai"].values()),
        "Gamma 안내문 = 허용 형식": all(e["gamma_note_formats"].values()),
        "Gamma 발표 대본 열림·HTML 잠김": e["gamma_script_enabled"] and e["gamma_script_checked"] == "true" and e["gamma_html_locked"] != "true",
        "Gamma는 HTML 없이 개요": e["gamma_no_html"],
        "Gamma 파일명 -script.txt": e["gamma_filename"].endswith("-script.txt"),
        "형식별 파일명·확장자 7종": all(v for k, v in e["filenames"].items() if not k.endswith("_ok")),
        "발표 대본 다운로드 = .txt": e["script_download"]["name"].endswith(".txt") and not e["script_download"]["has_md_section"],
        "사이드 복사 버튼 문구 격리": e["copy_btn_isolation"]["main_before"] == e["copy_btn_isolation"]["main_after"] and "복사됨" in e["copy_btn_isolation"]["side_after"],
        "복사 클립보드": e["clipboard_chars"] > 3000 and e["clipboard_has_contract"],
        "복사 글자 수 = 실제": e["char_match"]["prompt_matches"] and e["char_match"]["file_matches"] and e["char_match"]["status_mentions_prompt"],
        ".md 다운로드": e["download"]["bytes"] > 4000 and e["download"]["has_prompt"],
        "더 보기 48→96": e["more_shown"] == [48, 96],
        "프리셋(사업 계획 12장)": e["preset"]["slides"] == "12" and e["preset"]["who"].startswith("경영진"),
        "Claude 복귀 시 16:9 HTML": e["nlm"]["back_format"] == "html_slide",
        "NotebookLM 두 갈래 출력": e["nlm"]["box_visible"] and e["nlm"]["main_actions_hidden"]
                                    and e["nlm"]["src_has_sections"] and e["nlm"]["src_has_instr_section"],
        "NotebookLM HTML 형식 잠금": sorted(e["nlm"]["disabled_formats"]) == ["html_print", "html_report", "html_slide", "pphtml"],
        "NotebookLM 지시문 1~3문장": 1 <= e["nlm"]["instr_sentences"] <= 3,
        "NotebookLM 외부 전송 안내": ("전송·저장" in e["nlm"]["notice_text"]) and ("Google 계정" in e["nlm"]["foot_note"])
                                     and ("Google 계정" in e["nlm"]["card_notice"]),
        "NotebookLM 소스 복사": e["nlm"]["src_copy"]["matches_pre"] and "복사됨" in e["nlm"]["src_copy"]["btn"],
        "NotebookLM 지시문 복사": e["nlm"]["instr_copy"]["equal"],
        "NotebookLM 소스 .md 다운로드": e["nlm"]["download"]["name"].endswith("-prompt.md") and e["nlm"]["download"]["has_source"] and e["nlm"]["download"]["has_instr"],
        "Claude 복귀 시 작업 영역 복원": e["nlm"]["main_actions_back"],
        "390px NotebookLM 패널 넘침 0": e["nlm_mobile"]["overflowPx"] == 0 and not e["nlm_mobile"]["console"],
        "v2.0 개수 = 실제 항목 수": (e["spec"]["counts"]["types"] == 6 and e["spec"]["counts"]["limits"] == 6
                                      and e["spec"]["counts"]["components"] == 9 and e["spec"]["counts"]["motions"] == 12
                                      and e["spec"]["counts"]["tokens"] == 6 and e["spec"]["counts"]["pages"] == 10
                                      and e["spec"]["counts"]["donts"] == 9 and e["spec"]["counts"]["canvas"] == "1280x720"),
        "v2.0 화면 패널 = SPEC": e["spec"]["counts"]["specRows"] == 12 and e["spec"]["counts"]["facts"] == 11
                                    and "1280×720" in e["spec"]["note_html"],
        "v2.0 규격 문구 전부": all(e["spec"]["has"].values()),
        "v2.0 이전 수치 없음": all(e["spec"]["absent"].values()),
        "v2.0 본문 항목 수 일치": e["spec"]["counts_in_text"] == {"components": 9, "motions": 12, "pages": 10,
                                     "donts": 9, "typeLines": 6, "limitLines": 6},
        "v2.0 요약본(개요 AI)": e["spec"]["lite"]["lite_block"] and e["spec"]["lite"]["no_full_block"] and e["spec"]["lite"]["has_limits"],
        "대본 TXT에는 규격 없음": (not e["spec"]["script_has_block"]) and "대본만" in e["spec"]["script_note"],
        "E2E 콘솔 에러/경고 0": len(e["console"]) == 0,
        # ── 인터랙션 장면 100 (ppt-html-100-decks) ──
        "장면 데이터 100 · 10분야 · 장면 중복 없음": (
            e["decks"]["data"]["total"] == 100 and e["decks"]["data"]["decks"] == 100
            and e["decks"]["data"]["fields"] == 10 and e["decks"]["data"]["per_field"] == [10] * 10
            and e["decks"]["data"]["complete"] and e["decks"]["data"]["scenes_unique"] == 100
            and e["decks"]["data"]["repo"].endswith("ppt-html-100-decks")
            and e["decks"]["data"]["skill"].endswith("PPHTML-BD")),
        "장면 카드 9개 · 분야 칩 11개(전체+10)": (e["decks"]["cards_first"] == 9
            and e["decks"]["field_chips"] == 11 and "100" in e["decks"]["total_label"]),
        "장면 검색·분야 필터·더 보기": (e["decks"]["search_vote"] > 0 and e["decks"]["search_map"] > 0
            and e["decks"]["search_empty"] and e["decks"]["field_I"] == 9 and e["decks"]["field_I_label"].startswith("10 / 100") and e["decks"]["more"] == [9, 18]),
        "장면 선택 → 상세 패널·3개 링크": (e["decks"]["pick"]["visible"] and e["decks"]["pick"]["kinds"] > 0
            and e["decks"]["pick"]["badge"].startswith("A · 창업·투자")
            and e["decks"]["pick"]["view"] == "https://krocean.github.io/ppt-html-100-decks/view.html?d=001-pilates-loan-plan"
            and e["decks"]["pick"]["pptm"].endswith("001-pilates-loan-plan.pptm")
            and e["decks"]["pick"]["web"].endswith("001-pilates-loan-plan.html")
            and e["decks"]["pick"]["rel"] == "noopener"
            and len(e["decks"]["pick"]["scene"]) > 60 and len(e["decks"]["pick"]["lost"]) > 20),
        "5줄 기획 반영 = 3/5 · 되돌리기": ("5/5" not in e["decks"]["apply"]["count"]
            and "3/5" in e["decks"]["apply"]["count"] and e["decks"]["apply"]["first"]
            and e["decks"]["apply"]["undo_visible"] and e["decks"]["undo"]["hidden"]
            and e["decks"]["undo"]["who"] == "" and e["decks"]["undo"]["first"] == ""),
        "PPHTML 형식 = .pptm + .html 지시문": (e["decks"]["pphtml"]["box"] and e["decks"]["pphtml"]["checked"] == "true"
            and e["decks"]["pphtml"]["file"].endswith("-pphtml.md") and "PPHTML-BD" in e["decks"]["pphtml"]["note"]
            and all(e["decks"]["md"].values())),
        ".md 인터랙션 장면 · 요구 · PPHTML 본문": (e["decks"]["md_checks"]["has_interaction_block"]
            and e["decks"]["md_checks"]["has_truth"] and e["decks"]["md_checks"]["has_scene_url"]
            and e["decks"]["md_checks"]["has_pphtml"] and e["decks"]["md_checks"]["pphtml_items"] == 10
            and e["decks"]["md_checks"]["has_layout"] and e["decks"]["md_checks"]["scene_after_brief"]),
        "장면 해제 → 장면 블록만 제거": (e["decks"]["clear"]["panel_hidden"] and e["decks"]["clear"]["scene_gone"]
            and e["decks"]["clear"]["pphtml_still"] and e["decks"]["clear"]["interaction_cleared"]),
        "장면 E2E 콘솔 0 · 390px 넘침 0": (not e["decks"]["console"] and e["decks_mobile"]["overflowPx"] == 0
            and not e["decks_mobile"]["console"] and e["decks_mobile"]["panel"]
            and all(h >= 32 for h in e["decks_mobile"]["btn_heights"])),
        # ── 22종 6단 램프 팔레트 · 레이아웃 기준 프리셋 (2026-12-26) ──
        "팔레트 22종 (UI 16 · 자연 6 · 역할 HEX 유효)": (
            e["palette_layout"]["data"]["count"] == 22 and e["palette_layout"]["data"]["palettes"] == 22
            and e["palette_layout"]["data"]["ui"] == 16 and e["palette_layout"]["data"]["nature"] == 6
            and e["palette_layout"]["data"]["unique"] == 22 and e["palette_layout"]["data"]["allHex"]
            and e["palette_layout"]["data"]["allRampHex"]),
        "팔레트 카드 22 · 자연 필터 6 · 레이아웃 카드 4": (e["palette_layout"]["cards"] == 22
            and e["palette_layout"]["nature_cards"] == 6 and e["palette_layout"]["layout_cards"] == 4),
        "팔레트 선택 → .md 역할 HEX 표 · 상세 · 프리뷰": (e["palette_layout"]["selected"]["detail"]
            and e["palette_layout"]["selected"]["name"] == "Pink Hibiscus" and e["palette_layout"]["selected"]["block"]
            and e["palette_layout"]["selected"]["role_rows"] and e["palette_layout"]["selected"]["role_labels"]
            and e["palette_layout"]["selected"]["meta"] and e["palette_layout"]["selected"]["selected_card"] == "true"
            and e["palette_layout"]["preview_bg"].lower() == "#ffe4f1"),
        "레이아웃 프리셋 4종 → .md 블록": (all(v[0] and v[1] == "true" for v in e["palette_layout"]["layouts"].values())
            and e["palette_layout"]["layout_count_4"]),
        "팔레트·레이아웃 해제 → 블록 제거": (e["palette_layout"]["cleared"]["palette_gone"]
            and e["palette_layout"]["cleared"]["layout_gone"] and e["palette_layout"]["cleared"]["count"] == "기본 · 테마 색"),
        "팔레트·레이아웃 콘솔 0 · 390px 넘침 0": (not e["palette_layout"]["console"]
            and e["palette_layout_mobile"]["overflowPx"] == 0 and not e["palette_layout_mobile"]["console"]
            and e["palette_layout_mobile"]["detail"]),
    }
    print("\nE2E")
    for k, v in checks.items():
        print(("  ✓ " if v else "  ✗ ") + k)
        ok = ok and v
    report["checks"] = checks

    st = {}
    print("\n정적(파일) 검사")
    for k, v in report["static"].items():
        print(("  ✓ " if v else "  ✗ ") + k)
        st[k] = v
        ok = ok and v
    print("\nHTTP(라이브) 검사" if LIVE else "\nHTTP 검사 (로컬 모드 — 생략)")
    for k, v in report["http"].items():
        print(("  ✓ " if v else "  ✗ ") + k)
        st["http:" + k] = v
        if LIVE:
            ok = ok and v
    report["checks"].update(st)
    return ok


def main():
    static_checks()
    http_checks()
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=os.environ.get("SPS_CHROME") or None,
                                    args=["--font-render-hinting=none"])
        for name, w, h in VIEWPORTS:
            run_static(browser, name, w, h)
            run_actions(browser, name, w, h)
        run_e2e(browser)
        run_nlm_mobile(browser)
        run_decks(browser)
        run_decks_mobile(browser)
        run_palette_layout(browser)
        run_palette_layout_mobile(browser)
        capture_pphtml_shots(browser)
        capture_spec_shot(browser)
        browser.close()

    ok = judge()
    report["ok"] = ok
    (ROOT / "report.json").write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")
    print("\n전체:", "통과" if ok else "실패", "→", ROOT / "report.json")
    return 0 if ok else 1


if __name__ == "__main__":
    sys.exit(main())
