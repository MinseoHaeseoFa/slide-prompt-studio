# 2026년 4분기 품질 개선 성과 보고 — 슬라이드 프롬프트

> SlidePrompt Studio가 만든 파일입니다. 아래 「프롬프트 전문」을 **Claude (Artifacts)**에 그대로 붙여넣으면 이 테마 그대로 슬라이드가 만들어집니다.

- 만든 때: 2026-12-05 21:06
- 테마: KITECH 공용 (kitech) · 공공기관 보고
- 대상 AI: Claude (Artifacts) — Claude의 Artifacts 패널에서 바로 렌더되는 단일 HTML 아티팩트로 출력한다.
- 출력 형식: HTML 슬라이드 (16:9)
- 장수: 8장
- 설계 규격: SLIDESIGN.md v2.0 (universal-slides) · 1280×720 · 타입 6토큰 · 구성 요소 9종 · 모션 엔진 12종 · 장 유형 10종

## 1. 한눈에 보기

| 항목 | 값 |
| --- | --- |
| 주제 | 2026년 4분기 품질 개선 성과 보고 |
| 5줄 기획 · 보는 사람·목표 | 본부장·임원 · 예산 승인 |
| 5줄 기획 · 첫 화면 | 불량률을 절반으로 - 상세 보기 |
| 5줄 기획 · 구역 순서 | 개요, 성과, 비교, 계획 |
| 5줄 기획 · 결(색·글꼴·움직임) | 남색 하나, 고딕, 은은한 페이드 |
| 5줄 기획 · 뺄 것 | 그라데이션, 영문 꼬리표 |
| 목적 | 현황 보고 |
| 청중 | 경영진·의사결정자(결론과 숫자 먼저) |
| 문체 | 격식 있는 보고서체(~합니다) |
| 밀도 | 보통 |
| 분위기 | 사양·기술 |
| 그림 | 아이콘 |
| 표·그래프 | 보통 |
| 대본 | 보통 |
| 마무리 | 감사 인사 |

## 2. 디자인 토큰 — KITECH 공용

| 역할 | 값 |
| --- | --- |
| 바탕 | `#ffffff` |
| 카드 | `#ffffff` |
| 본문 글자 | `#262626` |
| 보조 글자 | `#404040` |
| 포인트 | `#004a9f` |
| 두 번째 포인트 | `#002060` |
| 제목 폰트 | Pretendard — `'Pretendard Variable',Pretendard,'Malgun Gothic',sans-serif` |
| 본문 폰트 | `'Pretendard Variable',Pretendard,'Malgun Gothic',sans-serif` |
| 모서리 | 6px |
| 결 | 흰 바탕·검정 머리 괘선·회색 큰 번호·남색 요약 박스·하단 3점 푸터 |

```css
:root{
  --bg:#ffffff;            /* 바탕 */
  --surface:#ffffff;      /* 카드 */
  --surface-2:#f2faff;    /* 카드 안 보조 면 */
  --border:rgba(0,32,96,.14);
  --text-1:#262626;        /* 본문 글자 */
  --text-2:#404040;        /* 보조 글자 */
  --accent:#004a9f;        /* 포인트 */
  --accent-2:#002060;      /* 두 번째 포인트 */
  --radius:6px;
  --font-display:'Pretendard Variable',Pretendard,'Malgun Gothic',sans-serif;
  --font-sans:'Pretendard Variable',Pretendard,'Malgun Gothic',sans-serif;
  --type-display:64px;   /* 표지·간지 제목 */
  --type-title:36px;   /* 장 제목(주장) */
  --type-subtitle:20px;   /* 소제목·카드 제목 */
  --type-body:17px;   /* 본문·불릿·표 */
  --type-caption:13px;   /* 출처·각주·쪽번호 */
  --type-metric:56px;   /* 앵커 숫자·KPI */
}
```

## 3. 프롬프트 전문 — Claude (Artifacts)에 붙여넣기

