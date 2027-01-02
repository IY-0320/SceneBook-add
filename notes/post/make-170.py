# 1.7.0 추가 본문 만들기 → kkangtong-post-1.7.0.html (그다음 post-inline.cjs로 글자색을 넣음)
# 사용: python3 notes/post/make-170.py && node notes/post/post-inline.cjs notes/post/kkangtong-post-1.7.0.html
import os,re,sys
from PIL import Image
D=os.path.dirname(os.path.abspath(__file__))
if 'fold' in sys.argv: # 글자색까지 넣은 본문을 통째로 접는 판으로
    t=open(D+'/kkangtong-post-1.7.0.html').read();i=t.index('</style>')+8
    w=re.search(r'<details open="".*?</summary>',open(D+'/kkangtong-post-1.6.0-fold.html').read(),re.S)[0].replace('1.6.0','1.7.0')
    open(D+'/kkangtong-post-1.7.0-fold.html','w').write(t[:i]+'\n'+w+'\n'+t[i:].strip()+'\n</details>\n');sys.exit()
css=open(D+'/kkangtong-post-1.6.0.html').read().split('</style>')[0]
css+='''
/* ───── 1.7.0: 여는 곳을 맨 앞에 크게 · 순서 사진 · 복사할 양식 ───── */
.sbp .sbp-where{border-radius:16px;background:#1d1d20;padding:13px 15px;display:flex;flex-wrap:wrap;gap:6px 7px;align-items:center;font-size:.9em;font-weight:700;margin-bottom:14px;}
.sbp .sbp-where, .sbp .sbp-where span{color:#ffffff;color:#ffffff !important;}
.sbp .sbp-where small{font-size:.8em;font-weight:700;padding:3px 9px;border-radius:999px;background:#3a3a40;color:#e4e4e7;color:#e4e4e7 !important;}
.sbp .sbp-where i{font-style:normal;color:#9a9aa6;color:#9a9aa6 !important;}
.sbp .sbp-shots{align-items:flex-start;}
.sbp .sbp-shots .sbp-shot{width:min(250px,70vw);}
.sbp .sbp-shots .sbp-shot:hover img{transform:none;}
.sbp .sbp-shot figcaption b{font-weight:800;color:#1d1d20;color:#1d1d20 !important;}
.sbp .sbp-show{margin-top:0;margin-bottom:14px;}
.sbp .sbp-copy{margin-top:10px;border-radius:12px;background:#f0f0f2;padding:13px 15px;font-size:.86em;line-height:1.7;color:#1d1d20;color:#1d1d20 !important;word-break:break-word;}
.sbp .sbp-fcard .sbp-h3{margin-bottom:4px;}
</style>
'''
URL='https://raw.githubusercontent.com/IY-0320/SceneBook-add/claude/scenebook-extension-features-jxvwlo/notes/post/img/v170-%s.webp'
N='①②③④⑤⑥'
def head(k,t):return f'\n  <div class="sbp-head sbp-reveal"><div><p class="sbp-kicker">{k}</p><h2 class="sbp-h2">{t}</h2></div></div>\n'
def where(*p,label='여는 곳'):return f'  <div class="sbp-where sbp-reveal"><small>{label}</small>'+'<i>›</i>'.join(f'<span>{x}</span>' for x in p)+'</div>\n'
def fig(n,cap,alt,k=None):
    w,h=Image.open(f'{D}/img/v170-{n}.webp').size
    return f'      <figure class="sbp-shot"><img src="{URL%n}" width="{w}" height="{h}" loading="lazy" alt="{alt}"><figcaption>'+(f'<b>{N[k]}</b> ' if k is not None else '')+f'{cap}</figcaption></figure>\n'
def show(*f):
    kind='sbp-pair' if len(f)==2 else 'sbp-shots'
    return '  <div class="sbp-show sbp-reveal">\n'+('    <p class="sbp-hint">옆으로 밀어 더 보기 →</p>\n' if len(f)>2 else '')+f'    <div class="{kind}">\n'+''.join(fig(*x,k) for k,x in enumerate(f))+'    </div>\n  </div>\n'
