# 씬북+ 작업 기록 (다른 세션에서 이어서 하기)

> 새 세션에서는 이 파일을 먼저 읽고 시작하면 됩니다.
> 사용자는 개발자가 아니고 한국어로 대화합니다. 설명은 쉬운 말로, 전문 용어 없이.

## 0. 지금 상태 (2026-12-24 기준, 먼저 읽기)

- **씬북+ 작업 다시 진행 중.** (11-27에 잠시 멈췄다가 11-28에 사용자가 오류 수정·새 기능을 요청해 다시 시작)
- **여기까지 끝(12-24):** 1.6.2를 두 브랜치에 올림. 47차는 사용자 폰 확인까지 끝. 진행 중인 작업 없음. 남은 일은 9번.
- **지금 버전: `0.6.31-add.1.6.2`** (12-24 47차 오류 수정 · 최적화, 사용자 지시로 1.6.2. 그 전 12-22 45~46차, 사용자 지시로 1.6.1. 그 전 12-14 36~44차를 마치고 사용자 지시로 1.6.0(새 기능이 많고 오래 걸려서). 처음엔 1.5.0에 넣기로 했었음: 문단 유연하게 맞추기 · 드래그한 부분 그리기 · 원문 몰래 바뀜(QuickActions)에도 그림 유지 · 숨긴 답변 그림 · 갤러리 '원래 자리로 이동'(메시지 점프만) · 인원수 태그(삽화 · 웹툰 칸 · 모든 칸에 공통) · 드래그 그리기 인물 찾기 · 인물 id보다 이름 먼저 · 형식 고른 그림 재생성 · 그림 삭제 빠르게 · 부하 줄이기(syncTone) · 저장 메타데이터 끄기. 폰 확인: 36~42차 · 44차 OK(42차 삭제 '창 먼저 닫기'까지 OK, '다음 그림으로 다시 열기'는 되돌림). 41차(인물) · 43차(부하)는 폰 체감 확인 전. 12-11 27~35차(오류 수정 + 인물 · 프리셋 폴더 · 여러 개 삭제 새 기능)로 사용자 지시로 1.5.0. 그 전 12-04 24차 오류 수정(큰 창 탭 꾹 누르기 · ⋯ 메뉴 뒤로가기/바깥 누르기)으로 사용자 지시로 1.4.2. 그 전 22차 오류 수정(번역 버튼 뒤 그림 사라짐)으로 사용자 지시로 1.4.1. 12-04 새 기능(번역본 · 세로쓰기 등)이 들어가 사용자 지시로 1.4.0. 그 전 12-04에 오류 수정으로 1.3.1) (원본 씬북 0.6.31 기반, 12-03 사용자 지시로 1.3.0으로 올림. 처음엔 사용자가 0.6.5-add.1.3.0이라 했다가 기반이 0.6.31이라 알리자 정정). 마지막 커밋은 `git log -1`로 확인.
- **사용자 규칙 (꼭 지킬 것)**
  - **버전 숫자는 수정 중에 올리지 않음.** 사용자가 "끝냈다/버전 올려"라고 할 때만 올림. 형식은 `원본버전-add.1.X.0`. 원본을 합치면 앞부분만 원본 번호로 바꾸고 add 숫자는 그대로(사용자 결정, 0.6.3 때).
    올릴 곳: `manifest.json` version, `src/addon/info.mjs`, `ADD.md`, 이 파일, 그리고 **깡통 업데이트 글꾸**(7번).
  - **원본과 비교하는 말 금지**(글꾸·안내 모두): 더, ~보다, 달라졌다, 차이, 원본에 없는 …
  - **시키지 않은 것은 손대지 않기.** 특히 지시문 속 성인 장면 규칙 등 검열 관련 문구.
  - **원본 업데이트 규칙 (0.6.3 때 사용자가 강하게 지적함)**
    1. 원본이 업데이트되면 **먼저 무엇이 추가·변경됐는지 쉬운 말로 브리핑**하고, 사용자가 넣을지 정한 뒤에 합친다. 무조건 합치지 않는다.
    2. 넣기로 한 **원본 기능 변경은 씬북+ 코드에 그대로 따라 넣는다**(화면·디자인만 바뀐 것과 구분해서 설명). 씬북+ 편의 기능은 그대로 이어 간다.
    3. 계획·보고에는 버전 표기보다 **바뀐 코드가 무엇이고 어떻게 넣었는지**를 먼저 쓴다. **버전 표기만 바꾸는 일은 절대 없다**(사용자는 그걸 "사기"라고 함). 계획 글이 그렇게 읽히지 않게 쓸 것.
  - 고친 뒤에는 **실제 SillyTavern으로 확인**하고 결과를 쉬운 말로 알려 주기(6번).
  - **깡통 업데이트 노트(글꾸)는 사용자가 "작성해 달라"고 할 때만 씀**(12-03 사용자 지시). 버전을 올릴 때도 노트 내용은 먼저 쓰지 말 것.
  - **실리에서 업데이트되게 하기:** 작업은 `ccr-…` 브랜치에서 하고, 사용자가 쓰려면 기본 브랜치 `claude/scenebook-extension-features-jxvwlo`로 fast-forward push(`git push origin HEAD:claude/scenebook-extension-features-jxvwlo`). 실리는 기본 브랜치에서 받음.
- **버전별로 한 일** (사용자 기준 묶음)
  - `0.5.3-add.1` (11-26) 첫 버전: 문단 뒤(자동), 그림체 프리셋, 큰 그림 보기(확대·넘기기), 갤러리 삭제, 분석 답 길이, 터치 도구·업데이트 뒤 새로고침.
  - `0.6.2-add.1.1.0` (11-27~28, 예전 add.2·3·4 포함):
    - 원본 0.6.2 병합 (겹치는 기능은 씬북+ 코드, 새 기능만 원본에서 — 1번 참고)
    - **프리셋 빠른 선택**을 시작 탭(자동 삽화와 바로 하기 사이)으로 옮김
    - **재생성 그림체**: 재생성은 늘 지금 씬북 창 그림체 설정을 씀. '사용 안 함'일 때만 그 그림의 원래 그림체(그림체 look 칸은 그때도 지금 설정). 고른 프리셋 이름은 `extensionSettings.autopic2_active_style`(예전 localStorage는 한 번 옮김).
      - 원인 기록: 예전엔 '브라우저에 저장된 이름 + 설정 일치'일 때만 반영해서 실제 기기에서 무시됨(테스트 환경에선 재현 안 됨).
    - **연필 그림체 고정**: 그림 고치기(연필)에서 고른 그림체 프리셋·그림체가 다시 그리기 때 기본 설정으로 저장됨(`pinQuickStyle`).
    - **프리셋 빠른 저장**: 이미지 읽기에서 PNG를 불러오면 'PNG 선택' 옆 버튼 → 예/아니오 창 + 'PNG 파일 이름 그대로 사용' 체크(`src/addon/import-preset.mjs`).
  - `0.6.5-add.1.2.0` (11-28, 처음엔 0.6.2-add.1.2.0 → 원본 0.6.3 → 0.6.4·0.6.5를 합치며 이름만 바꿈):
    - **원본 0.6.4·0.6.5 병합** (사용자에게 먼저 브리핑 후 진행):
      - 0.6.5 작게 표시: `index.js` 그림 폭 `min(360px, 66%)` 원본 그대로 → 휴대폰에서도 줄어듦(Pixel 7: 300→198px, PC 530→350px 확인). 표시 탭 도움말도 원본 그대로.
      - 0.6.4 분석 답 길이: 씬북+는 길이를 **씬북+ 코드**로 처리하므로 git 병합만으론 안 들어감 → `index.js` `plusLength`의 자동값을 원본 `AUTO_ANALYSIS_LENGTH`(16,000)로 바꿈(정밀 분석 상태 추적 요청도 같은 값). `analysis-response.mjs` 도움말 '자동은 16,000…24,000 이상'. 씬북+ 응답 읽기 실패 오류에도 원본 `CUT_REPLY_HELP` 붙임. 정밀 분석 상태 추적 오류 문구는 원본 그대로. studio의 원본 lengthMode 칸은 버리고 씬북+ `analysisLengthField` 유지.
      - `analysis-reply.mjs`, `server-health.mjs`, `tag-rules.mjs`는 원본과 똑같음.
      - **칸 이름 맞추기 (12-03, 사용자 결정):** 원본 안내 문구 `CUT_REPLY_HELP`("직접 정하기로 늘리거나")는 원본 그대로 두고, 씬북+ 분석 답 길이 칸 이름을 원본에 맞춤: 고르기 '자동 / **직접 정하기**', 숫자 칸 '**최대 길이 (토큰)**'(원본 칸 이름), 도움말 '직접 정하기로 24,000 이상'. `ADD.md`·깡통 본문(기능 카드·자주 묻는 질문)도 '직접 정하기'로, 질문 답의 '16,000 정도로'는 자동이 16,000이 됐으므로 '24,000 정도로'. 앞으로 안내 문구는 원본을 따라가고, 씬북+ 화면 이름을 원본 안내에 맞춘다.
    - **원본 0.6.3 병합**: 구도 규칙(`tag-rules.mjs` CAMERA_RULE·CAMERA_RULE_SHORT)에 '카메라가 설 수 있으면 극적인 각도(뒤에서·아래에서·위에서·멀리서·클로즈업)'. 원본과 한 글자도 다르지 않게 들어감(`git diff 7e905e1 -- src/tag-rules.mjs` 비어 있음). 이 규칙은 **기본 지시문 안**에 있으므로, 지시문을 직접 고쳐 저장한 사람에겐 안 들어감(출력 규칙과는 상관없음).
    - **갤러리 그림 형식 칸**(`gallery-format.mjs`): 범위 칸과 함께 걸러짐. 형식 기록 `extensionSettings.autopic2_job_formats`(id→형식, 삽화는 안 적음; 그릴 때·채팅 열 때·갤러리 열 때 기록), 기록 없는 서버 그림은 프롬프트 문장으로 짐작(웹툰 컷·세로 웹툰은 구분 안 돼 둘 다). '전체 삽화'는 서버 최근 100개 + 현재 채팅(서버 플러그인 한도, 늘리려면 플러그인 교체 필요 — 사용자에게 제안만 함).
    - **이미지 읽기 메인·UC 프롬프트 고치기**(`import-ui.mjs` [add] 줄, 고친 값이 설정 적용·장면 열기·프리셋 빠른 저장에 쓰임).
    - **출력 규칙 고치기**(`output-rules.mjs`, `output-rules-store.mjs`, 키 `extensionSettings.autopic2_output_rules`={analysis,injection}, 비면 기본 자동 규칙). 규칙 글은 안 바꾸고 고칠 수 있게만 함.
    - **저장한 지시문 · 지시문 세트**(`prompt-presets.mjs`, 키 `extensionSettings.autopic2_prompt_presets`={analysis,injection,sets}). 이름은 내가 추천해 사용자가 받아들임. 공통 프롬프트는 그림체 프리셋이 맡으므로 넣지 않음.
    - **탭 표시 지연 수정**: `studio.mjs` `frame()`을 rAF+setTimeout으로(그린 뒤 페이지 만들기), 탭 버튼 `transition:none`(`style.css`에 [add] 한 줄). 휴대폰 속도 264ms→80ms.
  - `0.6.31-add.1.3.0` (12-03, 사용자가 '이쯤 되니 됐다'며 올림): 아래 '씬북+ 새 기능'과 12-03 2~8차 수정 전부. 프리셋 고르기 창(검색·★·개수 제한 없음), 프리셋 · 백업 목록(★·적용 중만, 새로 저장, ⋯·⋮ 메뉴), 이미지 읽기 프리셋 삭제·투명 배경, 갤러리 숨긴 그림, 그림 형식 따르기(재생성·연필), 갤러리 고르기·삭제(원본 고르기 방식 + 채팅에서도 빼기), 깔끔한 화면(탭 한 줄·갤러리 위쪽·칩 한 줄), 씬북 선택창, 구역 접기, 꾹 눌러 순서 바꾸기.
  - `0.6.31-add.1.3.1` (12-04, 오류 수정이라 사용자가 1.3.1로): 12-03 9~11차(짝 안 맞는 따옴표 문단, 갤러리 고르기 표시 롤백, 수동 생성 창에서 고른 형식 유지)와 12-04 12~14차(⋯ 메뉴 뒤로가기·바깥 누르기, 프리셋 저장 바로 반영, 프리셋과 달라지면 묻고 반영).
  - `0.6.31-add.1.6.1` (12-22, 사용자 지시): 45차 메타데이터 끄고 저장(2장 · 늦은 저장) 고침, 46차 버전 글자 누르면 이번 업데이트. 깡통 업데이트 글꾸는 1.6.0 그대로(1.6.1 카드를 만들었다가 사용자 규칙에 따라 되돌림).
  - `0.6.31-add.1.6.2` (12-24, 사용자 지시): 47차 오류 수정 · 설정 기록 줄이기. 이번 업데이트 창에 오류 수정 10줄을 적음(사용자가 '고친 거 적어두자'). 깡통 글은 1.6.0 그대로.
  - `0.6.31-add.1.6.0` (12-14, 사용자 지시): 36~44차 — 번역 화면 문단 자리 · 드래그한 부분 그리기 · 숨긴 답변 그림 · 원래 자리로 이동 · 인원수 태그 맞추기 · 저장 메타데이터 끄기 + 오류 수정(원문 몰래 바뀜 · 재생성 형식 · 다른 인물 · 삭제 속도) + 부하 줄이기. 깡통 업데이트 글꾸: 1.6.0을 LATEST로 쓰고, 1.5.0은 카드로 내림. 사용자 요청으로 지난 버전 카드 전부를 '이전 업데이트들'(`details.sbpu-older`, 처음엔 접힘, 'N개 버전' 표시) 하나로 한 번 더 묶음(업데이트가 늘어 글이 길어져서). `updates-inline.cjs`가 `.sbpu-older-body` 여백도 고정. 노트 문구는 사용자 확인: 문단 자리는 '번역문-원문 스크립트(문단 터치) 방식', 원문 고친 뒤 그림은 확장 이름 없이 '특정 확장과 충돌', 인원수 태그는 원인(지시문 예시 1girl, 1boy) 설명, 인물은 '본문에 없고 인물 칸에만 등록된 캐릭터'. 1.5.0 카드의 '오류 수정 · 투명 배경'은 사용자 지시로 '투명 배경 설정 · 투명 배경을 끄면 바로 저장된 프리셋에 적용할 것인지를 물어봅니다.'로 바꿈(프리셋에 따라 다시 켜지는 건 오류가 아니라 의도된 동작). 사용자가 받은 1.6.0 노트는 직접 고쳐 둠. **1.6.0 추가 본문**: `notes/post/kkangtong-post-1.6.0.html`(+접기용 `-fold.html`) — 드래그한 부분 그리기(사진 seldraw · seldraw-dialog) · 원래 자리로 이동(goto) · 저장할 때 메타데이터 끄기(switches) · AUTO(문단 자리(문단 터치 스크립트 방식) · 숨긴 답변 · 인원수 태그) · FIXES 4개(1.4.0과 같은 `sbp-fix`). 사진은 테스트 스크립트의 2x 사본으로 찍음. 미리보기는 `.sbp-reveal` 스크롤 애니메이션 때문에 fullPage 사진에서 안 보이니 animation을 끄고 찍을 것. 그림이 아직 안 올라간 상태에선 alt 글 때문에 가로 넘침이 잡히니 이미지를 로컬로 route해서 확인. 사용자가 12-15 깡통에 올려 **잘 보인다고 확인**.
  - `0.6.31-add.1.5.0` (12-11, 새 기능이 들어가 사용자가 1.5.0으로): 27차 연필에서 웹툰 컷으로 바꿀 때 장면 수 오류, 28차 다른 그림 장면으로 그려지던 문제, 29차 갤러리 ✓가 선택 바 위로 올라오던 문제, 30차 인물 고르기 · 폴더 · 다른 범위로(복사/이동) · 여러 명 삭제와 프리셋 폴더 · 폴더 ★ · 여러 개 삭제, 31차 프리셋 여러 개 폴더로, 32차 삭제 전에 '이것만 / 여러 개' 묻기, 33차 인물 고르기 테두리 · 폴더 간격, 34차 폴더 ⋯ 버튼 색 · 적용 중 설명 접힌 채 시작, 35차 여러 개 폴더로 취소 → 원래 창. **깡통 업데이트 노트 작성(12-11, 사용자 요청):** `updates-src.html` 최신 상자 = 1.5.0(1.4.1 · 1.4.2 오류 수정도 이 목록에 함께 적음, 그 두 버전 노트는 따로 안 씀), 1.4.0은 흰 카드로 내림 → `kkangtong-updates.html`. 320/360/414/800 넘침 0.
  - `0.6.31-add.1.4.2` (12-04, 오류 수정이라 사용자가 1.4.2로): 23차 투명 배경(재생성 반영 · 프리셋 묻는 칸), 24차 큰 창 메뉴 탭을 가볍게 탭해도 꾹 누르기가 켜지던 문제 · ⋯ 메뉴 뒤로가기(휴대폰 가장자리 밀기)와 바깥 누르기가 실제 폰에서 안 고쳐져 있던 문제. **깡통 노트 · 본문 아직 안 씀**(요청하면).
  - `0.6.31-add.1.4.1` (12-04, 오류 수정이라 사용자가 1.4.1로): 22차 실리 번역 버튼으로 답변 글이 바뀌면 그림이 사라지던 문제. **깡통 업데이트 노트 · 본문은 아직 안 씀**(사용자가 이번엔 노트 파일만 고치라고 함 — 요청하면 '오류 수정 · 번역 버튼' 한 줄).
  - `0.6.31-add.1.4.0` (12-04, 새 기능이 들어가 사용자가 1.4.0으로): 12-04 15~21차(연필 다시 그리기 위치 보정, 묻는 칸을 고친 구역 아래로, 일본어 · 중국어 말풍선 줄 나누기, 한국어 번역본 · 원문/한국어 바꾸기, 일본어 세로쓰기와 말 단위 줄 나누기 · 어미 · 말줄임표, 손보기한 그림에도 대사).
- **원본 0.6.6~0.6.31 병합 (12-03, 사용자에게 브리핑 후 '전부 넣기'로 진행 → `0.6.31-add.1.2.0`)**:
  - 원본 새 기능 그대로: 사진 주고받기, 로맨스 연출 칩, 대사 자막, 갤러리 ♥ 즐겨찾기·인물별, 그리는 중 표시, 그림 손보기(서버 플러그인 0.5.3), 말풍선 대사·효과음 글씨, 태그 다듬기들. 사용자는 원본 서버 플러그인을 씀.
  - 겹친 곳 연결: ① 프롬프트·그림 설정 탭 맨 위 원본 프리셋 칸(`presetManager`)은 두되 적용 중은 씬북+ 기록(`api.activeStyle`), 고르면 `setActiveStyle`, 이름 바꾸면 기록도 바꿈(사용자가 추천을 물어 내가 정함). 시작 탭 빠른 선택·프리셋 · 백업 배지도 유지. 탭 다시 그리기 signature에 `api.activeStyle()` 추가(안 하면 '사용 안 함' 뒤에도 다른 탭이 '적용 중'으로 남음). ② 원본 삭제('이 그림만 / 전체' + 파일까지)는 원본 코드, 파일 지우기는 `deleteImages` 첫 줄 [add]로 씬북+ `deleteIllustrationImages(…,true)`(결과에 `ids` 추가) + 말풍선 사본(`dropLettered`). ③ 씬북+ 큰 그림·넘기기에서 `shownUrl`(말풍선 얹은 그림). ④ 갤러리는 씬북+판에 즐겨찾기·인물별만 넣음. ⑤ 장면 쓰기 응답은 씬북+ 읽기 먼저, 실패하면 원본 `readAnalysisReply`(잘린 답의 다 쓴 장면 살리기). 정밀 분석 상태 추적은 원본 `readJsonReply`. ⑥ 문단 자리 `place()`는 사진만 원본 `displayParagraph`, 나머지는 `plusDisplayParagraph`. ⑦ 직접 고친 분석 출력 규칙 뒤에도 원본 `revisionRule` 붙임.
  - 바뀐 동작: 장면이 하나도 완성되지 않은 잘린 답은 이제 원본처럼 '유효한 장면이 없습니다'(예전엔 고치는 법 안내).
- **씬북+ 새 기능 (12-03, 0.6.31 병합 뒤. 사용자가 '원본 따라갔으니 앞부분만 올려' → `0.6.31-add.1.2.0`. 깡통 업데이트 노트에는 아직 안 적음: 최신 상자 이름·날짜만 바꿈. 노트 쓸 때 '원본으로 돌아가면 30개 넘는 프리셋이 지워짐' 경고를 강조하기로 함)** — 사용자가 0.6.5 때 구상한 것, 원본 0.6.31에 없는 것 확인 후 진행:
  - **프리셋 고르기 팝업**(`preset-picker.mjs`): 검색 + ★ 즐겨찾기(`extensionSettings.autopic2_preset_favorites`, 이름 목록, 이름 바꾸기·삭제 때 같이 고침). 시작 탭 빠른 선택·맨 위 프리셋 칸·덮어쓰기·연필 프리셋 칸이 모두 '이름 + 고르기' → 팝업(사용자 제안). 프리셋 · 백업은 검색 칸 + ★ 먼저.
  - **프리셋 개수 제한 없음**: 30/100/300/1000개(긴 프롬프트) 측정 — 창 열기 80~150ms, 탭 70~120ms, 칸 고치기 76→105ms, 설정 파일 146KB→2.3MB, 서버 저장 23→174ms(`st-preset-load.cjs`, 복사본 상한을 풀고 측정). **주의: 원본 씬북으로 돌아가면 원본이 30개 넘는 프리셋 목록을 통째로 비움**(lenient 정리) — 사용자에게 알림.
  - non-V5 프리셋 적용 때 투명 배경 끔(켜 둔 상태면 'V5에서만' 오류로 적용이 막혔음).
  - **이미지 읽기**: '프리셋 삭제'(팝업 여러 개 골라 삭제, 적용 중이면 기록 비움), 읽은 뒤 '투명 배경' 스위치(V5만, 적용 모델 바꾸면 다시 판단).
  - **갤러리 숨긴 그림**: 범위 칸 '숨긴 그림', 큰 그림 더 보기 '갤러리에 다시 보이기'. 완전 삭제는 `autopic2_deleted_files`에 따로 적어 숨긴 그림에 안 나옴(예전 완전 삭제분은 '파일 없음'으로 보임).
  - **그림 형식 따르기**(`regen-format.mjs`, index.js `plusRedraw`): 재생성·같은 시드·채팅 재생성 버튼이 지금 그림 설정 형식을 따름(사진은 제외). 같으면 그대로, →삽화는 칸 정보 빼고 바로(웹툰 띠 크기면 설정 크기로), →만화·웹툰은 `analyze`로 그 장면 하나 다시 씀(AI 1번, 그릴 모델 기준, V5만). 연필 창 '그림 형식' 칸(그림체 프리셋 아래, 이 그림만).
  - **프리셋 · 백업 목록**(`backupPresetList`, 사용자 요청): 평소 ★ + 적용 중만, 검색은 전체, '전체 보기 (N개)'/'즐겨찾기만 보기'('프리셋 저장' 버튼 옆, studio.mjs `presetsAll`로 유지), 줄마다 ★ 버튼. 즐겨찾기가 바뀌면 `ap2-plus-favorites` 이벤트로 열린 목록을 다시 그림(탭 캐시 때문에 팝업에서 바꾼 ★가 안 보이던 것). 줄 이름은 `:scope > span`(★ 버튼 안에도 span 있음).
  - 확인 `st-plus-features.cjs <폴더> <NovelAI PNG>` (PNG는 tEXt Comment JSON으로 만들 수 있음). style·qe·merge·merge31은 팝업에 맞춰 `choose()` 도우미로 고침.
