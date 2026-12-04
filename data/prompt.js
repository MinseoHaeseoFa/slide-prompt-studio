/* SlidePrompt Studio — 옵션 사전과 .md 프롬프트 생성기
   옴니덱(engine/ai_engine.py · engine/feel.py · engine/prompt_v115.py · engine/layouts.py)의
   검증된 문구·규칙을 그대로 옮겨 와 정적 웹앱에서 실행한다. 브라우저 밖 의존성 없음. */
(function () {
  'use strict';

  var TONE = {
    formal: '격식 있는 보고서체(~합니다)',
    concise: '개조식(명사형 종결, 핵심만 짧게)',
    friendly: '친근하고 쉬운 말투(~해요)',
    academic: '학술 발표체(근거·용어 중심)'
  };
  var AUDIENCE = {
    general: '일반 청중',
    executive: '경영진·의사결정자(결론과 숫자 먼저)',
    investor: '투자자(시장성·성장성·수익성 중심)',
    student: '학생·교육생(쉬운 설명과 예시)',
    customer: '고객(혜택과 사례 중심)',
    public: '공공기관·심사위원(정책 근거와 기대효과)'
  };
  var PURPOSE = {
    report: '현황 보고', proposal: '제안·기획', education: '교육·강의',
    persuasion: '설득·의사결정 요청', promotion: '홍보·소개', analysis: '분석·연구 결과 공유'
  };
  var DENSITY = {
    light: '한 장에 핵심 문장 1~2개와 키워드 위주로 아주 간결하게',
    normal: '한 장에 핵심 메시지 1개와 근거 2~4개',
    dense: '한 장에 근거·수치·설명을 충실하게(카드 8개, 불릿 6개까지. 8개를 넘으면 장을 나눈다)'
  };
  var NOTES = { none: '', short: '1~2문장', normal: '2~4문장', detailed: '5~7문장(실제 말하듯 자세히)' };
  var LANG = {
    ko: '모든 내용을 한국어로.',
    en: 'Write all slide text and speaker notes in natural business English.',
    ko_en: '본문은 한국어, 각 슬라이드 제목 아래(.kicker 또는 .dim)에 영어 제목을 함께 표기.'
  };
  var MOOD_LABEL = {
    auto: '자동(테마 따라)', swiss: '스위스', quiet: '차분·여백', magazine: '매거진', bold: '굵고 대담',
    spec: '사양·기술', cardnews: '카드뉴스', luxury: '고급', playful: '밝고 경쾌', tech: '테크'
  };
  var MOOD_RULES = {
    auto: '',
    swiss: '- 분위기: 스위스 에디토리얼 — 정돈된 격자, 왼쪽 정렬 제목, 섹션 번호(01·02…), 절제된 강조 하나. 장식·그림자를 쓰지 않고 표·큰 숫자·수평선 느낌의 구성을 선호한다. 카드보다 표와 큰 숫자를, 문장은 짧고 단정하게.',
    quiet: '- 분위기: 여백이 많은 차분한 미니멀 — 한 장에 요소를 적게(카드 2개 이하·불릿 3개 이하), 글자 크기는 키우고 여백은 넉넉히. 큰 숫자·인용·한 문장 강조를 자주 쓰고 아이콘·표는 최소로.',
    magazine: '- 분위기: 매거진 에디토리얼 — 읽는 맛이 있는 구성. 큰 인용, 설명과 요점 목록, 소제목(kicker)과 리드 문장(lede)을 적극 쓰고 서술은 이야기하듯 이어 간다. 카드 격자는 줄이고 글의 흐름과 강약을 만든다.',
    bold: '- 분위기: 굵고 대담한 임팩트 — 제목과 숫자를 아주 크게, 문장은 한 줄 메시지 위주. 큰 숫자·비교·인용을 많이 쓰고 한 장에 한 메시지만 담는다.',
    spec: '- 분위기: 기술·제품 사양서 — 정확하고 사실적인 어조. 표·KPI·단계·비교로 항목을 정리하고, 수치에는 기준 시점과 단위를 반드시 적는다. 수식어와 감탄은 쓰지 않는다.',
    cardnews: '- 분위기: 카드뉴스 — 한 장에 메시지 하나, 문장은 짧게(한 줄 20자 안팎), 큰 제목과 숫자·핵심 단어 강조. 결론 → 이유 한두 개 구조로 쓰고 표·긴 문단은 피한다.',
    luxury: '- 분위기: 고급스럽고 절제된 — 여백을 넉넉히, 요소 수를 줄이고 강조는 한두 곳만. 수식어는 차분하게, 과장·느낌표 금지. 큰 인용·큰 숫자·2단 설명 위주로 천천히 읽히게.',
    playful: '- 분위기: 밝고 경쾌한 — 친근하고 생기 있는 어조, 짧은 문장, 카드·비교·단계를 다채롭게 섞는다. 다만 이모지·느낌표 남발은 금지하고 내용은 정확하게.',
    tech: '- 분위기: 기술·데이터 중심의 현대적인 — 수치·지표·구조를 앞세운다. KPI·표·막대·단계를 적극 쓰고 용어는 정확히, 문장은 간결한 개조식에 가깝게.'
  };
  var MOOD_BY_STYLE = {
    swiss: 'swiss', zen: 'quiet', hanji: 'quiet', notebook: 'quiet',
    magazine: 'magazine', editorial: 'magazine', newspaper: 'magazine',
    poster: 'bold', brutal: 'bold',
    report: 'spec', dashboard: 'spec', blueprint: 'spec',
    cardnews: 'cardnews', luxury: 'luxury',
    memphis: 'playful', y2k: 'playful', pastel: 'playful',
    terminal: 'tech', neon: 'tech', glass: 'tech', window: 'tech'
  };
  var ELEMENT_RULES = {
    minimal: '- 표·그래프·도형은 꼭 필요한 곳에만 쓴다(전체에서 많아야 1~2장). 나머지는 카드와 문장 위주로 간결하게.',
    normal: '- 수치·비교·단계가 있는 슬라이드에 표·막대·도넛·선 그래프·KPI·타임라인을 골고루 쓴다(전체의 2~4장). 구성비는 도넛, 추이는 선 그래프가 알맞다.',
    rich: '- 표·그래프·도형을 적극 활용한다: 수치·비교·구성비·순서·단계가 들어 있는 내용은 문장으로 풀지 말고 표·막대·KPI·타임라인으로 시각화하고 본문 슬라이드의 절반 이상에 넣는다. 반드시 표는 최소 2장, 같은 종류를 연속해서 쓰지 말고 섞는다. 수치는 자료에 있는 것만 쓰고 없으면 정성적 표(○/△)로 만든다.'
  };
  var FIELD_RULES = {
    auto: '',
    sales: '- 분야: 영업·세일즈 제안 — 고객의 문제 → 해결책 → 도입 효과(수치) → 차별점 비교 → 도입 절차 → 가격·구성 → 다음 행동 순서. 깔때기·장단점 비교·화살표 프로세스·요금제(금액은 사용자가 준 것만, 없으면 "별도 문의")·KPI를 우선 쓰고, 마지막 장은 문의·다음 단계를 분명히 제시.',
    ir: '- 분야: 투자 유치(IR) — 문제 → 해결책 → 시장 규모(TAM·SAM·SOM) → 비즈니스 모델 → 성장 지표 → 경쟁 비교 → 로드맵 → 팀 → 투자 요청·자금 사용 계획 순서.',
    plan: '- 분야: 사업 계획 — 배경·필요성 → 목표 → 추진 전략 → 실행 계획 → 예산·일정 → 기대 효과 → 위험 관리(SWOT) 순서.',
    marketing: '- 분야: 마케팅·홍보 — 시장·고객 분석 → 목표 고객 → 핵심 메시지 → 채널 전략 → 캠페인 일정 → 성과 지표 순서.',
    edu: '- 분야: 교육·강의 — 학습 목표 → 핵심 개념 → 원리·과정 → 예시와 비교 → 정리·퀴즈. 한 장에 개념 하나, 쉬운 말.',
    report: '- 분야: 업무·성과 보고 — 요약(큰 숫자·KPI) → 실적(막대·표) → 잘된 점·아쉬운 점 → 원인 분석 → 다음 계획 순서. 결론과 숫자를 먼저.',
    research: '- 분야: 연구·분석 — 질문 → 방법 → 결과(표·막대·원형 게이지) → 해석 → 한계 → 결론. 근거와 출처를 분명히.',
    company: '- 분야: 회사·서비스 소개 — 한 줄 소개 → 문제와 비전 → 서비스·제품 구성 → 강점 → 성장 연혁 → 주요 지표 → 연락처.',
    event: '- 분야: 행사·이벤트 기획 — 행사 개요 → 목적·기대 효과 → 프로그램 순서 → 준비 절차 → 역할 분담 → 예산.'
  };
  var FIELD_LABEL = {
    auto: '자동', sales: '영업·제안', ir: '투자(IR)', plan: '사업 계획', marketing: '마케팅·홍보',
    edu: '교육·강의', report: '업무·성과 보고', research: '연구·분석', company: '회사·서비스 소개', event: '행사·기획'
  };

  var SHAPES = [
    { key: '표지', label: '표지', rule: '① 표지 — kicker + h1(한 줄 제목, 강조어는 <span class="gradient-text">) + lede 한 문장 + pill 2개' },
    { key: '한 문장 결론', label: '한 문장 결론', rule: '⑨ 큰 인용 — 이 발표의 결론 한 문장을 h2 크기로 크게, 아래에 출처·맥락 한 줄' },
    { key: '큰 숫자', label: '큰 숫자', rule: '④ 큰 숫자 — 숫자 하나를 120px 이상으로, 단위·기준 시점은 아래 작게' },
    { key: '둘로 나누기', label: '둘로 나누기', rule: '⑤ 좌우 2단 — 전·후/문제·해결은 ⑥ 비교 카드, 장단점은 ㉕로 나눈다' },
    { key: '카드 3열', label: '카드 3열', rule: '② 3열 카드 — 카드 3개, 카드마다 h4 제목 + 설명 1~2문장' },
    { key: '타임라인', label: '타임라인', rule: '⑦ 단계(로드맵) / ⑫ 날짜 타임라인 / ㉝ 연도 마일스톤 — 시간 순서가 보이게' },
    { key: '비교표', label: '비교표', rule: '⑪ 표 — 열 2~5개·행 3~8개, 수치는 자료에 있는 값만, 강조는 한 열만' },
    { key: '대시보드', label: '대시보드', rule: '③ KPI 3~4개 + ㉓ 세로 막대(또는 ⑧ 막대)로 지표를 한눈에' },
    { key: '사진 가득', label: '사진 가득', rule: '㊵ 사진 가득 — 사진이 화면 전체, 한 줄 제목과 짧은 설명만' }
  ];

  var TARGETS = {
    claude: {
      label: 'Claude (Artifacts)',
      tag: 'HTML 아티팩트',
      html: true,
      how: 'Claude의 Artifacts 패널에서 바로 렌더되는 단일 HTML 아티팩트로 출력한다.',
      output: [
        '- 결과는 **하나의 HTML 아티팩트**로 만든다. <!DOCTYPE html> 로 시작하고 <style>을 문서 안에 넣는다.',
        '- 응답 첫 줄에 <!DOCTYPE html> 만, 마지막 줄에 </html>. 그 앞뒤로 설명 문장·인사·요약을 쓰지 않는다.',
        '- 외부 스크립트·CDN·이미지 링크 금지(오프라인에서도 열려야 한다). 아이콘이 필요하면 인라인 SVG로 그린다.',
        '- 각 슬라이드는 <section class="slide"> 블록이고, 자바스크립트 없이 세로로 스크롤되거나 16:9로 넘겨 볼 수 있게 만든다.'
      ]
    },
    chatgpt: {
      label: 'ChatGPT',
      tag: '단일 HTML 파일',
      html: true,
      how: '대화창에 붙여넣으면 코드 블록 하나로 완성된 단일 HTML 파일을 받는다.',
      output: [
        '- 결과는 **완성된 단일 HTML 파일** 하나를 ```html 코드 블록 하나에 담아 출력한다.',
        '- 코드 블록 밖에는 "아래를 복사해 index.html로 저장하세요" 정도의 한 줄만 쓴다.',
        '- CSS는 파일 안 <style>에 넣고, 외부 CDN·폰트 링크·이미지 URL은 쓰지 않는다.',
        '- 브라우저에서 파일을 열면 바로 보여야 한다(서버·빌드 없음).'
      ]
    },
    gemini: {
      label: 'Gemini (Canvas)',
      tag: 'Canvas 문서',
      html: true,
      how: 'Canvas에서 단일 HTML 문서로 만들고, 미리보기에서 바로 확인한다.',
      output: [
        '- 결과는 **Canvas에서 단일 HTML 문서**로 작성한다. <!DOCTYPE html> 로 시작하고 CSS는 <style>에 넣는다.',
        '- 외부 라이브러리·CDN을 쓰지 않고, Canvas 미리보기에서 바로 렌더되게 만든다.',
        '- 슬라이드는 <section class="slide"> 블록으로 나누고, 각 장이 16:9 한 화면에 들어가게 한다.',
        '- 완성 후 Canvas 문서 제목을 "{덱제목}"으로 지정한다.'
      ]
    },
    gamma: {
      label: 'Gamma / Genspark',
      tag: '덱 개요(붙여넣기)',
      html: false,
      how: 'Gamma의 "텍스트 붙여넣기 → 덱 생성"에 그대로 넣는 개요 형식으로 출력한다.',
      output: [
        '- 결과는 **덱 개요 텍스트**로만 쓴다. HTML·CSS·코드 블록 금지.',
        '- 첫 부분에 Gamma 테마 설정용 한 줄: "테마 색: 배경 {bg} / 포인트 {accent} / 글꼴 {fontLabel}"',
        '- 장마다 "## {번호}. {제목}" 다음에 불릿 2~6개. 불릿은 한 줄 40자 안쪽의 완성된 문장.',
        '- 표가 필요한 장은 "| 구분 | A | B |" 형태의 마크다운 표로 쓴다.',
        '- 이미지가 필요한 장은 마지막 줄에 "[이미지: 영문 검색어 2~3단어]"만 적는다.'
      ]
    },
    markdown: {
      label: '범용 Markdown',
      tag: 'MD 개요',
      html: false,
      how: '어떤 AI에든 붙여넣을 수 있는 마크다운 슬라이드 개요로 출력한다.',
      output: [
        '- 결과는 **마크다운 문서** 하나로 출력한다. 코드 블록·HTML 태그 금지.',
        '- 문서 맨 위에 "디자인 토큰" 표(배경·카드·글자·포인트 HEX, 폰트, 모서리)를 넣어 다른 도구에서 그대로 설정할 수 있게 한다.',
        '- 장마다 "## {번호}. {제목}" + 불릿 2~6개. 발표자 대본이 필요하면 "> 대본: …" 한 줄.',
        '- 표는 마크다운 표로, 비교가 필요한 장에만 쓴다.'
      ]
    },
    notebooklm: {
      label: 'NotebookLM (Gemini Notebook)',
      tag: '소스 .md + Studio 지시문',
      html: false,
      notice: 'NotebookLM에 올리면 입력 내용이 Google 계정으로 전송·저장됩니다',
      role: '이 문서는 NotebookLM에 올릴 발표 덱 기획서(소스)다. 아래 사양과 자료만으로 슬라이드를 설계하며, 적히지 않은 내용은 지어내지 않는다.',
      how: '소스용 .md를 NotebookLM에 올리고, Studio의 「Describe the slide deck」에 짧은 지시문을 붙여넣어 덱을 만든다.',
      output: [
        '- 이 문서는 NotebookLM에 **소스로 올리는 덱 기획서**다. 명령문이 아니라 사양서로 읽히게 쓴다.',
        '- 덱 제목·장수·구역 순서·디자인 토큰·금지 규칙을 이 문서 하나에 모두 담는다.',
        '- NotebookLM Studio의 「Describe the slide deck」에는 별도 지시문(1~3문장)만 넣으므로, 이 문서에는 그 지시문이 참조할 근거와 사양을 남긴다.',
        '- HTML·CSS·코드 블록은 쓰지 않는다. 표는 마크다운 표로만 쓴다.'
      ]
    }
  };

  var FORMATS = {
    html_slide: {
      label: 'HTML 슬라이드 (16:9)',
      card: 'HTML 슬라이드', cardSub: '16:9 발표용',
      short: '16:9',
      html: true,
      rule: '- 출력 형태: 16:9 발표 슬라이드. 슬라이드 한 장이 1600×900 기준 한 화면에 들어가고, 화면이 작으면 가로 스크롤 없이 축소된다. 장을 넘기는 방식(세로 스크롤 또는 좌우 넘김) 중 하나를 골라 일관되게 쓴다.'
    },
    html_report: {
      label: '웹 리포트 (스크롤형)',
      card: '웹 리포트', cardSub: '스크롤형',
      short: '웹 리포트',
      html: true,
      rule: '- 출력 형태: 휴대폰에서 읽는 **웹 리포트**. 슬라이드를 세로로 길게 이어 붙이고, 본문 17px 이상·한 줄 68자 안쪽·누르는 것 44px 이상. 표는 640px 이하에서 행 카드로 바꾼다.'
    },
    md_outline: {
      label: 'Markdown 개요',
      card: 'Markdown 개요', cardSub: '붙여넣기용',
      short: 'MD 개요',
      html: false,
      rule: '- 출력 형태: 마크다운 개요. 장마다 "## {번호}. {제목}" + 불릿 2~6개, 표는 마크다운 표로.'
    },
    pptx_text: {
      label: 'PPTX 작성용 텍스트',
      card: 'PPTX 텍스트', cardSub: '옮겨 담기',
      short: 'PPTX 텍스트',
      html: false,
      rule: '- 출력 형태: PPTX에 옮겨 담을 텍스트. 장마다 "장 n — 제목" / "부제: …" / 불릿 3~5개 / "도형: 표·막대 등" 한 줄. 디자인은 토큰 값만 적고 HTML은 쓰지 않는다.'
    },
    html_print: {
      label: '인쇄·PDF용 HTML (A4)',
      card: 'PDF·인쇄용', cardSub: 'A4 한 장씩',
      short: 'PDF·인쇄',
      html: true,
      rule: '- 출력 형태: 인쇄·PDF로 뽑는 HTML. A4 세로 기준 @page{size:A4;margin:0} 과 .slide{page-break-after:always}를 넣고, 화면에서는 종이처럼 보이게 한다. 화면 넘김 스크립트는 넣지 않는다.'
    },
    script_txt: {
      label: '발표 대본 (TXT)',
      card: '발표 대본', cardSub: 'TXT 대본만',
      short: '대본 TXT',
      html: false,
      plain: true,          // 내려받는 파일이 마크다운이 아니라 순수 텍스트(.txt)다
      rule: '- 출력 형태: 발표 대본만. 장마다 "## n. 제목" 아래에 실제로 말할 구어체 대본 2~5문장. 슬라이드 마크업·CSS는 만들지 않는다. 필요하면 대본 앞에 "화면: 무엇이 보이는지" 한 줄.'
    }
  };

  /* ── 느낌 말 통역 (engine/feel.py 이식) ───────────────────────────── */
  var FEELS = [
    { key: 'luxury', mood: 'luxury', title: '고급스럽게',
      words: ['고급스럽', '고급지', '고급', '세련', '우아', '품위', '럭셔리', '명품'],
      lines: [['표지 제목', '화면 높이의 1/6 정도로 키우고 자간을 좁힌다', 'h1 118px'],
              ['강조', '강조는 한 화면에 한 곳만 — 표지의 한 단어 또는 KPI 숫자 하나', 'accent 1곳'],
              ['여백', '카드 사이 간격을 1.4배로 늘리고 테두리·그림자를 뺀다', '.card{border:0;box-shadow:none}'],
              ['색', '두 색만 쓰고 그라데이션·빛 번짐은 넣지 않는다', 'gradient 금지']],
      drop: ['빛 번짐', '그라데이션', '이모지', '영문 꼬리표'], patch: { density: 'light', elements: 'minimal', tone: 'formal' } },
    { key: 'quiet', mood: 'quiet', title: '깔끔하게·차분하게',
      words: ['깔끔', '심플', '미니멀', '모던', '단정', '차분', '정돈', '간결', '군더더기'],
      lines: [['한 장 요소 수', '카드 2개·불릿 3개 이하로 줄이고 제목 크기를 키운다', '카드 2 · 불릿 3'],
              ['레이아웃', '큰 숫자·인용·한 문장 강조 중심, 표와 아이콘은 최소로', '④·⑨ 위주'],
              ['여백', '본문 줄 간격 1.75, 카드 안쪽 여백 28px', '.card{padding:28px}']],
      drop: ['장식 도형', '그림자', '아이콘 남발'], patch: { density: 'light', elements: 'minimal' } },
    { key: 'bold', mood: 'bold', title: '화려하게·눈에 띄게',
      words: ['화려', '눈에 띄', '강렬', '임팩트', '대담', '트렌디', '역동', '생동감', '밋밋'],
      lines: [['한 장 메시지', '한 장에 메시지 하나만 남기고 제목을 화면 폭에 맞춰 크게', 'h1 128px'],
              ['표지', '표지에만 색면·큰 숫자를 쓰고 본문은 차분하게 이어 간다', '표지 1곳 강조'],
              ['움직임', '장 진입에 fade-up 한 가지, 순서대로 나타나게', 'anim-fade-up']],
      drop: ['모든 장 강조', '느낌표 남발'], patch: { density: 'light', elements: 'rich' } },
    { key: 'shrink', mood: 'quiet', title: '줄여줘·빽빽해·답답해',
      words: ['줄여', '줄이', '빽빽', '답답', '정신없', '과하', '너무 많', '글 많', '짧게'],
      lines: [['본문 글', '불릿을 3개로 줄이고 한 줄 40자 안쪽으로 끊는다(내용 삭제는 하지 않음)', '불릿 3 · 40자'],
              ['긴 목록', '4개 이상 목록은 접어 두고 첫 줄만 보이게 한다', '아코디언'],
              ['밀도', '밀도를 "여백"으로 내리고 카드 안 설명을 한 문장으로', 'density=light'],
              ['죽은 여백', '제목 아래 빈 줄을 없애고 상하 여백을 같게', 'padding 균등']],
      drop: ['중복 설명', '같은 말 반복'], patch: { density: 'light', elements: 'minimal' } },
    { key: 'swiss', mood: 'swiss', title: '정렬·통일감·전문적',
      words: ['정렬', '통일', '격자', '그리드', '전문적', '단호', '스위스'],
      lines: [['제목', '모든 장 제목을 왼쪽 정렬·같은 크기로 통일', 'h2 58px left'],
              ['격자', '12칸 격자에 맞춰 카드 폭을 같게', 'grid g3 · gap 32px'],
              ['번호', '장마다 왼쪽 위 01·02 섹션 번호', '.kicker 01 · 02']],
      drop: ['가운데 정렬 남발', '제각각 카드 크기'], patch: { density: 'normal', elements: 'normal', tone: 'formal' } },
    { key: 'spec', mood: 'spec', title: '신뢰감·숫자 강조',
      words: ['신뢰', '숫자', '데이터', '근거', '지표', '실적', '정확'],
      lines: [['수치', '핵심 숫자를 KPI 카드로 앞세우고 단위·기준 시점을 함께 적는다', 'KPI · 기준일'],
              ['비교', '항목 비교는 표로, 강조는 마지막 열 하나만', '⑪ 표'],
              ['출처', '수치가 나온 장 아래에 출처 한 줄', '각주']],
      drop: ['근거 없는 수식어', '지어낸 숫자'], patch: { density: 'normal', elements: 'rich', tone: 'formal', footnotes: true } },
    { key: 'playful', mood: 'playful', title: '친근하게·따뜻하게',
      words: ['친근', '따뜻', '귀엽', '젊은', '밝', '부드럽', '재밌', '경쾌'],
      lines: [['모서리', '카드 모서리를 16px로 둥글게, 단추는 알약형', 'radius 16px'],
              ['말투', '문장을 짧게 끊고 "~해요" 말투로', 'tone=friendly'],
              ['그림', '아이콘을 카드 제목 위에 하나씩', 'data-icon 1개/카드']],
      drop: ['이모지 남발', '딱딱한 개조식'], patch: { density: 'light', tone: 'friendly', visuals: 'icons' } },
    { key: 'mobile', mood: 'quiet', title: '휴대폰에서도 예쁘게',
      words: ['휴대폰', '모바일', '폰에서', '핸드폰', '작은 화면', '스크롤'],
      lines: [['출력 형태', '발표 슬라이드 대신(또는 함께) 스크롤형 웹 리포트로 낸다', '웹 리포트'],
              ['본문', '휴대폰 본문 17px 이상, 한 줄 68자 안쪽', 'body 17px · 68ch'],
              ['표', '표는 휴대폰에서 행 카드로 바뀌게', '@media 640px'],
              ['누르는 것', '단추·탭은 44px 이상', 'min-height 44px']],
      drop: ['가로 스크롤', '작은 글자'], patch: { track: 'report', density: 'light' } },
    { key: 'ai_off', mood: 'quiet', title: 'AI 티 안 나게',
      words: ['ai 티', 'ai티', '기계', '번역투', '어색', '챗gpt'],
      lines: [['문장', '수식어·감탄을 빼고 사실과 숫자만 남긴다', 'tone=formal'],
              ['표현', '영문 꼬리표·이모지·과한 그라데이션을 뺀다', 'drop 적용'],
              ['구성', '카드보다 표·문장으로, 같은 아이콘 반복 금지', 'elements=normal']],
      drop: ['영문 꼬리표', '이모지', '그라데이션'], patch: { density: 'normal', elements: 'normal', tone: 'formal' } },
    { key: 'convert', mood: 'bold', title: '문의가 많이 오게',
      words: ['문의', '전환', '신청', '클릭', '구매', '상담'],
      lines: [['마지막 장', '다음 행동 한 가지(문의·신청)를 크게, 연락처와 함께', 'CTA 1개'],
              ['첫 장', '첫 화면에 한 줄 약속 + 진한 단추 하나', 'hero + CTA'],
              ['근거', '후기·사례 3개를 숫자와 함께', '후기 3']],
      drop: ['단추 여러 개', '설명만 있는 마무리'], patch: { density: 'light', elements: 'normal', tone: 'friendly' } },
    { key: 'dark', mood: 'tech', title: '다크·테크',
      words: ['다크', '어둡', '테크', '개발자', '사이버', '네온'],
      lines: [['바탕', '어두운 바탕에 밝은 글자, 강조는 한 색만', 'dark 테마'],
              ['수치', '지표를 KPI·막대로 앞세운다', 'KPI · 막대'],
              ['질감', '빛 번짐은 표지에만, 본문은 평평하게', 'glow 표지 1곳']],
      drop: ['형광색 남발', '읽기 어두운 회색 글자'], patch: { density: 'normal', elements: 'rich' } }
  ];
  var MOOD_BASE = {
    luxury: [['여백', '요소 수를 줄이고 여백을 1.3배로', 'padding 112px'], ['글자', '큰 인용·큰 숫자 중심으로', '④ · ⑨'], ['색', '강조는 한 색, 두 색까지만', 'accent 1색']],
    quiet: [['요소', '카드 2개·불릿 3개 이하', '카드 2 · 불릿 3'], ['글자', '제목은 크게, 본문은 한 문장', 'h2 58px'], ['색', '강조색은 한 곳에만', 'accent 1곳']],
    bold: [['제목', '한 줄 메시지를 화면 폭에 맞춰 크게', 'h1 120px'], ['표지', '색면·큰 숫자로 첫인상', '표지 강조'], ['본문', '한 장 한 메시지', '메시지 1개']],
    swiss: [['정렬', '왼쪽 정렬·같은 제목 크기', 'left · 58px'], ['격자', '12칸 격자', 'g3'], ['번호', '섹션 번호 01·02', 'kicker']],
    spec: [['수치', 'KPI 카드로 앞세우기', 'KPI'], ['비교', '표로 정리', '⑪'], ['출처', '기준 시점 표기', '각주']],
    playful: [['모서리', '둥근 카드·알약 단추', 'radius 16px'], ['말투', '짧고 친근하게', 'tone=friendly'], ['그림', '카드마다 아이콘 하나', 'icons']],
    tech: [['바탕', '어두운 바탕', 'dark'], ['수치', 'KPI·막대', 'KPI · 막대'], ['글자', '개조식으로 짧게', 'concise']],
    cardnews: [['한 장', '메시지 하나', '1 msg'], ['문장', '20자 안팎', '20자'], ['넘김', '결론 → 이유 1~2', '결론 먼저']],
    magazine: [['읽기', '리드 문장 + 본문 흐름', 'lede'], ['인용', '큰 인용 한 곳', '⑨'], ['구분', '소제목으로 호흡', 'kicker']],
    auto: [['구성', '한 장에 메시지 하나로 정리', '메시지 1개'], ['글자', '제목과 본문 크기 차이를 크게', 'h2 2.6×'], ['색', '강조색은 한 곳', 'accent 1곳']]
  };
  var CONCRETE_RE = /#[0-9a-fA-F]{3,8}|\d+\s*(?:장|쪽|초|px|pt|%|번|개)|색\s*[:：]|폰트|글꼴\s*[:：]/;

  function norm(t) { return String(t || '').replace(/\s+/g, ' ').trim().toLowerCase(); }

  function findFeels(text) {
    var t = norm(text), hits = [], used = {};
    for (var i = 0; i < FEELS.length; i++) {
      var f = FEELS[i];
      for (var j = 0; j < f.words.length; j++) {
        if (t.indexOf(f.words[j]) >= 0 && !used[f.key]) {
          hits.push(f); used[f.key] = 1; break;
        }
      }
    }
    return hits;
  }

  function interpretFeel(text, opts) {
    opts = opts || {};
    var raw = String(text || '').trim();
    var concrete = CONCRETE_RE.test(raw);
    var hits = findFeels(raw);
    if (/\d+\s*(?:장|쪽|초|px|pt)/.test(raw) && hits.length && hits.every(function (h) { return h.key === 'shrink'; })) {
      hits = []; concrete = true;
    }
    if (!hits.length) {
      return {
        ok: true, matched: false, concrete: concrete, lines: [], drop: [], patch: {}, mood: 'auto',
        message: concrete ? '구체적인 지시로 보입니다. 그대로 실행합니다.'
          : '느낌 말을 찾지 못했습니다. "고급스럽게", "줄여줘", "답답해", "휴대폰에서도 예쁘게"처럼 한두 마디로 말해 주세요.'
      };
    }
    var primary = hits[0], mood = primary.mood, lines = [], seen = {};
    function add(w, s, h) {
      var k = w + '|' + s;
      if (seen[k] || lines.length >= 5) return;
      seen[k] = 1; lines.push({ where: w, what: s, how: h || '' });
    }
    hits.forEach(function (f) { f.lines.forEach(function (l) { add(l[0], l[1], l[2]); }); });
    (MOOD_BASE[mood] || MOOD_BASE.auto).forEach(function (l) {
      if (!lines.some(function (x) { return x.where === l[0]; })) add(l[0], l[1], l[2]);
    });
    if (!lines.length) lines = (MOOD_BASE.auto).map(function (l) { return { where: l[0], what: l[1], how: l[2] }; });
    var patch = {}, drop = [];
    hits.forEach(function (f) {
      Object.keys(f.patch || {}).forEach(function (k) { if (!(k in patch)) patch[k] = f.patch[k]; });
      (f.drop || []).forEach(function (d) { if (drop.indexOf(d) < 0) drop.push(d); });
    });
    return {
      ok: true, matched: true, concrete: concrete, lines: lines.slice(0, 5), mood: mood,
      titles: hits.map(function (f) { return f.title; }), drop: drop.slice(0, 8), patch: patch,
      message: '이대로 .md에 반영할까요? 빼거나 더할 줄이 있으면 다시 말해 주세요.'
    };
  }

  function moodFor(state) {
    var m = state.opts.mood;
    if (m && m !== 'auto') return m;
    var by = MOOD_BY_STYLE[state.theme.style] || '';
    return by ? by + ' (테마 ' + state.theme.styleLabel + '에서 자동)' : 'auto';
  }

  function fmtDate(d) {
    d = d || new Date();
    function p(n) { return (n < 10 ? '0' : '') + n; }
    return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes());
  }

  function tokenCss(t) {
    return ':root{\n' +
      '  --bg:' + t.bg + ';            /* 바탕 */\n' +
      '  --surface:' + t.surface + ';      /* 카드 */\n' +
      '  --surface-2:' + (t.surface2 || t.surface) + ';    /* 카드 안 보조 면 */\n' +
      '  --border:' + (t.border || 'rgba(0,0,0,.12)') + ';\n' +
      '  --text-1:' + t.text + ';        /* 본문 글자 */\n' +
      '  --text-2:' + (t.text2 || t.text) + ';        /* 보조 글자 */\n' +
      '  --accent:' + t.accent + ';        /* 포인트 */\n' +
      '  --accent-2:' + t.accent2 + ';      /* 두 번째 포인트 */\n' +
      '  --radius:' + (t.radius || 0) + 'px;\n' +
      "  --font-display:" + t.fontDisplay + ';\n' +
      "  --font-sans:" + t.fontSans + ';\n' +
      '}';
  }

  /* 출력 형식별 파일명 접미사·확장자·MIME — .md로 고정하지 않는다 */
  var FILE_KINDS = {
    html_slide: { suffix: 'slides', ext: 'md', mime: 'text/markdown;charset=utf-8', icon: 'MD' },
    html_report: { suffix: 'report', ext: 'md', mime: 'text/markdown;charset=utf-8', icon: 'MD' },
    md_outline: { suffix: 'prompt', ext: 'md', mime: 'text/markdown;charset=utf-8', icon: 'MD' },
    pptx_text: { suffix: 'pptx', ext: 'md', mime: 'text/markdown;charset=utf-8', icon: 'MD' },
    html_print: { suffix: 'print', ext: 'md', mime: 'text/markdown;charset=utf-8', icon: 'MD' },
    script_txt: { suffix: 'script', ext: 'txt', mime: 'text/plain;charset=utf-8', icon: 'TXT' }
  };

  function fileBase(name) {
    return String(name || '슬라이드').replace(/[\\/:*?"<>|\r\n\t]+/g, ' ').replace(/\s+/g, '-').replace(/^-+|-+$/g, '').slice(0, 48) || '슬라이드';
  }

  function fileKind(state) { return FILE_KINDS[effectiveFormat(state)] || FILE_KINDS.md_outline; }

  function fileName(state) {
    var k = fileKind(state);
    return fileBase(state.theme.name) + '-' + k.suffix + '.' + k.ext;
  }

  /* 이 대상 AI가 쓸 수 있는 출력 형식 — HTML을 못 받는 AI는 HTML 계열을 모두 제외한다 */
  function allowedFormats(state) {
    var t = TARGETS[state.target] || TARGETS.claude;
    return Object.keys(FORMATS).filter(function (k) { return t.html ? true : !FORMATS[k].html; });
  }

  function isFormatAllowed(state, key) {
    var f = FORMATS[key];
    if (!f) return false;
    var t = TARGETS[state.target] || TARGETS.claude;
    return t.html ? true : !f.html;
  }

  function effectiveFormat(state) {
    var t = TARGETS[state.target] || TARGETS.claude;
    if (state.format && isFormatAllowed(state, state.format)) return state.format;
    return t.html ? 'html_slide' : 'md_outline';
  }

  function buildPrompt(state) {
    var t = state.theme, T = TARGETS[state.target] || TARGETS.claude;
    var fmtKey = effectiveFormat(state);
    var fmt = FORMATS[fmtKey] || FORMATS.html_slide;
    var o = state.opts;
    var brief = state.brief || {};
    var feel = state.feel || null;
    var title = (state.title || '').trim() || (brief.who_goal ? brief.who_goal.slice(0, 30) + ' 보고' : '제목 없는 발표');
    var lines = [];

    lines.push('[역할]');
    lines.push(T.role || '너는 발표 자료를 만드는 기획자 겸 디자이너다. 아래의 자료·기획·디자인 토큰·금지 규칙만으로 슬라이드를 만든다. 내가 말하지 않은 내용을 지어내지 않는다.');
    lines.push('');

    lines.push('[출력 — ' + T.label + ']');
    lines.push.apply(lines, T.output.map(function (x) { return x.replace(/\{bg\}/g, t.bg).replace(/\{accent\}/g, t.accent).replace(/\{fontLabel\}/g, t.fontLabel).replace(/\{덱제목\}/g, title); }));
    if (T.html || fmtKey !== 'md_outline') lines.push(fmt.rule);   // 개요형 AI는 위 출력 규칙과 겹치므로 생략
    lines.push('');

    lines.push('[디자인 — 이 테마를 그대로 쓴다]');
    lines.push('- 테마: ' + t.name + ' (' + t.id + ') · ' + (t.styleLabel || t.category) + (t.styleDesc ? ' — ' + t.styleDesc : ''));
    lines.push('- 색: 바탕 ' + t.bg + ' / 카드 ' + t.surface + ' / 글자 ' + t.text + (t.text2 ? ' / 보조 글자 ' + t.text2 : '') + ' / 포인트 ' + t.accent + ' / 두 번째 포인트 ' + t.accent2);
    lines.push('- 폰트: 제목 ' + t.fontLabel + ' (' + t.fontDisplay + ') · 본문 ' + (t.fontSans || t.fontDisplay));
    lines.push('- 모서리 ' + (t.radius || 0) + 'px, 그림자는 카드에만 옅게. 다크 테마' + (t.dark ? '이므로 어두운 바탕에 밝은 글자를 쓴다.' : '가 아니므로 밝은 바탕을 유지한다.'));
    lines.push('- 문서 맨 위에 아래 토큰을 그대로 선언한다. 모든 색은 var(--accent) 같은 토큰으로만 쓴다(임의 HEX 금지).');
    tokenCss(t).split('\n').forEach(function (row) { lines.push('  ' + row); });
    lines.push('- 1600×900 기준: 본문 22px 이상, 제목 54px 이상, 보조 글자 18px 이상. 배경과 글자 대비 4.5:1 이상.');
    lines.push('- 폰트가 없으면 같은 계열(고딕/명조/고정폭) 시스템 폰트로 대체한다. 외부 폰트 CDN은 쓰지 않는다.');
    lines.push('');

    lines.push('[내용 계약 — 디자인보다 먼저 지킨다. 어기면 그 장을 다시 만든다]');
    lines.push('C1. 원문이나 확정 개요가 N개를 선언하면(5원칙·7단계·6가지·9개 항목·4대 과제 등) 덱 전체에 그 N개가 모두 나와야 한다. 임의로 4개·5개로 줄이지 않는다.');
    lines.push('C2. 한 장에 담을 수 있는 양(카드 8개, 불릿 6개, 표 8행)을 넘으면 제목 뒤에 「(1/2)」·「(2/2)」를 붙여 장을 나눈다. 나눈 장의 제목은 반드시 「원제목 (2/2)」 형식이다.');
    lines.push('C3. 나눈 장의 kicker는 「05-2」처럼 원래 장 번호 뒤에 -2를 붙인다.');
    lines.push('C4. 지면·시간 때문에 일부만 다룰 때는 제목에 「N개 중 M개」를 반드시 적는다.');
    lines.push('C5. 어떤 이유로든 항목을 빼면 덱 끝 「참고」 장에 「다루지 않은 항목」 목록을 남긴다. 조용히 빼지 않는다.');
    lines.push('- 제목이 약속한 개수와 본문 개수를 일치시킨다. 제목이 「7단계」면 본문에 7개를 그리거나 (1/2)·(2/2)로 나눈다.');
    lines.push('- 결론 먼저: 표지 다음 첫 본문 장에서 이 발표의 결론을 한 문장으로 말하고, 이후 장이 그 근거를 편다. 장 제목은 명사구가 아니라 결론을 말하는 문장으로 쓴다.');
    lines.push('- 자료 우선순위: ① 사용자 자료의 주장·수치 → ② 사용자 추가 요청 → ③ 일반 배경지식(수치 금지). 자료에 있는 고유명사·수치·표현은 그대로 존중한다.');
    lines.push('');

    var filled = [
      ['1) 보는 사람 · 다 보고 누를 단추', brief.who_goal],
      ['2) 첫 화면 한 줄 + 단추', brief.first_screen],
      ['3) 구역 순서', brief.order],
      ['4) 결 — 색 1 · 글꼴 1 · 움직임 1', brief.style],
      ['5) 뺄 것', brief.drop]
    ].filter(function (x) { return x[1] && String(x[1]).trim(); });
    if (filled.length) {
      lines.push('[5줄 기획 — 이 순서와 결을 지킨다]');
      filled.forEach(function (x) { lines.push('- ' + x[0] + ': ' + String(x[1]).trim()); });
      lines.push('');
    }

    if (feel && feel.matched && feel.lines && feel.lines.length) {
      lines.push('[느낌 말 통역 — 승인된 줄]');
      feel.lines.forEach(function (l) { lines.push('- ' + l.where + ': ' + l.what + (l.how ? ' (' + l.how + ')' : '')); });
      if (feel.drop && feel.drop.length) lines.push('- 빼기: ' + feel.drop.join(', '));
      lines.push('');
    } else if (state.feelText && String(state.feelText).trim()) {
      lines.push('[느낌 — 사용자가 쓴 말]');
      lines.push('- "' + String(state.feelText).trim() + '" — 이 말이 뜻하는 바를 디자인과 문장에 반영한다.');
      lines.push('');
    }

    lines.push('[세부 조건]');
    lines.push('- 발표 목적: ' + (PURPOSE[o.purpose] || PURPOSE.report));
    lines.push('- 청중: ' + (AUDIENCE[o.audience] || AUDIENCE.general));
    lines.push('- 문체: ' + (TONE[o.tone] || TONE.formal));
    lines.push('- 내용 밀도: ' + (DENSITY[o.density] || DENSITY.normal));
    lines.push('- 언어: ' + (LANG[o.language] || LANG.ko));
    var moodKey = (o.mood && o.mood !== 'auto') ? o.mood : (MOOD_BY_STYLE[t.style] || '');
    if (MOOD_RULES[moodKey]) lines.push(MOOD_RULES[moodKey]);
    if (ELEMENT_RULES[o.elements]) lines.push(ELEMENT_RULES[o.elements]);
    if (FIELD_RULES[o.field]) lines.push(FIELD_RULES[o.field]);
    if (o.notes === 'none') lines.push('- 발표자 대본은 쓰지 않는다.');
    else lines.push('- 발표자 대본: 슬라이드마다 ' + (NOTES[o.notes] || NOTES.normal) + ' (구어체).');
    lines.push('- 그림: ' + (o.visuals === 'photos' ? '사진이 어울리는 장에만 사진을 넣고, 사진 자리는 한쪽 40% 이하로 비워 둔다(사진 URL을 지어내지 말고 [이미지: 검색어]로 표시).'
      : o.visuals === 'icons' ? '카드·지표 제목 위에 내용에 맞는 아이콘 하나(인라인 SVG). 표지·큰 숫자·인용 장에는 넣지 않는다.'
      : '아이콘·사진을 넣지 않는다.'));
    if (o.shapes && o.shapes.length) {
      lines.push('- 반드시 쓸 장 모양: ' + o.shapes.join(', '));
      o.shapes.forEach(function (s) {
        var sh = SHAPES.filter(function (x) { return x.key === s; })[0];
        if (sh) lines.push('  · ' + sh.rule);
      });
    }
    lines.push('');

    lines.push('[장수와 구성]');
    lines.push('- 정확히 ' + o.slides + '장. 1장은 표지, 마지막 장은 ' + (o.closing === 'thanks' ? '감사 인사' : o.closing === 'qna' ? '질의응답' : '핵심 요약') + '.');
    lines.push('- 자료의 항목이 많아도 장수는 ' + o.slides + '장에서 ±2장 안에서만 조정한다. 넘치는 항목은 카드 2~3개로 묶어 요약하고, 그래도 남으면 「참고」 장 한 장으로 모은다.');
    if (o.toc) lines.push('- 표지 다음에 목차(4~8개) 한 장을 넣는다.');
    if (o.dividers) lines.push('- 큰 주제가 바뀔 때 섹션 간지 한 장을 넣는다(간지도 장수에 포함).');
    if (o.footnotes) lines.push('- 수치를 쓴 장 맨 아래에 "출처: 기관명, 기준 시점" 한 줄을 넣는다.');
    if (o.presenter || o.org || o.date) {
      lines.push('- 표지 아래 pill에 다음을 그대로 표시: ' + [o.presenter, o.org, o.date].filter(Boolean).join(' · '));
    }
    lines.push('');

    if (fmt.html) {
      lines.push('[레이아웃 규격 — 이 클래스 구조를 그대로 쓴다]');
      lines.push('① 표지: <span class="kicker">날짜·성격</span> + <h1 class="h1">한 줄 제목<br><span class="gradient-text">강조</span></h1> + <p class="lede">한 문장</p> + pill 2개');
      lines.push('② 카드: <span class="kicker">01 · 소제목</span><h2 class="h2">메시지</h2><div class="grid g3|g4"><div class="card"><h4>제목</h4><p class="dim">설명 1~2문장</p></div>…</div>');
      lines.push('③ KPI: <div class="grid g4"><div class="card"><div style="font-size:56px;font-weight:800">70.6%</div><h4>지표 이름</h4><p class="dim">기준 시점 · 출처</p></div>…</div>');
      lines.push('④ 큰 숫자: <div style="font-size:150px;font-weight:800" class="gradient-text">2.4%</div><p class="lede">이 숫자의 의미</p>');
      lines.push('⑤ 좌우 2단: <div class="grid g2" style="align-items:start"><div><p class="lede">설명</p></div><div class="card"><ul><li>요점</li></ul></div></div>');
      lines.push('⑥ 비교: <div class="grid g2"><div class="card">이전</div><div class="card card-accent">이후</div></div>');
      lines.push('⑦ 단계: <div class="grid g4"><div class="card"><div class="kicker">STEP 1</div><h4>단계 이름</h4><p class="dim">내용</p></div>…</div> (3~7개)');
      lines.push('⑧ 막대: <div><div class="row" style="justify-content:space-between"><b>항목</b><b>62%</b></div><div style="height:18px;background:var(--surface-2);border-radius:9px"><div style="width:62%;height:100%;background:var(--accent)"></div></div></div>');
      lines.push('⑨ 인용: <p class="h2">"한 문장 메시지"</p><p class="dim">— 출처 또는 맥락</p>');
      lines.push('⑩ 마무리: <span class="kicker">SUMMARY</span><h2 class="h2">핵심 요약 한 줄</h2> + 요약 카드 3개');
      lines.push('⑪ 표: <table class="tbl"><thead><tr><th>구분</th><th class="num">2025</th><th class="num">2026</th></tr></thead><tbody><tr><td>항목</td><td class="num">62%</td><td class="num"><b>71%</b></td></tr></tbody></table>');
      lines.push('⑫ 타임라인: <div class="tl"><div class="tl-item"><div class="tl-dot">1</div><h4>단계</h4><p class="dim">설명</p></div>…</div>');
      lines.push('');
      lines.push('[개수 확장 규격]');
      lines.push('- 카드 3~8개(3개 g3, 4~8개 g4·5개부터 두 줄), KPI 3~6개, 단계 3~7개, 타임라인 3~7개, 표 열 2~5·행 3~8, 큰 숫자는 한 장에 하나.');
      lines.push('- 같은 레이아웃을 연속해서 쓰지 말고 골고루 섞는다. 슬라이드마다 카드 3개를 나란히 놓는 구성을 습관처럼 반복하지 않는다.');
      lines.push('');
    } else {
      lines.push('[장 구성]');
      lines.push('- 장마다 "## 번호. 제목" + 불릿 2~6개. 제목은 결론을 말하는 문장으로.');
      lines.push('- 표·비교·단계는 불릿 대신 마크다운 표나 번호 목록으로 정리한다.');
      lines.push('');
    }

    lines.push('[금지 — 하나라도 어기면 다시 만든다]');
    lines.push('- 이모지·이모티콘 금지. 모든 불릿에 아이콘을 하나씩 붙이지 않는다.');
    lines.push('- 자료에 없는 수치·고유명사·인용·사람 이름 금지. 수치에는 기준 시점을 붙인다.');
    lines.push('- "AI가 만든 티"가 나는 표현 금지: 과장된 광고 문구, 의미 없는 영문 꼬리표, 같은 말 반복, 내용을 채우려는 장식.');
    lines.push('- 이 지시문의 내용(작성자 역할, "프롬프트", "AI" 등)을 슬라이드나 대본에 쓰지 않는다. 발표자는 주제 담당자로서 자연스럽게 말한다.');
    if (fmt.html) lines.push('- 외부 라이브러리(Tailwind 등)·CDN·<img> 외부 URL 금지. 클래스 이름은 위 규격의 것만 쓴다.');
    lines.push('- 설명 문장·인사·요약을 결과물 앞뒤에 붙이지 않는다.');
    lines.push('');

    lines.push('[주제·메모]');
    lines.push(title ? '- 주제: ' + title : '- 주제: (자료에서 정한다)');
    if (state.topic && state.topic.trim() && state.topic.trim() !== title) lines.push('- 발표 주제: ' + state.topic.trim());
    if (state.memo && state.memo.trim()) lines.push('- 메모·추가 요청:\n' + state.memo.trim());
    else lines.push('- 메모: (없음 — 자료와 위 조건만으로 만든다)');
    lines.push('');

    lines.push('[만들기 전에 스스로 검수]');
    lines.push('1) 장수 = ' + o.slides + '장인가?  2) 원문의 N개 항목이 모두 나왔는가?  3) 색은 토큰만 썼는가?  4) 금지 항목이 0인가?  5) 제목이 결론을 말하는가?');
    lines.push('위 5개 중 하나라도 어긋나면 출력 전에 고친다. 고친 뒤에는 설명 없이 결과물만 낸다.');

    return lines.join('\n');
  }

  /* Studio 「Describe the slide deck」 입력란에 넣는 1~3문장 지시문 */
  function buildStudioInstruction(state) {
    var t = state.theme, o = state.opts;
    var title = (state.title || '').trim();
    var lang = o.language || 'ko';
    var out = [];
    if (lang === 'en') {
      out.push('Using the uploaded source, build a ' + o.slides + '-slide deck titled "' + (title || 'Untitled') + '" in the ' + t.name + ' theme (background ' + t.bg + ', accent ' + t.accent + ').');
      out.push('Keep the section order and five-line brief from the source, make every slide title state its conclusion, and use only numbers that appear in the source.');
    } else {
      out.push('올린 소스를 그대로 따라 ' + t.name + ' 테마(바탕 ' + t.bg + ' · 포인트 ' + t.accent + ')로 ' + o.slides + '장짜리 발표 덱을 만들어 주세요.');
      out.push('구역 순서와 5줄 기획은 소스에 적힌 대로 지키고, 각 장 제목은 결론을 말하는 문장으로 쓰며, 소스에 없는 수치는 넣지 마세요.');
    }
    if (lang === 'ko_en') out.push('(English) Build the same deck in Korean with one English subtitle line under each slide title.');
    return out.join(' ');
  }

  function buildDoc(state) {
    var t = state.theme;
    var T = TARGETS[state.target] || TARGETS.claude;
    var fmtKey = effectiveFormat(state);
    var fmt = FORMATS[fmtKey] || FORMATS.html_slide;
    var kind = FILE_KINDS[fmtKey] || FILE_KINDS.md_outline;
    var o = state.opts;
    var nlm = state.target === 'notebooklm';
    var title = (state.title || '').trim() || '제목 없는 발표';
    var prompt = buildPrompt(state);
    var instr = nlm ? buildStudioInstruction(state) : '';
    var md = [];
    md.push('# ' + oneLine(title) + (nlm ? ' — NotebookLM 소스' : ' — 슬라이드 프롬프트'));
    md.push('');
    if (nlm) {
      md.push('> SlidePrompt Studio가 만든 NotebookLM용 파일입니다. 「덱 기획서 전문」을 NotebookLM의 소스로 올리고, 「Studio 지시문」을 「Describe the slide deck」 입력란에 붙여넣으세요.');
    } else {
      md.push('> SlidePrompt Studio가 만든 파일입니다. 아래 「프롬프트 전문」을 **' + T.label + '**에 그대로 붙여넣으면 이 테마 그대로 슬라이드가 만들어집니다.');
    }
    md.push('');
    md.push('- 만든 때: ' + fmtDate());
    md.push('- 테마: ' + t.name + ' (' + t.id + ') · ' + (t.styleLabel || t.category));
    md.push('- 대상 AI: ' + T.label + ' — ' + T.how);
    md.push('- 출력 형식: ' + fmt.label);
    md.push('- 장수: ' + o.slides + '장');
    md.push('');
    md.push('## 1. 한눈에 보기');
    md.push('');
    md.push('| 항목 | 값 |');
    md.push('| --- | --- |');
    md.push('| 주제 | ' + mdCell(title) + ' |');
    var briefRows = [
      ['보는 사람·목표', state.brief.who_goal], ['첫 화면', state.brief.first_screen],
      ['구역 순서', state.brief.order], ['결(색·글꼴·움직임)', state.brief.style], ['뺄 것', state.brief.drop]
    ];
    briefRows.forEach(function (r) { if (r[1] && r[1].trim()) md.push('| 5줄 기획 · ' + r[0] + ' | ' + mdCell(r[1]) + ' |'); });
    md.push('| 목적 | ' + mdCell(PURPOSE[o.purpose] || '') + ' |');
    md.push('| 청중 | ' + mdCell(AUDIENCE[o.audience] || '') + ' |');
    md.push('| 문체 | ' + mdCell(TONE[o.tone] || '') + ' |');
    md.push('| 밀도 | ' + ({ light: '여백', normal: '보통', dense: '빽빽' }[o.density] || '') + ' |');
    md.push('| 분위기 | ' + mdCell(MOOD_LABEL[moodFor(state).replace(/ \(.*$/, '')] || MOOD_LABEL.auto) + ' |');
    md.push('| 그림 | ' + ({ icons: '아이콘', photos: '사진', none: '없음' }[o.visuals] || '') + ' |');
    md.push('| 표·그래프 | ' + ({ minimal: '적게', normal: '보통', rich: '많이' }[o.elements] || '') + ' |');
    md.push('| 대본 | ' + ({ none: '없음', short: '짧게', normal: '보통', detailed: '자세히' }[o.notes] || '') + ' |');
    md.push('| 마무리 | ' + ({ thanks: '감사 인사', qna: '질의응답', none: '요약' }[o.closing] || '') + ' |');
    if (o.shapes && o.shapes.length) md.push('| 장 모양 | ' + mdCell(o.shapes.join(', ')) + ' |');
    if (state.feel && state.feel.matched) md.push('| 느낌 말 | ' + mdCell((state.feel.titles || []).join(', ')) + ' |');
    md.push('');
    md.push('## 2. 디자인 토큰 — ' + mdCell(t.name));
    md.push('');
    md.push('| 역할 | 값 |');
    md.push('| --- | --- |');
    md.push('| 바탕 | `' + t.bg + '` |');
    md.push('| 카드 | `' + t.surface + '` |');
    md.push('| 본문 글자 | `' + t.text + '` |');
    md.push('| 보조 글자 | `' + (t.text2 || t.text) + '` |');
    md.push('| 포인트 | `' + t.accent + '` |');
    md.push('| 두 번째 포인트 | `' + t.accent2 + '` |');
    md.push('| 제목 폰트 | ' + mdCell(t.fontLabel) + ' — `' + t.fontDisplay + '` |');
    md.push('| 본문 폰트 | `' + (t.fontSans || t.fontDisplay) + '` |');
    md.push('| 모서리 | ' + (t.radius || 0) + 'px |');
    md.push('| 결 | ' + mdCell(t.styleDesc || t.styleLabel || '') + ' |');
    md.push('');
    md.push('```css');
    md.push(tokenCss(t));
    md.push('```');
    md.push('');
    md.push('## 3. ' + (nlm ? '덱 기획서 전문 — NotebookLM 소스로 올리기' : '프롬프트 전문 — ' + T.label + '에 붙여넣기'));
    md.push('');
    md.push('```text');
    md.push(prompt);
    md.push('```');
    md.push('');
    md.push('## 4. ' + (nlm ? 'Studio에서 만들 때 확인할 것' : '받은 뒤 확인할 것'));
    md.push('');
    md.push('- [ ] 장수가 ' + o.slides + '장인가 (표지·마무리 포함)');
    md.push('- [ ] 배경·카드·포인트 색이 위 토큰과 같은가');
    md.push('- [ ] 원문의 「N원칙·N단계」 항목이 하나도 빠지지 않았는가');
    md.push('- [ ] 자료에 없는 숫자·이름이 들어가지 않았는가');
    md.push('');
    if (nlm) {
      md.push('## 5. Studio 지시문 — 「Describe the slide deck」 입력란용');
      md.push('');
      md.push('```text');
      md.push(instr);
      md.push('```');
      md.push('');
    }
    var mdText = md.join('\n') + '\n';
    var fileText = fmt.plain ? buildPlainDoc(state, prompt) : mdText;
    return {
      md: mdText, fileText: fileText, prompt: prompt, instr: instr, title: title,
      fileName: fileName(state), mime: kind.mime, ext: kind.ext, icon: kind.icon,
      chars: { prompt: prompt.length, file: fileText.length, md: mdText.length, instr: instr.length }
    };
  }

  /* 발표 대본(TXT)은 마크다운이 아니라 순수 텍스트로 내려받는다 */
  function buildPlainDoc(state, prompt) {
    var t = state.theme;
    var T = TARGETS[state.target] || TARGETS.claude;
    var fmt = FORMATS[effectiveFormat(state)] || FORMATS.script_txt;
    var o = state.opts;
    var title = (state.title || '').trim() || '제목 없는 발표';
    var lines = [];
    lines.push(title + ' — 발표 대본 프롬프트');
    lines.push('');
    lines.push('만든 때: ' + fmtDate());
    lines.push('테마: ' + t.name + ' (' + t.id + ') · ' + (t.styleLabel || t.category));
    lines.push('대상 AI: ' + T.label);
    lines.push('출력 형식: ' + fmt.label);
    lines.push('장수: ' + o.slides + '장');
    lines.push('');
    lines.push('아래 프롬프트를 그대로 붙여넣으면 슬라이드 대신 발표 대본만 만들어집니다.');
    lines.push('────────────────────────────────────────');
    lines.push(prompt);
    return lines.join('\n') + '\n';
  }

  /* 한 줄로 접기 — 표 셀에 넣을 때는 mdCell을 쓴다 */
  function oneLine(s) { return String(s == null ? '' : s).replace(/\s*\n+\s*/g, ' / ').replace(/\s{2,}/g, ' ').trim(); }

  /* 마크다운 표 셀 — 줄바꿈·파이프를 이스케이프해 표 행이 깨지지 않게 한다 */
  function mdCell(s) { return oneLine(s).replace(/\|/g, '\\|'); }

  window.SPS = {
    TONE: TONE, AUDIENCE: AUDIENCE, PURPOSE: PURPOSE, DENSITY: DENSITY, NOTES: NOTES, LANG: LANG,
    MOOD_LABEL: MOOD_LABEL, MOOD_RULES: MOOD_RULES, MOOD_BY_STYLE: MOOD_BY_STYLE,
    FIELD_LABEL: FIELD_LABEL, SHAPES: SHAPES, TARGETS: TARGETS, FORMATS: FORMATS,
    interpretFeel: interpretFeel, buildDoc: buildDoc, buildPrompt: buildPrompt, buildStudioInstruction: buildStudioInstruction,
    fileName: fileName, fileKind: fileKind, effectiveFormat: effectiveFormat, allowedFormats: allowedFormats,
    isFormatAllowed: isFormatAllowed, moodFor: moodFor, tokenCss: tokenCss, fileBase: fileBase
  };
})();
