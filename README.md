# 🎨 SlidePrompt Studio

슬라이드 테마 317종과 **발표 장르 100가지의 결정적 인터랙션 장면**을 눈으로 고르고, **SLIDESIGN v2.0**(1280×720 범용 16:9 규격)과 **PPHTML-BD**(PowerPoint 안에서 움직이는 HTML·`.pptm`) 지시문을 담은 **완성 `.md` 프롬프트**를 만들어 **Claude · ChatGPT · Gemini · Gamma/Genspark · 범용 Markdown · NotebookLM**에 그대로 붙여넣는 정적 웹앱입니다.

- 빌드 도구·서버·API 키가 필요 없습니다. `index.html`을 열면 끝입니다.
- 모든 계산(테마 필터·미리보기·프롬프트 생성)은 브라우저 안에서만 일어납니다. 입력한 내용은 저장·전송하지 않습니다.
- 테마 317종은 옴니덱(OmniDeck Studio)에서 검증한 실제 테마 데이터(`themes.json` 217 + `themes_gift100.json` 100)와 테마 CSS를 그대로 씁니다.
- 인터랙션 장면 100종은 [Krocean/ppt-html-100-decks](https://github.com/Krocean/ppt-html-100-decks)의 `catalog.json`(release v1.0)을 그대로 옮겼습니다 — 제목·장르·장면·잃는 것·예제 주소를 지어내지 않고 원본 값만 씁니다. 만드는 도구는 [Krocean/PPHTML-BD](https://github.com/Krocean/PPHTML-BD)(MIT)입니다.
- 상단 헤더 오른쪽 **`🏡 쿠사리 빌리지`** — 모(母)사이트 쿠사리 빌리지(https://kusari-village.vercel.app/)로 돌아가는 링크입니다. 화면 폭 480px 이하에서는 `🏡 빌리지`로 줄어 브랜드명과 `사용법` 버튼을 밀어내지 않습니다.

## 화면 (v2.1)

| 단계 | 내용 |
| --- | --- |
| 1 · 스타일 고르기 | 317종 검색 · 묶음(전체 317 / 옴니덱 기본 216 / 디자인 시스템 100 / KITECH 1) · 카테고리 17 · 스타일 37 · 다크만. 고르면 오른쪽(휴대폰은 위) 미리보기가 실제 테마 CSS로 바로 바뀝니다. 미리보기는 표지·카드 3열·비교표·KPI 네 장이고 ‹ ›로 넘깁니다. |
| 2 · 6단 램프 팔레트 고르기 | 검증된 6단 램프 22종(UI·디지털 16 · 자연 사진 6 — 2026-12-26 정리본 §4의 HEX). 고르고 싶을 때만 고르며, 고르면 테마의 색 토큰을 그 램프로 바꿔 쓰고 **.md 프롬프트에 `[팔레트 — 6단 램프]` 블록과 배경·서피스·잉크·강조·틴트·딥 역할별 HEX 표**가 들어갑니다. 미리보기 iframe도 같은 역할 색으로 다시 칠합니다. |
| 3 · 인터랙션 장면 고르기 | 100장르 예제를 10개 분야(A 창업·투자 ~ J 생활·행사·취미) 칩·검색으로 둘러봅니다(9개씩 더 보기). 장면을 고르면 **결정적 장면 · 정지 슬라이드로 두면 잃는 것 · 참고 구현 태그**와 **라이브 예제 / 웹 `.html` / `.pptm`** 링크가 뜨고, **5줄 기획에 반영**을 누르면 보는 사람·첫 화면·구역 순서가 채워집니다(되돌리기 가능). 고친 인터랙션 요구는 프롬프트에 그대로 들어갑니다. |
| 4 · 기획 · 옵션 | 주제·메모, **5줄 기획**(보는 사람·목표 / 첫 화면 / 구역 순서 / 결 / 뺄 것) + 상황 프리셋 6종, **느낌 말로 말하기**(「고급스럽게·줄여줘·답답해」를 3~5줄로 통역해 승인), **세부 옵션**(장수·목적·청중·문체·밀도·분위기·그림·표·그래프·대본·언어·분야·마무리·목차·간지·각주·표지 정보), **레이아웃 기준 프리셋** 4종(#9 결정 대기열형 · #21 타이밍 판단형 · #4 OTP 진행 링형 · #13 단계·글로우형 — 고르면 `[레이아웃 기준 프리셋]` 블록이 .md에 들어감), **장 모양** 9가지, **설계 규칙(SLIDESIGN v2.0)** — 타입 6토큰과 글자 수 한도를 화면에서 그대로 확인 |
| 5 · 내보내기 | 대상 AI 6종(Claude·ChatGPT·Gemini·Gamma/Genspark·범용 Markdown·**NotebookLM**), 출력 형식 **7종**(16:9 HTML / 웹 리포트 / MD 개요 / PPTX 텍스트 / 인쇄·PDF용 HTML / **PPHTML-BD** / 발표 대본 TXT), 프롬프트 원클릭 복사, 형식에 맞는 파일명(`{테마명}-slides|report|prompt|pptx|print|pphtml|script.{md|txt}`) 다운로드, 파일 미리보기 |
| 5-1 · NotebookLM | HTML 계열 출력은 잠기고 **① 소스용 `.md`**(NotebookLM 「소스 추가」) + **② Studio 지시문**(「Describe the slide deck」 1~3문장) 두 갈래로 복사·다운로드. 고른 순간 "NotebookLM에 올리면 입력 내용이 Google 계정으로 전송·저장됩니다" 안내가 붙습니다. |

## PPHTML-BD 출력 형식

`출력 형식 → PPHTML-BD (.pptm + .html)`을 고르면 `.md` 프롬프트에 아래 지시가 들어가고, 화면에도 초록 안내 상자가 뜹니다.

1. 스킬 확인·설치 — `/plugin install ppt-html --marketplace Krocean/PPHTML-BD` 또는 `~/.claude/skills/ppt-html`(`~/.agents/skills/ppt-html`), `doctor.ps1`로 점검
2. 페이지 규칙 — "PPT용 HTML"이 아니라 웹 페이지. 보이는 창 1280×720, 스크롤·3D·캔버스·입력 양식·`<dialog>`·View Transitions
3. 인터랙션 — 장마다 "눌러 볼 것" 최소 하나, 조작 즉시 반영, 고른 값 유지
4. 슬라이드 쇼와의 약속 — `pptHtml.next/prev/gotoSlide`, `pptshow`·`ppthide`, `saveState`·`PH.keep`, `addShapes`, 루프는 `ppthide`에서 멈춤
5. Mac 호환 — `<iframe>` 금지, 겹치는 창은 `<dialog>`, 장 넘김을 페이지에만 맡기지 않음
6. 4K 쇼에서 끊기지 않게 — `backdrop-filter`·큰 blur·화면 크기 캔버스 금지, 캔버스는 `dpr ≤ 2`
7. 파일 하나로 — 외부 CDN·런타임 fetch 금지
8. 확인 — `check-html.ps1` → `html2ppt.ps1 -Web`(`.pptm` + 웹 `.html`) → `smooth.ps1`, 모양은 `page_slide_NN.png`로 판단
9. 도형 변환본은 `html2shapes.ps1`(매크로 없음·움직임 없음)
10. 전달 문구 — Windows [콘텐츠 사용], Mac Esc → 방향키, 도구 막대는 오른쪽 아래

HTML을 받지 못하는 AI(Gamma·Markdown·NotebookLM)를 고르면 이 형식은 잠깁니다. 장면을 고른 경우 프롬프트에는 「인터랙션 장면」 블록(참고 덱·결정적 장면·잃는 것·장 구성·라이브/`.html`/`.pptm` 주소·쓰는 법)과 「인터랙션 요구」 블록이 함께 들어가고, 자체 검수 항목이 9 → 12개로 늘어납니다.

## `.md`에 담기는 것

1. 한눈에 보기 — 주제·5줄 기획·옵션 표, **설계 규격 한 줄**(v2.0 · 1280×720 · 타입 6토큰 · 구성 요소 9종 · 모션 엔진 12종 · 장 유형 10종)
2. 디자인 토큰 — 배경·카드·글자·포인트 HEX, 폰트, 모서리, `:root` CSS 변수(+ 타입 6토큰 변수 `--type-*`)
3. **프롬프트 전문** — 대상 AI에 그대로 붙여넣는 본문
   - 역할 / 출력 규격(대상 AI별) / 디자인 토큰 / **설계 규격 v2.0** / **내용 계약 C1~C5**(N원칙·N단계 전수 포함, (1/2) 분할, 「N개 중 M개」) / 5줄 기획 / 느낌 말 통역 / 세부 조건 / 장수와 구성 / 레이아웃 규격 / 금지 규칙 / 주제·메모 / 수정 요청 규칙 / 자기 검수 9항목
4. 받은 뒤 확인할 것 — 체크리스트 6줄

## SLIDESIGN v2.0 설계 규격 (2026-12-05 승인)

`data/prompt.js`의 `SPEC` 하나에 규격 값이 모여 있고, 프롬프트와 화면(설계 규칙 패널)이 같은 값을 읽습니다. HTML 계열 출력에는 전문이, Markdown·PPTX·Gamma에는 요약본이, 발표 대본 TXT에는 들어가지 않습니다.

| 묶음 | 내용 |
| --- | --- |
| 캔버스 | 1280×720(16:9, 13.333×7.5in) · 안전 여백 64/44 · 모서리 테마 값(규격 기본 14px) · `transform:scale(min(100vw/1280, 100vh/720))` |
| 색 | 60-30-10, 한 장 강조 한 곳. 테마 색을 canvas·canvas-alt·ink·ink-body·brand·brand-deep·line으로 대응, 지적 `#c0392b`·성과 `#1f7a45`만 예외 |
| 타입 | 6토큰 — display 56–64 / title 34–36 / subtitle 20 / body 17 / caption 13 / metric 56–64 (CSS 기준값 64·36·20·17·13·56) |
| 글자 수 | 부품 6종 한도표(표지 18~24자 … 표 셀 12~24자·6행), **말줄임(`...`) 절대 금지** |
| 그리드 | 12열·거터 24 · 카드 4/6/12열 · 8px 리듬 · 30% 이상 비움 · 구성 요소 9종 |
| 모션 | 엔진 12종 · 토큰 6값 · `prefers-reduced-motion`에서 최종 상태를 기본 클래스로 |
| 장 유형 | 10종(cover·points·cards·compare·chart·trend·map·stats·simulator·steps) · 오프라인 이미지/SVG 하이브리드 · 인쇄에서 출처·쪽번호 유지 |
| 지킴 | 수정 안전 게이트(느낌말 → 3~5줄 번역 → 승인 → 그 줄만) · 하지 말 것 9 · 자동 검수 4항목 |

## 구조

```
index.html            화면
preview.html          미리보기(iframe) — css/base.css + themes/{id}.css 를 그대로 사용 (인라인 스크립트 없음)
assets/app.css        앱 껍데기 CSS
assets/app.js         화면 조립·필터·미리보기·복사/다운로드·설계 규칙 패널
assets/preview.js     미리보기 iframe 스크립트 — 부모와 location.origin으로만 postMessage
data/themes.js        317종 메타데이터(색·폰트·모서리 토큰 포함) ← tools/build_themes.py
data/decks.js         발표 장르 100 인터랙션 장면(catalog.json 원본 값) ← tools/build_decks.py
data/palettes.js      6단 램프 팔레트 22종(역할 HEX — 2026-12-26 정리본 §4)
data/prompt.js        옵션 사전 · 느낌 말 통역 · SLIDESIGN v2.0 규격(SPEC) · .md 프롬프트 생성기
css/                  base.css · fonts.css · webfonts.css
themes/               테마 CSS 317개
tools/build_themes.py data/themes.js 재생성 스크립트
tools/build_decks.py  data/decks.js 재생성 스크립트(catalog.json을 받아 100장면·10분야 검증)
tests/verify.py       Playwright 3해상도·E2E 검수
shots/                검수 스크린샷(390×844 · 800×900 · 1280×800, E2E)
samples/              예시 결과 .md 두 개(claude-prompt.md · gamma-prompt.md)
vercel.json           보안 헤더(M-2/M-5 기준)
```

## 로컬에서 열기

```bash
cd slide-prompt-studio
python3 -m http.server 8791
# http://127.0.0.1:8791/
```

`index.html`을 파일로 직접 열어도 되지만, 미리보기 iframe은 `location.origin`이 없어(file://) 갱신되지 않으니 로컬 서버로 여세요.

## 검수

```bash
PLAYWRIGHT_BROWSERS_PATH=... python3 tests/verify.py
```

- 390×844(휴대폰) · 800×900(Z 폴드) · 1280×800(데스크톱): 가로 넘침 0px, 콘솔 에러·경고 0건
- v2.0 규격: 프롬프트에 설계 규격 전문이 들어가는지, 선언한 개수(타입 6 · 한도 6 · 구성 요소 9 · 모션 12 · 토큰 6 · 장 유형 10 · 금지 9)와 실제 항목 수가 같은지, 말줄임 금지·출처/쪽번호 유지 문장이 있는지, 화면 패널 값이 `SPEC`과 같은지
- E2E: 검색·동의어(파랑↔블루)·카테고리·스타일·다크 필터, 테마 선택 → 미리보기 반영, 장 넘김, 5줄 기획 5/5, 느낌 말 통역·반영, 대상 AI 6종, 복사 버튼 격리·글자 수 일치, 형식별 파일명·확장자, Gamma 허용 형식 안내, NotebookLM 두 갈래 출력, 클립보드 복사, 다운로드
- 6단 램프 팔레트·레이아웃 프리셋: 22종(UI 16·자연 6)·역할 HEX 유효, 카드 22·자연 필터 6, 선택 → .md `[팔레트]` 블록+역할 HEX 표+미리보기 반영, 레이아웃 4종 → .md 블록, 해제 시 제거, 390px 넘침 0
- 인터랙션 장면: 데이터 100건·10분야·장면 중복 0, 분야 칩·검색·더 보기(9→18), 장면 선택 → 상세·3개 링크(`noopener`), 5줄 기획 3/5 반영·되돌리기, PPHTML 형식 파일명 `-pphtml.md`, `.md`의 장면·요구·PPHTML 블록(지시 10항)과 자체 검수 12항목, 장면 해제 시 장면 블록만 제거, 390px 넘침 0
- 보안: CSP `script-src 'self'`(unsafe-inline 없음)·`Permissions-Policy`(interest-cohort 없음)·postMessage origin 검증·`/tests/` 배포 제외(`.vercelignore`), 외부 이미지 없음(`img-src 'self' data:` 유지). `SPS_BASE=https://… python3 tests/verify.py`로 라이브 헤더·차단 경로까지 판정합니다.

## 배포

- **Vercel**: 저장소를 Import하면 끝입니다 → <https://vercel.com/new/clone?repository-url=https://github.com/MinseoHaeseoFa/slide-prompt-studio>
- **GitHub Pages**: `main` 브랜치 루트를 그대로 올리면 됩니다. 다만 `vercel.json`의 보안 헤더는 Vercel에서만 적용됩니다(HTML `<meta http-equiv="Content-Security-Policy">`로 같은 CSP를 문서에도 넣어 두었습니다).

## 참고

- 웹폰트는 공개 CDN(jsDelivr·Google Fonts)에서 받습니다. 막히면 같은 계열 시스템 폰트로 대체되어 화면은 그대로 뜹니다.
- 테마 CSS 317개(약 1.4MB)는 선택한 것만 불러옵니다(미리보기 iframe의 `<link>` 교체).
- 인터랙션 장면 원본: `https://raw.githubusercontent.com/Krocean/ppt-html-100-decks/main/catalog.json` (2026-12-07 받음, release v1.0). 프롬프트 규칙은 같은 저장소의 `PPHTML-BD/SKILL.md`·`README.md`에서 확인한 내용만 옮겼습니다.
- SLIDESIGN v2.0 원본: `memory/clones/ac0d8126-iseohaeseopa2/pickle/2026-12-05-2056/received/0-SLIDEDESIGN.md` (꼬붕이 전달, 대표님 승인 2026-12-05)
- 테마·프롬프트 규칙의 원본: `work/omnideck-v1153-review/src/omnideck-studio/` (`engine/themes*.json`, `engine/prompt_v115.py`, `engine/feel.py`, `engine/layouts.py`, `engine/ai_engine.py`).