- **12-03 2·3차 수정 (사용자 신고·요청, 버전 그대로 `0.6.31-add.1.2.0`, 커밋 993ef63·c2680fb)**:
  - **채팅 삽화 연필·재생성 아이콘 40% 투명**(`chat-helpers.mjs` CSS `.ap2-figure .ap2-image-actions .ap2-button{opacity:.6}`).
  - **큰 그림 한 번 톡 → 제목·아래 정보·확대 버튼 숨김/보임**(`zoom.mjs` `enableZoom(area,img,makeButton,onTap)`: 한 번 톡은 330ms 기다려 두 번 톡톡과 구분, `viewer.mjs`가 창에 `.ap2-plus-bare` 토글).
  - **프리셋 빠른 선택·연필 프리셋은 그림체 항목만 적용**(`applyStylePreset`: STYLE_KEYS+transparent+look). 예전엔 프리셋 안 설정 통째로 덮어 표시·형식이 바뀌어 모든 그림이 글 끝으로 갔음.
  - **문단 뒤(자동)+만화·웹툰**: 칸 형식 지시에 'quote 줄은 prompt 줄 바로 뒤' 안내(`auto-placement.mjs` `pageNote`, `placement-rules.mjs` [add]가 config 넘김). 그래야 그림이 AI가 고른 문단에 붙음.
  - **연필에서 고른 형식 기억**: `slot.plusFormat`에 저장(고르자마자 저장), 채팅·큰 그림 재생성이 그 형식(`pickedFormat`). 사진은 그 그림 형식 그대로.
  - **형식 바꿀 때 예전 지시 불러오기**: 같은 자리에 그 형식 예전 버전이 있으면(`latestOf`) 연필 창에서 형식을 바꾸는 순간 그 버전으로 연필 창을 다시 열어 채움(알림 '예전 ○○ 지시를 불러왔습니다…', 사용자 선택 '연필 창에 바로 채우기'). 재생성도 예전 버전이 있으면 AI 없이 그 장면을 씀.
  - 칸 있는 그림→삽화도 AI로 다시 씀(칸에만 인물이 있어 그냥 빼면 이상한 그림). 웹툰 컷은 같은 형식 재생성 때 `cut:true`를 붙임.
  - **갤러리를 원본 0.6.31 '고르기' 방식으로**(사용자 선택 '원본 고르기 방식 + 보강'): `gallery-ui.mjs`를 `upstream/main`에서 다시 만들고 [add]로 씬북+ 큰 그림·형식 칸·전체 선택 (N)·선택 해제·숨긴 기록 합치기·'파일 없음' 연결. ⋯ 메뉴는 새로고침·채팅 내보내기만. api `deleteImages`는 원본 함수(첫 줄 [add]가 씬북+ 파일 지우기).
  - 사용자 질문 "갤러리에서 빼기 하면 챗에서도 빠져?" → **아니오.** 갤러리에서만 안 보이고 채팅·파일 그대로. 그래서 사용자가 씬북+ 예전 '삭제'(갤러리·채팅에서 빼고 파일은 남김)를 살려 달라고 함 → 9번 '다음 할 일'.
- **12-03 4차 수정 (사용자 요청 5가지, 버전 그대로)**:
  - **갤러리 '삭제' 살림**: 갤러리·지금 채팅(다른 스와이프 기록 포함)에서 빼고 파일은 남김(`gallery-delete.mjs` `hideEverywhere` = `rememberDeleted` + `removeFromCurrentChat`, api `hideEverywhere`). 고르기 줄과 큰 그림 더 보기('삭제 (채팅에서도 빼기)'). 확인창 문구는 '이미지 파일은 지우지 않고 남겨 둡니다'(숨긴 그림에서 다시 보이는 건 서버 최근 100개 안일 때만이라 약속하지 않음).
  - **갤러리 위쪽 정리(사용자 선택 '아이콘 줄 + 한 줄 칩')**: `src/addon/tidy.mjs` CSS. 1줄 검색 + 고르기 아이콘(`aria-label='고르기'`, 누르면 `aria-pressed`) + ⋯ 아이콘(`actionMenu(...,{compact:true})`), 2줄 범위·형식 반반(`calc(50% - 3px)` 열). 고르기 줄 = 'N장 고름' + 원본 `actionMenu` '선택'(이 쪽 모두·전체 선택 (N)·선택 해제) + 빼기/다시 보이기 · 삭제 · 완전 삭제.
  - **칩 한 줄(사용자 선택 '한 줄로 옆으로 밀기')**: 휴대폰 폭(≤650px)에서 갤러리 인물 칩·프롬프트 탭 그림체 칩(`.ap2-chips[aria-label="그림체"]`) nowrap + 옆으로 밀기, 씬북 창이 열리면 창 안만 MutationObserver로 보고 고른 칩으로 scrollLeft. PC는 여러 줄 그대로.
  - **프리셋 빠른 선택**: '고르기' 글자 버튼 → 이름 옆 `fa-list` 아이콘(`aria-label='프리셋 고르기'`), 줄 nowrap·이름 말줄임, 이름을 눌러도 팝업. PC·휴대폰 모두 이름과 아이콘이 한 줄로 확인(사용자가 PC 모습을 물음).
  - **프리셋 팝업 아래 흰 빈칸**: 휴대폰에서 목록 `max-height:60vh` 때문 → ≤650px에서 `flex:1 1 auto;max-height:none`(목록이 창 아래 16px까지).
  - **씬북 선택창(사용자 선택 '씬북 안 모든 선택 칸')**: `src/addon/select-sheet.mjs`(`initChatHelpers`에서 `initTidy`와 함께 켬). 터치(`pointer: coarse`)에서 `.ap2-dialog`·`#ap2-settings` 안 `<select>`를 톡 하면 기본 창 대신 `modal`+`ap2-compact` 아래 시트(제목=칸 이름, ✓, disabled 흐림, optgroup 제목). 고르면 value + input·change(bubbles)로 원래 저장. touchend는 손가락이 10px 넘게 움직였으면(밀어서 내리기) 무시. mousedown(터치 기기)·click도 막음. multiple·PC·키보드는 기본.
- **12-03 5차 수정 (사용자 휴대폰 사진 4장, 시안 이미지를 먼저 보여 주고 고름)**:
  - **선택창 가운데**: `select-sheet.mjs`가 `ap2-compact` 대신 `ap2-plus-center`(tidy.mjs: `.ap2-dialog.ap2-plus-center.ap2-plus-center{inset:0;width:min(380px,90vw);height:fit-content;max-height:80dvh;margin:auto;…}`, 휴대폰 전체 화면 규칙보다 우선).
  - **확장 칸 갤러리 위쪽**: 지난번 CSS가 `.ap2-dialog`에만 걸려 확장 칸은 예전 모양(고르기 '고…' 잘림)이었음 → `:is(#ap2-settings,.ap2-dialog)`로 넓힘. **교훈: 씬북 화면은 큰 창과 확장 칸 두 곳에 그려지므로 둘 다 확인.**
  - **확장 칸 메뉴 탭(사용자 선택 B '한 줄 탭 옆으로 밀기')**: `#ap2-settings .ap2-settings .ap2-nav`를 flex 한 줄(원본 `.ap2-nav`가 `flex-direction:column`이라 row 지정 필요)·알약 모양·오른쪽 끝 흐림, ⛶·?는 `.ap2-hostbar-tools` 가로로 오른쪽. 탭을 누르거나 칸을 열면 고른 탭이 줄 가운데로(`nav.scrollLeft`, 페이지는 안 움직임).
  - **프리셋 · 백업(사용자 선택 '다) 목록만 + 메뉴')**: `preset-picker.mjs` `backupPresetList`가 원본 이름 칸·'프리셋 저장'을 숨기고 맨 위 줄 '설명 · [+ 새로 저장] · ⋯'을 만듦. 새로 저장은 가운데 창에서 이름을 받아 원본 이름 칸에 넣고 원본 저장 버튼을 누름(원본 저장 코드 그대로). ⋯ = 전체 보기/즐겨찾기만 보기 + 원본 이전 설정·내보내기·가져오기(`tidyBackupBox(box)`, studio.mjs [add] 한 줄, 원본 줄은 숨기고 그 버튼을 누름). 줄 = ★ · 이름(말줄임) · 적용 중 또는 [적용] · ⋮(적용·삭제).
  - 시안 그림은 스크래치패드에 HTML로 그려 Playwright로 찍어 보냄(아이콘은 실리 `public/css/fontawesome.min.css`·`solid.min.css`를 파일 경로로 씀, 인터넷 CDN 안 됨).
- **12-03 6차 수정 · 구역 접기 (시안 3개 이미지 → 사용자 선택 '가) 제목 + 지금 값 요약, 설명 그대로', 처음 '모두 접기', 펼친 것 기억)**:
  - `src/addon/fold-sections.mjs`(`initChatHelpers`에서 켬): 큰 창(`dialog.ap2-studio`, body 바로 아래만 감시)과 확장 칸(`#ap2-settings`, 찾을 때까지 0.5초마다)의 `section.ap2-section`(바깥 구역만)에 `data-plus-fold=open|closed`. 머리(`.ap2-section-head`)를 누르면 토글, 접힌 머리엔 요약(스위치 켜짐/꺼짐·고른 칩·선택 칸·프리셋 이름·글 칸 앞부분·숫자 칸·지금 설정 줄·바로 하기 버튼 이름, 3개까지) + ⌄.
  - '자동 삽화'는 원본이 머리를 스위치로 바꿔 머리가 없음 → 스위치 이름으로 머리를 새로 만듦(펼치면 제목과 스위치 이름이 둘 다 보임, 시안과 같음). '먼저 준비할 것'은 접지 않음.
  - 기억: `extensionSettings.autopic2_folds={open:[제목…]}`. **`{all:true}`면 모두 펼침 — 테스트용.** 예전 테스트는 펼친 화면을 전제로 하므로 `st-fold`가 끝날 때 `{all:true}`로 돌려 둠(새 실리 환경이면 먼저 `st-fold`를 돌리거나 직접 설정).
  - 원본 '프리셋 · 백업' 같은 `details.ap2-group`은 테두리만 맞춤.
  - 요약은 안 보이는 탭(`.ap2-page[hidden]`)에 있어도 만들어야 함(처음엔 그 조건에 걸려 빈 요약이었음).