```text
[역할]
너는 발표 자료를 만드는 기획자 겸 디자이너다. 아래의 자료·기획·디자인 토큰·금지 규칙만으로 슬라이드를 만든다. 내가 말하지 않은 내용을 지어내지 않는다.

[출력 — Claude (Artifacts)]
- 결과는 **하나의 HTML 아티팩트**로 만든다. <!DOCTYPE html> 로 시작하고 <style>을 문서 안에 넣는다.
- 응답 첫 줄에 <!DOCTYPE html> 만, 마지막 줄에 </html>. 그 앞뒤로 설명 문장·인사·요약을 쓰지 않는다.
- 외부 스크립트·CDN·이미지 링크 금지(오프라인에서도 열려야 한다). 아이콘이 필요하면 인라인 SVG로 그린다.
- 각 슬라이드는 <section class="slide"> 블록이고, 자바스크립트 없이 세로로 스크롤되거나 16:9로 넘겨 볼 수 있게 만든다.
- 출력 형태: 16:9 발표 슬라이드. 슬라이드 한 장이 1280×720 기준 한 화면에 들어가고(화면이 작으면 transform:scale로 축소), 가로 스크롤이 생기지 않는다. 장을 넘기는 방식(세로 스크롤 또는 좌우 넘김) 중 하나를 골라 일관되게 쓴다.

[디자인 — 이 테마를 그대로 쓴다]
- 테마: KITECH 공용 (kitech) · 공공기관 보고 — 흰 바탕·검정 머리 괘선·회색 큰 번호·남색 요약 박스·하단 3점 푸터
- 색: 바탕 #ffffff / 카드 #ffffff / 글자 #262626 / 보조 글자 #404040 / 포인트 #004a9f / 두 번째 포인트 #002060
- 폰트: 제목 Pretendard ('Pretendard Variable',Pretendard,'Malgun Gothic',sans-serif) · 본문 'Pretendard Variable',Pretendard,'Malgun Gothic',sans-serif
- 모서리 6px, 그림자는 카드에만 옅게. 다크 테마가 아니므로 밝은 바탕을 유지한다.
- 문서 맨 위에 아래 토큰을 그대로 선언한다. 모든 색은 var(--accent) 같은 토큰으로만 쓴다(임의 HEX 금지).
  :root{
    --bg:#ffffff;            /* 바탕 */
    --surface:#ffffff;      /* 카드 */
    --surface-2:#f2faff;    /* 카드 안 보조 면 */
    --border:rgba(0,32,96,.14);
    --text-1:#262626;        /* 본문 글자 */
    --text-2:#404040;        /* 보조 글자 */
    --accent:#004a9f;        /* 포인트 */
    --accent-2:#002060;      /* 두 번째 포인트 */
    --radius:6px;
    --font-display:'Pretendard Variable',Pretendard,'Malgun Gothic',sans-serif;
    --font-sans:'Pretendard Variable',Pretendard,'Malgun Gothic',sans-serif;
    --type-display:64px;   /* 표지·간지 제목 */
    --type-title:36px;   /* 장 제목(주장) */
    --type-subtitle:20px;   /* 소제목·카드 제목 */
    --type-body:17px;   /* 본문·불릿·표 */
    --type-caption:13px;   /* 출처·각주·쪽번호 */
    --type-metric:56px;   /* 앵커 숫자·KPI */
  }
- 캔버스·타입은 아래 「설계 규격」의 1280×720 기준을 따르고, 색·글꼴은 위 토큰만 쓴다. 배경과 글자 대비 4.5:1 이상.
- 폰트가 없으면 같은 계열(고딕/명조/고정폭) 시스템 폰트로 대체한다. 외부 폰트 CDN은 쓰지 않는다.

[설계 규격 — SLIDESIGN.md v2.0 (universal-slides)]
- 이 덱은 1280×720(16:9) 캔버스 하나로 만든다. 아래 값이 이 문서의 다른 문장과 어긋나면 이 규격을 따른다.

· 캔버스
- 1280×720px, 16:9(PowerPoint 표준 와이드 13.333×7.5in와 같은 비율). 좌우 안전 여백 64px, 상하 44px. 모서리는 테마 값 6px을 쓴다(규격 기본 14px).
- 무대 밖 화면은 transform:scale(min(100vw/1280,100vh/720))로 맞춘다. 레이아웃 폭을 %로 흔들지 않는다.
- 발표 모드 하단 바가 내용을 가리지 않도록 슬라이드 하단 여백을 44px 이상 둔다.

· 그리드·여백
- 12열 그리드, 거터 24px. 카드는 4열(3개)·6열(2개)·12열(1개)만 쓴다.
- 블록 사이 세로 간격은 8px 배수(8·16·24·32·48). 화면의 30% 이상을 비운다.
- 넘칠 것 같으면 내용을 줄이는 게 아니라 장을 나눈다. 모든 장에서 제목 y좌표·왼쪽 정렬선·푸터 위치를 같게 한다.

· 색 — 60-30-10
- 바탕 60% / 글자 30% / 강조 10%. 한 장에 강조색은 한 곳.
- 이 테마의 색을 그대로 쓴다: canvas #ffffff(바탕) · canvas-alt #f2f2f2(교차 페이지 바탕) · ink #262626(제목) · ink-body #404040(본문·캡션) · brand #004a9f(주색) · brand-deep #002060(표지·간지 바탕) · line rgba(0,32,96,.14)(괘선)
- 두 번째 포인트(#002060)를 강조로 또 쓰지 않는다. 강조가 둘이 되면 색 3개 규칙 위반이다.
- 지적·위험 #c0392b과 개선·성과 #1f7a45은 규격이 정한 예외다. 초록은 성과에만 쓰고, 그 밖의 숫자는 brand를 쓴다.
- 표지·간지: brand-deep 바탕 + 대비 4.5:1 이상인 글자색(보통 흰색). 대비가 안 나오면 canvas 바탕 + ink 제목으로 만든다. 본문 장은 canvas 바탕.
- 위 예외 둘 말고 토큰 밖 HEX를 새로 만들지 않는다.

· 타입 — 6토큰 (1280 기준, 이 6개 밖의 크기 금지)
- display 56–64px / 굵기 800 / 행간 1.15 / 자간 -0.025em — 표지·간지 제목
- title 34–36px / 굵기 800 / 행간 1.25 / 자간 -0.015em — 장 제목(주장)
- subtitle 20px / 굵기 700 / 행간 1.35 — 소제목·카드 제목
- body 17px / 굵기 450 / 행간 1.6 — 본문·불릿·표
- caption 13px / 굵기 500 / 행간 1.45 — 출처·각주·쪽번호
- metric 56–64px / 굵기 800 / 행간 1.0 / 자간 -0.03em — 앵커 숫자·KPI
- CSS에는 범위의 기준값을 쓴다: display 64px · title 36px · subtitle 20px · body 17px · caption 13px · metric 56px.
- 본문은 표를 포함해 17px 미만 금지. 6토큰 밖 크기가 필요하면 장을 나눈다.
- 말줄임(...·text-overflow:ellipsis) 절대 금지. scrollWidth > clientWidth가 나오면 실패로 본다.
- 제목은 text-wrap:balance, 본문은 text-wrap:pretty. 숫자표는 font-variant-numeric:tabular-nums.
- 영문·섹션 라벨만 11~12px 예외로 허용한다(letter-spacing:.04em, 대문자).

· 부품별 글자 수 한도 (한국어 공백 포함, 넘치면 줄이거나 장을 나눈다)
- 표지 제목 (display): 18~24자 (2줄 이내)
- 장 제목 (title): 26~32자 (1~2줄, 주장형)
- 카드·소제목 (subtitle): 14~20자 (1줄 권장)
- 불릿 1개 (body): 45~70자 (한 장 5개까지)
- 카드 라벨·배지: 8~14자 (1줄 고정)
- 표 셀: 12~24자 (6행까지)

· 구성 요소 9종
- slide-head: 제목 + 오른쪽 위 섹션 라벨(12px), 제목 아래 1px 선
- bullet-list: 3~5개, 마커는 4px 원, 강조는 <span class="em">
- kpi-row: 큰 숫자 + 단위(12px) + 기준 캡션(13px), 2~4개
- table: 6행 이하, 머리행 brand 바탕 흰 글자, 세로선 없음, 셀 패딩 10px 12px
- callout: 왼쪽 3px accent 선 + canvas-alt 바탕, 문장은 인라인 유지
- timeline: 가로 1줄, 점 + 연도 + 한 줄 설명
- process: 01~0N 번호 카드, 개수는 지시받은 N과 반드시 일치
- before-after: 좌우 분할 + 가운데 손잡이, 사진 비율이 다르면 라벨로 밝힘
- source: 데이터가 있는 장 하단 왼쪽 13px "출처: ○○, 2026.11."

· 모션 — 엔진 12종 (테마와 무관하게 고정, 테마는 색·모서리만 바꾼다)
- pager(좌우 넘김·진행 표시) / stagger(항목 80ms 순차 등장) / metric-count(숫자 0→값 카운트업) / bar-grow(막대 아래→위 성장) / line-draw(선 그래프 드로잉) / donut-share(구성비 회전) / step-reveal(01→0N 단계 노출) / before-after(드래그 손잡이 비교) / accordion(한 줄 요약 → 펼침) / tabs(항목별 패널 전환) / drawer(오른쪽 서랍 상세) / hotspot(도면·조직도 위 점)
- 쓰는 곳: 전부 → pager, 불릿·카드 → stagger, KPI → metric-count, 실적 비교 → bar-grow, 추세 → line-draw, 비중 → donut-share, 절차 → step-reveal, 개선 전후 → before-after, 긴 설명 → accordion, 지역·연도 → tabs, 근거·원문 → drawer, 조직·시설 → hotspot.
- 금지: 별가루·광원 번짐·패럴랙스. 움직임은 정보 전달에만 쓴다.
- 모션 토큰 6값: ease cubic-bezier(0.22, 1, 0.36, 1) / dur-enter 320ms / dur-stagger 70ms / dur-chart 650ms / dur-swap 200ms / reduced transition-duration:0s !important — 최종 상태는 기본 클래스로
- 감속 모드: @media (prefers-reduced-motion:reduce){*,*::before,*::after{transition-duration:0s!important;animation-duration:0s!important}} 를 넣고, 모든 등장·그리기의 최종 상태를 기본 클래스로 정의해 애니메이션 없이도 100% 보이게 한다.

· 장 유형 10종 — 모든 장은 이 중 하나로 만든다
- cover 표지 / points 핵심 3 / cards 카드 + 서랍 / compare 전후 비교 / chart 차트(보기 전환) / trend 추이 / map 지도 / stats 큰 숫자 / simulator 레버 계산 / steps 단계
- simulator는 product·linear 두 수식만 쓰고, 모든 레버의 최소·최대 조합에서 결과가 유한하고 음수가 아니어야 하며 "예시 · 입력값에 따른 계산" 배지를 붙인다.
- 오프라인 이미지/SVG: 표·차트·프로세스·수치 도해는 인라인 SVG로, 표지 배경·분위기 컷·사례 사진은 Base64로 HTML 안에 넣는다. file://로 열어도 깨지지 않아야 하고 외부 URL·CDN은 쓰지 않는다.
- 인쇄: @media print에서 숨김·흐림이 남지 않아야 하고, 출처(#footer)와 쪽번호는 인쇄 PDF에서도 반드시 유지한다. 16:9로 인쇄하면 @page{size:1280px 720px;margin:0}, A4 세로로 지정되면 @page{size:A4}를 쓰되 출처·쪽번호는 지우지 않는다.

· 하지 말 것 9
1) 슬라이드에 색 3개 이상을 강조로 쓰기
2) 제목에 주제어만 쓰기("현황") — 주장으로("3년 연속 감소")
3) 표 7행 이상, 불릿 6개 이상
4) <li>·.callout을 flex로 만들어 인라인 <b>를 블록화하기
5) word-break를 지정하지 않고 한글 본문 넣기
6) 폰트 3종 이상 섞기
7) 출처 없는 숫자, 인쇄 PDF에서 출처·쪽번호 숨기기
8) 긴 제목을 말줄임(...)으로 조용히 자르기
9) PPTX에 Pretendard만 지정하고 폰트 파일 없이 넘기기
- 검수 4항목(색 토큰 밖 색상 0건 · 타입 6토큰 밖 크기 0건 · 1280·800·390 세 화면에서 넘침·말줄임(scrollWidth > clientWidth) 0건 · 선언한 개수 = 실제 그린 개수)은 문서 끝 「출력 전 자체 검수」 6)~9)에서 확인한다.

[내용 계약 — 디자인보다 먼저 지킨다. 어기면 그 장을 다시 만든다]
C1. 원문이나 확정 개요가 N개를 선언하면(5원칙·7단계·6가지·9개 항목·4대 과제 등) 덱 전체에 그 N개가 모두 나와야 한다. 임의로 4개·5개로 줄이지 않는다.
C2. 한 장에 담을 수 있는 양(카드 3개, 불릿 5개, 표 6행)을 넘으면 제목 뒤에 「(1/2)」·「(2/2)」를 붙여 장을 나눈다. 나눈 장의 제목은 반드시 「원제목 (2/2)」 형식이다.
C3. 나눈 장의 kicker는 「05-2」처럼 원래 장 번호 뒤에 -2를 붙인다.
C4. 지면·시간 때문에 일부만 다룰 때는 제목에 「N개 중 M개」를 반드시 적는다.
C5. 어떤 이유로든 항목을 빼면 덱 끝 「참고」 장에 「다루지 않은 항목」 목록을 남긴다. 조용히 빼지 않는다.
- 제목이 약속한 개수와 본문 개수를 일치시킨다. 제목이 「7단계」면 본문에 7개를 그리거나 (1/2)·(2/2)로 나눈다.
- 결론 먼저: 표지 다음 첫 본문 장에서 이 발표의 결론을 한 문장으로 말하고, 이후 장이 그 근거를 편다. 장 제목은 명사구가 아니라 결론을 말하는 문장으로 쓴다.
- 자료 우선순위: ① 사용자 자료의 주장·수치 → ② 사용자 추가 요청 → ③ 일반 배경지식(수치 금지). 자료에 있는 고유명사·수치·표현은 그대로 존중한다.

[5줄 기획 — 이 순서와 결을 지킨다]
- 1) 보는 사람 · 다 보고 누를 단추: 본부장·임원 · 예산 승인
- 2) 첫 화면 한 줄 + 단추: 불량률을 절반으로 - 상세 보기
- 3) 구역 순서: 개요, 성과, 비교, 계획
- 4) 결 — 색 1 · 글꼴 1 · 움직임 1: 남색 하나, 고딕, 은은한 페이드
- 5) 뺄 것: 그라데이션, 영문 꼬리표

[세부 조건]
- 발표 목적: 현황 보고
- 청중: 경영진·의사결정자(결론과 숫자 먼저)
- 문체: 격식 있는 보고서체(~합니다)
- 내용 밀도: 한 장에 핵심 메시지 1개와 근거 2~4개
- 언어: 모든 내용을 한국어로.
- 분위기: 기술·제품 사양서 — 정확하고 사실적인 어조. 표·KPI·단계·비교로 항목을 정리하고, 수치에는 기준 시점과 단위를 반드시 적는다. 수식어와 감탄은 쓰지 않는다.
- 수치·비교·단계가 있는 슬라이드에 표·막대·도넛·선 그래프·KPI·타임라인을 골고루 쓴다(전체의 2~4장). 구성비는 도넛, 추이는 선 그래프가 알맞다.
- 발표자 대본: 슬라이드마다 2~4문장 (구어체).
- 그림: 카드·지표 제목 위에 내용에 맞는 아이콘 하나(인라인 SVG). 표지·큰 숫자·인용 장에는 넣지 않는다.

[장수와 구성]
- 정확히 8장. 1장은 표지, 마지막 장은 감사 인사.
- 자료의 항목이 많아도 장수는 8장에서 ±2장 안에서만 조정한다. 넘치는 항목은 카드 2~3개로 묶어 요약하고, 그래도 남으면 「참고」 장 한 장으로 모은다.
- 표지 다음에 목차(4~8개) 한 장을 넣는다.

[레이아웃 규격 — 이 클래스 구조와 글자 크기를 그대로 쓴다]
· 글자 크기(1280 기준, 6토큰): .h1 64px/800 · .h2 36px/800 · h4 20px/700 · .lede 20px · p·li·td 17px/450 · .kicker 12px/600(섹션 라벨) · .dim 13px/500 · .metric 56px/800
① 표지: <span class="kicker">날짜·성격</span> + <h1 class="h1">한 줄 제목<br><span class="gradient-text">강조</span></h1> + <p class="lede">한 문장</p> + pill 2개
② 카드: <span class="kicker">01 · 소제목</span><h2 class="h2">메시지</h2><div class="grid g3"><div class="card"><h4>제목</h4><p class="dim">설명 1~2문장</p></div>…</div> — 카드는 4열 3개·6열 2개·12열 1개만(g3·g2·한 단)
③ KPI: <div class="grid g4"><div class="card"><div style="font-size:56px;font-weight:800">70.6%</div><h4>지표 이름</h4><p class="dim">기준 시점 · 출처</p></div>…</div> (2~4개)
④ 큰 숫자: <div class="metric" style="font-size:64px;font-weight:800">2.4%</div><p class="lede">이 숫자의 의미</p>
⑤ 좌우 2단: <div class="grid g2" style="align-items:start"><div><p class="lede">설명</p></div><div class="card"><ul><li>요점</li></ul></div></div>
⑥ 비교: <div class="grid g2"><div class="card">이전</div><div class="card card-accent">이후</div></div>
⑦ 단계: <div class="grid"><div class="card"><div class="kicker">STEP 1</div><h4>단계 이름</h4><p class="dim">내용</p></div>…</div> — 지시받은 N개를 그대로(기본 3~6개)
⑧ 막대: <div><div class="row" style="justify-content:space-between"><b>항목</b><b>62%</b></div><div style="height:18px;background:var(--surface-2);border-radius:9px"><div style="width:62%;height:100%;background:var(--accent)"></div></div></div>
⑨ 인용: <p class="h2">"한 문장 메시지"</p><p class="dim">— 출처 또는 맥락</p>
⑩ 마무리: <span class="kicker">SUMMARY</span><h2 class="h2">핵심 요약 한 줄</h2> + 요약 카드 3개
⑪ 표: <table class="tbl"><thead><tr><th>구분</th><th class="num">2025</th><th class="num">2026</th></tr></thead><tbody><tr><td>항목</td><td class="num">62%</td><td class="num"><b>71%</b></td></tr></tbody></table>
⑫ 타임라인: <div class="tl"><div class="tl-item"><div class="tl-dot">1</div><h4>단계</h4><p class="dim">설명</p></div>…</div>

[개수 확장 규격]
- 카드 2~3개(4열 3개 · 6열 2개 · 12열 1개), KPI 2~4개, 불릿 3~5개, 표 열 2~5·행 3~6, 큰 숫자는 한 장에 하나.
- 단계·타임라인은 지시받은 개수를 그대로 그린다(기본 3~6개). 줄이거나 늘리지 않는다.
- 같은 레이아웃을 연속해서 쓰지 말고 골고루 섞는다. 슬라이드마다 카드 3개를 나란히 놓는 구성을 습관처럼 반복하지 않는다.

[금지 — 하나라도 어기면 다시 만든다]
- 이모지·이모티콘 금지. 모든 불릿에 아이콘을 하나씩 붙이지 않는다.
- 자료에 없는 수치·고유명사·인용·사람 이름 금지. 수치에는 기준 시점을 붙인다.
- "AI가 만든 티"가 나는 표현 금지: 과장된 광고 문구, 의미 없는 영문 꼬리표, 같은 말 반복, 내용을 채우려는 장식.
- 이 지시문의 내용(작성자 역할, "프롬프트", "AI" 등)을 슬라이드나 대본에 쓰지 않는다. 발표자는 주제 담당자로서 자연스럽게 말한다.
- 외부 라이브러리(Tailwind 등)·CDN·<img> 외부 URL 금지. 클래스 이름은 위 규격의 것만 쓴다.
- 설명 문장·인사·요약을 결과물 앞뒤에 붙이지 않는다.

[주제·메모]
- 주제: 2026년 4분기 품질 개선 성과 보고
- 메모: (없음 — 자료와 위 조건만으로 만든다)

[받은 뒤 수정 요청 — 이 규칙으로 고친다]
- "더 고급스럽게"·"답답해 보여" 같은 모호한 요청은 고치기 전에 어디를 무엇으로 바꿀지 3~5줄로 번역해 먼저 승인을 받는다.
- 승인되면 그 줄만 고치고, 나머지 데이터·문장은 원문 0자 누락을 유지한다. 고치면 "어디 · 전 → 후" 표로 보고한다.
- 줄여 달라는 요청은 내용을 지우지 않는다. 아코디언·탭으로 접고, 꼭 지워야 하면 지울 줄을 따로 보여 주고 묻는다.

[출력 전 자체 검수 — 9항목]
1) 장수 = 8장인가?  2) 원문의 N개 항목이 모두 나왔는가?  3) 색은 토큰만 썼는가(토큰 밖 색 0건)?  4) 금지 항목이 0인가?  5) 제목이 결론을 말하는가?
6) 모든 글자 크기가 6토큰(display 56–64px · title 34–36px · subtitle 20px · body 17px · caption 13px · metric 56–64px)과 라벨 11~12px 안인가?  7) 말줄임(scrollWidth > clientWidth)과 넘침이 1280·800·390 세 화면에서 0인가?  8) 선언한 개수와 실제 그린 개수(카드·불릿·단계·표 행)가 같은가?  9) 출처와 쪽번호가 인쇄 PDF에서도 남는가?
9개 중 하나라도 어긋나면 출력 전에 고친다. 고친 뒤에는 설명 없이 결과물만 낸다.
```

## 4. 받은 뒤 확인할 것

- [ ] 장수가 8장인가 (표지·마무리 포함)
- [ ] 배경·카드·포인트 색이 위 토큰과 같은가 (토큰 밖 색 0건)
- [ ] 글자 크기가 6토큰(display 56–64px · title 34–36px · subtitle 20px · body 17px · caption 13px · metric 56–64px) 안인가
- [ ] 원문의 「N원칙·N단계」 항목이 하나도 빠지지 않았는가
- [ ] 자료에 없는 숫자·이름이 들어가지 않았는가
- [ ] 제목·카드에 말줄임(...)이 없고, 출처·쪽번호가 인쇄에서도 남는가

