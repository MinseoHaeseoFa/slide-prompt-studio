#!/usr/bin/env python3
"""SlidePrompt Studio 3해상도 실측 검수 (Playwright / Chromium).

- 390×844 · 800×900 · 1280×800 전수 촬영 + 가로 넘침 0 + 콘솔 에러 0
- E2E: 테마 검색·필터·선택 → 미리보기 반영, 대상 AI 변경 → .md 변경,
       느낌 말 통역 → 반영, 5줄 기획 반영, 복사, .md 다운로드
결과: shots/ 과 report.json
"""
import json
import os
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright

BASE = os.environ.get("SPS_BASE", "http://127.0.0.1:8791/")
ROOT = Path(__file__).resolve().parents[1]
SHOTS = ROOT / "shots"
SHOTS.mkdir(exist_ok=True)

VIEWPORTS = [
    ("mobile", 390, 844),
    ("fold", 800, 900),
    ("desktop", 1280, 800),
]

report = {"base": BASE, "viewports": {}, "e2e": {}, "console": [], "errors": []}


def collect(page, bucket):
    page.on("console", lambda m: bucket.append({"type": m.type, "text": m.text}) if m.type in ("error",) else None)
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
    # 미리보기 iframe 내부 확인
    fr = page.frame_locator("#pv")
    slide_bg = fr.locator("html").evaluate("el => getComputedStyle(el).getPropertyValue('--bg').trim()")
    slide_h1 = fr.locator("#pvTitle").inner_text()
    report["viewports"][name] = {"w": w, "h": h, "metrics": m, "console": logs,
                                 "preview": {"bg": slide_bg, "h1": slide_h1}}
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
    page.wait_for_timeout(900)
    th = page.evaluate("() => window.THEME_DATA.themes.find(t => t.id === 'g189')")
    fr = page.frame_locator("#pv")
    bg = fr.locator("html").evaluate("el => getComputedStyle(el).getPropertyValue('--bg').trim()")
    e["selected_theme"] = {"name": page.inner_text("#pvName"), "expected_bg": th["bg"], "preview_bg": bg}
    e["preview_bg_matches"] = bg.lower() == th["bg"].lower()
    page.screenshot(path=str(SHOTS / "e2e-theme-selected.png"))

    # 5) 미리보기 장 넘김
    page.click("#pvNext")
    page.wait_for_timeout(400)
    e["preview_slide_after_next"] = page.inner_text("#pvIdx")

    # 5b) 상황 프리셋
    page.select_option("#preset", "plan")
    page.wait_for_timeout(300)
    e["preset"] = {"slides": page.input_value("#slides"), "who": page.input_value("#briefWho"),
                   "purpose": page.input_value("#purpose")}

    # 6) 5줄 기획 + 주제
    page.fill("#title", "2026년 4분기 품질 개선 성과 보고")
    page.fill("#briefWho", "본부장·임원 · 예산 승인")
    page.fill("#briefFirst", "불량률을 절반으로 - 상세 보기")
    page.fill("#briefOrder", "개요, 성과, 비교, 계획")
    page.fill("#briefStyle", "남색 하나, 고딕, 은은한 페이드")
    page.fill("#briefDrop", "그라데이션, 영문 꼬리표")
    page.wait_for_timeout(300)
    e["brief_count"] = page.inner_text("#planCount")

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

    # 9) 대상 AI 5종 전부 .md 생성 확인
    ai = {}
    for tid in ["claude", "chatgpt", "gemini", "gamma", "markdown"]:
        page.click(f'#aiGrid [data-target="{tid}"]')
        page.wait_for_timeout(350)
        md = page.locator("#mdOut").text_content() or ""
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
    # 9b) Gamma는 HTML 금지 · Claude로 돌아오면 16:9 HTML로 복귀
    page.click('#aiGrid [data-target="gamma"]')
    page.wait_for_timeout(300)
    gmd = page.locator("#mdOut").text_content() or ""
    e["gamma_no_html"] = ("<section class=" not in gmd) and ("Gamma 테마" in gmd)
    page.click('#aiGrid [data-target="claude"]')
    page.wait_for_timeout(300)
    e["back_to_html"] = page.evaluate("() => [...document.querySelectorAll('#fmtGrid .pick')].find(b => b.getAttribute('aria-checked') === 'true').dataset.format")
    page.screenshot(path=str(SHOTS / "e2e-md.png"))

    # 10) 복사
    page.click("#copyBtn2")
    page.wait_for_timeout(500)
    clip = page.evaluate("() => navigator.clipboard.readText()")
    e["clipboard_chars"] = len(clip)
    e["clipboard_starts"] = clip[:60]
    e["clipboard_has_contract"] = "C1." in clip
    e["status_after_copy"] = page.inner_text("#status")

    # 11) 다운로드
    page.click('#aiGrid [data-target="claude"]')
    page.wait_for_timeout(300)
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
    e["console"] = logs
    page.screenshot(path=str(SHOTS / "e2e-final.png"), full_page=True)
    report["e2e"] = e
    ctx.close()


def main():
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=os.environ.get("SPS_CHROME") or None,
                                    args=["--font-render-hinting=none"])
        for name, w, h in VIEWPORTS:
            run_static(browser, name, w, h)
        run_e2e(browser)
        browser.close()

    # 판정
    ok = True
    for name, v in report["viewports"].items():
        m = v["metrics"]
        line = f"[{name} {v['w']}x{v['h']}] 넘침 {m['overflowPx']}px · 콘솔에러 {len(v['console'])} · 테마카드 {m['themeCards']} · .md {m['mdChars']}자 · 미리보기bg {v['preview']['bg']}"
        print(line)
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
        "테마 선택 → 미리보기 배경 일치": e["preview_bg_matches"],
        "장 넘김": e["preview_slide_after_next"].startswith("2"),
        "5줄 기획 5/5": "5/5" in e["brief_count"],
        "느낌 통역 3줄 이상": e["feel_lines"] >= 3,
        "느낌 반영(밀도=여백)": e["feel_applied_density"] == "light",
        "대상 AI 5종 모두 계약·토큰 포함": all(v["has_contract"] and v["has_tokens"] and v["has_brief"] and v["has_12"] for v in e["ai"].values()),
        "복사 클립보드": e["clipboard_chars"] > 3000 and e["clipboard_has_contract"],
        ".md 다운로드": e["download"]["bytes"] > 4000 and e["download"]["has_prompt"],
        "더 보기 48→96": e["more_shown"] == [48, 96],
        "프리셋(사업 계획 12장)": e["preset"]["slides"] == "12" and e["preset"]["who"].startswith("경영진"),
        "Gamma는 HTML 없이 개요": e["gamma_no_html"],
        "Claude 복귀 시 16:9 HTML": e["back_to_html"] == "html_slide",
        "E2E 콘솔 에러 0": len(e["console"]) == 0,
    }
    print("\nE2E")
    for k, v in checks.items():
        print(("  ✓ " if v else "  ✗ ") + k)
        ok = ok and v
    report["checks"] = checks
    report["ok"] = ok
    (ROOT / "report.json").write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")
    print("\n전체:", "통과" if ok else "실패", "→", ROOT / "report.json")
    return 0 if ok else 1


if __name__ == "__main__":
    sys.exit(main())