- **12-03 7차 수정 (사용자 사진: 펼친 구역 제목이 윗선·설명에 붙음 / 메인·UC 요약 쓸모없음 / 꾹 눌러 순서 바꾸기)**:
  - 붙은 원인: 접기 CSS가 구역 윗여백 0 + 머리 grid `min-height:52px`. 설명(p)이 있는 구역은 머리가 두 줄이라 52px를 나눠 제목 줄이 얇아짐 + p `margin-top:-6px`. → `grid-template-rows:52px auto;align-content:start`, p `margin:-8px 0 12px`. 이제 모든 구역 '윗선→제목 17px · 제목→설명 8px'.
  - `NO_SUM`: '메인 프롬프트'·'UC'가 든 구역은 요약 비움. 세그먼트 요약은 자식 글을 띄어 씀('세로 832×1216').
  - `src/addon/reorder.mjs`(`initReorder`): 0.45초 꾹(10px 넘게 움직이면 취소 = 평소 스크롤) → 원래 자리는 점선 빈칸(`.ap2-plus-drag-slot`), 계산된 모양을 그대로 옮긴 복사본(`.ap2-plus-drag-float`, 반투명 테마 배경은 불투명 조상 배경을 깔아 줌, 줄 밖으로 안 나가게 clamp)이 따라옴, 줄 끝에서 자동 스크롤. 들어 올린 동안 document `touchmove`(passive:false)에서 preventDefault. 놓은 직후 click은 0.4초 막음(탭 열림·카드 펼침 방지). pointer 이벤트 + setPointerCapture.
  - **12-03 8차(사용자: 꾹 누르면 잠깐 들렸다 툭 풀림)**: 원인 ① 들어 올릴 때 `box.setPointerCapture`로 붙잡기를 옮기면 실제 휴대폰은 누른 버튼이 붙잡고 있던 걸 잃으며 `lostpointercapture`가 목록 칸까지 올라와 바로 놓아 버림 ② 휴대폰 크롬이 길게 누르기·스크롤로 `pointercancel`을 보내면 그 뒤 pointer 이벤트가 끊김. Playwright 터치 흉내에서는 둘 다 안 생겨 테스트가 통과했음. → **터치는 touch 이벤트(document touchmove passive:false · touchend · touchcancel, identifier)로 끌고, 터치엔 붙잡기 안 씀, 터치의 pointercancel은 무시.** 마우스만 pointer + 붙잡기(`lostpointercapture`는 `e.target===box`일 때만). `st-reorder`는 들어 올린 직후 두 이벤트를 일부러 보내 재현(고치기 전 코드는 실패 확인).
  - **12-03 9차(사용자: 문단 뒤(자동)+수동 생성 'AI가 장면 쓰기'인데 그림이 맨 끝)**: 원인 = 원본 `narrativeBlocks`는 따옴표가 열린 채 빈 줄을 만나면 대사가 이어진다고 보고 문단을 안 나눔. AI 답변의 “…" · "…” 처럼 짝 안 맞는 따옴표에서 그 뒤 글 전체가 한 문단이 되어 그림이 맨 끝에 붙음. → `src/addon/paragraphs.mjs` `quoteContinues`: 빈 줄에서 다음 문단에 그 따옴표를 닫는 글자가 있을 때만 이어짐("는 개수가 홀수일 때, 닫기 전에 같은 여는 따옴표가 또 나오면 새 대사). `context.mjs` [add] 한 줄. `st-quote.cjs`로 재현(고치기 전 맨 끝, 고친 뒤 3번째 문단 뒤).
  - **12-03 10차(사용자: 삭제할 때 그림 고르는 디자인을 전에 쓰던 스타일로)**: 원본 고르기 표시(모든 그림에 빈 동그라미, 고른 그림은 흰 테두리 + 그림 흐리게)를 `tidy.mjs` CSS로 덮어 예전 씬북+ 모양으로: **고른 그림에만** 오른쪽 위 24px 진한 동그라미 ✓, 테두리·흐리게 없음, 안 고른 그림은 표시 없음. 기능(고르기·이 쪽 모두·전체 선택·빼기·삭제)은 그대로.
  - **12-03 11차(사용자: 문단 뒤(자동) + 수동 생성 AI가 장면 쓰기 + 삽화를 골랐는데 계속 맨 끝, 창을 열면 웹툰 쪽이 골라져 있음)**: 원인 = 원본 `manualGenerate`(index.js)가 창에서 고른 형식을 `target.config`에만 넣고, 그리기 직전 `target.config=config`로 **창을 열 때의 설정(웹툰 컷)** 으로 되돌림. 웹툰 컷은 배치가 컷 배치를 따르므로(아래로 쌓기=`placement:'end'`) 삽화가 답변 아래로 감. → 형식을 바꿀 때 `config=target.config=...`로 함께 바꿈([add] 한 줄). 창의 형식 칸 처음 값은 그림 설정의 그림 형식을 그대로 보여 줌(씬북+가 설정을 바꾸는 곳은 없음). `st-manual-format.cjs`(V5, 설정 웹툰 컷·아래로 쌓기 → 창에서 삽화 → 4번째 문단 뒤)로 재현·확인.
  - **12-04 12차(사용자: ⋯ 메뉴(아래에서 올라오는 창)에서 뒤로가기 → 확장 칸까지 닫혀 채팅으로 감, 배경을 눌러 닫으면 아래 구역이 펼쳐짐)**: 원인 = ⋯ 메뉴(`actionMenu`, popover)는 확장 칸 안에 있어서 휴대폰 뒤로가기(Escape)가 메뉴를 닫은 뒤 SillyTavern Escape 처리(RossAscends-mods: 열린 drawer 닫기)까지 감. popover는 바깥을 누르는 순간 닫히지만 이어지는 click은 아래 요소로 감. → `src/addon/menu-guard.mjs`: 메뉴가 떠 있을 때 Escape는 메뉴만 닫고 멈춤, 메뉴 밖 누름의 click은 삼킴(⋯ 버튼 다시 눌러 닫기도 닫히기만). `st-menu-guard.cjs`로 재현·확인. 
  - **12-04 13차(사용자: 그림체를 프리셋으로 저장해도 시작 탭 '프리셋 빠른 선택'에 바로 안 뜸, 27개 그대로)**: 원인 = `studio.mjs` 탭 페이지는 `signature(id)`가 바뀔 때만 다시 만드는데 `home`은 signature가 `''`라 처음 목록을 계속 씀. 프롬프트 탭 맨 위 프리셋 칸도 signature에 프리셋 이름이 없어 같음. → `preset-picker.mjs` `presetSignature(api)`(프리셋 이름들+적용 중), signature에 home 추가 · 프리셋 이름 조건을 image+prompt로, 설정 바뀜 감시에서 `revisit('home')`([add] 줄들). `st-preset-refresh.cjs`로 재현(3개 그대로 → 4개).
  - **12-04 14차(사용자: 메인 프롬프트 마지막 문단을 지우고 저장했는데, 연필에서 그 그림체 프리셋을 골라 재생성하면 지운 프롬프트가 되살아남. 그냥 재생성은 괜찮음)**: 원인 = 프리셋은 저장할 때의 값을 그대로 가짐(원본도 같은 방식: 고치면 적용 중만 풀리고 '기존 프리셋에 덮어쓰기'로 바꿈). 연필의 그림체 프리셋 칸은 프리셋의 예전 프롬프트로 그리고, `pinQuickStyle`이 그 프리셋을 지금 설정에도 다시 적용. 사용자 선택 = **묻고 반영**. → `src/addon/preset-drift.mjs` `presetDriftBar`: 프롬프트 탭 · 그림 설정 탭 '저장됨' 아래에 "적용 중이던 프리셋 “이름”과 달라졌습니다 [프리셋에 반영] [그대로 두기]". 반영 = 그 프리셋을 지금 설정으로 덮어씀(이름 그대로), 그대로 두기 = 적용 중 기록(`autopic2_active_style`)만 비움. 판단은 `style-presets.mjs` `driftedPreset()`(기록된 이름의 프리셋이 `matchesStyle`과 다르면). 탭 페이지는 화면 밖에서 먼저 만들어지므로 한 번 화면에 붙은 뒤 빠졌을 때만 듣기 멈춤(처음엔 isConnected로 바로 멈춰 안 뜨던 실수). `st-preset-drift.cjs`로 확인.
  - **12-04 15차(사용자: 1.3.1로 올린 뒤 연필로 다시 그린 그림이 문단 맨 끝으로 감, 다시 그린 답변의 그림 전부. 그림 위치는 문단 뒤(자동) 그대로. '1.3.0과 1.3.1 차이에서 찾아')**: 1.3.0→1.3.1 차이 중 그림 위치에 닿는 건 문단 나누기 보정(9차)뿐. 그림 자리 기록(slot.anchor)은 다시 그려도 안 바뀌고, 화면에 붙일 때 `plusDisplayParagraph`가 ①기억한 문단 글과 같은 화면 문단 → ②없으면 '원문 몇 번째 문단'(원문 문단 수 = 화면 문단 수일 때만) → ③아니면 답변 끝. ②의 원문 문단 수가 보정 때문에 1.3.0과 달라질 수 있음. → `paragraphs.mjs` `legacyCount`(보정 끈 1.3.0 방식 문단 수, 퍼즈 5만 번으로 1.3.0과 같음 확인)를 index.js place [add]에서 함께 넘기고, `plusDisplayParagraph`가 [지금, 1.3.0] 둘 중 화면 문단 수와 맞는 쪽으로 찾음. **테스트 실리에서 사용자 증상은 재현 못 함**(1.3.0 worktree로 생성·연필 비교 5가지 답변 모두 같은 결과). 원문을 받으면 다시 확인할 것. 참고: '대사가 빈 줄을 넘어가는 답변'(“…\n\n…”)은 1.3.0부터 원래 그림 하나가 끝으로 감(블록은 합치고 화면은 나눔).
  - **12-04 16차(사용자: 묻는 칸이 맨 아래라 안 보임 → 프롬이든 UC든 고친 구역 아래에)**: `presetDriftBar`가 페이지 input/change에서 고친 칸이 든 구역(페이지 바로 아래 자식)을 찾아 그 뒤로 칸을 옮김. 메인 프롬프트 → 그 아래, UC → UC 아래, 모델 → 모델 아래. `st-preset-drift.cjs`에 위치 확인 추가.
  - **12-04 17차(사용자: '대사는 씬북이 써넣기'를 켜면 말풍선이 원래 말풍선을 벗어나 크게 나옴, 일본어 대사)**: 원인 = 원본 `lettering.mjs`는 띄어쓰기로만 줄을 나눔 → 띄어쓰기 없는 일본어 대사는 한 단어 → 원래 말풍선에 한 줄로 안 들어가 '작은 말풍선'으로 보고 `ownBubble`이 대사 한 줄 길이만큼 긴 타원을 덮어 그림. → `src/addon/cjk-wrap.mjs` `plusWords`(가나·한자 글자 사이 나눔, 붙여 쓰는 조각은 U+2060 표시) · `plusJoin`(표시 지우고 붙임), `lettering.mjs` [add] 4곳(words, wrap 두 곳, ownBubble 전체 길이). 한국어·영어는 그대로. `st-letter-cjk.cjs`(합성 그림에 letter() 직접 호출: 일본어 → 원래 말풍선 안 3줄, 한국어 그대로, 아주 작은 말풍선 → 대사에 맞는 작은 새 말풍선).
  - **12-04 18차(사용자: 일본어 대사를 한국어로 바꾸고 싶음, 일본어·중국어 대사는 한국어 자막도 생성, 일본어는 세로쓰기)**: 대사 고치기·저장은 이미 '말풍선 · 효과음' 창(큰 그림 창 → 더 보기)에 있음(사용자가 사진으로 확인시켜 줌 — **새로 만들기 전에 이미 있는 기능인지 먼저 확인할 것**). 새로 만든 것 ① 설정 **'한국어 번역본 생성하기'**(`bubbleTranslate`, '대사는 씬북이 써넣기' 바로 아래, 써넣기가 켜져 있을 때만 보임): 장면 쓰기 지시에 '한국어가 아닌 대사 뒤에 [ko: 번역]'을 덧붙임(추가 AI 호출 없음, 사용자 선택). `compilePage`에서 [ko:]를 지워 NovelAI에는 원래 대사만 감. `pageLines`가 대사와 번역(ko)을 나눔. ② 말풍선 · 효과음 창 위 **[원문] [한국어]** 버튼: 누르면 대사 칸이 그 말로 바뀌고 [적용]으로 그림에 들어감(번역이 있는 그림만 보임 — 이 기능 전에 만든 그림은 없음). ③ **일본어(가나가 든 대사) 세로쓰기**: 오른쪽 줄부터, 장음·물결·줄임표·괄호는 90도 돌림, 、。는 칸 오른쪽 위. 한국어·영어·중국어는 가로 그대로. 작은 말풍선이면 세로로 긴 새 타원. 파일: `src/addon/bubble-translate.mjs`, `src/addon/tate.mjs`, [add] 줄: `lettering.mjs`(import + letter() 4곳), `comic.mjs`(import, pageRules 문장, compilePage 번역 빼기, pageLines), `lettering-ui.mjs`(import, plusLang 인자, 바꾸기 줄), `index.js`(import, 설정 정리, editBubbles에서 plusLangs), `studio.mjs`(설정 칸 · 보이기 · DEPENDS), `settings.mjs`(CLIENT_DEFAULTS.bubbleTranslate — **새 설정 키는 CLIENT_DEFAULTS에 없으면 cleanSettings가 버림**). 테스트 `st-letter-tate.cjs`, `st-bubble-lang.cjs`. 버전은 그대로(사용자가 말하면 올림).
  - **12-04 19차(사용자 사진: 세로쓰기가 말 중간에서 끊김 — いってらっ / しゃい、ハー / ニ)**: 원인 = `plusFitV`가 글자마다 쪼개 채운 뒤 '줄 길이 고르게'로 아무 글자 사이에서나 끊음. → 끊는 자리마다 어색함 점수(`breakCost`: 띄어쓰기 · 문장부호 뒤 0, 히라가나→한자/가타카나 0.3, 한자/가타카나→히라가나 3, 히라가나 사이 5, 작은 가나 뒤 6, 가타카나 · 한자 묶음 안 8)를 매기고, 줄 수마다 DP로 점수가 가장 낮은 나눔을 찾은 뒤 '글자 크기 × (1 − 0.06×점수 − 0.01×줄 수)'가 가장 큰 것을 고름. 결과 例: 七時半には / 目玉焼き焼いて / 待ってるからね。…… / いってらっしゃい、 / ハーニー. 대가: 넓고 낮은 말풍선에 긴 대사면 글자가 작아짐(사용자에게 알림). 처음엔 '문장 조각 → 말 덩어리 → 글자' 단계 방식으로 했는데 넓은 말풍선에서 글자 단위로 돌아가 그대로였음. 작은 말풍선 새 타원(`plusOwnV`)은 `plusPhrases`(말 덩어리, 10자 넘으면 글자) 그대로. `st-letter-tate.cjs`에 사진 대사(-3) · 세로로 긴 말풍선(-4) 추가.
  - **12-04 20차(사용자: 「待ってるから / ね。」는 어미가 한 세트라 떼면 안 됨 — 「待ってるから、ね」처럼 쉼표가 있으면 뗄 수 있음. 「……」는 줄이 넘치면 혼자 한 줄로 떨어져도 됨: …… / いってらっしゃい / ハーニー)**: `tate.mjs` `breakCost`에 종조사 규칙(문장 끝 ね · よ · な · わ · ぞ · さ · か가 문장부호와 붙었거나 마지막이고 앞이 히라가나면 9 = 사실상 안 뗌), `splitDots`로 앞 글자에 붙은 말줄임표(…‥・. 두 개 이상)를 따로 떼고 그 앞 끊기는 0.5. 넘치지 않으면 붙은 그대로. `st-letter-tate.cjs` -5 추가. **사용자가 일본어 끊어쓰기 감각을 직접 알려 줌 — 일본어 줄 나눔은 종조사 · 문절 단위를 지킬 것. (처음 노트에 '어미'라고 썼다가 사용자가 표현이 맞는지 물어 '종조사'로 고침 — ね · よ는 어미가 아니라 문장 끝에 붙는 조사)**
  - **12-04 21차(사용자 사진: 손보기로 고친 그림에는 씬북이 써넣은 말풍선 대사가 아예 없고 NovelAI 글자만 남음)**: 원인 = 손보기(`openRetouch`)는 원래 그림(`job.url`, 글자 얹기 전)으로 새 버전을 그리고, 장면이 `finalPrompt` 장면이라 `pageScene`이 없어 `letterNew`를 안 탐 → 새 버전에 `lettered` · `letters` 없음. → `src/addon/retouch-letters.mjs`: 손보기 창을 열 때 원래 버전 기억(`plusRememberRetouch`), 새 버전이 오면(`edit.source`) 원래 버전의 `pageScene`을 넘겨주고 같은 말풍선 자리 · 대사 · 효과음으로 `writeBubbles`(`plusRetouchLetters`). index.js [add] 3줄(import, openRetouch, 생성 직후). 손보기가 말풍선을 칠해 모양이 바뀌면 말풍선 · 효과음 창에서 다시 맞추면 됨. `st-retouch-letters.cjs`(가짜 생성 응답, 이미지 폴더에 55555555 · 66666666 · 77777777 png 필요)로 확인: 새 버전에 lettered · texts · pageScene, 회색 줄(NovelAI 글자 흉내)이 지워지고 세로 일본어가 들어감.
  - **12-04 22차(사용자: 그림이 있는 답변을 실리 번역 버튼으로 번역하면 그림이 안 보이고, 채팅을 나갔다 오면 보임. 거기서 원문으로 바꾸면 또 안 보임)**: 원인 = 실리 번역 확장(`onMessageTranslateClick`)은 `extra.display_text`를 넣거나 지운 뒤 `updateMessageBlock`으로 `.mes_text`를 통째로 다시 쓰는데 **이벤트를 안 보냄** → 씬북 그림(`.ap2-figure`)이 지워져도 `scheduleRender`가 안 불림. (원본 0.6.31도 같음) 고침: 새 `src/addon/rerender-watch.mjs` `plusWatchRerender(schedule)` — `#chat`을 MutationObserver로 보고 `.ap2-figure`/`.ap2-tools`가 빠지면 `scheduleRender()`. 씬북이 스스로 다시 그릴 때도 불리지만 `renderMessage`가 서명이 같고 그림이 붙어 있으면 바로 끝나서 되풀이 없음. `index.js` `[add]` 두 줄(import, 이벤트 등록 줄 다음). 테스트 `st-translate-redraw.cjs`: 고치기 전 번역 · 원문 · 다시 번역 모두 그림 0 → 고친 뒤 0.7초 안에 1(처음 자리 그대로). `st-quote` · `st-bubble-lang` 이상 없음. **사용자 기기에서 해결 확인(12-04).**
  - **12-04 23차(사용자: 투명 배경을 껐는데 적용이 잘 안 됨 · 끈 뒤 다른 프리셋을 적용했다 돌아오면 다시 켜져 있음)**: 원인 ① `restyle`(재생성 · 같은 시드 · 연필이 지금 그림체로 덮어쓰기)의 덮어쓰는 목록에 `transparent`가 없어, 투명 배경으로 그린 그림은 꺼도 투명 배경으로 다시 그려짐. ② 프리셋에 `transparent`가 저장되고 `applyStylePreset`이 적용하는데, `driftedPreset`(→`matchesStyle`)은 메인 프롬프트 · UC · 모델만 비교해 투명 배경만 바꾸면 묻는 칸이 안 뜸 → 프리셋에 켜진 값이 남음. 사용자 선택: **묻는 칸으로 반영**. 고침(`src/addon/style-presets.mjs`만): `restyle`에 `transparent` 포함 + V5 아니면 false(비교는 `!!`로, 예전 그림 이름표 안 바뀌게), `driftedPreset`은 프리셋에 transparent가 있고 지금 값과 다르면 달라짐(`matchesStyle`은 그대로 — 적용 중 표시 · 큰 그림 제목 프리셋 이름 영향 없음), 연필 그림체 프리셋 `extra`에도 transparent(V5 아니면 false). 테스트 `st-transparent.cjs`: 고치기 전 묻는 칸 없음 · 반영 안 됨 · 재생성 요청 transparent true → 고친 뒤 모두 통과. `st-preset-drift` · `st-plus-features` 이상 없음. **사용자 기기 확인 완료(해결).**
  - **12-04 24차(사용자: ① 마법봉 → 씬북+ 큰 창에서 시작 · 참조 · 갤러리 탭을 가볍게 탭해도 꾹 눌러 순서 바꾸기가 켜짐 ② 1.4.0에서 고쳤다던 ⋯ 메뉴 뒤로가기(가장자리 밀기) · 바깥 누르기가 실제 폰 확장 칸에서 그대로)**: 원인 ① 큰 창(원본 `modal()`, `src/ui.mjs:84`)이 touchstart/touchend를 창 밖으로 못 나가게 막음 → `reorder.mjs`가 document에서 듣던 touchend가 안 와서 0.45초 타이머가 안 꺼짐(끌고 놓아도 안 끝남). ② 12차는 Escape 키만 막았는데 안드로이드 뒤로가기(가장자리 밀기)는 Escape가 아니라 브라우저 history 뒤로가기로 옴. 바깥 누르기는 실제 폰 브라우저가 우리 pointerdown 검사보다 먼저 메뉴를 닫으면 '안 떠 있음'으로 보고 click을 그냥 보냄. 테스트는 Escape · 에뮬레이터 순서로 흉내 내서 통과했던 것. 고침(`src/addon/`만): `reorder.mjs` document touchmove/touchend/touchcancel을 capture로(듣기만). `menu-guard.mjs` ⋯ 메뉴가 열리면(`toggle` capture) `history.pushState({ap2PlusMenu:true})`, 뒤로가기(window capture `popstate`)가 그 칸을 빼면 `stopImmediatePropagation` + 메뉴만 닫음, 다른 방법으로 닫히면 `history.back()`으로 칸을 치우고 그 popstate도 삼킴. 바깥 누르기는 '메뉴 밖 pointerdown 뒤 1초 안에 닫힘(beforetoggle)'을 적고 0.6초 안의 click을 삼킴(항목 누름은 pointerdown이 메뉴 안이라 빠짐 — beforetoggle 안의 `window.event`는 beforetoggle 자신이라 쓸 수 없음). 테스트 `st-reorder-modal.cjs`(고치기 전: 탭만 해도 들어 올림 · 놓아도 안 풀림 → 고친 뒤 통과), `st-menu-guard.cjs`를 실제 폰처럼 바꿈(popstate로 닫는 처리기 + `page.goBack()`, window capture pointerdown에서 먼저 hidePopover; 확장 칸 · 큰 창 둘 다; 고치기 전 둘 다 재현 → 고친 뒤 통과). `st-reorder` · `st-preset-drift` 이상 없음. 사용자 기기: 큰 창 탭은 해결, ⋯ 메뉴는 여전함 → 25차.
  - **12-04 25차(사용자 1.4.2 기기 확인: ① 큰 창에서 꾹 눌러 끌면 좌우로만 움직임 ② ⋯ 메뉴(프리셋 줄 ⋮ = 적용 · 삭제 시트)가 떠 있을 때 '프리셋 검색' 칸을 누르면 키보드가 올라옴 — 어두운 배경 누르기는 닫기만 해야 함 ③ 뒤로가기도 여전히 확장 칸 · 큰 창이 닫힘)**: 원인 ① 큰 창 메뉴 탭은 두 줄로 감기는데 `sortable`은 axis x만 계산. ② 입력 칸은 click 전에(손 대기/mousedown) 선택돼 키보드가 뜸 → click만 삼켜서는 못 막음. ③ 실제 폰 뒤로가기는 브라우저가 popover를 먼저 닫은 뒤 Escape keydown이 옴(실리 RossAscends의 Escape가 확장 칸 · 큰 창을 닫음) → 24차의 '메뉴가 떠 있을 때만 Escape 막기'로는 못 막음. 또 브라우저가 누르는 순간 먼저 닫으면 pointerdown에서 '안 떠 있음'으로 봐서 안 막았음. 고침: `reorder.mjs` 항목이 두 줄 이상이면 `free`(복사본 x · y 모두 따라감, 줄 순서대로 끼울 자리 계산, 자동 스크롤 안 함). `menu-guard.mjs` 다시 씀: 메뉴가 떠 있거나 방금(0.6초) 닫혔으면 Escape · popstate 멈춤(항목 눌러 닫힌 건 빼고), 바깥 누름은 '누름 하나 전체' 막기(pointerdown 때 떠 있거나 80ms 안에 닫힘, 또는 누르는 도중 닫힘 → touchend preventDefault + mousedown preventDefault + focusin이면 blur + click 삼킴, 그리고 메뉴는 우리가 직접 닫음 — touchend를 막으면 브라우저가 안 닫는 경우가 있음). 테스트: `st-reorder-modal.cjs` 둘째 줄 '작업' → 첫째 줄 '프롬프트' 자리(고치기 전 위로 0px · 고친 뒤 40px, 순서 시작 작업 프롬프트…), `st-menu-guard.cjs`에 '먼저 닫힌 뒤 Escape'(실제 ST Escape 처리로 확인), '메뉴 떠 있을 때 검색 칸 누름 → 선택 안 됨 / 메뉴 없을 땐 선택됨' 추가, 큰 창은 테스트에서만 아래 여백(검색 칸이 시트 밑에 깔리지 않게). 고치기 전 코드로 Escape · 검색 칸 재현 확인. 브라우저가 먼저 닫는 흉내 있음/없음 둘 다, 확장 칸 · 큰 창 둘 다 통과. `st-reorder` · `st-preset-drift` 이상 없음. 버전은 1.4.2 그대로(사용자 지시 없음). **사용자 기기 확인: 큰 창 자유 끌기 · 바깥 누르기(검색 칸 키보드 포함) 해결. 뒤로가기는 여전히 확장 칸/큰 창이 닫히고 채팅으로 감 — 사용자가 '이 정도면 만족'이라 미해결로 둠.** 다시 손볼 때: 실제 폰에서 뒤로가기가 어떤 신호(keydown Escape · popstate · 그 밖)로 오는지 먼저 알아내야 함(테스트 흉내로는 원인 확정 못 함 — 사용자 기기에서 신호를 기록하는 임시 진단을 넣는 방법).
  - **12-05 26차(사용자: 번역 확장 Interpres custom으로 번역문을 보는데 '14번 문단 뒤' 그림이 맨 끝에 붙음, 원문 ↔ 번역 전환하면 제자리)**: 코드 안 고침(사용자가 원인만 원함, 다시 보니 잘 됨). 짐작: 그림을 붙인 순간 화면이 번역 중이라 문단이 달랐고, 그 뒤 번역 확장이 그림을 지우지 않고 글만 바꿔서 다시 붙이기가 안 불림(`renderSignature`에 화면 글 없음, `rerender-watch`는 그림이 지워질 때만). 다시 생기면 '그림이 번역 끝나기 전/후였는지'부터 물을 것. 사용자의 Tap-Original 스크립트(`IY-0320/Tap-Original`, 번역문 ↔ 원문 문단 짝 맞추기: 길이 비율 DP 정렬 + 대사·물음표 수)는 문단 수가 다를 때 짝 찾기에 쓸 만함 — 필요하면 가져오기.
  - **12-10 27차(사용자: 그림 고치기(연필)에서 형식을 웹툰 컷으로 바꿔 다시 그리기 → '수정 중 장면 수가 바뀌었습니다. 기존 초안을 유지합니다.')**: 원인 = `regen-format.mjs` `formatScenes`가 원본 `analyze`를 수정 방식(기존 장면 1개, 'REVISION: return exactly 1 scene')으로 부르는데, 웹툰 컷 지시(`comic.mjs` `cutRules`)가 '답변 전체를 1~최대 장 수의 띠로, 장면 수에 대한 앞 지시는 이걸로 대신'이라 최대 장 수 2 이상이면 AI가 여러 장을 써 옴 → 원본 `index.js:282`에서 멈춤. 고침: 형식을 바꿔 다시 쓰는 두 곳(→ 만화·웹툰, → 삽화)에서 `target.config`에 `maxScenes:1`(지시가 'between 1 and 1'), direction에 `ONE_SCENE` 한 줄. 그리기 설정(`render`)과 저장 설정은 그대로. 테스트 `st-format-switch.cjs`(가짜 AI는 지시가 허락하는 만큼 최대 2장): 고치기 전 cuts 재현(같은 오류) → 고친 뒤 cuts · webtoon · manga · 웹툰→삽화 모두 AI 1번 · 그림 1장, 설정 최대 장 수 그대로. `st-format-reuse`(cuts·webtoon) · `st-manual-format` 이상 없음. 버전 그대로.
  - **12-10 28차(사용자: 한 답변의 따로 떨어진 그림 B를 연필에서 웹툰 컷으로 바꾸면 앞 그림 A의 장면으로 그려지고, 다시 고르면 '예전 웹툰 컷 지시를 불러왔습니다'로 계속 그 장면)**: 원인 ① AI 지시 순서상 웹툰 컷(EPISODE MODE '답변을 처음부터 이야기 순서대로') · 자동 배치 규칙이 뒤에 오고, B 장면은 `existing` 데이터에만 있어서 1장이면 답변 첫 부분(A)을 그림. 자리는 원본이 B 문단으로 되돌려 B 자리에 A 장면. ② `latestOf`가 '이 자리에 그 형식으로 그린 최근 그림'이면 무조건 다시 씀 → 한 번 잘못 그려진 웹툰을 계속 불러옴. 고침: `regen-format.mjs` 형식 바꾸기 때 `target.config.plusFocus={after,excerpt}` → `plusFocusRule`을 `prompts.mjs` `renderAnalysis`의 수정 규칙 바로 뒤에 [add](직접 고친 출력 규칙 쪽도). 27차 `ONE_SCENE` direction은 이것으로 대신(maxScenes:1은 유지). 그림 묶음: `formatScenes`가 자리별로 다음 그림의 묶음(`familyOf(job)`=plusFrom||id)을 기억 → 원본 enqueue에서 attach 직전 [add] `plusLanding(job,slotId)`가 `job.plusFrom`에 남김. `latestOf(slot,format,except,of)`는 같은 묶음만(연필 `onPick`도 `latestOf(slot,format,null,job)`). plusFrom 없는 예전 버전은 자기만의 묶음 → 잘못된 예전 웹툰은 더 안 불러옴(대신 이 고침 전 만든 짝도 한 번은 AI가 새로 씀). 테스트 `st-format-focus.cjs [폴더] [wrong]`: 고치기 전 B → 'wake up in bed'(A) · wrong이면 잘못된 웹툰 불러옴 재현 → 고친 뒤 FORMAT CHANGE가 EPISODE · 배치 규칙 뒤, 3번 문단 인용 포함, B → 'pour the tea', 같은 묶음 웹툰 ↔ 삽화는 AI 0번. `st-format-switch`(4가지) · `st-format-reuse`(cuts·webtoon) · `st-manual-format` · `st-gen` 이상 없음. 버전 그대로.
  - **12-10 29차(사용자: 갤러리에서 지울 그림을 고르고 아래로 내리면 위에 붙은 '3장 고름 · 선택 · 빼기 · 삭제 · 완전 삭제' 바 위로 고른 그림의 ✓ 동그라미가 올라와 보임)**: 원인 = 바(`.ap2-gallery-tray`, 원본 `style.css`)는 sticky `z-index:2`인데 씬북+ `tidy.mjs`의 고른 그림 ✓가 `z-index:3`. 고침: ✓ `z-index:1`(그림 위 · 바 아래, 왼쪽 위 하트와는 안 겹침). 테스트 `st-gallery-sticky.cjs <폴더> [drawer|modal]`(Pixel 7, 그림 60장 중 첫 줄 3장 고르고 ✓가 바 한가운데 오게 내림 — 확장 칸은 테스트에서만 아래 여백, ✓는 pointer-events:none이라 검사 때만 auto): 고치기 전 확장 칸 · 큰 창 둘 다 ✓가 바 위(재현) → 고친 뒤 바가 위, 맨 위로 올리면 ✓ 보임. `st-gallery-pick` 이상 없음. 버전 그대로.
  - `st-char-folders.cjs <폴더>` 30차 인물 고르기 · 폴더 · 현재 캐릭터로 복사(새 목록) · 폴더째 현재 채팅으로 이동(계정 목록에 더하기 + 같은 이름 덮어쓰기) · 전체 삭제 · 되돌리기.
  - `st-preset-folders.cjs <폴더>` 30차 프리셋 폴더 넣기 · 폴더 ★ · 검색 · 폴더 이름 바꾸기 · 삭제 창(적용 중 미리 체크 · 여러 개 · 전체 선택) · 프리셋 · 백업 목록의 ★ 폴더.
  - **12-10 폰 확인:** 사용자가 27·28·29차 모두 폰에서 잘 된다고 확인함. 서버 플러그인 설치 깡통 블록도 본문에 붙여 씀(선택 안내 문구는 "누르면"으로 고침 — 가볍게 탭해도 선택됨).
  - **12-11 30차(사용자 요청: 인물을 골라 다른 범위로 보내기 · 폴더 · 여러 명 삭제, 프리셋 폴더 · 폴더 ★ · 여러 개 삭제):** 새 파일 `src/addon/folder-ui.mjs`(폴더 고르기 창 askFolder · 이름 창 askText · 접는 폴더 머리 줄 folderHeader, 체크는 아이콘으로 — 테마가 체크 칸을 까맣게 칠함), `src/addon/character-folders.mjs`(인물 탭 [고르기] → 위에 붙는 바: 전체 선택 · 폴더로 · 다른 범위로(복사/이동) · 삭제. 폴더는 인물의 `folder` 칸, 같은 폴더끼리 붙여 보이고 머리 줄 ⋯: 이름 바꾸기 · 폴더째 복사/이동 · 폴더 풀기 · 폴더째 삭제). 원본이 목록을 다시 그릴 때마다 MutationObserver로 덧붙임(탭은 화면에 붙기 전에 그려지므로 isConnected를 따지면 안 됨). 받는 범위에 따로 저장한 목록이 없으면 '보낸 인물만으로 새 목록 / 계정 전체 목록에 더하기'를 묻고, 같은 이름이 있으면 '건너뛰기 / 덮어쓰기'를 물음(사용자 선택). 이동은 지금 범위에 따로 목록이 있을 때만(빌려 쓰는 범위에서 빼면 그 범위에 목록이 새로 생기므로). 고르는 중 상태는 다른 범위 저장으로 탭이 다시 그려져도 이어감. 연결: `characters-ui.mjs` [add] 두 줄, `index.js` 인물 정리에 `folder` 유지 [add]. 프리셋: `preset-picker.mjs`에 폴더(`extensionSettings.autopic2_preset_folders` {이름: 폴더}) · 폴더 ★(`autopic2_preset_folder_favorites`) · presetSections(★ 폴더 → ★ 즐겨찾기 → 다른 폴더 → 나머지, 폴더 안엔 ★여도 다 보임) · 줄마다 폴더 버튼 · 여러 개 고르기에 전체 선택. ★ 폴더는 펼쳐서, 다른 폴더는 접어서 시작(검색 중엔 모두 펼침). 이름 바꾸기 · 삭제 때 폴더 기록도 같이 고침(renamePresetFavorite · dropPresetFavorites). 프리셋 칸의 '삭제'는 사용자 선택대로 하나로 합침: 프리셋이 있으면 늘 보이고, 누르면 골라서 지우는 창(적용 중인 프리셋 미리 체크, `deletePresetsButton(api,{label,checkActive,after})`). '프리셋 · 백업' 목록도 ★ 폴더를 기본으로 보여 줌. 원본 씬북도 프롬프트 · 그림 설정 탭 맨 위 '프리셋' 칸이 같은 칸으로 두 군데 있음(사용자 질문). 확인: `st-char-folders` · `st-preset-folders` 통과, `st-preset-drift` · `st-preset-refresh` · `st-gallery-pick` 다시 통과.
  - **12-11 31차(사용자: 프리셋을 한 번에 여러 개 폴더로 옮기고 싶음):** `movePresetsToFolder(presets,after)` — 여러 개 고르는 창(제목 '여러 개 폴더로 옮기기', 아래 버튼 '폴더로 (n)') → 폴더 고르기 창. 들어가는 곳: 프리셋 고르기 창(≡) 맨 위 [여러 개 폴더로], '프리셋 · 백업' ⋯ 메뉴 '여러 개 폴더로 옮기기'. 폴더 고르기를 취소하면 고른 채로 창이 남음(multi.run이 false를 돌려주면 안 닫힘). `st-preset-folders` 통과.
  - **12-11 32차(사용자: 삭제를 누르면 적용 중인 그림체가 미리 골라진 삭제 창으로 바로 가지 말고, 먼저 '지금 그림체만 삭제 / 여러 개 삭제'를 고르게. 여러 개 삭제 창에선 미리 고르지 않게):** `deletePresetsButton(api,{askActive:true})` — 적용 중인 프리셋이 있으면 chooseAction('여러 개 삭제' · '“이름”만 삭제'), '만 삭제'는 바로 지움(창 문구에 되돌릴 수 없다고 적음), '여러 개 삭제'는 아무것도 고르지 않은 삭제 창. 적용 중인 게 없으면 바로 삭제 창. 30차의 checkActive(미리 체크)는 없앰. `st-preset-folders` 통과.
  - **12-11 33차(사용자 사진: 고른 인물의 검은 테두리가 카드 안쪽 제목 줄에만 그려져 어긋남, 폴더 펼친 뒤 머리 줄과 첫 카드가 붙음, '폴더 없음' 글자가 아래 카드에 붙음):** 테두리를 카드(details) 전체에 그림, 고르는 중엔 제목 줄을 왼쪽 정렬(체크 · 이름 · 꺾쇠는 오른쪽 끝), 폴더 머리 줄 아래 8px · '폴더 없음' 위 14px 아래 8px. `character-folders.mjs` CSS만. `st-char-folders` 통과.
  - **12-11 34차(사용자 사진: 인물 폴더 머리 줄 ⋯ 버튼이 안 눌렀는데도 진함 / 처음 열면 프리셋 칸 '적용 중 · 이름' 설명이 늘 펼쳐져 있음):** ⋯ = `folder-ui.mjs` CSS로 평소 배경 없음, 메뉴 열렸을 때(`aria-expanded=true`)만 연한 배경. 적용 중 설명 = 원본이 `detail.open=Boolean(applied)`로 펼치던 줄을 [add] `presetDetailFold(detail)`(`preset-picker.mjs`)로 바꿈 — 처음엔 접힘, 사용자가 펼치면 이번 접속 동안(탭 바꾸기·창 다시 열기) 펼친 채, 새로고침하면 다시 접힘. 확인: 테스트 SillyTavern에서 ⋯ 평소 투명·열림 연한 회색·닫으면 투명, 적용 중 설명 처음 접힘 → 펼침 유지(프롬프트 탭·다시 열기) → 새로고침 뒤 접힘. st-char-folders · st-preset-folders · st-preset-drift 다시 통과.
  - **12-11 35차(사용자 사진: 프리셋 고르기 창에서 [여러 개 폴더로]로 바꾼 뒤 '취소'를 누르면 창이 통째로 닫힘 → 원래 고르기 창으로 돌아가길 원함):** `openPresetPicker(options)`가 받은 옵션을 기억, `movePresetsToFolder(presets,after,back)`의 `back`으로 '취소' 때 하나씩 고르는 창을 같은 옵션으로 다시 엶(✕는 그대로 닫기). 프리셋 · 백업 ⋯에서 연 여러 개 창은 돌아갈 창이 없어 그냥 닫힘. 확인: st-preset-folders에 '여러 개 취소 뒤 창' 단계 추가, 원래 창(제목 '프리셋') 1개만 열림, 나머지 단계 그대로 통과.
  - **12-11 마무리:** 버전 1.5.0으로 올림(사용자 지시). 깡통 업데이트 글꾸(여백 고정) · 1.5.0 추가 본문 · 1.4.0/1.5.0 접기용 글꾸를 사용자가 깡통에 붙여 **잘 된다고 확인**. 추가 본문 인물 사진은 사용자 요청으로 평범한 예시 이름(하준 · 서연)으로 다시 찍음 — 사진·예시에 사용자가 쓰는 실제 캐릭터 이름은 넣지 말 것. 30~35차 기능은 사용자가 폰에서 모두 확인, 문제 없음. 다음 할 일은 9번(문단 유연하게 맞추기 · 그림 사라짐 원인).
  - **12-14 36차(사용자 요청 · 버전은 1.5.0 그대로):** ① **문단 유연하게 맞추기** 새 파일 `src/addon/para-align.mjs`(`alignParagraphs` — 문단 길이 비율 · 대사 수 · ?! 수로 1:1/2:1/1:2/3:1/1:3/2:2/한쪽만 짝 찾기, `sameOrder`, `shownParagraph`, `sourceIndexes`). `auto-placement.mjs` `plusDisplayParagraph(nodes,anchor,counts,blocks)`: 인용과 같은 문단 → 원문과 수 같고 길이 맞으면 같은 순서 → 1.3.0 방식 문단 수와 같으면 그 순서(예전 그림용) → 정렬(비용 2.5 넘으면 포기 = 답변 끝). index.js place() [add]에 `()=>illustrationBlocks(m.mes)` 넘김. 인용 없이 문단 번호만 있어도 찾음. ② **드래그한 부분 그리기** 새 파일 `selection-draw.mjs`(선택 → 고른 글 아래 30px에 [이 부분 그리기] 버튼, 누르는 동안 선택이 풀려도 유지, 캐릭터 답변 한 곳 안만) · `selection-rule.mjs`(`selectionRule` = AI 지시 끝 SELECTED PASSAGE 한 줄, `selectionPlace` = 첫 장만 · 고른 부분 끝 문단 뒤 · 그린 설정에서 plusSelection 지움). **AI에게는 원문만(사용자 지시):** 원문 화면이면 고른 글 그대로, 번역문 화면이면 짝인 원문 문단. index.js [add]: `openManual(index,selection)`(제목 '이 부분 그리기', 저장된 장면 · 장면 편집 버튼 없음), manualGenerate 끝 `selectionPlace`, init `initSelectionDraw`. `manual-ui.mjs` [add]: `heading` · `onEdit` 없으면 장면 편집 버튼 숨김. `regen-format.mjs` `plusFocusRule`이 plusSelection이면 selectionRule. 최대 장 수는 그대로 보내고(1로 보내면 AI가 2장 쓸 때 '장면 수가 설정과 맞지 않습니다') 첫 장만 씀. 확인: `st-selection-draw.cjs` 통과, st-quote · st-quote-span · st-manual-format · st-format-focus · st-format-switch · st-translate-redraw 그대로 통과.
  - **12-14 37차(36차 폰 확인 뒤 · 버전 1.5.0 그대로):** 폰 체크 1·2·3·4·6번 OK, 8·9번은 아직(9번 상태창 · HTML은 다른 사용자 제보로 확인). ① **알림 없이 바뀐 원문에도 그림 옮기기**: 그림은 원문(`m.mes`)에 묶여 `views[sourceKey(mes)]`로 저장됨. 실리 연필은 `MESSAGE_EDITED`를 보내 `adoptEditedView`가 그림을 새 글로 옮기지만, ST-QuickActions(zxvniqi) '번역 유지'는 `applySourceText(...,{silent})`로 mes만 바꾸고 알림 없이 `updateMessageBlock`만 부름(되돌리기 `restoreMessage`도 같음) → 그림이 사라졌음. 새 파일 `src/addon/silent-edit.mjs`(`plusAdoptSilentEdit` = MESSAGE_EDITED 처리와 같음: adoptEditedView + swipe_info.extra 복사 + saveChatDebounced), index.js `renderMessage` 첫 줄 뒤 [add] 한 줄로 그리기 전에 부름(글이 그대로면 바로 끝남). ② **'더 보기'로 불러온 예전 답변**: 실리 `showMoreMessages`가 `MORE_MESSAGES_LOADED`를 보내는데 안 듣고 있었음 → index.js [add] 한 줄로 scheduleRender. ③ **드래그 버튼 끄기**: 표시 탭 '채팅에 보이는 모습'에 스위치 '글 드래그하면 [이 부분 그리기] 버튼'(기본 켜짐). 그림체 프리셋에 안 섞이게 `extensionSettings.autopic2_selection_draw`에 따로 저장(false일 때만 꺼짐). selection-draw.mjs `selectionDrawOn` · `plusSelectionDrawToggle`, studio.mjs [add] 한 줄. **확인(st-silent-edit):** 한 글자 몰래 고쳐도 그림 2장 제자리, 그림 붙은 문단을 통째로 지우면 연필과 같게 다음 문단 뒤로, 채팅 다시 열어도 그대로, '더 보기' 뒤 예전 답변에 그림 붙음(※ 사용자가 겪은 '예전 답변 그림 안 보임'의 진짜 원인은 숨긴 답변이었음 → 38차. 더 보기 고침은 그대로 둠), 스위치 끄면 버튼 안 뜸 · 켜면 뜸. 고치기 전 코드(두 줄 뺀 것)로는 몰래 고치면 그림 사라짐 · 더 보기 뒤 그림 없음을 재현함. 예전 테스트(st-selection-draw · st-quote · st-quote-span · st-translate-redraw · st-manual-format · st-preset-drift) 그대로 통과.
  - **12-14 38차(버전 1.5.0 그대로):** 폰 확인: QuickActions 원문 고치기 · 드래그 스위치 OK. ① **숨긴(눈 감긴) 답변에도 그림**: 실리 숨기기(`hideChatMessageRange`)는 `is_system=true`를 붙이고, 씬북은 is_system을 시스템 메시지로 보고 건너뛰었음. 새 파일 `src/addon/hidden-reply.mjs`(`plusHiddenReply`: 사용자 아님 + is_system + 씬북 그림 기록(views)이 있음 → 진짜 시스템 메시지는 그대로 건너뜀). 바꾼 곳: index.js `renderMessage` · MESSAGE_EDITED 처리, src/context.mjs `createContext`(숨긴 답변 그림의 수정 · 재생성), silent-edit.mjs. 그대로 둔 곳: 자동 생성 · lastIndex · 드래그 그리기 · AI에게 보내는 앞 대화. ② **갤러리 그림 보기 → 더 보기 맨 위 '원래 자리로 이동'**(사용자: 아래 버튼 줄이 지저분해지니 더 보기 안에): 새 파일 `src/addon/goto-picture.mjs`(`findPicture` · `plusGotoPicture`: 지금 스와이프 · 지금 원문 기록 · 숨김/삭제 아닌 그림만, 씬북 창 · 확장 칸 닫기, 안 불러온 답변은 `#show_more_messages`를 대신 누름, 그림을 가운데로 스크롤하고 1.6초 노란 반짝임). index.js figure에 `data-plus-slot` [add], gallery-ui.mjs 더 보기 [add]. ③ 갤러리 → 편집(= 그림을 복사해 **가장 최근 답변**에 새로 만드는 창)이 헷갈려서, 그 경로로 연 장면 편집 제목 아래에 '갤러리 그림을 복사해 가장 최근 답변에 새 그림으로 만듭니다.'(`plusMarkImported`). **확인(st-hidden-goto):** 숨겨도 그림 2장 그대로 · 수정 창 열림 · 숨김 풀어도 그대로 · 진짜 시스템 메시지엔 버튼 없음 · 고치기 전 코드로는 숨기면 그림 사라짐 재현 · chat_truncation 2에서 이동하면 창 닫히고 예전 답변 불러와 그림이 화면 안에서 반짝임 · 다른 스와이프 그림은 알림 · 편집 창 안내 줄. 예전 테스트(st-silent-edit · st-selection-draw · st-gallery-pick · st-translate-redraw · st-quote · st-manual-format) 그대로.
  - **12-14 38차 보강:** 폰 확인: 숨긴 답변 그림 OK. '원래 자리로 이동'이 206번에서 229번 그림으로 갈 때 227번에서 멈춤 → 부드러운 스크롤 한 번으로 가는 동안 사이 답변들이 커지면(번역 글 · 다른 확장 · 늦게 오는 내용) 덜 가서 멈췄음. `goto-picture.mjs` `settle`: 바로 스크롤한 뒤 0.2초마다 그림이 화면 가운데(±40px)에 있는지 보고 아니면 다시 맞춤, 3번 연속 제자리면 끝(최대 6초), 사용자가 화면을 만지면(touchstart · wheel · mousedown · keydown) 바로 그만둠. **확인(st-goto-far):** 그림 답변 30개, 그림 파일 0.3~0.9초 늦게, 이동 중 0.25초 · 1.2초에 사이 답변들이 커지게 → 고치기 전엔 10답변 덜 가서 멈춤(재현), 고친 뒤 목표 그림이 화면 가운데. st-hidden-goto 그대로.
  - **12-14 39차(버전 1.5.0 그대로):** 사용자: 남자 둘(동성 커플) 장면인데 분석이 공통 칸에 자꾸 `1girl, 1boy`를 적음. 원인: 모델 규칙(tag-rules.mjs `COUNT`)의 예시가 '1girl, 1boy, 2girls, no humans'라 AI가 따라 씀. 인물 칸은 라이브러리 외모의 성별로 girl · boy · other가 맨 앞에 정해지므로(`compileCharacter`) 그걸 세어 바로잡음. 새 파일 `src/addon/count-tags.mjs`(`plusFixCount`): 인물들의 girl/boy/other를 세어 공통 칸 인원수 태그(1girl · 2boys · 6+boys · 1other …)를 바꿔 맨 앞에 둠. 안 건드리는 경우: 인물 없음(풍경 · no humans), 성별 모르는 인물, 공통 칸 인원이 인물보다 많음(엑스트라 · multiple). 연결: index.js 분석 결과 정리(`unfeminizeScene` 줄)와 src/injection.mjs 자동 생성 정리 줄에 [add]. **확인:** 함수 12가지 경우 + st-count-tags(가짜 AI가 남자 둘에 1girl, 1boy → 2boys로 그림 요청, 남녀는 1girl, 1boy 그대로). st-manual-format · st-selection-draw 그대로.
  - **12-14 39차 보강(버전 1.5.0 그대로):** 폰에서 또 1girl, 1boy. 원인: 만화 · 웹툰 페이지 형식은 **칸마다 칸 글(panel.text)**이 따로 있는데 39차는 장면 공통 칸만 고쳤음. `plusFixPanels(page)`로 칸마다 그 칸 인물로 바로잡음(index.js 분석 · injection.mjs 자동 둘 다 `page:plusFixPanels(page)` [add]). 엑스트라 규칙도 다듬음: 그대로 두는 건 군중(multiple · 6+)이나 **인물에 있는 성별을 더 많이** 적은 경우(남자 둘에 3boys)만. 인물에 없는 성별만 적힌 경우(남자 1명 칸에 1girl, 1boy)는 바로잡음 → 1boy. 확인 `st-count-tags.cjs`(웹툰 칸 추가): 고치기 전 칸 글 1girl, 1boy 그대로 → 고친 뒤 2boys / 1boy / 인물 없는 칸 그대로. 수동 형식 · 드래그 · 형식 바꾸기(cuts) 테스트 그대로. **이어서:** 칸 글은 OK인데 '모든 칸에 공통'(페이지의 scene.prompt)이 1girl, 1boy 그대로였음. 원인: 페이지는 인물이 칸 안에만 있어 장면 인물 목록이 비어 있음 → 39차 규칙이 '인물 없음(풍경)'으로 보고 손대지 않음. `plusFixPanels(page,scene)`가 장면 인물 목록이 비면 모든 칸 인물을 이름으로 한 번씩 세어 공통 칸도 바로잡음(남자 둘 → 2boys). 테스트에 '인물 목록 비운 웹툰' 추가: 고치기 전 1girl, 1boy → 고친 뒤 2boys. 폰 확인(12-14): 재생성 형식 유지 · 원래 자리로 이동(점프만) · 드래그 창 형식 고르기 OK.
  - **12-14 41차(버전 1.5.0 그대로):** 드래그 그리기에서 고른 글에 한 사람만 이름이 나오고 다른 사람은 말한 사람 · 부르는 말(선배 · 형)로만 나오면, AI가 그 자리에 인물 목록의 다른 인물(성별도 다른)을 데려옴. 원인: 지시가 '고른 부분만 그려라'만 강조해서 AI가 고른 글만 보고 인물을 정함. `selectionRule`에 WHO IS THERE 규칙 추가: 답변 전체와 최근 대화로 인물을 찾고, 대사의 말한 사람 · 부르는 말이 가리키는 사람은 앞뒤 글의 인물 중에서 찾고, 이 순간에 없는 목록 인물은 데려오지 말고 성별을 바꾸지 말 것. 드래그 그리기에서만 붙음. 가짜 AI라 실제 효과는 폰 확인 필요. `st-selection-draw.cjs`에 규칙이 들어가는지 확인 추가. **이어서(사용자 정정):** 고른 글에 두 사람 다 이름 · 부르는 말이 있었는데도 모브코(여)가 모브야마(남) 대신 나옴. 코드에서 찾은 원인 후보: `compileCharacter`가 AI가 쓴 **id를 이름보다 먼저** 믿어서, AI가 이름은 '모브야마'로 쓰고 id를 다른 인물 것으로 잘못 쓰면 그 다른 인물 외모 · 성별로 그려짐(고치기 전 재현: id c + 이름 모브야마 → 모브코, girl). context.mjs [add]: 이름이 목록 이름과 정확히 같으면 이름을 먼저 믿고, 없으면 id → 느슨한 이름 순. 확인: 단위 5건 · count-tags · manual-format 그대로. AI가 이름부터 모브코로 쓴 경우는 코드로 못 막음(WHO IS THERE 규칙 · 요청 사항 칸).
  - **12-14 42차(버전 1.5.0 그대로):** 그림 삭제가 느림(사용자: 채팅 안 그림 · 갤러리 모두, 프리셋은 괜찮음). 원인: 파일을 한 장씩 차례로 지우고, 채팅 전체 저장을 기다린 뒤 화면을 바꿈. 고침: `deleteIllustrationImages` 파일 4장씩 동시에, `removeFromCurrentChat` 화면 먼저 바꾸고 저장 기다림, index.js `dropLettered` 동시에 [add], 파일까지 지울 때 그림부터 숨김 [add]. `st-delete-speed.cjs`(파일 삭제 0.4초 · 저장 1.5초로 느리게, 6장): 고치기 전 그림 사라지기 4.1초 → 고친 뒤 갤러리 경로 0.9초 · 채팅 안 그림 0.16초(끝까지 4.0 → 2.5초). st-gallery-pick 그대로. **이어서(폰: 1장 지울 때 채팅 안 그림 ~3초):** 그림은 뒤에서 바로 사라졌는데 **그림 보기 창이 채팅 저장이 끝날 때까지 안 닫혀** 가리고 있었음. index.js [add] `plusAfterChoice`: 삭제를 고른 순간 그림 보기 창부터 닫음. 그래서 여러 버전 중 하나를 지운 뒤 창을 다시 여는 동작은 빠짐(채팅 그림은 다음 버전으로 바로 바뀜). st-delete-speed 1장 경우(저장 1.5초): 창 닫힘 1704 → 96ms, 저장 뒤 자리 지워짐 그대로. (다음 그림으로 창을 바로 다시 여는 것도 해 봤으나 사용자 결정으로 되돌림: 창이 한 번 깜빡이고 다시 커져 보기 안 좋음. 화면 넘길 때처럼 자연스럽게 넘어가는 게 아니면 하지 않기. 지금은 지우면 창이 닫히기만 함.)
  - **12-14 43차(부하 점검, 버전 그대로):** 사용자 요청 '느려지거나 실리에 부하 줄 것 싹 훑기'. 훑은 것: MutationObserver는 모두 창 안이나 body 자식만 봄(채팅 전체 X, rerender-watch만 #chat이고 지운 노드가 씬북 것일 때만 반응), 문서 리스너는 가벼운 검사뿐, 주기적 폴링 없음. `st-perf.cjs`(답변 60개 · 그림 120 버전 · CPU 4배 느림): 그림 넣기 한 바퀴 메시지 100개 ~35ms, 그림 없는 답변 스트리밍 200번 동안 씬북 CPU 4~5ms(전체 16초 중), 스크롤 · 글 고르기 긴 작업 0. 찾은 낭비: `syncTone`(테마 색 맞추기)이 scheduleRender 부를 때마다 즉시 돌며 화면 전체 스타일 재계산 + 같은 값도 다시 넣음. 고침: 그림 넣기 타이머 안에서 한 번만(index.js [add]), 값이 같으면 안 넣음(ui.mjs [add]). 그림 있는 답변 글을 60번 통째로 바꿀 때 씬북 CPU 395 → 40ms(색 맞추기 353 → 2ms). 테마 색 값 그대로 들어감 확인.
  - **12-14 44차(버전 그대로):** 표시 탭 '그림 [저장]할 때 메타데이터 넣기' 스위치(기본 켬, 설정 키 `autopic2_save_metadata`, 프리셋에 안 들어감). 끄면 그림 보기 [저장]이 원본 대신 정보를 뺀 사본을 받음: 캔버스로 다시 만들어 글 조각(tEXt 등)을 없애고, 알파 254 · 255 점을 255로 맞춰 NovelAI 알파 끝자리 숨은 정보(stealth)도 지움. 진짜 투명(0 등)은 그대로. 새 파일 `src/addon/save-metadata.mjs`, viewer.mjs에서 `plusSaveLink`, studio.mjs [add] 한 줄. `st-save-meta.cjs`(글 정보 + 알파 254 섞인 PNG): 켬 → 원본 그대로(정보 있음, 알파 254 982개), 끔 → 정보 없음 · 알파 254 0개 · 투명 128개 그대로 · 색 같음. st-silent-edit에 스위치 보임 확인 추가.
  - **12-14 38차 보강 2:** 폰 확인: 2boys OK. '원래 자리로 이동'이 240번에서 205번 그림으로 갈 때 228번에서 멈춤(보강 1 뒤에도). 테스트에선 위 · 아래 둘 다 됐으므로 폰에서 무언가가 이동 뒤 화면을 끌어가는 것으로 봄(유력: 창이 닫힐 때 원래 칸으로 포커스가 돌아가며 끌려감. dialog close 이벤트는 늦게 옴). 사용자 제안대로 바꿈: 창 닫고 0.12초 기다린 뒤 포커스 풀기 → 실리 `/chat-jump 번호`(안 불러온 예전 답변도 불러옴)로 그 메시지까지 → 실리의 부드러운 스크롤이 멈출 때까지 기다림 → 그림을 `#chat` 안에서 scrollTop 계산으로 가운데 맞춤(scrollIntoView 안 씀), 0.2초마다 다시 보고 4번 연속 제자리면 끝(최대 8초), 화면을 만지면(touchstart · wheel · keydown) 그만둠. 더 보기 이름에 번호: '원래 자리로 이동 · N번 메시지'(`plusGotoLabel`, 실리 메시지 번호). **확인(st-goto-far down/up + 0.7초에 화면을 맨 아래로 끌어가는 방해):** 고치기 전엔 둘 다 목표를 놓침, 고친 뒤 둘 다 화면 가운데. st-hidden-goto 그대로.
  - **12-14 40차(버전 1.5.0 그대로):** 사용자: 드래그해서 웹툰 컷으로 그린 뒤 그림 위 재생성(연필 아님)을 누르면 삽화로 그려짐. 원인: 재생성 형식은 `pickedFormat`(연필에서 고른 `slot.plusFormat`, 없으면 그림 설정 형식)인데, 수동 생성 창에서 고른 형식은 그 자리에 기억되지 않아 설정 형식(삽화)으로 그림. 드래그뿐 아니라 그냥 수동 생성도 같았음. 고침: index.js `manualGenerate`에서 창에서 고른 형식이 그림 설정 형식과 다르면 `target.plusPicked`에 두고, `attach`가 새 그림 자리를 만들 때 `slot.plusFormat`으로 남김(연필과 같게, 사진 제외). 설정 형식은 안 바뀜. **확인(st-manual-regen):** 설정 삽화에서 수동 생성 · 드래그 그리기로 웹툰 컷 → 재생성: 고치기 전엔 삽화로 + AI 요청 1(재현), 고친 뒤 웹툰 컷 그대로 + AI 요청 0. st-format-switch(cuts · single) · st-format-reuse · st-manual-format · st-selection-draw 그대로.
  - **12-14 38차 마무리(사용자 결정): '원래 자리로 이동'은 실리 메시지 이동(`/chat-jump 번호`)만 함.** 폰에서 이동 뒤 화면이 아래로 훅 내려간 원인은 사용자가 쓰는 다른 확장(답변이 도착하면 그 답변 위쪽으로 스크롤)이었음(끄니 잘 됨). 또 긴 예전 답변을 접어 두는 확장 때문에 그림까지 맞추면 접힌 부분 끝으로 감. 그래서 그림까지 스크롤해 맞추는 부분(`settle`)은 빼고: 창 닫기 → 0.12초 뒤 포커스 풀기 → `/chat-jump` → 그림이 화면에 있으면 노랗게 반짝이기만. st-goto-far는 방해 없이 위 · 아래로 메시지까지 가는지만 봄(통과), st-hidden-goto 통과. **반짝임도 뺌**(사용자: 접힘·점프만이라 어차피 안 보이고, 기능이 많아 가볍게 하자). 반짝임 CSS와 index.js의 `figure.dataset.plusSlot` [add] 줄도 지움.
  - **12-22 45차(버전 1.6.0 그대로):** 사용자: 메타데이터 끄고 [저장]하면 메타데이터 있는 그림 + 없는 그림 2장이 받아짐(켜면 1장). 테스트 브라우저(클릭 · 터치 탭)에서는 1장만 받아져 재현 안 됨 → 휴대폰 브라우저가 preventDefault를 무시하고 `<a download>`를 따로 받는 것으로 봄. 고침: `plusSaveLink`가 끔일 때 링크에서 href · download를 떼고(role=button) 스위치 상태는 pointerdown/touchstart/focus/click 때마다 다시 맞춤. 바쁠 때도 항상 preventDefault. 확인: st-save-meta(받은 개수 세기 추가) 클릭 · 탭 모두 켬 1장(글 정보 있음) · 끔 1장(글 정보 없음), 오류 없음. 사용자 폰(웹뷰 앱)에서 **1장만 받아짐 확인**. 진짜 원인은 웹뷰 앱의 저장 스크립트: 문서 전체에서 `a[download]` 클릭을 먼저 가로채(capture) 원본을 저장하고, 씬북도 정보를 뺀 그림을 저장해서 2장이었음(사용자가 실제로 쓰는 앱은 따로 만든 실리 전용 웹뷰 앱 `st-1.19.0-v7.0.apk`. `assets/st-inject.js`를 읽어 **확인함**: 문서 전체 click 캡처에서 `!event.defaultPrevented`이고 같은 주소의 `a[download]`이거나 blob:/data: 주소면 직접 받아 Download/ST/에 저장, `HTMLAnchorElement.prototype.click`도 가로챔, `URL.revokeObjectURL`은 60초 늦춤. 그래서 링크에 href가 있으면 앱이 원본을 먼저 받았음. 지금 방식(끄면 href를 떼고, 정보 뺀 blob을 a.click())은 앱이 blob 하나만 받음. 앱의 st-performance.js(jQuery 선택자 빠르게, 채팅 content-visibility 등)는 저장 길에 영향 없음. 드림랜드용 IY-0320/webview-app은 다른 앱).
  - **12-22 45차 이어서:** 사용자: 끔으로 [저장]하면 바로 저장되지 않고 화면을 한 번 더 눌러야 '저장됨'이 뜸. MST(MyStTheme) 확인: frame-pause · paint-first · lazy-media 등은 이 길(fetch → 캔버스 → 다운로드)에 손대지 않아서 원인 아님. 원인: `canvas.toBlob`은 크로미움이 한가할 때(idle) PNG를 만드는데, 웹뷰는 화면이 가만히 있으면 idle이 늦게 와서 다음 터치 뒤에야 끝남. 고침: `stripMetadata`가 `OffscreenCanvas.convertToBlob`(일반 작업)을 먼저 쓰고, 없으면 `toDataURL`(바로 만듦)로 Blob을 만듦. 확인: st-save-meta 클릭 · 탭 모두 1장, 끔 결과에 글 정보 없음 · 알파254 0 · 투명 유지 · 색 같음, OffscreenCanvas 없는 경로도 같은 결과. **(이 고침은 효과 없었음. convertToBlob도 idle을 기다림 → 아래 '이어서 2'에서 해결)**
  - **12-22 45차 이어서 2:** 사용자: 고친 뒤에도 여전히 다른 곳을 눌러야 '저장됨'이 뜸. **바로 위 줄의 판단이 틀렸음** — `OffscreenCanvas.convertToBlob`도 idle을 기다림(메인 스레드를 바쁘게 하고 재니 toBlob · convertToBlob 약 1035ms, toDataURL 9ms). 그래서 `stripMetadata`는 `toDataURL`만 씀. 누르면 버튼 글자가 '저장 중…'으로 바뀜(진단용이기도 함: 첫 터치에 글자가 안 바뀌면 클릭 전달 문제, 바뀌고 멈추면 처리 · 앱 쪽 문제). 사용자 앱의 st-inject.js를 가짜 통로(STNative)와 붙여 확인: 클릭 → 앱에 finish까지 CPU 4배 느리게 0.37초. 앱 네이티브 쪽은 finish 뒤 바로 Toast(기다리는 코드 안 보임). 폰의 지연 자체는 재현 못 함 → 사용자 폰에서 **해결 확인**('저장 중…'이 잠깐 뜨고 바로 '저장됨', 1장, 메타데이터 없음).
  - **12-22 46차(1.6.1):** 버전 글자(확장 칸 제목 옆 · 큰 창 제목 옆)를 누르면 '이번 업데이트' 작은 창. 새 파일 `src/addon/whats-new.mjs`의 `NEWS`(version · added · fixed)에 **이번 버전 내용만** 간략히. **규칙(사용자): '버전 올리고 적자'라고 말하지 않는 이상 이 글을 마음대로 적거나 고치지 말 것.** NEWS.version이 지금 버전과 다르면 버전 글자는 안 눌리는 보통 글자가 됨(옛 내용이 새 버전 내용처럼 보이지 않게). 모양(사용자 요청으로 씬북과 맞춤): 버전은 작은 알약 모양(배경 투명 + 얇은 테두리 + ›. 사용자: 진하고 크다 → 뒤 카드 색과 같게, 투명이라 어떤 테마든 맞음), 창은 씬북 카드(`ap2-section`)에 새 기능 · 오류 수정을 나눠 담음, 색은 모두 `--ap2-*`라 테마를 따라감. 사용자 폰에서 버튼 · 창 모양 **확인('딱 좋아')**. 카드 오른쪽 숫자는 그 칸에 적힌 항목 개수(사용자가 뭔지 물어봐서 설명함). 확인: st-whats-new. **규칙(사용자, 12-22): 깡통 본문(추가 본문)과 깡통 업데이트 노트도 사용자가 써 달라고 할 때만 씀. 가운데 숫자가 올라갈 때(1.6 → 1.7)만 쓸 예정이고, 끝 숫자만 올릴 때는 만들지 않음.** 다음에 쓸 때 1.6.1 · 1.6.2 내용도 넣을지 물어볼 것.
  - **12-23~24 47차(끝난 뒤 사용자 지시로 1.6.2 · 사용자: '다른 오류가 있는지, 최적화는 충분한지 확인해줘' → 찾은 것을 설명하고 '그랴'로 전부 고치기로 함):** ① **스와이프 삭제** 뒤 지운 답변의 그림이 다음 답변에 붙던 것: 실리 `deleteSwipe`는 뒤 스와이프 번호를 당기는데 그림 기록 이름표(`번호-글`)는 그대로였고, 37차 `adoptEditedView`가 그걸 '원문이 바뀐 것'으로 보고 가져감. `MESSAGE_SWIPE_DELETED`에서 `plusSwipeDeleted`가 번호를 같이 당김. 이미 어긋난 기록은 `sendHome`이 글이 똑같은 스와이프로 돌려놓음. ② **이어쓰기(Continue)**: 있던 그림이 사라지거나(보통) 새 지시가 무시되던 것(그리기 알림을 기다리게 하는 확장이 있을 때). `plusContinued`가 그림을 늘어난 글로 옮기고 처리 기록만 비움. 쓰는 중에는 그림을 안 건드림(`plusStreamingContinue`) → 깜빡임 없음. 이미 그린 사진은 다시 안 그림. ③ **대기열 이름** `plusKey`: 같은 답변에서 드래그 그리기를 이어서 두 번, 실패한 그림 두 장을 이어서 다시 그리기가 하나로 합쳐지던 것. ④ 수동 생성: 실패 뒤 다시 누르면 고른 부분을 잊던 것(`target.plusBase`), 드래그 그리기가 저장된 초안을 덮던 것. ⑤ 연필: '앞으로 그릴 그림에도 적용' + 프리셋이면 고친 글이 프리셋으로 되돌아가던 것(순서 바꿈), AI로 고쳐 쓰기가 설정의 그림 형식을 따르던 것(창에서 지금 고른 형식 · 그 그림의 모델로). ⑥ 프리셋: 새로 저장 · 덮어쓰기 뒤에도 옛 이름이 적용 중으로 남던 것, 달라짐 알림에 Steps · Guidance · 샘플러 · 품질 · 참조도(`ASK_KEYS`. 인물 좌표 · 순서는 프리셋 칸이 되돌리지 않는 값이라 넣지 않음), 백업 목록의 [적용]이 덮어쓰기 전 내용을 쓰던 것, 설정 파일 불러오기 1MB → 20MB. ⑦ 지시문 '고르기'(빈 칸)가 첫 번째를 고르던 것(`Number('')`=0). ⑧ 확대한 그림을 천천히 · 조금씩 끌면 톡으로 보던 것(처음 누른 곳에서 8px). ⑨ 인물: 폴더가 있을 때 끄는 도중 목록을 다시 정리하던 것, 채팅으로 보낼 때 빌려 쓰는 목록 이름(계정/캐릭터). ⑩ 같은 글의 문단이 여럿이면(「……」) 첫 번째에 붙던 것 → 문단 번호에 가까운 것. ⑪ **가볍게**: '이전 설정' 10개에 프리셋이 통째로 10벌 들어가던 것 → 같은 목록은 한 벌(`settings-history.mjs`, 서로 다른 목록은 최근 3벌, 그보다 오래된 기록은 복구해도 프리셋은 지금 것). 프리셋 100개면 2.0MB → 0.2MB, 다음에 설정이 바뀔 때 줄어듦. 문단 짝 맞추기 약 1/4 빠르게 + 한 답변에 한 번만, 프리셋 검색은 입력이 멈추면 한 번, 멈춘 대기열은 반짝이지 않음, 방금 온 그림은 바로 받음. 삭제 · 확장 저장도 `persistChat`으로 줄 세움(연달아 지울 때 저장이 빠지지 않게). 고친 뒤 검토에서 새로 생긴 문제 4건을 찾아 올리기 전에 고침(이어쓰기로 보낸 사진이 안 그려짐, 똑같은 스와이프가 있을 때 그림 사라짐, 형식을 바꾼 뒤 AI로 고쳐 쓴 내용이 버려짐, 좌표 설정으로 달라짐 알림이 잘못 뜸). 예전 기능 테스트도 모두 통과, 폰 흉내 부하는 전과 같음. **폰 확인 끝(12-24): 스와이프 지우기 · 드래그 그리기 두 번 · 이어쓰기(있던 그림 유지 + 자동 삽화로 새 그림) OK.** 이어쓰기는 프롬프트에 따라 글 자체가 안 이어지기도 함(다른 프롬프트로 바꾸니 됨. 씬북 삽화 지시가 영향을 주는지는 확인 안 함). **안 고친 것:** 1인칭(POV)에서 1boy가 빠지는 것은 그대로 둠(사용자, 12-24: 그 사람 시야로 보이는 거라 의도된 것 같다고 함. 오류로 보지 말 것).
  - 탭: `extensionSettings.autopic2_tab_order=[page id…]`, 확장 칸·큰 창 `.ap2-nav`가 생기면 바로 적용(모르는/빠진 id는 원래 순서로 뒤에).
  - 인물: 원본 `characters-ui.mjs`에 `[add]` 한 줄 `list._plusMove(from,to)`(remember → splice → `render(true)`). 원본 인물 탭은 input 때 바로 저장하므로 놓자마자 저장됨(사용자 선택 '인물도 바로 저장'), 되돌리기 가능.
- **깡통 업데이트 노트**: 원본 업데이트로 바뀐 기능은 적지 않음. 원본을 합쳐 앞부분 번호만 바뀌면 최신 버전 이름만 바꿈(사용자가 0.6.2-add.1.2.0 → 0.6.3-add.1.2.0으로 이름만 바꿔 올림. 0.6.5 때도 `updates-src.html`의 최신 이름만 0.6.5-add.1.2.0으로 바꿔 줌 — 사용자가 깡통에서도 이름만 바꾸면 됨).
- **깡통 글 상태**: 본문 `notes/post/kkangtong-post.html`은 **1.3.0까지 고침(12-03)** — 기존 본문에 더하는 방식. 카드 8개(02 프리셋 고르기 창, 04 갤러리 정리=빼기·완전히 삭제·숨긴 그림, 06 보기 편한 화면, 08 새 카드 '다시 그릴 때 그림 형식'), 새 구역 'SCREENS · 화면으로 보기'(사진 12장, `notes/post/img/*.webp`를 raw 주소로), 자주 묻는 질문 +2(설정 칸 접힘, 탭 순서)와 30개 프리셋 주의. 사진은 `notes/post/shots.cjs`로 테스트 실리에서 찍음(끝나면 설정 되돌림). 인라인 색은 `notes/post/post-inline.cjs`(이미 색 있는 요소는 건너뜀). 사용자가 진짜 사진으로 바꿀 수 있게 사진 이름표를 줬음. 업데이트 노트는 1.3.0까지 씀(12-03): 사용자가 붙여 준 HTML을 기준으로 `updates-src.html`을 다시 만들고(사용자 사이트의 1.2.0 이름은 사용자가 고친 **'0.6.3-add.1.2.0 · 2026. 11. 28'** — 이름·글 그대로), 새 최신 상자 `0.6.31-add.1.3.0 · 2026. 12. 03`(10줄: 구역 접기, 꾹 눌러 순서, 프리셋 고르기 창, **주의(원래 씬북으로 바꾸면 30개 넘는 프리셋 목록이 비워짐 → 내보내기로 백업)**, 프리셋 · 백업 정리, 이미지 읽기, 다시 그릴 때 그림 형식, 갤러리 숨긴 그림, 깔끔한 화면, 씬북 선택창). 사용자 지시로 '갤러리 고르기 · 삭제' 줄은 뺌. 1.2.0은 흰 카드로 내리며 흰 글자색만 카드 색으로 바꾸고 요약 줄 '갤러리 그림 형식 · 저장한 지시문 · 출력 규칙'을 새로 붙임. **다음: 사용자가 노트에서 뺄 줄을 정리한 최종본을 가져오면 그 내용대로 본문 기능 카드·자주 묻는 질문을 고침.**
  - 업데이트 기록 완성본은 `notes/post/kkangtong-updates.html`(본문과 따로 붙이는 블록). 0.6.5-add.1.2.0 때 둘 다 사용자에게 줬음.
- **12-04 상태 한 줄 요약**: 12~17차 모두 사용자 확인 끝(메뉴 뒤로가기·바깥 누르기, 빠른 선택 바로 반영, 프리셋 반영 묻기 칸, 일본어 말풍선). 15차(연필 다시 그리기 → 그림이 끝으로)는 테스트 실리에서 재현은 못 했지만 넣은 호환 보정으로 **사용자 기기에서 해결 확인(12-04)**. 깡통 업데이트 노트는 **1.4.0까지 씀(12-04, 처음 1.3.1로 썼다가 사용자가 1.4.0으로 올리며 이름만 바꾸고 '오류 수정 · 손보기' 줄과 세로쓰기 설명(말 덩어리 · 종조사)을 더함)** — 사용자 지시: **'확실히 버그라 고친 것'과 '새로 넣은 기능'만** 적음(재현 못 한 보정 · 설명 · 설정 문제는 빼기). 최신 상자 8줄(한국어 번역본, 원문 · 한국어 바꾸기, 일본어 세로쓰기, 프리셋에 반영하기, 오류 수정 3개: 말풍선 대사 · 프리셋 빠른 선택 · ⋯ 메뉴). 연필 다시 그리기 위치 보정은 1.3.1 작업 중 생겼다 고친 것이라 뺌. 1.3.0은 흰 카드로 내리고 요약 '구역 접기 · 프리셋 고르기 창 · 다시 그릴 때 그림 형식'. 본문(`kkangtong-post.html`)은 1.3.0까지이고, 1.4.0 내용은 **따로 붙이는 추가 본문** `kkangtong-post-1.4.0.html`로 줌(12-04, 7번 참고).
- **12-04 18차 대사 한국어 번역 · 세로쓰기**(아래 18차): 사용자 실제 기기에서 세로쓰기 · 번역본 · 원문/한국어 바꾸기 모두 확인 끝. 19~20차(세로 줄 나누기), 21차(손보기 대사)까지 하고 **1.4.0으로 올림**. 19~21차는 테스트 실리에서 확인했고, 사용자가 세로쓰기 예시 사진 두 장(말 단위로 끊긴 것)을 깡통 글에 쓰기로 함. 21차(손보기)는 사용자 기기 확인 소식 아직 없음. 21차 손보기 문제는 원본 0.6.31에도 같음(손보기 코드가 원본 그대로).
- **(12-04 참고) 웹툰 컷에 '삽입 위치 · N번 문단 뒤'가 안 보인다** → 오류 아님: 웹툰 컷은 '컷 놓는 자리'가 '답변 아래 이어서'이면 placement가 end라 장면 편집에 문단 고르기가 없음('문단마다'면 보임). 그림에서 연 장면 편집은 그 그림 한 장만(장면 1/1), 답변 메뉴의 장면 편집은 전부. 새로 그린 직후 그림이 잠깐 답변 끝에 붙었다가 채팅을 다시 열면 제자리로 간 일이 한 번 있었음(기록은 맞음) — 다시 생기면 그림이 다 들어간 뒤 자리를 한 번 더 맞추게 고치기로 함.
- **다음에 할 수 있는 것**: 9번 참고.

## 1. 프로젝트 한눈에

- **무엇:** SillyTavern(실리) 확장 **씬북(ST-SceneBook)** 에 기능을 더한 개조판 **씬북+**.
  - 원본: https://github.com/tincansimagine/ST-SceneBook (원작자 허락 받음, GitHub 개조판 제작까지 허락 받음)
  - 이 저장소: https://github.com/IY-0320/SceneBook-add · 작업 브랜치 `claude/scenebook-extension-features-jxvwlo`
- **기반 버전:** 원본 0.6.31 (`upstream/main` = 96fe930). 씬북+ 버전 표기 `0.6.31-add.1.5.0`.
- **병합 원칙 (사용자 결정, 0.6.2 병합 때):** 원본 0.5.4가 씬북+ 기능 거의 전부를 원본 방식으로 넣었음. **겹치는 기능은 씬북+ 코드를 쓰고, 원본에서는 새 기능만 가져온다.**
  - 처음엔 원본 방식으로 바꾼 0.6.2-add.1을 올렸다가 사용자가 되돌리라고 해서 0.6.2-add.2로 다시 만듦. add.1을 설치했던 사람을 위해 `src/addon/migrate.mjs`가 원본 자리(`galleryHidden`, `analysisLength`)의 값을 씬북+ 자리로 되돌림.
  - 원본에서 가져온 새 기능: 만화 페이지·웹툰 컷(comic.mjs), 답변 후 보조 모델(planSource 'separate'), 다른 탭 생성(persistChat), 구도 순서·시점 교정(viewpoint.mjs), 프롬프트 순서(prompt-order.mjs), 지시문 정리, 최대 응답 길이 안내.
  - 원본의 겹치는 구현은 지우지 않고 연결만 씬북+ 쪽으로 바꿈(병합이 쉽도록): `src/viewer.mjs`(안 씀), `presets.mjs`의 activePreset(원본 enqueue의 프리셋 기록에만), `analysis-reply.mjs`(안 씀), 원본 `chooseVersion`·`revealTools`·`reloadAfterSceneBookUpdate`(안 씀). (`deleteImages`·`hideFromGallery`는 12-03부터 갤러리 고르기가 씀: `deleteImages` 첫 줄 [add]가 씬북+ 파일 지우기), 표시 탭의 '터치 화면의 그림 위 버튼'(숨김).
  - 웹툰 컷은 내부적으로 placement 'auto'를 씀 → 컷일 때는 원본 지시문(CUT_ORDER)을 그대로, 그 밖의 'auto'는 씬북+ 지시문(`placement-rules.mjs`의 [add] 줄).
- **왜 애드온/스크립트가 아니라 개조판인가:** 원본 index.js는 아무것도 export하지 않아 바깥에서 핵심 동작(문단 자동 배치, 재생성 그림체 등)을 바꿀 수 없음. 그래서 원본 전체 + 추가 코드 구조로 만들고, 원본 업데이트는 git 병합으로 따라감.
- **원본과 동시에 켜면 안 됨.** 같은 저장 키(`autopic2`), 같은 명령어(`/scenebook`, `/scenegen`), 같은 화면 요소를 씀. 대신 설정·프리셋·삽화가 그대로 이어짐.
- **이름:** 확장 목록·확장 칸 제목·알림·마법봉 메뉴 모두 "씬북+". (원본 메뉴의 나머지 글자는 그대로 둠)

## 2. 코드 구조 원칙

- 추가 기능 코드는 **`src/addon/`** 에 모으고, 원본 파일에는 **`[add]` 표시가 붙은 짧은 연결 줄만** 넣음.
- 원본 파일 중 연결 줄이 있는 곳: `index.js`, `src/context.mjs`, `src/placement-rules.mjs`, `src/editor.mjs`, `src/studio.mjs`, `src/gallery-ui.mjs`(12-03부터 원본 0.6.31판 + [add] 줄: 큰 그림·형식 칸·전체 선택·선택 해제·숨긴 기록 합치기), `src/notifications.mjs`, `src/quick-edit.mjs`, `src/import-ui.mjs`, `src/prompt-ui.mjs`, `src/injection.mjs`, `src/prompts.mjs`, `style.css`(탭 버튼 한 줄), `manifest.json`, `README.md`(맨 위 안내 두 줄).
- **`style.css`는 되도록 건드리지 않음** (원본이 자주 고치는 파일). 예외: 탭 버튼 `transition:none` [add] 한 줄. 씬북+ 전용 CSS는 addon 모듈에서 `<style>`로 넣음(`chat-helpers.mjs`, `import-preset.mjs` 등).
- 원본 설정 정리 함수(`cleanSettings`)는 DEFAULTS에 없는 키를 지움 → 씬북+ 전용 값은 `extensionSettings`의 별도 키에 저장:
  - `autopic2_hidden_jobs` (갤러리에서 숨긴 그림), `autopic2_analysis_length` (분석 답 길이)
  - `autopic2_active_style` (빠른 선택에서 고른 프리셋 이름, `\u0000none`=사용 안 함)
  - `autopic2_job_formats` (그림 id → 형식), `autopic2_output_rules` (직접 고친 출력 규칙), `autopic2_prompt_presets` (저장한 지시문·지시문 세트)
  - `autopic2_deleted_files` (완전 삭제한 그림 id — 숨긴 그림 보기에서 뺌), `autopic2_preset_favorites` (★ 즐겨찾기 프리셋 이름 목록)

### src/addon 파일

| 파일 | 하는 일 |
|---|---|
| `host.mjs` | 원본 index.js의 함수(settings, saveSettings, scheduleRender, notice, KEY, safeImagePath)를 addon에서 쓰기 위한 연결점. `initialize()`에서 `connect()` |
| `info.mjs` | 화면 이름 `씬북+`, 버전 `${CLIENT_VERSION}-add.1.6.2` |
| `whats-new.mjs` | 버전 글자(`plusVersionBadge`)를 누르면 '이번 업데이트' 창. 내용 `NEWS`는 사용자가 적으라고 할 때만 고침 |
| `viewer.mjs` | 큰 그림 보기(원본 openViewer와 같은 모양으로 부름). 한 번 톡이면 `.ap2-plus-bare`로 정보·버튼 숨김. 예전엔 ui.mjs의 viewer를 고쳐 썼으나 원본이 viewer를 src/viewer.mjs로 옮겨서 addon으로 가져옴 |
| `migrate.mjs` | 0.6.2-add.1이 원본 자리로 옮긴 갤러리 숨김·분석 답 길이를 씬북+ 자리로 되돌림 |
| `auto-placement.mjs` | 문단 뒤(자동): `autoPosition`(인용문→문단번호→2-gram 유사도), AI 지시 규칙(`autoPlacementRule(format,inlineRule,config)`), 칸 형식이면 quote 줄 안내 `pageNote`, 번역 화면용 `anchorByOrder`(문단 수가 같을 때만) |
| `style-presets.mjs` | 프리셋 빠른 선택(시작 탭, '고르기' → 팝업, `applyStylePreset`은 그림체 항목만), 적용 중 표시, `restyle`(재생성은 지금 그림체 설정, '사용 안 함'이면 그림 원래 그림체), `pinQuickStyle`(연필에서 고른 그림체 고정), 그림 고치기의 프리셋 칸, 최종 확인의 확인용 표시, 큰 그림 제목용 `styleName` |
| `gallery-delete.mjs` | 갤러리 삭제(실리에서만 숨기기 / 이미지 파일까지 완전 삭제, 모든 스와이프 기록 정리, 채팅 바뀌면 손대지 않음), 완전 삭제 기록(`rememberRemoved`), 숨긴 그림 되살리기(`restoreHidden`), 갤러리 '삭제' `hideEverywhere`(채팅에서 빼고 파일 남김). 12-03부터 갤러리는 원본 고르기: 완전 삭제는 원본 `deleteImages` → `deleteIllustrationImages(jobs,true)`, 다시 보이기는 `restoreHidden`도 부름, 숨긴 목록은 `deletedJobs`·`removedFiles` |
| `viewer-swipe.mjs` | 큰 그림 좌우 넘기기·←/→ 키, 끝에서 처음으로 순환, 확대 중엔 넘기지 않음 |
| `zoom.mjs` | 큰 그림 확대(두 손가락·두 번 톡톡·휠·더블클릭·끌기·버튼·+/−/0 키), 한 번 톡 `onTap`(330ms 기다려 두 번 톡톡과 구분) |
| `chat-helpers.mjs` | 씬북+ CSS(삽화 아이콘 opacity .6), 터치 화면에서 도구 아이콘 탭해야 보이기, 버전 ‹ › 바로 넘기기 + 자체 저장 큐 |
| `analysis-response.mjs` | AI가 장면 쓰기 응답 읽기 보강(설명 문장·`<think>`·코드블록 섞여도), 분석 답 길이 설정(자동/직접 입력) |
| `update-reload.mjs` | manifest `hooks.update`로 업데이트 뒤 자동 새로고침(답변 받는 중엔 대기, 입력창에 글 있으면 안 함) |
| `import-preset.mjs` | 이미지 읽기의 '프리셋 빠른 저장' 버튼과 예/아니오 창, '프리셋 삭제'(팝업 여러 개 골라 삭제), 읽은 뒤 '투명 배경' 스위치(V5만). `deletePresetsButton(api,{label,askActive,after})`: 프리셋 칸 '삭제' 버튼(studio.mjs [add]) — 적용 중이면 먼저 '“이름”만 삭제 / 여러 개 삭제'를 묻고, 여러 개는 미리 체크 없이 고르는 창 (30·32차) |
| `preset-picker.mjs` | 프리셋 고르기 팝업(검색·★·여러 개 고르기 모드, 휴대폰은 목록이 창 아래까지), '이름 + 목록 아이콘' 칸(`presetChooser`, 이름 눌러도 열림), ★ 기록, 프리셋 · 백업 목록(`backupPresetList`: 평소 ★·적용 중만, 검색·전체 보기, ★ 바뀌면 `ap2-plus-favorites` 이벤트로 다시 그림). 프리셋 폴더(`autopic2_preset_folders` {이름: 폴더}) · 폴더 ★(`autopic2_preset_folder_favorites`), 묶음 순서 ★ 폴더 → ★ → 폴더 → 나머지, 여러 개 폴더로 옮기기(`movePresetsToFolder`, 취소하면 `back`으로 원래 창) (30·31·35차). 프리셋 칸 '적용 중' 설명 접힌 채 시작(`presetDetailFold`, studio.mjs [add]) (34차) |
| `folder-ui.mjs` | 폴더 공용 화면: 폴더 고르는 창(`askFolder` — 있는 폴더 · 새 이름 · 폴더에서 빼기), 이름 받는 창(`askText`), 폴더 머리 줄(`folderHeader` — 접기 · ★ · ⋯ · 체크) (30차) |
| `character-folders.mjs` | 인물 탭 [고르기] · 위에 붙는 바(전체 선택 · 폴더로 · 다른 범위로 복사/이동 · 삭제), 인물 폴더 묶음(인물의 `folder` 칸, index.js 정리 함수 [add]로 유지), 폴더 ⋯(이름 바꾸기 · 폴더째 복사/이동 · 풀기 · 삭제). 보낼 때 받는 범위에 목록이 없으면 새 목록/계정 목록에 더하기, 같은 이름은 건너뛰기/덮어쓰기를 물음 (30·33차) |
| `regen-format.mjs` | 재생성·같은 시드·연필이 그림 형식을 따르게. `formatScenes`: 같으면 그대로(웹툰 컷은 `cut:true`) → 이미 맞으면(`fits`) 그대로 → 같은 자리 예전 버전(`latestOf`)이 있으면 그 장면(AI 0번) → 칸→삽화·→만화·웹툰은 `analyze`로 다시 쓰기(AI 1번). `pickedFormat`(연필에서 고른 `slot.plusFormat` 먼저), `sceneOf`, 연필 창 '그림 형식' 칸 `formatField({initial,onPick})` |
| `gallery-format.mjs` | 갤러리 '그림 형식' 칸, 그림 형식 기록·짐작 |
| `output-rules.mjs` · `output-rules-store.mjs` | 지시문 편집 창의 출력 규칙 고치기(칸·기본 규칙으로), 저장소(원본 injection/prompts가 읽음) |
| `tidy.mjs` | 화면 정리 CSS(갤러리 툴바 아이콘 줄·고르기 줄, 휴대폰 칩 한 줄)와 고른 칩으로 옆 스크롤(`initTidy`, `tidyGallery`) |
| `select-sheet.mjs` | 휴대폰에서 씬북 창 선택 칸을 화면 가운데 씬북 선택창으로(`initSelectSheet`, `openSelectSheet`) |
| `paragraphs.mjs` | 문단 나누기 보정: 짝 안 맞는 따옴표가 뒤 글 전체를 한 문단으로 묶지 않게(`quoteContinues`, `context.mjs` narrativeBlocks에서 부름) |
| `menu-guard.mjs` | ⋯ 메뉴 지킴이: 떠 있을 때 뒤로가기(Escape · 휴대폰 history 뒤로가기)는 메뉴만 닫기, 배경 눌러 닫을 때 아래 요소가 눌리지 않게 |
| `cjk-wrap.mjs` | 말풍선 대사 줄 나누기: 일본어·중국어(가나·한자)는 글자 사이에서도 줄을 나눔(줄 첫머리 금지 문장부호·작은 가나는 앞 글자에 붙임). `lettering.mjs`의 words·wrap·ownBubble에서 부름([add]) |
| `retouch-letters.mjs` | 손본 그림에도 말풍선 대사: `plusRememberRetouch`(손보기 창 열 때 원래 버전 기억), `plusRetouchLetters`(새 버전에 같은 자리 · 대사 · 효과음으로 다시 써넣고 pageScene 넘겨줌). |
| `tate.mjs` | 일본어(가나가 든) 대사 세로쓰기: `plusTate`(세로로 쓸 대사인지), `plusFitV`(말풍선 안 세로 줄 맞춤, 오른쪽 줄부터, `breakCost` 점수로 말 중간에서 안 끊음), `plusDrawV`(돌리는 글자 · 문장부호 자리), `plusOwnV`(작은 말풍선이면 세로로 긴 새 타원). `lettering.mjs` letter() [add]에서 부름. |
| `rerender-watch.mjs` | 다른 기능(실리 번역 버튼 등)이 답변 글을 새로 써서 씬북 그림이 빠지면 그림 넣기를 다시 부름: `plusWatchRerender(scheduleRender)` (22차) |
| `bubble-translate.mjs` | 한국어 번역본: `plusKoRule`(장면 쓰기 지시에 [ko: 번역] 문장, `bubbleTranslate` 켜졌을 때만), `plusNoKo`(NovelAI로 보내기 전 번역 지움), `plusKoLine`(pageLines 한 줄을 대사·번역으로), `plusLangs`(말풍선 순서의 원문·한국어), `plusLangSwitch`(말풍선 · 효과음 창의 [원문] [한국어]). |
| `preset-drift.mjs` | 적용 중이던 프리셋과 그림체 설정이 달라지면 **고친 구역 바로 아래**에서 묻고 반영(프리셋에 반영 · 그대로 두기). 고친 구역이 없으면 '저장됨' 아래 |
| `reorder.mjs` | 꾹 눌러 드래그로 메뉴 탭·인물 카드 순서 바꾸기(`initReorder`, 키 `autopic2_tab_order`) |
| `fold-sections.mjs` | 굵은 제목 구역 접기 · 지금 값 요약 · 펼친 것 기억(`initFoldSections`, 키 `autopic2_folds`) |
| `prompt-presets.mjs` | 저장한 지시문(지시문 편집 창 탭마다) · 지시문 세트(프롬프트 탭 'AI 지시문 · 프롬프트 공유' 칸) |
| `para-align.mjs` | 원문 문단 ↔ 화면 문단 짝 맞추기(번역 등으로 문단 수가 달라도): `alignParagraphs` · `sameOrder` · `shownParagraph`(그림 자리) · `sourceIndexes`(고른 화면 문단 → 원문 문단) (36차) |
| `selection-draw.mjs` · `selection-rule.mjs` | 드래그한 부분 그리기: 선택 아래 [이 부분 그리기] 버튼 → 수동 생성 창(원문만 보냄), AI 지시 SELECTED PASSAGE 줄 · 첫 장만 · 고른 부분 끝 문단 뒤 (36차) |
| `silent-edit.mjs` | 다른 확장이 알림 없이 원문을 바꿔도 그림 옮기기: `plusAdoptSilentEdit`(renderMessage 첫 줄 뒤, MESSAGE_EDITED 처리와 같음). 스와이프 삭제 `plusSwipeDeleted`, 이어쓰기 `plusContinued` · `plusStreamingContinue`(47차) |
| `settings-history.mjs` | '이전 설정' 기록에서 같은 프리셋 목록은 한 벌만 두기: `packHistory`(저장) · `openHistory`(꺼낼 때 다시 채움). src/settings.mjs에서 부름 (47차) |
| `hidden-reply.mjs` | 숨긴(눈 감긴) 답변 중 씬북 그림 기록이 있는 것만 골라 그림 · 수정을 허용: `plusHiddenReply` |
| `goto-picture.mjs` | 갤러리 더 보기 '원래 자리로 이동 · N번 메시지'(`plusGotoPicture`: 실리 /chat-jump만, 스크롤·반짝임 없음 · `findPicture` · `plusGotoLabel`), 갤러리 → 편집 창 안내 줄(`plusMarkImported`) |
| `count-tags.mjs` | 칸별 `plusFixPanels` 포함 · 공통 칸 인원수 태그를 인물 성별(girl · boy · other)에 맞춤: `plusFixCount`(분석 · 자동 생성 정리 때) |
| `save-metadata.mjs` | 그림 [저장]할 때 메타데이터 넣기/빼기 스위치(`plusSaveMetadataToggle`, 표시 탭), 정보 뺀 PNG 만들기(`stripMetadata`: 캔버스 다시 만들기 + 알파 254→255), 저장 링크(`plusSaveLink`) |

## 3. 완성된 기능 (사용자에게 설명할 때 쓰는 말)

1. **문단 뒤(자동):** 표시 → 그림 위치. AI가 장면마다 어울리는 문단 뒤에 그림을 둠. 번역 화면에서도 문단 순서로 같은 자리를 찾음.
2. **그림체 프리셋:** 시작 탭 빠른 선택, 프리셋 · 백업의 "적용 중" 표시, 재생성은 지금 그림체로, 그림 고치기(연필)에서 고른 프리셋·그림체는 앞으로도 적용(크기·시드 유지), 이미지 읽기에서 PNG를 프리셋으로 빠른 저장, 큰 그림 제목 "삽화 · 프리셋 이름", 장면 편집 → 최종 확인에 확인용 표시.
7. **갤러리 그림 형식**, 8. **이미지 읽기 프롬 고치기**, 9. **출력 규칙 고치기**, 10. **저장한 지시문 · 지시문 세트** (0번 참고).
3. **큰 그림 보기:** 확대, 채팅 삽화는 같은 장면 버전끼리 넘기기(채팅도 그 버전으로 바뀜), 갤러리는 다른 그림으로, 끝↔처음 순환.
4. **갤러리 고르기·삭제 (12-03부터 원본 0.6.31 '고르기' 방식):** 고르기 아이콘 → '선택' 메뉴(이 쪽 모두 / 전체 선택(걸러진 모든 쪽, 씬북+) / 선택 해제(씬북+)) → 빼기(갤러리만) · 삭제(갤러리·채팅, 파일 남김, 씬북+) · 완전 삭제(파일까지). 숨긴 그림은 원본 `galleryHidden` + 씬북+ `autopic2_hidden_jobs`를 합쳐 보이고, 다시 보이기는 둘 다에서 뺌. 파일까지 지운 그림(`autopic2_deleted_files`)은 숨긴 그림에 안 나옴. 완전 삭제는 원본 `deleteImages` → 씬북+ `deleteIllustrationImages`. 고른 그림엔 체크 표시만(테두리 없음).
5. **AI 장면 쓰기:** 그림 설정 → 수동 분석 → 분석 답 길이(자동/직접 입력). 빈 답이면 안내.
11. **프리셋 고르기 팝업:** 시작 탭·맨 위 프리셋 칸·그림 고치기에서 '고르기' → 검색·★ 즐겨찾기. 프리셋 개수 제한 없음. 프리셋 · 백업은 평소 ★만, 검색·전체 보기, 줄마다 ★.
19. **프리셋 폴더 · 여러 개 삭제 (30~32차):** 고르기 창에서 프리셋마다 폴더 버튼, [여러 개 폴더로]로 한 번에 옮기기, 폴더에도 ★(맨 위에 펼쳐 보임). 프리셋 칸 '삭제' → '지금 그림체만 삭제 / 여러 개 삭제'.
20. **인물 고르기 · 폴더 · 다른 범위로 (30·33차):** 인물 탭 [고르기] → 전체 선택 · 폴더로 · 다른 범위로(복사/이동) · 삭제(되돌리기 가능). 폴더째 보내기 · 이름 바꾸기 · 풀기 · 삭제.
21. **번역된 답변의 문단 자리 (36차):** 번역으로 화면 문단 수가 원문과 달라도 문단 길이 · 대사로 짝을 찾아 그림을 제자리에.
22. **드래그한 부분 그리기 (36·37·41차):** 답변 글을 드래그 → [이 부분 그리기]. AI에는 원문만 보냄. 표시 탭에서 버튼 끄기. 앞뒤 글로 인물 찾기.
23. **숨긴 답변 그림 · 원래 자리로 이동 (38차):** 눈 감긴 답변에도 그림이 보이고 고칠 수 있음. 갤러리 그림 보기 → 더 보기 → '원래 자리로 이동 · N번 메시지'(실리 메시지 이동만).
24. **인원수 태그 맞추기 (39차):** 공통 칸 · 웹툰/만화 칸마다 · 모든 칸에 공통의 1girl/1boy를 인물 성별로 바로잡음(남자 둘 → 2boys).
25. **저장할 때 메타데이터 끄기 (44차):** 표시 탭 스위치. 끄면 [저장]으로 받는 PNG에서 생성 정보(글 · 알파 숨은 정보)를 뺌.
26. **이번 업데이트 보기 (46차):** 씬북+ 옆 버전 글자를 누르면 이번 버전에서 바뀐 것이 보임
12. **이미지 읽기 프리셋 삭제·투명 배경**, 13. **갤러리 숨긴 그림**(범위 칸 '숨긴 그림' → 고르기 → 다시 보이기 또는 큰 그림 더 보기 → 갤러리에 다시 보이기, 4번과 같은 기록), 14. **그림 형식 따르기**(그림 설정 형식을 바꾸고 재생성하면 그 형식으로, 연필 창 '그림 형식' 칸은 그 그림만, 고른 형식은 `slot.plusFormat`에 남아 그 자리 재생성도 그 형식. 형식이 바뀌면 AI 요청 1번(칸 있는 그림→삽화도 AI로 다시 씀)). 형식 칸을 바꾸면 그 자리의 같은 형식 예전 버전 지시를 연필 창에 다시 열어 채움(`latestOf`, AI 0번), 재생성도 예전 버전이 있으면 그 지시를 씀. 15. **큰 그림 한 번 톡 → 정보·버튼 숨김/보임**(zoom.mjs `onTap`, 두 번 톡톡과 구분하려 330ms 기다림), 16. **채팅 삽화 아이콘 반투명**(opacity .6). 17. **깔끔한 화면**(갤러리 아이콘 줄·휴대폰 칩 한 줄·프리셋 아이콘 버튼), 18. **휴대폰 씬북 선택창**.
6. **편의:** 터치 화면 도구 아이콘, 갤러리 닫아도 확장 칸 유지, 버전 ‹ › 바로 넘기기, 업데이트 뒤 자동 새로고침, 삽화 위 아이콘 흰색 고정.

### 원본 0.6.2와 다른 점 (11-27에 사용자에게 설명한 내용 — 내부 참고용, 글꾸에는 비교하는 말 쓰지 않기)

그때 기준으로 원본에 아예 없는 기능은 사실상 없었음. 그 뒤 1.1.0·1.2.0에서 더한 것은 0번 참고. 차이는 동작 방식:
- 씬북+에만: 이름 "씬북+", '프리셋 · 백업' 펼침 유지, 프리셋 줄의 "적용 중" 배지, 그림 고치기 프리셋 칸 위치(AI로 고쳐 쓰기와 장면 사이)·최종 프롬프트 그림에서도 보임, "앞으로 그릴 그림에도 적용"은 메인 프롬프트·제외할 요소·그림체만 저장, 업데이트 뒤 새로고침은 답변 받는 중엔 기다리고 입력창에 글 있으면 안 함.
- 방식이 다름: 재생성 그림체(씬북+는 늘 지금 그림체 설정, '사용 안 함'이면 그림 원래 그림체 / 원본은 설정이 프리셋과 같을 때만), 큰 그림 제목(씬북+ "삽화 · 프리셋" / 원본 "모델 · 크기 · Seed · 프리셋"), 터치 버튼(씬북+ 늘 한 번 누르면 보이기 / 원본은 항상 보이기도 선택), 문단 뒤(자동)·확대·넘기기·분석 답 길이 화면·응답 읽기는 코드가 다름.

## 4. 지금까지 겪은 문제와 교훈 (같은 실수 반복 금지)

- **원본 코드는 한 줄에 여러 문장이 붙어 있음.** 줄 중간에 `// 주석`을 넣으면 뒤 코드가 주석이 됨 → 삽화가 빈 회색 칸으로 보였던 원인. 줄 중간엔 `/* */`만.
- **원본 파일 일부는 CRLF 줄바꿈.** 수정할 때 줄바꿈을 보존할 것(`notes/test-kit/patch.py` 참고, `newline=''`로 읽고 쓰기).
- **휴대폰 동작은 실제 신호로 흉내 낼 것:** 안드로이드 뒤로가기(가장자리 밀기)는 브라우저가 popover를 먼저 닫은 뒤 Escape keydown이 옴(25차 확인 — 24차에 history라고 본 건 틀림, 둘 다 막아 둠). 입력 칸은 click 전에 선택되므로 '누름 막기'는 touchend · mousedown부터. 휴대폰 브라우저는 popover를 우리 리스너보다 먼저 닫기도 함. 큰 창(원본 modal)은 touch/pointer/click/key 이벤트를 창 밖으로 막으므로 document 리스너는 capture로. (24차: 12차 수정이 Escape · 에뮬레이터로만 확인돼 실제 폰에서 안 고쳐져 있었음)
- **번역 확장과 다시 그리기 무한 반복:** 삽화가 지워지면 다시 붙이는 MutationObserver를 넣었다가 번역 확장과 서로 다시 그려 삽화가 사라짐 → 기능 제거. 원본은 번역 채팅에서도 잘 보여 줌.
- **실리는 휴대폰에서 `touchstart`로 열린 칸을 닫음.** 씬북 창(modal)이 mousedown만 막고 있어서 갤러리 그림을 닫으면 확장 칸도 닫혔음 → `ui.mjs` modal에서 touchstart도 막음. (원본 0.5.4부터 원본 modal에도 들어가 있어 지금은 원본 코드 그대로)
- **테마가 아이콘(`<i>`)을 회색으로 칠하고, 방금 누른 칸의 outline을 지움.** 아이콘 색은 `!important`로, 선택 표시는 outline에 의존하지 않기.
- **"AI가 장면 쓰기" 실패의 진짜 원인:** 생각하는 AI(gemini 계열)가 답 길이(장면 수 × 1800, 최대 6000)를 생각에 다 써서 `content:''`, `finish_reason:'length'`. 원본에서도 실패. → 분석 답 길이 설정. (16000 자동 재요청은 사용자가 원치 않아 제거)
- **실리 saveChatDebounced는 앞 저장이 길면 포기** → 버전 넘기기는 자체 저장 큐 사용.
- **실리 manifest hooks는 업데이트 전 manifest를 씀** → 새 hook은 그 버전을 받은 다음 업데이트부터 동작.
- **터묵스가 업데이트 중 꺼지는 문제:** 확장 문제 아님(테스트로 확인). 안드로이드 Phantom Process Killer 의심. 사용자가 다음에 꺼지면 로그를 보내기로 함.
- **병합 때 원본의 같은 기능으로 바꾸지 말 것.** 0.6.2-add.1에서 그렇게 했다가 사용자가 되돌리라고 함. 겹치면 씬북+ 코드, 새 기능만 원본에서.
- **시키지 않은 것은 손대지 않기.** 특히 지시문 안의 성인 장면 규칙 등 검열 관련 문구는 원본 그대로 둠(사용자가 확인함).
- **사용자가 말하는 '그림체'가 무엇인지 먼저 확인.** 씬북 창에는 '그림체'(look 칸)와 '그림체 프리셋'(프리셋 빠른 선택)이 따로 있음. add.3에서 look으로 알아들었는데 사용자가 말한 건 프리셋 빠른 선택이었음.
- **테스트 환경에서 재현 안 되는 실제 기기 버그**는 기기마다 따로인 저장(localStorage)이나 '조건이 다 맞을 때만' 같은 숨은 조건을 의심. 설정 값은 `extensionSettings`(서버 저장)에 둘 것.
- 원본 함수 `frame()`(requestAnimationFrame)은 **화면을 그리기 전에** 끝남. '그린 뒤에' 하려면 rAF 안에서 setTimeout.
- **계획 글에 '버전 표기 바꾸기'가 앞에 나오면 사용자는 코드는 안 바꾸고 번호만 바꾸는 걸로 읽음**(0.6.3 때 "사기"라고 지적). 원본을 합칠 땐 바뀐 코드와 넣는 방법부터 쓰고, 버전은 맨 뒤에.
- 출력 규칙과 지시문을 헷갈리지 말 것: 구도 규칙(CAMERA_RULE)은 **기본 지시문 안**에 있음. 처음에 '출력 규칙을 고친 사람은 안 들어간다'고 잘못 말했다가 바로잡음.
- **원본 씬북은 프리셋이 30개를 넘으면 목록을 통째로 비움**(원본 설정 정리 `fallback`). 씬북+는 제한을 없앴으므로, 사용자가 원본으로 돌아가면 프리셋이 사라짐 → 내보내기로 백업하라고 안내. 사용자가 나중에 깡통 노트에서 강조하기로 함.
- **씬북 창 탭은 `signature()`가 같으면 예전 화면을 그대로 씀.** 화면에 영향을 주는 씬북+ 값은 signature에 넣거나(적용 중 프리셋 `api.activeStyle()`), 바뀔 때 이벤트로 다시 그림(★ `ap2-plus-favorites`).
- **투명 배경은 V5에서만** 됨(켜진 채 V4.5 프리셋을 적용하면 오류로 막힘) → 프리셋 적용 때 V5가 아니면 끔.
- **실리 확장 관리 창의 버전 번호는 페이지를 열 때 manifest를 한 번 읽은 값.** 업데이트 뒤 새로고침 전에는 예전 번호가 보임(12-03 사용자 질문). 씬북 창 제목으로 실제 버전 확인. **확장 업데이트는 서버 플러그인을 바꾸지 않음**(플러그인은 원본 것 그대로 씀, 저장소의 `server-plugin`은 원본과 같음).
- 코드 검토(/code-review)로 9건 수정함. "프리셋 빠른 선택은 자동 삽화를 끄지 않음"은 사용자에게 설명한 의도된 동작이라 유지.

- **(12-03) 그림체 프리셋 적용은 그림체 항목만.** 프리셋에는 저장 당시 설정이 통째로 있어서, 빠른 선택·연필에서 고를 때 전부 덮으면 표시(그림 위치)가 '답변 아래'로, 그림 형식·장 수까지 바뀌어 모든 그림이 글 끝으로 갔음(사용자 신고). `applyStylePreset`은 STYLE_KEYS+transparent+look만 씀. ('프리셋 · 백업'의 '적용'은 원본 백업 기능이라 전체 적용 그대로)
- **(12-03) 칸 있는 장면(만화·웹툰)은 장면 쪽 인물이 비어 있음**(인물이 칸마다 들어감). 칸만 빼서 삽화로 그리면 인물 없는 이상한 그림 → AI로 다시 씀. 연필로 바꾼 형식은 재생성이 설정 형식으로 되돌리지 않게 기억.
- **(12-03) 만화·웹툰 지시는 '이 순서로 쓰라'는 줄 목록이 길어 AI가 quote 줄을 빠뜨리기 쉬움** → 문단 뒤(자동)+칸 형식일 때 'quote는 prompt 줄 바로 뒤에' 문장을 덧붙임(`auto-placement.mjs` pageNote).

- **(12-03) 웹툰 컷은 장면에 컷 표시가 없고 그림(job.cut)에만 있음.** 같은 형식으로 재생성할 때 `sourceScene`(pageScene)을 그대로 넘기면 컷 표시가 빠져 세로 웹툰이 됐음 → `formatScenes`에서 `cut:true`를 붙임.
- **(12-03) 사용자가 "업데이트했는데 재생성이 삽화로 나옴"** → 실제 실리에서 새로고침까지 재현해도 웹툰으로 나옴. 업데이트 뒤 브라우저가 예전 파일 일부를 쓴 것으로 봄. 업데이트 뒤에는 완전히 새로고침하라고 안내할 것.
- **(12-03) 0.6.31 병합 때 갤러리 삭제를 씬북+ 방식으로 남겼더니 사용자가 원본의 고르기·전체 선택이 빠졌다고 함** → 원본 고르기 방식으로 바꿈. 원본에 새로 생긴 화면 기능은 병합 때 버리지 말고 사용자에게 물을 것.
- **PNG를 바로 만들어야 하면 `toDataURL`을 쓸 것(45차):** `canvas.toBlob`과 `OffscreenCanvas.convertToBlob`은 둘 다 브라우저가 한가할 때까지 미룸. 테스트 컴퓨터는 늘 한가해서 지연이 안 보임 → 메인 스레드를 일부러 바쁘게 하고 재면 드러남(약 1초 대 0.01초).
- **사용자는 실리 전용 웹뷰 앱을 씀(45차):** 앱이 다운로드 링크 클릭을 페이지보다 먼저 가로챔. 저장 · 다운로드를 고칠 때는 `preventDefault`만 믿지 말고, 받으면 안 되는 주소는 링크에서 떼어 둘 것.
- **짐작으로 '고쳤다'고 하지 말 것(45차):** 확인하지 못한 원인은 먼저 재 보고, 못 재면 짐작이라고 말할 것.
- **그림 기록의 이름표에는 스와이프 번호가 들어 있음(47차):** 번호가 바뀌는 일(스와이프 삭제)이 있으면 기록도 같이 옮길 것. '글이 바뀐 것'과 '번호가 바뀐 것'을 헷갈리면 남의 그림이 붙음.
- **`Number('')`는 0(47차):** '고르기' 같은 빈 값이 첫 번째 항목으로 읽힘. 빈 값부터 거를 것.
- **고친 것을 확인하는 테스트는 고치기 전 코드에서도 돌려 볼 것(47차):** 고치기 전에도 통과하면 그 테스트는 아무것도 확인하지 못한 것.
- **버전 숫자를 안 올린 업데이트는 사용자가 받았는지 구별하기 어려움(12-24, 업데이트 전에 확인해 버린 일이 있었음):** 폰 확인을 부탁할 때는 '업데이트하고 새로고침'을 맨 먼저 적을 것. 잘 안 쓰는 기능(스와이프 지우기 · 이어쓰기)은 누를 버튼까지 차례대로 적기.
- **테스트를 줄줄이 돌려 실패하면 깨끗한 상태에서 전후 코드를 나란히 돌려 볼 것(47차):** 앞 테스트가 남긴 채팅 · 설정 때문에 실패하는 일이 많음. 파란 알림(toast)이 탭을 가려 못 누르는 일도 있음.

## 5. 원본 업데이트 합치기

**순서: ① `git fetch upstream` 후 `git log`·`git diff`로 바뀐 것 확인 → ② 사용자에게 브리핑(기능 변경 / 설명·화면만 변경 구분, 씬북+와 겹치는지) → ③ 사용자가 정하면 합치기 → ④ 원본 파일과 똑같이 들어갔는지 diff로 확인 → ⑤ 실리 확인 → ⑥ 버전·문서·깡통 글.** (0번 '원본 업데이트 규칙')

`UPDATING.md` 참고. 요약:
```bash
git remote add upstream https://github.com/tincansimagine/ST-SceneBook   # 처음 한 번
git fetch upstream && git merge upstream/main
```
충돌은 대부분 `[add]` 줄. 합친 뒤 `manifest.json` version(`원본버전-add.N`), `ADD.md` 기반 버전, `src/addon/info.mjs`(CLIENT_VERSION 기반이라 보통 자동) 확인. 그리고 아래 테스트를 다시 돌림.

## 6. 테스트 방법 (실제 SillyTavern으로 확인 — 사용자가 직접 요청한 방식)

사용자는 "고칠 때마다 실제로 확인해 달라"고 요청함. 아래처럼 실리를 띄워 확인하고 결과를 말해 줄 것.

```bash
W=<작업 폴더>   # 예: 스크래치패드
git clone -q --depth 1 -b release https://github.com/SillyTavern/SillyTavern $W/st-app
cd $W/st-app && npm ci --no-audit --no-fund
timeout 40 node server.js --port 8000; true          # 처음 한 번 실행해 config.yaml·data 생성
sed -i 's/^enableServerPlugins: false/enableServerPlugins: true/' config.yaml
cp -r <저장소>/server-plugin/autopic2 plugins/
python3 - <<'PY'                                       # 첫 실행 안내 창 건너뛰기
import json;p='data/default-user/settings.json';d=json.load(open(p));d['firstRun']=False;json.dump(d,open(p,'w'),indent=4)
PY
mkdir -p data/default-user/extensions/SceneBook-add && (cd <저장소> && tar -c --exclude=.git .) | tar -x -C data/default-user/extensions/SceneBook-add
mkdir -p data/default-user/user/images/autopic2        # 테스트용 PNG를 <uuid>.png 이름으로 넣기
(setsid nohup node server.js --port 8000 > $W/st.log 2>&1 &)
```
- Playwright(Chromium)는 환경에 설치돼 있음. `notes/test-kit/st-*.cjs`는 `http://127.0.0.1:8000`, 확장 폴더 이름 `SceneBook-add` 기준.
  - `st-gen3.cjs` st-gen과 같은데, AI가 답 길이 16000 미만에서는 빈 답을 주는 경우(요청한 길이 · 알림을 봄)
  - `st-gen.cjs` AI 장면 쓰기 → 생성 → 문단 삽입(가짜 generateRaw·가짜 NovelAI 응답)
  - `st-len2.cjs` 분석 답 길이 설정 UI·저장·요청 길이
  - `st-ver.cjs`, `st-wrap.cjs` 버전 넘기기·순환·저장
  - `st-zoom.cjs` 휴대폰(Pixel 7) 확대·갤러리 닫기
  - `st-sel.cjs` 갤러리 선택 표시·아이콘 색, `st-qe.cjs` 그림 고치기 프리셋, `st-ed.cjs` 최종 확인 표시
  - `st-fix.cjs` 완전 삭제(스와이프 정리)·확대 중 키·업데이트 훅, `st-hook.cjs` 실제 업데이트 후 자동 새로고침
  - `st-merge.cjs` 병합 뒤 한 번에 확인(설정 되돌려 옮기기·이름·그림 고치기 프리셋 위치·재생성 설정·큰 그림 제목), `st-tabs.cjs` 씬북 창 모든 탭이 오류 없이 열리는지
  - `st-style.cjs` 씬북 창 프리셋·그림체 → 재생성 반영, 연필에서 고른 프리셋·그림체가 기본 설정에 고정되는지
  - `st-import-preset.cjs <PNG> <스크린샷.png>` 프리셋 빠른 저장·이미지 읽기 프롬 고치기 (PNG 이름에 이모지가 있으면 buffer로 넘기게 돼 있음)
  - `st-gfmt.cjs <스크린샷.png>` 갤러리 그림 형식(이 채팅/전체, 다른 채팅 기록·짐작)
  - `st-rules.cjs <스크린샷.png>` 출력 규칙 고치기·되돌리기, `st-prompt-presets.cjs <스크린샷.png>` 저장한 지시문·지시문 세트
  - `st-navlag.cjs` 탭 표시 지연(휴대폰 속도로 클릭→다음 그리기 ms)
  - `st-compact.cjs <폴더>` 작게 표시 끔/켬 그림 폭(휴대폰·PC) + 스크린샷 4장
  - `st-len3.cjs` 분석 답 길이 자동 16,000 / 직접 20,000 / 못 읽는 답에 고치는 법 안내
  - `st-lenlabel.cjs <스크린샷.png>` 분석 답 길이 칸 이름·저장
  - `st-merge31.cjs <폴더>` 원본 0.6.31 병합 확인(맨 위 프리셋 칸↔빠른 선택·배지, 이름 바꾸기, 즐겨찾기·인물별, 큰 그림 손보기·말풍선 그림, 이 그림만 삭제+파일). 이미지 폴더에 11111111-…~44444444-… PNG 필요(파이썬으로 단색 PNG 만들면 됨)
  - 0.6.31 병합 뒤 tabs·gen·style·len3·rules·gfmt·prompt-presets·lenlabel·compact·qe·merge·fix·sel·zoom·ver·merge31 통과(import-preset은 원본이 안 바뀌어 생략). gfmt는 인물별 줄 때문에 선택자를 `.ap2-gallery-people + .ap2-muted`로 바꿈.
  - 0.6.5-add.1.2.0에서 tabs·gen·rules·style·gfmt·prompt-presets·import-preset·compact·len3 통과. (gen·style의 "Internal S…" 오류는 가짜 서버 응답 때문이라 무시)
  - `st-plus-features.cjs <확장 폴더> <NovelAI PNG>` 12-03 새 기능 전부(팝업·검색·★, 프리셋 · 백업 ★만·전체 보기, 이미지 읽기 삭제·투명 배경, 숨긴 그림, 재생성·연필 그림 형식과 AI 요청 수). NovelAI PNG는 tEXt `Comment`에 JSON을 넣어 파이썬으로 만들 수 있음.
  - `st-preset-load.cjs` 프리셋 30/100/300/1000개 속도(복사본의 상한을 풀고 돌렸던 것, 지금은 상한 없음).
  - `st-upd.cjs` 실리 업데이트 API 부르기. **실제 업데이트 확인법:** 확장 폴더를 `git clone -b claude/scenebook-extension-features-jxvwlo <저장소>`로 바꾸고 `git reset --hard <예전 커밋>` → `/api/extensions/update`(POST `{extensionName:'SceneBook-add',global:false}`) → 새로고침 → 씬북 창 제목 확인. 12-03에 0.6.5 → 0.6.31-add.1.2.0 확인.
  - **0.6.31-add.1.2.0에서 18개 통과**: tabs·gen·style·qe·merge·merge31·rules·prompt-presets·gfmt·lenlabel·compact·fix·sel·zoom·ver·len3·import-preset·plus-features. style·qe는 줄줄이 돌릴 때 한 번 실패('다시 그리기' 버튼 2개)했지만 혼자·같은 순서로 다시 돌리면 통과(타이밍으로 봄, 연필 창은 하나만 열림 확인).
  - 프리셋 · 백업 줄 이름은 `:scope > span`으로 찾을 것(★ 버튼 안에도 span이 있음). 팝업 고르기는 `choose()` 도우미.
  - `st-place-fmt.cjs <형식> <스크린샷.png>` 문단 뒤(자동)에서 만화·웹툰 그림 자리, 연필로 형식 바꾼 뒤 채팅 재생성 아이콘(형식 유지·AI 요청 수), 아이콘 불투명도. `st-tap-preset.cjs <폴더>` 휴대폰 큰 그림 한 번 톡 숨김/보임·두 번 톡톡 확대, 프리셋 적용이 표시·형식을 안 바꾸는지.
  - 12-03 두 번째 수정 뒤 place-fmt·tap-preset·plus-features·zoom·gen·ver·merge31·tabs 통과, qe·style은 줄줄이 돌릴 때 또 '다시 그리기' 2개로 실패 → 혼자 돌리면 통과.
  - `st-gallery-sticky.cjs <폴더> [drawer|modal]` 갤러리 고르기 뒤 내렸을 때 위에 붙은 선택 바가 고른 그림의 ✓보다 위에 보이는지(휴대폰).
  - `st-format-focus.cjs <폴더> [wrong]` 한 답변 그림 A(1문단) · B(3문단), B 연필 → 웹툰 컷: AI 지시 끝에 B 문단만(FORMAT CHANGE) · B 장면으로 그려지는지, wrong이면 B 자리의 묶음 없는 잘못된 웹툰을 불러오지 않는지, 같은 묶음 오가기는 AI 0번.
  - `st-format-switch.cjs <cuts|webtoon|manga|single> <폴더>` 연필에서 형식 바꿔 다시 그리기(최대 장 수 3): AI가 1장만 쓰는지 · '장면 수가 바뀌었습니다' 안 뜨는지 · 설정 최대 장 수 그대로인지. single은 웹툰 컷 그림 → 삽화.
  - `st-format-reuse.cjs <webtoon|cuts> <폴더>` 연필 형식 → 새로고침 → 채팅·큰 그림 재생성이 그 형식(AI 0번), 연필에서 형식을 바꾸면 예전 지시가 창에 채워지고 AI 0번으로 그림. `st-gallery-pick.cjs <폴더>` 갤러리 고르기·이 쪽 모두·전체 선택·선택 해제·빼기/다시 보이기(두 기록)·완전히 삭제(파일 요청은 가짜)·인물 칩.
  - 갤러리 구조가 원본으로 바뀌어 개수 글은 `.ap2-gallery-people ~ p.ap2-muted`로 찾음(사이에 고르기 줄이 있음). `st-sel`은 고르기 방식으로 고침.
  - 12-03 세 번째 수정 뒤 format-reuse(webtoon·cuts)·gallery-pick·place-fmt·plus-features·merge31·gfmt·sel·fix·tabs·tap-preset·zoom·ver 통과, qe·style 혼자 통과.
  - `st-tidy.cjs <폴더>` PC·Pixel 7: 프리셋 이름·아이콘 한 줄, 이름 눌러 팝업·목록 아래 빈칸 px, 그림체·인물 칩 한 줄(휴대폰), 갤러리 툴바 줄, 선택 칸 톡 → 씬북 선택창(범위·모델 칸 값·저장), 밀다가 손 떼면 안 뜸, PC는 안 뜸. 스크린샷 `pc-*`·`phone-*`.
  - 갤러리 '고르기'는 이제 아이콘이라 `getByRole('button',{name:'고르기',exact:true})`(카드 이름 'p0 · 고르기'와 겹침). 고르기 줄 메뉴는 `.ap2-menu-trigger` → `.ap2-action-panel:popover-open` 버튼. `st-gallery-pick`은 서버 기록 가짜에 같은 그림을 넣음(삭제 뒤 숨긴 그림에 보이게).
  - 12-03 네 번째 수정 뒤 tidy(PC·휴대폰)·gallery-pick·sel·tabs·zoom·merge31·gfmt·prompt-presets·tap-preset·format-reuse(webtoon·cuts)·plus-features·fix·ver·style 통과, qe는 줄줄이 돌릴 때 또 실패 → 혼자 통과(타이밍).
  - `st-tidy2.cjs <폴더>` 확장 칸(휴대폰·PC): 메뉴 탭 한 줄·⛶·? 같은 줄 오른쪽·뒤쪽 탭 누르면 밀림, 갤러리 툴바, 그림 위치 칸 → 가운데 선택창(위아래·좌우 여백 같음)·저장, 프리셋 · 백업 맨 위 줄·⋯ 메뉴·전체 보기·새로 저장 창(가운데)·줄 ⋮ 삭제. 스크린샷 `*-drawer-*`·`*-center-sheet`·`*-backup*`·`*-save`. (설정을 바꾼 뒤 새로고침하려면 저장을 기다려야 함)
  - **테스트 실리 오염 주의**: `autopic2_output_rules`(직접 고친 출력 규칙)나 `analysisPrompt`가 남아 있으면 웹툰·컷 규칙이 안 붙어 `st-plus-features`의 웹툰 재생성이 single로 나옴(직접 고친 규칙은 그림 형식을 따라 바뀌지 않는 게 원래 동작). 실패하면 먼저 이 두 값을 지우고 다시 돌릴 것.
  - `st-manual-format.cjs [png]` 설정이 웹툰 컷(아래로 쌓기)일 때 수동 생성 창에서 삽화를 고르고 AI가 장면 쓰기 → 고른 문단 뒤에 들어가는지(일본어 답변). 끝나면 되돌림.
  - `st-reorder-modal.cjs [폴더]` 큰 창(마법봉)에서 탭 가볍게 탭 → 안 들어 올림 · 그 탭 열림, 꾹 끌어 놓기 → 순서 바뀜 · 드래그 풀림.
  - `st-menu-guard.cjs [png폴더] [drawer|modal]` 프리셋 · 백업 ⋯ 메뉴(실제 폰 흉내: popstate 닫는 처리기 + goBack, 브라우저가 먼저 닫는 바깥 누름): 뒤로가기 뒤 메뉴만 닫히고 확장 칸/큰 창 그대로 · history 칸 안 남음 · 메뉴 없을 땐 평소처럼 닫힘, 배경('수동 분석' 자리) 눌러 닫아도 안 펼쳐짐, 메뉴 항목은 눌림, ⋯ 두 번 누르면 닫힘.
  - `st-preset-refresh.cjs [png폴더]` 시작 탭을 먼저 연 뒤 그림 설정에서 새로 저장 → 시작 탭 빠른 선택 · 프롬프트 탭 프리셋 칸 팝업에 새 프리셋이 있는지. 끝나면 프리셋 되돌림.
  - `st-preset-drift.cjs [png폴더]` 프리셋 적용 뒤 메인 프롬프트를 고치면 묻는 칸이 뜨는지, 반영 → 프리셋 값 바뀜 · 적용 중 다시 표시, 그대로 두기 → 프리셋 그대로 · 칸 사라짐, 그림 설정 탭 모델 바꿔도 뜸. 끝나면 되돌림.
  - `st-letter-cjk.cjs [출력.png]` 합성 그림(흰 타원 말풍선)에 `letter()`로 일본어·한국어 대사를 넣어 -0/-1/-2 png로 저장. 셋째는 아주 작은 말풍선. (18차부터 일본어는 세로쓰기로 들어감)
  - `st-letter-tate.cjs [출력.png]` 일본어 세로쓰기(-0~-5): 0 일본어 세로, 1 같은 말풍선에 한국어 가로, 2 아주 작은 말풍선 → 세로로 긴 새 말풍선, 3 · 4 사용자 사진 대사가 말 단위로 끊기는지(19차), 5 종조사(から、ね / からね。) · 말줄임표 줄 나누기(20차).
  - `st-retouch-letters.cjs [폴더]` 손보기한 새 버전에도 대사가 다시 들어가는지(21차). 이미지 폴더에 55555555-…(원래 그림) · 66666666-…(손본 결과) · 77777777-…(말풍선 그림) png가 있어야 함. 끝나면 첫 메시지 되돌림.
  - `st-selection-draw.cjs <폴더>` 36차: 원문 화면 · 번역 화면(display_text에 문단 합치고 나눈 한국어)에서 글을 골라 [이 부분 그리기](휴대폰 톡) → 창 제목 · 인용(원문) · AI 지시 SELECTED PASSAGE · 번역문 안 들어감 · 가짜 AI가 2장 써도 1장 · 그림 자리(고른 부분 끝 문단 뒤, 번역 화면에서도) · 선택 풀면 버튼 숨김.
  - `st-silent-edit.cjs <폴더>` 37차: 수동 생성으로 문단 뒤 그림 2장 → 원문을 알림 없이 한 글자 고치기 · 그림 붙은 문단 지우기(QuickActions 흉내: mes만 바꾸고 updateMessageBlock) → 채팅 다시 열기 → 메시지 5개 붙이고 chat_truncation 2로 '더 보기' → 표시 탭 드래그 버튼 스위치 끄고 켜기. 끝나면 되돌림.
  - `st-hidden-goto.cjs <폴더>` 38차: 수동 생성 그림 2장 → is_system으로 숨김 · 진짜 시스템 메시지 → 수정 창 → 숨김 풀기 → 갤러리 → 편집 안내 줄 → 메시지 붙이고 chat_truncation 2 → 갤러리 더 보기 '원래 자리로 이동'(창 닫힘 · 불러옴 · 메시지 화면 안. 반짝임은 뺌) → 다른 스와이프 그림 알림. 끝나면 되돌림(실패로 멈추면 채팅이 바뀐 채 남으니 filler · system note를 지우고 chat_truncation을 100으로).
  - `st-goto-far.cjs <폴더> [up]` 38차: 그림 있는 답변 30개(up이면 맨 아래에서 위쪽 그림으로) → /chat-jump로 그 메시지가 화면에 오는지(채팅을 통째로 바꿨다가 되돌림) → 위쪽에서 맨 아래 근처 그림으로 이동, 그림 파일 늦게 도착 · 이동 중 사이 답변이 커져도 목표 그림이 화면 안에 오는지.
  - `st-count-tags.cjs` 39차: 라이브러리에 남자 둘 · 여자 하나를 두고, 가짜 AI가 공통 칸에 1girl, 1boy를 쓰게 → 남자 둘은 2boys로 그림 요청, 남녀는 그대로. 끝나면 되돌림.
  - `st-delete-speed.cjs` 42차: 파일 삭제 · 채팅 저장을 일부러 느리게, 6장 지울 때 그림 사라지는 시간(갤러리 경로 · 채팅 안 그림 삭제 버튼).
  - `st-perf.cjs` 43차: 답변 60개 · CPU 4배 느림. 그림 넣기 한 바퀴 시간, 스트리밍 · 스크롤 · 글 고르기 긴 작업, 프로필로 씬북 CPU. 설치 사본 index.js 끝에 `globalThis.__ap2Render=(i)=>renderMessage(i);`를 붙여서 돌림.
  - `st-save-meta.cjs <원본 PNG> <받을 폴더>` 44차: 원본 PNG를 실리 user/images/autopic2/abcdef00-1111-4111-8111-111111111111.png로 먼저 복사. [저장]을 켬/끔으로 받아 python으로 글 정보 · 알파 검사.
  - `st-whats-new.cjs <사진 폴더>` 46차: 확장 칸 · 큰 창의 버전 버튼 → 이번 업데이트 창, 확장 칸이 같이 접히지 않는지, 밝은 색 · 어두운 색 사진.
  - `st-fix-chat.cjs` 47차: 스와이프 삭제 · 이어쓰기 · 드래그 두 번 · 실패 뒤 다시 누르기 · 실패한 그림 두 장. 줄마다 ✓/✗, 마지막 줄 '통과'.
  - `st-fix-settings.cjs [tabs|pics]` 47차: 적용 중 프리셋 · 달라짐 알림 · 지시문 빈 칸 · 폴더 있을 때 끌기 / 같은 글 문단 · 연필 · 확대 끌기 · 이전 설정 크기.
  - `st-continue-stream.cjs` 47차: 답변을 진짜로 조금씩 흘려보내는 이어쓰기. 쓰는 동안 그림을 다시 붙이지 않는지, 멈춰도 그림이 남는지.
  - `st-manual-regen.cjs` 40차: 그림 설정은 삽화, 수동 생성 창과 드래그 그리기에서 '웹툰 컷'으로 그린 뒤 그림 위 재생성 → 같은 형식 · AI 요청 0인지. 끝나면 되돌림.
  - `st-translate-redraw.cjs [폴더]` 실리 번역 버튼과 같은 방식(display_text + updateMessageBlock, 이벤트 없음)으로 번역 → 원문 → 번역 하며 그림이 0.7초 안에 다시 보이는지(22차). 끝나면 첫 메시지 되돌림.
  - `st-transparent.cjs [폴더]` 투명 배경(23차): 프리셋 적용 뒤 스위치만 꺼도 묻는 칸, 그대로 두기 → 다시 적용하면 켜짐 / 반영 → 꺼진 채 유지, 투명 배경 그림 재생성 요청(generate 가로챔)이 꺼진 값인지. 끝나면 설정 · 첫 메시지 되돌림.
  - `st-quote-span.cjs [png]` 대사가 빈 줄을 넘어가는 답변에서 그림 위치(9번 '열린 일'). **만들어만 두고 아직 안 돌림.**
  - `st-bubble-lang.cjs [폴더]` (Pixel 7) 합성 그림 + [ko:] 대사로 말풍선 · 효과음 창을 직접 열어 [한국어] → 칸이 번역, [원문] → 원래대로, [적용] → 한국어 가로로 다시 그린 그림(lang-2.png).
  - `st-quote.cjs [png]` 따옴표 짝 안 맞는 답변(“…" / "…” / 짝 맞음)에서 문단 뒤(자동) 수동 생성 그림이 3번째 문단 뒤에 들어가는지. 끝나면 첫 메시지·설정 되돌림.
  - `st-reorder.cjs <폴더>` 꾹 눌러 순서(휴대폰, CDP 진짜 터치): 짧게 밀기=스크롤만, 갤러리 탭 맨 앞으로 · 탭 안 열림 · 새로고침/큰 창 같음, 인물 3번째 맨 위로 · 바로 저장 · 되돌리기. 끝나면 인물 목록·탭 순서 되돌림.
  - `st-fold.cjs <폴더>` 구역 접기(휴대폰): 처음 모두 접힘·요약, 자동 삽화 펼침, 그림체 바꾸면 요약, 새로고침 뒤 유지, 큰 창도 같음, 끝나면 `{all:true}`.
  - 프리셋 · 백업 '전체 보기'는 이제 맨 위 ⋯ 메뉴 안(`.ap2-plus-backup-top .ap2-menu-trigger`). `st-plus-features` 고침.
  - `st-prompt-presets.cjs <스크린샷.png>`, `st-import-preset.cjs <PNG> <스크린샷.png>`처럼 인자가 필요한 것은 인자 없이 돌리면 중간에 멈춤.
- 실리 서버가 꺼져 있으면(컨테이너 재시작 등) `st-app` 폴더에서 `(setsid nohup node server.js --port 8000 > $W/st.log 2>&1 &)`로 다시 켬. 고친 확장은 매번 `data/default-user/extensions/SceneBook-add/`에 다시 복사해야 반영됨.
- 인자로 스크린샷 경로를 받는 스크립트는 `.png`로 끝나는 경로를 넘길 것.
- 깡통(kkangtong.xyz)은 이 작업 환경에서 접속이 안 됨.

## 7. 깡통 소개 글(글꾸)

- 본문: `notes/post/kkangtong-post.html` (사용자가 올린 글 기준으로 맞춤: 자주 묻는 질문은 `details open` + `<div>`, @import·주석 없음. 1.3.0 기능까지 반영)
- **업데이트 기록(따로 붙이는 블록):** 원본 `notes/post/updates-src.html` → `node notes/post/updates-inline.cjs notes/post` → 완성본 `notes/post/kkangtong-updates.html`. class 앞머리 `.sbpu`. **사용자는 어두운 최신 상자 디자인을 좋아함.** 쓰는 법은 `notes/kkangtong-rules.md`의 '업데이트 글꾸'.
- **1.4.0 추가 본문(따로 붙이는 블록, 12-04 완성 · 사용자 OK):** `notes/post/kkangtong-post-1.4.0.html`. 사용자는 이 블록을 본문 아래 **새 구역으로 따로** 올림. 이번에 바뀐 것만 핵심만.
  - 순서: TRANSLATE 한국어 번역본(01 생성하기 → 설정 사진, 02 원문 · 한국어 바꾸기 → 창 사진, 원문 | 한국어 나란히) → VERTICAL 일본어 세로쓰기(설명 3줄 + 예시 사진 두 장 같은 높이로 한 줄, 설명글 '세로쓰기 예시' 하나) → PRESET 프리셋에 반영하기(사진) → FIXES 고친 문제 4개.
  - **사용자 지시:** 탭하면 열리는 카드(덮개 · details) 넣지 않기, **맨 위 어두운 히어로 상자도 빼기**(흰 카드는 둠), 사진 설명은 짧게('긴 말풍선 · 넓은 말풍선'처럼 나누지 말고 '세로쓰기 예시').
  - 사진(`img/`): `ko-setting`(사용자 · 그림 설정), `ko-switch`(사용자 · 말풍선 · 효과음 창), `ko-before`/`ko-after`(사용자 · 같은 그림 원문/한국어), `tate-1`/`tate-2`(사용자 · 세로쓰기 예시, 작아서 2배로 키움), `drift`(테스트 실리에서 찍음: 프리셋 '수채화' 적용 뒤 메인 프롬프트 고침). `tate.webp`(처음 쓴 사진)는 지금 글에서 안 씀.
  - 세로쓰기 사진 줄: `.sbp-row`(flex, 각 사진 `flex:<가로/세로 비율×1000> 1 0`으로 높이를 맞춤, 최대 520px).
  - 확인: 사진을 일찍 불러오게(`loading="eager"`) 바꾼 사본으로 320/360/414/800 가로 넘침 0, raw 주소 200.
- **1.5.0 추가 본문(12-11, 사용자 요청 · 구성 확인 받음):** `notes/post/kkangtong-post-1.5.0.html` (1.4.0 블록과 같은 스타일, 덮개 · 어두운 히어로 없음). PRESET FOLDER(01 폴더에 넣기 · 02 폴더 즐겨찾기 · 03 여러 개 폴더로 + 사진 `folder`/`folder-multi`) → PRESET DELETE(설명 + 사진 `delete-ask`) → CHARACTER 인물 고르기 · 폴더(01 고르기 · 02 다른 범위로 보내기 + 사진 `people`/`send`). 사진은 사용자 허락으로 테스트 실리(휴대폰 412px, 2배)에서 찍어 600px webp.
- **추가 본문 접기(12-11 사용자 질문):** 글꾸를 깡통 편집기의 `<details>` 안에 붙이면 맨 앞 `<style>`이 글자로 보이며 깨짐(편집기가 상자 안의 `<style>`을 꾸밈으로 안 받음). 그래서 `<style>`은 맨 앞(상자 밖)에 두고 본문만 `<details open>` 안에 넣은 `kkangtong-post-1.4.0-fold.html` · `kkangtong-post-1.5.0-fold.html`을 만듦(요약 줄 '0.6.31-add.1.X.0 추가 기능').
- **깡통이 목록 여백을 덮어쓰는 문제(12-11 사용자 사진):** 업데이트 글꾸 카드 안 글이 카드 끝에 붙고 점이 왼쪽 끝에 붙음 → `updates-inline.cjs`가 카드 · 목록 · summary의 여백과 list-style을 인라인 !important로 고정, `post-inline.cjs`도 `.sbp-list`와 li를 고정. 깡통 CSS를 흉내 낸 테스트에서 여백 유지 확인.
- **서버 플러그인 설치(터묵스) 블록(12-10, 사용자 요청):** `notes/post/kkangtong-post-plugin.html`. 본문 스타일(`.sbp`)로 따로 주고 사용자가 본문 앞이나 뒤에 붙임. SERVER PLUGIN(필요한 이유 카드) → STEP BY STEP 5단계(cd ~/SillyTavern → `node data/default-user/extensions/SceneBook-add/install-server.mjs` → config.yaml enableServerPlugins sed+grep → Ctrl+C 후 ./start.sh → 시작 탭 '먼저 준비할 것'의 서버 플러그인 ✓) → TROUBLESHOOT(폴더 이름 다를 때 ls, ST 폴더 위치, 업데이트 때). 명령어는 검은 `.sbp-cmd`(user-select:all, pre-wrap). 등장 효과는 마지막 구역 빼고. 확인: 320/360/414/800 가로 넘침 0, 덮어쓴 글자색 0.
- **업데이트 노트·본문은 사용자가 작성해 달라고 할 때만 고침**(12-03 지시). 요청을 받으면 0번 '깡통 글 상태'의 메모를 참고.
- 기능이 바뀌면 본문(카드·자주 묻는 질문)과 업데이트 기록을 둘 다 고치고, 두 블록은 **따로** 코드 블록으로 줌.
- 디자인: 씬북처럼 흑백·회색 단계, 어두운 히어로·다운로드 상자, 덮개(Cover) 카드, 유리(Liquid Glass), 은은한 뉴모피즘, 스크롤 등장(Reveal), 접기/펼치기 Q&A. 다운로드 링크는 글 맨 끝(미괄식).
- 글 문체: "~합니다/~입니다", 쉬운 말, 원본과 비교하는 표현 쓰지 않기(더~, ~보다, 달라졌다, 차이 등).
- 글꾸 규칙: `notes/kkangtong-rules.md`
- 확인 스크립트: `notes/post/*.cjs` (`check`=사이트가 글자색을 덮어써도 유지되는지, `wide`=가로 넘침, `bottom`/`mid`=등장 효과가 흐리게 멈추지 않는지, `same`=색 비교, `inline`=글자마다 인라인 색 넣기)

## 8. 라이선스·문서

- `LICENSE`: 씬북+ 추가 부분에만 적용. 비영리만, 영리 엄금, **수정 재업로드는 오직 '깡통' 사이트에서만**. "배포" 표현 쓰지 않음.
- `ADD.md`: 기능 안내·설치·라이선스. 첫 문단에 원작자와 오토픽(AutoPic) 제작자 감사.
- 원본 README 본문은 건드리지 않음.

## 9. 남은 일 / 다음에 할 수 있는 것

- '작게 표시'가 휴대폰에서 안 줄던 문제: 원본 0.6.5로 해결, 사용자에게 보고함.
- 터묵스가 업데이트 중 꺼지면 로그 받아서 원인 확인.
- 원본 씬북이 새로 나오면: 병합(1번 원칙) + 테스트 + 사용자 확인 뒤 버전 올리기 (깡통 글은 사용자가 써 달라고 할 때만).
- '전체 삽화'를 서버 최근 100개보다 많이 보이게 하려면 서버 플러그인(`server-plugin/autopic2/service.mjs` list의 100)을 바꾸고 사용자가 플러그인 교체·재시작해야 함 — 제안만 해 둔 상태(사용자 답 없음).
- (끝남) 사용자 기기 확장 관리 창 버전 표시 질문(12-03): 새로고침하면 맞게 보인다고 안내함(4번 교훈).
- (끝남) 12-03 사용자 요청 5가지(갤러리 삭제·위쪽 정리·칩 한 줄·프리셋 아이콘·팝업 빈칸·씬북 선택창) → 0번 '12-03 4차 수정'.
- 깡통 본문 · 업데이트 노트: 사용자가 써 달라고 할 때만(가운데 숫자가 올라갈 때 쓸 예정). 지금 저장소 글꾸는 1.6.0까지. 다음에 쓸 때 1.6.1 내용(메타데이터 끄고 저장 오류 · 이번 업데이트 보기)과 1.6.2 내용(47차 오류 수정)도 넣을지 물어볼 것.
- (끝남) 15차 '연필로 다시 그리면 그림이 문단 끝으로': 1.3.0 방식 문단 수로도 찾는 보정으로 사용자가 해결 확인(12-04). 다시 생기면 그 답변의 원문을 받아 `$W/cmp.cjs` 방식으로 볼 것.
- **(12-04 열린 일) 대사가 빈 줄을 넘어가는 답변**(“…\n\n…”): 1.3.0 때부터 그림 하나가 끝으로 감(블록은 합치고 화면 문단은 나눔). 사용자는 '체감한 적 없어 모르겠다'(12-04) → 손대지 않음. 사용자가 실제로 겪으면 그때 고침.
- **(12-04 참고) NAI Studio 확장과 씬북+ 그림 느낌이 다른 이유**(사용자 질문, 메타데이터 같음): 1번(NAI Studio)은 `transparent background` + straight alpha(투명 배경) 그림이라 인물만 또렷하고 평평함. 2번(씬북+)은 장면 태그(장소·빛)와 인물 2명이 들어가 배경·빛이 그려짐. 인물별 UC에 `girl, girl`이 두 번 들어가는 건 사용자가 '괜찮다'고 함 — 손대지 않음.
- (끝남) 대사 한국어 번역 · 세로쓰기(12-04 요청) → 0번 18차. 이 기능 전에 만든 그림은 번역이 없어 [한국어] 버튼이 안 보임 — 필요하면 '그린 뒤 따로 AI 번역' 버튼을 제안할 수 있음.
- **(12-04 다음에 생각하기로 함) 말풍선까지 씬북이 그리기**: 사용자 바람 = 일본어일 땐 세로로 긴 말풍선, 한국어로 바꾸면 가로에 맞는 말풍선. 지금은 NovelAI가 그린 말풍선 안쪽만 지우고 쓰므로 모양은 NovelAI 것(원래 말풍선은 그림의 일부라 지우면 뒤 배경을 못 되살림 → 세로 타원을 덮으면 양옆이 삐져나옴). 방법 제안: NovelAI에는 말풍선 · 글자 없이 그리게 하고(speechBubbles 끔과 같은 프롬프트), 씬북이 원래 그림(job.url) 위에 말하는 인물(pageLines x · y + 칸 위치) 머리 근처에 언어에 맞는 모양의 말풍선을 그림 → 언어를 바꾸면 깨끗한 원래 그림에 다시 그림. 단점: 얼굴을 가릴 수 있음, 모양이 단순함, 자리 옮기기 기능 필요. 설정의 새 선택지로 넣는 안. 사용자가 '이번엔 여기까지, 다음에 생각' (12-04).
- **(끝남 12-14 36차) 문단 유연하게 맞추기:** 번역 등으로 화면 문단 수가 원문과 다르면 지금은 그림이 답변 맨 끝에 붙음(`auto-placement.mjs` `anchorByOrder`는 문단 수가 같을 때만). 사용자 저장소 `IY-0320/Tap-Original`(`문단터치_원문보기.json`)처럼 문단 길이 · 대사 수 · 문장부호로 1:1 · 2:1 · 1:2 등 정렬해서 짝을 찾기로 함. 수가 같아도 길이가 안 맞으면 정렬. index.js `plusDisplayParagraph` 부르는 [add] 줄에 원문 블록(`illustrationBlocks(m.mes)`)을 넘겨야 함. **사용자 결정: 버전은 안 올리고 1.5.0에 포함**(그때 업데이트 노트 1.5.0 목록에 '문단 자리 찾기' 한 줄 추가 — 쓰기 전에 넣을 항목을 먼저 말할 것).
- **(끝남 12-14 37차) 그림이 사라지는 문제:** 번역 버튼 때문이 아니라, 다른 확장(ST-QuickActions '번역 유지')이 알림 없이 원문을 바꾸면 그림이 사라졌음. 실리 연필로 고치면 원래도 괜찮았음. 37차에서 그리기 전에 원문 바뀜을 알아채 그림을 옮기게 고침. 업데이트 노트 1.5.0에서 '오류 수정 · 번역 버튼' 줄은 뺌(사용자 요청).
- **사용자 요청(12-11): 업데이트 노트 · 글꾸를 쓰기 전에 어떤 항목을 넣고 고칠지 먼저 말하고 쓸 것.**
- **(12-14 폰 확인 남음)** 41차 드래그 그리기 인물(앞뒤 글로 찾기 · id보다 이름) 실제 AI에서 맞게 나오는지, 43차 부하 줄인 뒤 체감. 예전 9번(상태창 · HTML 답변에서 드래그)은 다른 사용자 제보 기다림.
- **(12-14 다음에 하기로 함) 태그 빼기:** 설정 칸에 뺄 태그 이름(예: status, think, memo, choice)을 적으면 그 안의 글은 문단으로 세지 않고(원문 `narrativeBlocks` · 화면 문단 둘 다, 이름이 class · id에 든 칸도), AI에게 보내는 글에서도 뺌. Tap-Original의 '제외 태그' 방식 참고. 지금은 details · script · style · table · pre · div · section만 빼서 `<status>` `<choice>` 같은 태그는 문단으로 셈 → 그림이 상태창 · 선택지 뒤(답변 끝)에 붙거나, 정규식으로 숨긴 화면과 문단 수가 달라 어긋나거나, 상태창 글이 장면 태그에 섞일 수 있음. 사용자는 상태창을 안 쓰지만 다른 사람들을 위해 넣기로(만들 때 실제 상태창 답변으로 확인).
- **(12-14 결정)** 그림 삭제 뒤 다음 그림으로 창 다시 열기는 하지 않음(깜빡임). 화면 넘길 때처럼 자연스럽게 넘어가는 방식이면 다시 생각.
- 저장소 기본 브랜치가 `claude/scenebook-extension-features-jxvwlo` 하나뿐 → 필요하면 `main`으로 정리하는 것 제안해 둠(사용자 결정 대기).