def card(t,items,extra=''):return f'  <div class="sbp-fcard sbp-reveal"><h3 class="sbp-h3">{t}</h3>\n    <ul class="sbp-list">\n'+''.join(f'      <li>{x}</li>\n' for x in items)+f'    </ul>{extra}\n  </div>\n'
GAP='  <div style="height:14px"></div>\n'
FORM='''<div class="sbp-copy">&lt;SceneBook_add&gt;<br>이름: 美咲<br>외형: girl, long hair, black hair, brown eyes<br>복장: red hoodie, black skirt<br>UC: glasses<br>&lt;/SceneBook_add&gt;<br><br>&lt;SceneBook_add&gt;<br>이름: 蓮<br>외형: boy, short hair, black hair, blue eyes<br>복장: white shirt, black pants<br>&lt;/SceneBook_add&gt;</div>'''
b=''
b+=head('WHOLE REPLY','답변 전체 그리기')+where('채팅 입력창 왼쪽 마법봉','씬북+ · 수동 생성','답변 전체 그리기')
b+=show(('at-wand','마법봉을 누르고 수동 생성','마법봉 메뉴의 씬북+ · 수동 생성'),('at-whole','맨 위의 답변 전체 그리기','수동 생성 창 맨 위의 답변 전체 그리기 카드'),('whole-setup','형식과 장수를 고르고 AI로 컷 나누기','답변 전체 그리기 구성 창'),('whole-plan','콘티를 보고 고친 뒤 생성','장과 칸이 보이는 콘티 미리보기'),('whole-result','답변 아래에 순서대로 붙음','답변 아래에 이어 붙은 웹툰'))
b+=card('답변 하나를 처음부터 끝까지 웹툰 · 만화로',['세로 웹툰 · 흑백 만화 · 컬러 만화 가운데 고르고, 1~6장으로 그립니다. V5 모델에서 쓸 수 있습니다.','[AI로 컷 나누기]는 콘티만 만듭니다. 이때는 AI 요청 1번이고 안라스는 쓰지 않습니다. 생성을 누르면 장마다 그림을 한 장씩 그립니다.','콘티에서 장을 눌러 펼치면 칸의 구도 · 태그 · 대사를 고치고, 칸을 지우거나 다른 장으로 옮길 수 있습니다.','‘이 장도 생성’을 끄면 그 장은 나중에 그립니다. 다시 열면 콘티가 그대로 있습니다.'])
b+=head('COUNT','그릴 장수')+where('그림 설정 탭','그림 형식','그릴 장수')
b+=show(('at-count','그림 형식 아래의 그릴 장수','그림 설정 탭의 그릴 장수'),('count-short','장면이 모자라면 먼저 물음','그릴 장수가 모자랍니다 창'))
b+=card('답변마다 몇 장을 그릴지 정하기',['3장을 고르면 ‘최대 3장’이 아니라 <b>꼭 3장</b>을 그립니다. 안라스도 그만큼 듭니다.','[AI 자동]을 고르면 전처럼 AI가 정합니다. 전에 쓰던 최대 장수는 바로 아래에 그대로 있습니다.','짧은 답변은 구도를 나눠 장수를 맞춥니다. 그래도 모자라면 그리지 않고 어떻게 할지 묻습니다.','드래그해서 그리기와 재생성은 늘 한 장입니다.'])
b+=head('VIEW','원본 · 씬북+ · 번역 바꿔 보기')+where('그림을 눌러 크게 보기','왼쪽 아래 버튼')
b+=show(('at-flip-ja','씬북+ : 원문 대사','크게 보기에서 씬북+를 고른 모습'),('at-flip-ko','번역 : 한국어 대사','크게 보기에서 번역을 고른 모습'),('at-ko','번역을 쓰려면 미리 켜기','그림 설정의 한국어 번역본 생성하기 스위치'))
b+=card('그림 한 장을 세 가지로',['[원본]은 NovelAI가 그린 그대로, [씬북+]는 씬북이 원문 대사를 다시 써넣은 그림, [번역]은 한국어 대사를 넣은 그림입니다.','채팅과 갤러리에도 고른 쪽이 보이고, [저장]은 보고 있는 그림을 저장합니다. 안라스는 쓰지 않습니다.','버튼은 씬북이 말풍선 대사를 써넣은 그림에만 나옵니다.','[번역]은 그림 설정 › 그림 형식에서 만화나 웹툰을 고르고 ‘한국어 번역본 생성하기’를 <b>켠 뒤에 그린 그림</b>에만 나옵니다. 처음에는 꺼져 있습니다.'])
b+=head('SAVE PEOPLE','그림 속 인물을 저장')+where('그림을 눌러 크게 보기','더 보기','인물로 저장')
b+=show(('at-more','크게 본 그림에서 더 보기','크게 보기 오른쪽 아래의 더 보기'),('at-person','인물로 저장','더 보기 메뉴의 인물로 저장'),('save-person','이름과 태그를 확인하고 저장','외형과 복장이 채워진 인물로 저장 창'),('save-where','전용 목록이 없으면 물음','현재 캐릭터에 저장 창'))
b+=card('마음에 든 인물을 인물 탭으로',['그릴 때 쓴 태그를 외형과 복장으로 나눠 채웁니다. 그림을 분석하는 것이 아니어서 AI 요청과 안라스가 없습니다.','이미 등록한 인물은 [있는 인물의 다른 외형]으로 더할 수 있습니다.','현재 캐릭터나 현재 채팅에 전용 목록이 생기면 <b>거기서는 그 목록의 인물만</b> 씁니다. 지금 쓰던 인물도 함께 담을지 저장할 때 묻습니다.'])
b+=head('BOT CARD','봇카드에 외형 태그 넣기')+where('실리 캐릭터 편집 창','설명(Description) 아래','씬북+ · NAI 외형 태그',label='적는 곳')
b+=show(('at-card','설명 바로 아래 칸을 펼치기','캐릭터 편집 창 설명 아래의 씬북+ · NAI 외형 태그'),('card-tags','외형 · 복장 · UC 적기','채워진 NAI 외형 태그 칸'))
b+=card('카드를 공유하면 인물까지 함께',['카드를 PNG나 JSON으로 내보내면 태그도 함께 갑니다. 캐릭터 설명에는 섞이지 않습니다.','받은 분이 그 카드로 채팅을 열면 <b>자동으로 인물에 등록</b>되고 알림이 뜹니다. 같은 이름의 인물이 이미 있으면 건드리지 않습니다.','먼저 물어보게 하려면 인물 탭 맨 아래 <b>인물 불러오기 › 봇카드</b>에서 ‘등록 전 확인’을 고릅니다.'])
b+=head('WORLD INFO','월드인포에서 인물 가져오기')+where('인물 탭','월드인포에서 가져오기')
b+=show(('at-world','인물 탭의 월드인포에서 가져오기','인물 탭의 월드인포에서 가져오기 버튼'),('world-pick','원하는 인물만 골라 저장','월드인포 인물을 고르는 창'),('world-ask','채팅을 열 때 묻기도 함','월드인포의 인물을 등록할지 묻는 창'),('at-modes','묻는 방식은 맨 아래에서 바꾸기','인물 탭 맨 아래의 인물 불러오기'))
b+=card('봇을 받은 분',['봇에 연결된 월드인포에 새 인물이 있으면 채팅을 열 때 한 번 묻습니다. [모두 등록]이나 [골라서 등록]을 누릅니다.','[나중에]를 눌렀다면 다시 묻지 않으니 인물 탭에서 직접 가져옵니다.','적어 둔 태그만 읽어서 AI 요청과 안라스가 없고, 월드인포도 바뀌지 않습니다.'])+GAP
b+=card('봇을 만드는 분',['봇에 연결한 월드인포에 태그 전용 항목을 만들고 내용(Content) 칸에 아래 양식을 넣습니다. <b>항목은 꺼 두는 것을 권합니다.</b> 꺼 두어도 씬북+가 읽고, 채팅 AI에게는 태그가 가지 않습니다.','이름과 외형은 꼭 적습니다. 이름은 채팅에 나오는 표기 그대로, 외형은 영어 NAI 태그로 적습니다. 복장과 UC는 빼도 됩니다.','한 사람마다 여는 줄부터 닫는 줄까지 적습니다. 양식은 월드인포에서 가져오기 › 양식 보기 › 양식 복사에서도 받을 수 있습니다.','카드에 들어 있지 않은 월드인포는 카드와 함께 따로 공유해 주세요.'],FORM)
b+=head('PRESET','프리셋 사진 보기')+where('시작 탭','프리셋 빠른 선택','목록 아이콘','사진')
b+=show(('at-thumb','프리셋 옆 목록 아이콘','시작 탭 프리셋 빠른 선택의 목록 아이콘'),('at-thumb-grid','사진을 고르고, 돋보기로 크게','프리셋 창의 사진 보기와 돋보기'),('thumb-zoom','휴대폰 갤러리에서 바꾸거나 삭제','크게 본 썸네일의 사진 바꾸기와 썸네일 삭제'),('at-cover','만든 그림은 더 보기에서','더 보기 메뉴의 프리셋 대표 그림으로'),('thumb-crop','보일 자리를 맞추고 등록','프리셋 대표 그림으로 창'))
b+=card('그림체를 눈으로 보고 고르기',['사진이 없는 카드는 오른쪽 위의 <b>사진 아이콘</b>을 눌러 휴대폰 갤러리의 사진을 넣습니다.','사진이 있는 카드는 <b>돋보기</b>를 누르면 크게 보입니다. 거기서 [사진 바꾸기]로 휴대폰 갤러리의 다른 사진을 넣거나, [썸네일 삭제]로 사진만 지웁니다. 프리셋은 그대로입니다.','씬북으로 만든 그림을 쓰려면 그림을 크게 보고 더 보기 › 프리셋 대표 그림으로를 누릅니다.','프리셋 빠른 선택은 저장한 프리셋이 있을 때 보입니다.'])
b+=head('ANLAS','안라스 · V5 잔여량')+where('시작 탭','맨 위 안라스 줄',label='보는 곳')
b+=show(('at-anlas','누르면 자세히 보임','시작 탭 맨 위의 안라스와 V5 잔여량'),('anlas-detail','구독분 · 구매분 · V5 할당량','계정 사용량 창'))
b+=card('그리기 전에 남은 양 확인',['수동 생성 · 그림 고치기 · 장면 편집 · 손보기 창 아래쪽에도 보입니다.','V5 할당량은 Opus 구독에서만 나옵니다. NovelAI가 장수가 아니라 퍼센트로 알려 줍니다.'])
b+=head('BACKUP','프리셋만 · 인물만 백업')+where('그림 설정 탭','프리셋 · 백업','⋯','내보내기 · 가져오기')
b+=show(('at-backup','프리셋 · 백업의 ⋯','그림 설정 탭 프리셋 · 백업의 ⋯ 메뉴'),('backup-split','프리셋만 · 인물만 · 전부','내보내기 창'))
b+=card('필요한 것만 저장하고 가져오기',['[프리셋만]이나 [인물만] 가져오면 지금 있는 것에 <b>더합니다</b>. 다른 설정은 그대로입니다.','[전부] 가져오면 지금 설정이 파일 내용으로 <b>바뀝니다</b>.','썸네일 사진과 ‘현재 채팅’에만 저장한 인물은 파일에 들어가지 않습니다.'])
b+=head('CHANGED','쓰던 것과 달라진 점')+where('그림을 눌러 크게 보기','수정','그림 형식')
b+=show(('at-edit','연필(수정) 누르기','크게 보기 왼쪽 아래의 수정'),('at-format','그림 형식 바꾸기','그림 고치기 창의 그림 형식'))
b+=card('알아 두면 좋은 것',['<b>연필에서 바꾼 그림 형식</b> · 형식을 바꿔 다시 그리면 다음 답변도 그 형식으로 그립니다. 되돌리려면 그림 설정의 그림 형식에서 다시 고릅니다.','<b>만화 · 웹툰</b> · AI가 칸을 쓰지 않으면 삽화로 바꿔 그리지 않습니다. 그림이 나오지 않고 알림이 뜨며, 안라스는 쓰지 않습니다.','<b>인물 탭</b> · 새 인물 칸이 맨 위에 생깁니다. 이름이 겹치면 그 칸 아래에 빨간 글로 알려 줍니다. 전용 인물 목록을 새로 만들 때는 먼저 묻습니다.','<b>사용법</b> · 오른쪽 위 [사용법] 창의 기능 찾기 맨 위에 새 기능 설명을 넣었습니다.'])
b+='\n  <div class="sbp-head"><div><p class="sbp-kicker">FIXES</p><h2 class="sbp-h2">고친 문제</h2></div></div>\n  <ul class="sbp-fix">\n'
FIX=[('말풍선','대사를 써넣을 때 원래보다 큰 말풍선이 얼굴이나 옆 칸을 덮던 문제를 고쳤습니다. 들어갈 자리가 모자라면 NovelAI 그림을 그대로 둡니다.'),('만화 · 웹툰','자동 삽화에서 AI가 칸을 쓰지 않으면 삽화로 그려지던 문제와, 프롬프트의 no text 같은 태그가 말풍선을 막던 문제를 고쳤습니다.'),('이 부분 그리기','그림 위치가 ‘답변 아래’면 그림이 맨 아래에 붙던 문제와, 버튼이 다른 확장의 버튼에 가려지던 문제를 고쳤습니다.'),('인물','‘서연 엄마’처럼 등록한 이름이 들어간 다른 사람이 서연의 외형으로 그려지던 문제를 고쳤습니다.'),('그리는 중','같은 답변에서 새 그림을 또 만들면 그려지지 않던 문제와, 장면 분석 중에 다른 채팅에 다녀오면 장면이 버려지던 문제를 고쳤습니다.'),('갤러리','그림이 새로 생기면 검색 · 필터 · 쪽이 처음으로 돌아가던 문제를 고쳤습니다.'),('속도','만화를 그린 뒤 메모리를 많이 쓰던 문제와, 인물이 많으면 설정 저장이 무거워지던 문제를 고쳤습니다.')]
b+=''.join(f'    <li><b>{t}</b>{x}</li>\n' for t,x in FIX)+'  </ul>\n'
open(D+'/kkangtong-post-1.7.0.html','w').write(css+'\n<div class="sbp">\n'+b+'\n</div>\n')
# 업데이트 카드: 1.6.0을 지난 버전으로 내리고 1.7.0을 맨 위에(이미 했으면 목록만 바꿈)
U=D+'/updates-src.html';s=open(U).read()
NEW=[('답변 전체 그리기','마법봉 › 수동 생성 › 답변 전체 그리기. 답변 하나를 처음부터 끝까지 웹툰이나 만화로 그립니다(1~6장). 콘티를 먼저 받아 칸과 대사를 고친 뒤 그립니다.'),('그릴 장수','그림 설정 › 그림 형식. 1~6장을 고르면 답변마다 그 장수로 그립니다. [AI 자동]은 전처럼 최대 장수 안에서 AI가 정합니다.'),('원본 · 씬북+ · 번역','그림 크게 보기 › 왼쪽 아래. 씬북이 대사를 써넣은 그림을 원본 · 원문 · 한국어로 바꿔 봅니다. [저장]은 보고 있는 그림을 저장합니다.'),('인물로 저장','그림 크게 보기 › 더 보기. 그림 속 인물을 인물 탭에 저장합니다. 있는 인물의 다른 외형으로도 넣습니다.'),('봇카드에 외형 태그 넣기','실리 캐릭터 편집 창 › 설명 아래. NAI 태그를 적어 카드를 공유하면, 받은 분이 채팅을 열 때 인물로 등록됩니다.'),('월드인포에서 인물 가져오기','인물 탭 › 월드인포에서 가져오기. 월드인포에 양식대로 적어 둔 인물을 골라 저장합니다.'),('프리셋 사진 보기','시작 탭 › 프리셋 빠른 선택의 목록 아이콘 › 사진. 만든 그림이나 휴대폰 갤러리의 사진을 넣습니다. 카드의 돋보기를 누르면 크게 보고, 갤러리에서 다른 사진으로 바꾸거나 삭제합니다.'),('안라스 · V5 잔여량','시작 탭 맨 위와 그리는 창 아래쪽에서 남은 안라스와 V5 할당량을 봅니다.'),('프리셋만 · 인물만 백업','그림 설정 › 프리셋 · 백업 › ⋯. 내보내기와 가져오기에서 프리셋만, 인물만 고를 수 있습니다.'),('바뀐 점 · 연필','그림 형식을 바꿔 다시 그리면 다음 답변도 그 형식으로 그립니다.'),('바뀐 점 · 인물 탭','새 인물 칸이 맨 위에 생기고, 겹친 이름은 빨간 글로 알려 줍니다. 전용 인물 목록을 새로 만들 때는 먼저 묻습니다.')]+[('속도' if t=='속도' else '오류 수정 · '+t,x) for t,x in FIX]
li=lambda ind:''.join(f'{ind}<li><b>{t}</b> · {x}</li>\n' for t,x in NEW)
m=re.search(r'(<span class="sbpu-ver">)([^<]+)(</span><span class="sbpu-date">)([^<]+)(</span></summary><div>\n\s*<ul class="sbpu-list">\n)(.*?)(\s*</ul>)',s,re.S);assert m
if m[2].endswith('1.6.0'):
    old=f'''        <details><summary><span class="sbpu-tag">{m[2]}</span><span class="sbpu-sum">드래그한 부분 그리기 · 원래 자리로 이동 · 메타데이터 끄기</span><span class="sbpu-when">{m[4]}</span></summary>
          <div class="sbpu-body">
            <ul class="sbpu-list">
{m[6]}
            </ul>
          </div>
        </details>

'''
    s=s[:m.start()]+m[1]+'0.6.31-add.1.7.0'+m[3]+'2027. 01. 02'+m[5]+li('        ')+'      </ul>'+s[m.end():]
    i=re.search(r'[ \t]*<details[^>]*><summary[^>]*><span class="sbpu-tag"[^>]*>0\.6\.31-add\.1\.5\.0',s).start();s=s[:i]+old+s[i:]
    assert s.count('6개 버전')==1;s=s.replace('6개 버전','7개 버전')
else:s=s[:m.start(6)]+li('        ').rstrip('\n')+s[m.end(6):]
open(U,'w').write(s)
# 접는 판: 글자색을 넣은 뒤에 만들어야 해서 post-inline.cjs 다음에 `python3 notes/post/make-170.py fold`
