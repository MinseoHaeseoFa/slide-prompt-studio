# 🎨 SlidePrompt Studio

슬라이드 테마 317종을 눈으로 고르고, **Claude · ChatGPT · Gemini · Gamma/Genspark · 범용 Markdown**에 그대로 붙여넣을 **완성 `.md` 프롬프트**를 만드는 정적 웹앱입니다.

- 빌드 도구·서버·API 키가 필요 없습니다. `index.html`을 열면 끝입니다.
- 모든 계산(테마 필터·미리보기·프롬프트 생성)은 브라우저 안에서만 일어납니다. 입력한 내용은 저장·전송하지 않습니다.
- 테마 317종은 옴니덱(OmniDeck Studio)에서 검증한 실제 테마 데이터(`themes.json` 217 + `themes_gift100.json` 100)와 테마 CSS를 그대로 씁니다.
- 상단 헤더 오른쪽 **`🏡 쿠사리 빌리지`** — 모(母)사이트 쿠사리 빌리지(https://kusari-village.vercel.app/)로 돌아가는 링크입니다. 화면 폭 480px 이하에서는 `🏡 빌리지`로 줄어 브랜드명과 `사용법` 버튼을 밀어내지 않습니다.

## 화면

| 단계 | 내용 |
| --- | --- |
| 1 · 스타일 고르기 | 317종 검색 · 묶음(전체/기본 217/디자인 시스템 100/KITECH) · 카테고리 17 · 스타일 37 · 다크만. 고르면 오른쪽(휴대폰은 위) 미리보기가 실제 테마 CSS로 바로 바뀝니다. 미리보기는 표지·카드 3열·비교표·KPI 네 장이고 ‹ ›로 넘깁니다. |
| 2 · 기획 · 옵션 | 주제·메모, **5줄 기획**(보는 사람·목표 / 첫 화면 / 구역 순서 / 결 / 뺄 것) + 상황 프리셋 6종, **느낌 말로 말하기**(「고급스럽게·줄여줘·답답해」를 3~5줄로 통역해 승인), **세부 옵션**(장수·목적·청중·문체·밀도·분위기·그림·표·그래프·대본·언어·분야·마무리·목차·간지·각주·표지 정보), **장 모양** 9가지 |
| 3 · 내보내기 | 대상 AI 6종(Claude·ChatGPT·Gemini·Gamma/Genspark·범용 Markdown·**NotebookLM**), 출력 형식 6종(16:9 HTML / 웹 리포트 / MD 개요 / PPTX 텍스트 / 인쇄·PDF용 HTML / 발표 대본 TXT), 프롬프트 원클릭 복사, 형식에 맞는 파일명(`{테마명}-slides|report|prompt|pptx|print|script.{md|txt}`) 다운로드, 파일 미리보기 |
| 3-1 · NotebookLM | HTML 계열 출력은 잠기고 **① 소스용 `.md`**(NotebookLM 「소스 추가」) + **② Studio 지시문**(「Describe the slide deck」 1~3문장) 두 갈래로 복사·다운로드. 고른 순간 "NotebookLM에 올리면 입력 내용이 Google 계정으로 전송·저장됩니다" 안내가 붙습니다. |

## `.md`에 담기는 것

1. 한눈에 보기 — 주제·5줄 기획·옵션 표
2. 디자인 토큰 — 배경·카드·글자·포인트 HEX, 폰트, 모서리, `:root` CSS 변수
3. **프롬프트 전문** — 대상 AI에 그대로 붙여넣는 본문
   - 역할 / 출력 규격(대상 AI별) / 디자인 토큰 / **내용 계약 C1~C5**(N원칙·N단계 전수 포함, (1/2) 분할, 「N개 중 M개」) / 5줄 기획 / 느낌 말 통역 / 세부 조건 / 장수와 구성 / 레이아웃 규격 / 금지 규칙 / 주제·메모 / 자기 검수 5문항
4. 받은 뒤 확인할 것 — 체크리스트

## 구조

```
index.html            화면
preview.html          미리보기(iframe) — css/base.css + themes/{id}.css 를 그대로 사용 (인라인 스크립트 없음)
assets/app.css        앱 껍데기 CSS
assets/app.js         화면 조립·필터·미리보기·복사/다운로드
assets/preview.js     미리보기 iframe 스크립트 — 부모와 location.origin으로만 postMessage
data/themes.js        317종 메타데이터(색·폰트·모서리 토큰 포함) ← tools/build_themes.py
data/prompt.js        옵션 사전 · 느낌 말 통역 · .md 프롬프트 생성기
css/                  base.css · fonts.css · webfonts.css
themes/               테마 CSS 317개
tools/build_themes.py data/themes.js 재생성 스크립트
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
- E2E: 검색·동의어(파랑↔블루)·카테고리·스타일·다크 필터, 테마 선택 → 미리보기 반영, 장 넘김, 5줄 기획 5/5, 느낌 말 통역·반영, 대상 AI 6종, 복사 버튼 격리·글자 수 일치, 형식별 파일명·확장자, Gamma 허용 형식 안내, NotebookLM 두 갈래 출력, 클립보드 복사, 다운로드
- 보안: CSP `script-src 'self'`(unsafe-inline 없음)·`Permissions-Policy`(interest-cohort 없음)·postMessage origin 검증·`/tests/` 배포 제외(`.vercelignore`). `SPS_BASE=https://… python3 tests/verify.py`로 라이브 헤더·차단 경로까지 판정합니다.

## 배포

- **Vercel**: 저장소를 Import하면 끝입니다 → <https://vercel.com/new/clone?repository-url=https://github.com/MinseoHaeseoFa/slide-prompt-studio>
- **GitHub Pages**: `main` 브랜치 루트를 그대로 올리면 됩니다. 다만 `vercel.json`의 보안 헤더는 Vercel에서만 적용됩니다(HTML `<meta http-equiv="Content-Security-Policy">`로 같은 CSP를 문서에도 넣어 두었습니다).

## 참고

- 웹폰트는 공개 CDN(jsDelivr·Google Fonts)에서 받습니다. 막히면 같은 계열 시스템 폰트로 대체되어 화면은 그대로 뜹니다.
- 테마 CSS 317개(약 1.4MB)는 선택한 것만 불러옵니다(미리보기 iframe의 `<link>` 교체).
- 테마·프롬프트 규칙의 원본: `work/omnideck-v1153-review/src/omnideck-studio/` (`engine/themes*.json`, `engine/prompt_v115.py`, `engine/feel.py`, `engine/layouts.py`, `engine/ai_engine.py`).
