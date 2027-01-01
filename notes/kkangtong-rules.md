# 깡통 커뮤니티 글꾸 규칙 (씬북+ 작업에서 확인한 것 포함)

> **언제 쓰나 (사용자 규칙):** 깡통 본문과 업데이트 노트는 **사용자가 써 달라고 할 때만** 씁니다. 가운데 숫자가 올라갈 때(예: 1.6 → 1.7)만 쓸 예정이라, 끝 숫자만 올릴 때는 만들지 않습니다. 쓰기 전에 넣을 항목을 먼저 보여 줍니다.

사용자가 준 기본 가이드 + 이번 작업에서 확인해 추가한 규칙.

## 기본 요구 사항 (사용자 요청)

- 디테일하고 깔끔하고 가독성 좋은 트렌디한 사이트 소개글 스타일. Neumorphism, Liquid Glass, Reveal/Cover 등 효과, 인터랙티브 요소.
- 색감·디자인은 글 분위기(씬북+는 씬북 UI처럼 흑백·회색)와 맞출 것.
- 명조·굴림·궁서체 금지. (Pretendard 등 고딕 계열 사용)
- 코드 블록 안에 적어서 전달.
- 모바일에서 잘리지 않게.
- 문체 "~합니다/~입니다", 어려운 용어 X. 다운로드 링크는 맨 끝(미괄식).

## 사이트 제약 (깡통 가이드 요약)

- 차단: `script`, `form`, `svg`, `link`, `meta`, `object/embed`, 모든 `on*` 이벤트 속성. (`input`도 허용 목록에 없음)
- 상호작용은 `details/summary`, `:hover`, `:focus`/`:focus-within` + `tabindex="0"`, CSS 애니메이션만.
- 자동 변환: `position:fixed→relative`, `overflow:hidden→visible`, `height/min-height:100vh→auto`, `touch-action:none→auto`.
- `body/html/:root{...}` → `.glitch-body{...}`로 바뀜. 배경은 `body{background:...}`로.
- iframe은 YouTube·Suno만. 이미지는 `max-width:100%` 자동. 테이블 border-radius 제거.

## 글자색 지정 규칙 (필수)

**원인:** 사이트에서 글 쓸 때 고른 글자색이 글자 채움색(`-webkit-text-fill-color`)으로 덮어씌워지는 것으로 보임. `color`만 지정하면 안 보임.

1. 글꾸 전체를 class로 감싸고 모든 요소의 글자 채움색이 글자색을 따르게 고정:
   ```css
   .wrap,.wrap *,.wrap *:before,.wrap *:after{-webkit-text-fill-color:currentColor !important;}
   ```
2. 선택자는 **id(#) 대신 class(.)**. (id를 쓴 글꾸는 글자색이 적용되지 않았음)
3. 바깥 상자에 기본 글자색, 다른 색은 바깥 class를 앞에 붙인 선택자로:
   ```css
   .wrap{color:#1d1d20;}
   .wrap .sub{color:#6b6b73;}
   .wrap .dark-box, .wrap .dark-box *{color:#f4f4f5;}
   ```
4. (선택, 가장 강함) 글자 요소마다 인라인으로 둘 다:
   ```html
   <b style="color:#ffffff !important;-webkit-text-fill-color:#ffffff !important;">제목</b>
   ```
   씬북+ 글은 `notes/post/inline.cjs`로 브라우저에서 계산한 색을 자동으로 넣었음.

확인된 사실 / 추정 구분:
- 1번(채움색 고정 필수)은 성공·실패 글 비교로 가장 확실.
- 2번(id 금지)은 비교로 추론. 이유는 미확인(사이트가 id를 바꾸거나 지우는 것으로 추측).
- `color`의 `!important`는 문제 아님(원문 보기 글에서 정상 동작).

## 스크롤 등장 효과 (Reveal)

- `animation-timeline:view()` 사용 시 글 맨 끝 부분은 끝까지 내려도 충분히 올라오지 못해 **반쯤 투명하게 멈출 수 있음**.
- 완전히 선명해지는 시점: `animation-range:entry 0% entry 35%;` (X `cover 26%`)
- 맨 끝 1~2개 부분(다운로드 상자 등)에는 등장 효과를 넣지 않음.
- `@supports (animation-timeline: view()){...}` 안에 넣어, 지원 안 하는 브라우저는 바로 보이게.

## 가로 넘침 방지 (모바일)

- 사이트가 `overflow:hidden`을 풀어 버리므로 장식이 상자 밖으로 나가면 화면이 옆으로 밀림.
- 장식은 `top/left/right/bottom` 0 이상, 안쪽으로만 움직이게(음수 위치 X), 크기는 `min(220px,55%)`처럼.
- 모서리 자르기는 `overflow` 대신 `clip-path:inset(0 round 20px)`.
- 격자는 `grid-template-columns:repeat(auto-fit,minmax(min(100%,300px),1fr))`, 글자 크기는 `clamp()`.


## 사진 넣기 (12-03 사용자 요청)

- 배치: **짝수 장이라 한 줄이 꽉 차면 나란히**(`.sbp-pair`, 600px 이상에서 2열, 휴대폰은 아래로), 아니면 아래로 쭉(`.sbp-one`, 가운데), **많으면 옆으로 밀어 보기**(`.sbp-shots`: flex nowrap + `overflow-x:auto` + 스크롤바 숨김 + scroll-snap, 사진 폭 `min(220px,62vw)`, 위에 '옆으로 밀어 더 보기 →' 안내).
- 화면 사진은 세로로 길어서 `height:auto`(잘라 내지 않음). 휴대폰 사진은 최대 300px 폭.
- 주소: `https://raw.githubusercontent.com/IY-0320/SceneBook-add/claude/scenebook-extension-features-jxvwlo/notes/post/img/<이름>.webp` (공개 저장소 기본 브랜치). `width`/`height`/`loading="lazy"`/`alt`(무슨 화면인지) 꼭 넣기.
- 찍기: `notes/post/shots.cjs` (Pixel 7 크기 412×860 ×2, PC 1100×760, 밝은 테마 'Paper Light', webp로 줄임).
- 미리보기 스크린샷은 등장 효과를 꺼야 빈칸이 안 생김(`.sbp-reveal{animation:none}`).
- **모양이 다른 사진 두 장을 한 줄에**(12-04): `.sbp-row{display:flex;gap:12px;align-items:center;max-width:520px;margin:0 auto}` + 각 `figure`에 `flex:<가로/세로 비율> 1 0` → 높이가 같아지고 휴대폰에서도 한 줄. 좁은 사진 밑 설명은 줄바꿈되니 두 장 아래에 설명 하나.
- **추가 본문(업데이트한 것만 따로 올리는 블록)**(12-04 사용자 지시): 탭하면 열리는 카드 · 맨 위 어두운 히어로 상자 넣지 않음. 섹션 머리 + 흰 카드 + 사진만. 사진 설명은 짧게.
- 미리보기 찍을 때 `loading="lazy"` 사진은 비어 보이므로 `eager`로 바꾼 사본으로 찍기.


## 업데이트 글꾸 (사용자가 기억해 두라고 함)

### 다음 업데이트 본문에서 자세히 설명할 기능 · 이어 그리기 기준

- 예시 인물은 **서연**으로 쓴다. 첫 두 그림에서 서연이 빨간 후드티를 입고 있다가, 옷을 갈아입는 내용이 없는데 세 번째 그림에 흰 티셔츠가 나온 상황으로 시작한다.
- 빨간 후드티가 나온 그림을 크게 열어 **더 보기 → 이어 그리기 기준으로**를 누른다. 위쪽 썸네일로 그림을 고르고, 아래에 불러온 옷과 배경 태그를 확인하거나 고친 뒤 **기준으로 저장**을 눌러야 적용된다고 안내한다. 저장에는 AI 요청이나 안라스 소모가 없다.
- 이 예시에서는 세 번째 그림은 그대로 남고, **다음 답변부터** 빨간 후드티를 기준으로 그림을 요청한다. 같은 장면이 이어지면 매번 다시 고를 필요가 없다. 마지막 답변에 그림과 초안이 아직 없다면 그 답변을 수동으로 그릴 때부터 쓸 수 있다는 점은 따로 짚는다.
- 서연이 대여점을 나서면 배경은 거리로 바뀌고 후드티는 계속 입는다. 이야기에서 옷을 갈아입으면 새 옷을 따른다. 표정·자세·구도는 매번 새로 정한다. 평소에는 자동으로 이어지므로 잘못 이어진 부분을 바로잡고 싶을 때 쓰면 된다고 마무리한다.

### 글꾸 구성과 작성 방법

- 파일: 원본 `notes/post/updates-src.html` → 완성본 `notes/post/kkangtong-updates.html`.
- **본문 글꾸(`kkangtong-post.html`)와 합치지 않고 따로** 전달함. 사용자가 본문 아래에 따로 덧붙임.
- 본문과 같은 디자인(흑백·회색, 어두운 판 + 유리, 접기/펼치기)이지만 class 앞머리는 **`.sbpu`**(본문은 `.sbp`)라서 서로 겹치지 않음.
- 구성: 머리(UPDATES · 업데이트 기록) → **최신 버전 상자**(어두운 판 `.sbpu-latest` 안의 `<details class="sbpu-glass" open>`, 요약 줄 `.sbpu-lsum`에 LATEST·버전·날짜, 아래 목록) → **지난 버전**(흰 카드 `details`, 새 버전일수록 위) → 맺음말. 모든 버전은 누르면 접고 펼 수 있음(사용자 요청).
- 사용자는 이 **어두운 최신 상자 디자인을 더 좋아함**. (한 번 흰 카드로 통일했다가 되돌림)
- 버전 묶기: 사용자 지시로 add.2·add.3·add.4·1.1.0 내용은 **0.6.2-add.1.1.0 하나로** 묶어 적음. 앞으로도 사용자가 정한 버전 단위로 적을 것. 원본 0.6.3을 합칠 때는 0.6.2-add.1.2.0의 이름만 **0.6.3-add.1.2.0으로 바꿈**(0.6.2-add.1.2.0은 따로 없음).
- **원본 업데이트로 바뀐 기능은 업데이트 노트에 적지 않음**(사용자 결정). 앞부분 버전 번호가 바뀐 건 원본을 따라간 것뿐이므로, 노트에는 씬북+에서 한 일만 적는다.
- 새 버전을 올릴 때:
  1. 지금 최신 상자의 버전·날짜·목록을 흰 카드 `<details>` 하나로 바꿔 지난 버전 맨 위에 넣음(`sbpu-tag`=버전, `sbpu-sum`=한 줄 요약, `sbpu-when`=날짜, `sbpu-body` 안에 목록).
  2. 최신 상자에 새 버전 번호·날짜·목록을 씀. 목록은 `<li><b>기능 이름</b> · 설명</li>`.
  3. `node notes/post/updates-inline.cjs notes/post`로 글자마다 인라인 색을 넣어 `kkangtong-updates.html`을 만듦.
  4. 가로 넘침(320·360·414·800px)을 확인하고, 완성본 전체를 코드 블록으로 사용자에게 줌.
- 문장 규칙은 본문과 같음: "~합니다/~입니다", 쉬운 말, **원본과 비교하는 말 금지**(더, ~보다, 달라졌다, 차이, 원본에 없는 등). 씬북 기반 버전은 "씬북 0.6.3을 바탕으로"처럼 사실만 씀.
- 등장 효과는 머리에만 넣음(글 끝에 붙는 블록이라 아래쪽이 반쯤 투명하게 멈출 수 있어서).
- 본문 글꾸(`kkangtong-post.html`)도 기능이 바뀌면 함께 고칠 것(카드 목록·자주 묻는 질문). 사용자가 올린 본문은 자주 묻는 질문이 `details open` + `<div>`로 감싸인 모양.
- **사용자가 사이트에서 직접 고친 노트를 붙여 주면 그것이 기준본**(12-03). 사용자 내용(이름·글)은 그대로 두고 새 버전만 추가. 그 HTML을 `updates-src.html`로 저장하고, `updates-inline.cjs`는 이미 `-webkit-text-fill-color` 인라인이 있는 요소를 건너뛰므로 새 부분에만 색이 들어감. 최신 상자를 흰 카드로 내릴 때는 흰 글자 인라인(`font color` 등)을 카드 색으로 바꿔야 보임.
