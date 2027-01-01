// 60차 답변 전체 그리기. node st-episode.cjs [plan|make|missing|edit|away|fix|race] <폴더>  (가짜 AI · 가짜 그림, 안라스 0)
const {open}=require('./st-lib.cjs');const part=process.argv[2]??'plan',out=process.argv[3]??'.';
let bad=0;const ok=(name,pass,more='')=>{if(!pass)bad++;console.log(`${pass?'OK':'FAIL'} ${name}${more!==''?` · ${typeof more==='string'?more:JSON.stringify(more)}`:''}`);};
const LINES=['서연이 도서관 문을 열고 들어왔다.','민준이 창가에서 손을 흔들었다.','서연은 웃으며 맞은편에 앉았다.','"이 책 찾았어?" 민준이 물었다.','서연은 가방에서 낡은 책을 꺼냈다.','책갈피가 바닥으로 떨어졌다.','둘은 동시에 손을 뻗었다.','창밖으로 해가 지고 있었다.'],MES=LINES.join('\n\n');
// 문단 묶음으로 가짜 콘티 만들기
const plan=(groups,o={})=>JSON.stringify({scenes:groups.map((panels,i)=>({prompt:`library, window seat, sunset${o.tag??''}`,after:1,from:panels[0][0],to:panels.at(-1).at(-1),characters:[],panels:panels.map((b,k)=>({text:`medium shot, moment ${b.join('-')}`,blocks:b,quote:LINES[b[0]-1].slice(0,10),beat:`장면 ${b.join('·')}`,height:'medium',characters:[{name:'서연',outfit:'school uniform',action:`girl, smiling${b[0]===4?', speech bubble, Text: 이 책 찾았어?':''}`,x:.5,y:.5}]}))}))});
const FULL=plan([[[1],[2],[3]],[[4],[5],[6]],[[7],[8]]]);
(async()=>{
 const S=await open(),{p,st}=S,errors=[];p.on('pageerror',e=>errors.push(e.message));const wait=t=>p.waitForTimeout(t),top=()=>p.locator('dialog[open]').last(),asks=()=>p.evaluate(()=>window.asks.length),shot=n=>p.screenshot({path:`${out}/ep-${n}.png`}),btn=t=>top().locator('button',{hasText:t}).first();
 const setAi=v=>p.evaluate(x=>{window.aiReply=x;},v);
 await p.evaluate(async()=>{const m=await import(X+'src/addon/host.mjs');m.host.saveSettings({...m.host.settings(),maxScenes:3,library:[{id:'a',name:'서연',appearance:'girl, black hair',outfit:'school uniform',negative:'',player:false,profiles:[]}]});});
 await p.evaluate(m=>put(m,[]),MES);await wait(300);
 const openIt=async()=>{await p.evaluate(()=>document.querySelectorAll('#ap2-wand .list-group-item')[1].click());await p.waitForSelector('dialog.ap2-manual footer');await p.locator('.ap2-plus-whole').click();await wait(500);};
 const view=()=>p.evaluate(()=>{const v=Object.values(SillyTavern.getContext().chat.at(-1).extra.autopic2.views).at(-1);return{draft:v.draft?.length??0,plan:v.plusEpisode,slots:(v.slots??[]).map(s=>({ep:s.episode,f:s.plusFormat,n:s.versions.length,place:s.placement,a:s.anchor.index,del:!!s.deleted}))};});
 const order=()=>p.evaluate(()=>[...document.querySelectorAll('#chat .mes:last-child figure')].map(f=>f.dataset.epNo+(f.classList.contains('ap2-pending')?'p':f.classList.contains('ap2-failed')?'f':'')));
 const pages=()=>p.locator('.ap2-plus-ep-page').count();
 await setAi(FULL);

 if(part==='plan'){
  await p.evaluate(()=>document.querySelectorAll('#ap2-wand .list-group-item')[1].click());await p.waitForSelector('.ap2-plus-whole');await shot('card');ok('수동 생성 창에 카드',/처음부터 끝까지/.test(await p.locator('.ap2-plus-whole').innerText()));
  await p.locator('.ap2-plus-whole').click();await wait(500);ok('수동 생성 창은 닫힘',await p.locator('dialog.ap2-manual[open]').count()===0);ok('문단 수',/본문 8문단/.test(await top().innerText()));await shot('setup');
  ok('구성 창이 가로로 안 넘침',await top().evaluate(x=>x.scrollWidth<=x.clientWidth+1));ok('여기까지 요청 0',await asks()===0&&st.gens.length===0);
  await btn('AI로 컷 나누기').click();await wait(1500);ok('AI 요청 1번, 그림 0',await asks()===1&&st.gens.length===0);const ask=await p.evaluate(()=>window.asks[0]);
  ok('요청에 전체 규칙',/WHOLE REPLY MODE/.test(ask)&&/TARGET blocks 1 to 8/.test(ask)&&/PAGE MODE/.test(ask));ok('고르라 · 줄이라는 말 없음',!/Choose 1 to|Choose fewer scenes|choose fewer scenes/.test(ask),(ask.match(/.{40}hoose (fewer|1 to).{40}/)??[''])[0]);
  ok('미리보기 요약',/세로 웹툰 · 3장 8칸/.test(await top().innerText())&&/8문단 중 8문단 반영/.test(await top().innerText()));await shot('board');ok('빠진 문단 경고 없음',!/안 들어간 문단/.test(await top().innerText()));ok('생성 버튼에 장수',/3장 생성/.test(await top().locator('footer').innerText()),(await top().locator('footer').innerText()).replace(/\s+/g,' '));
  const v=await view();ok('자동 초안은 그대로, 콘티는 따로',v.draft===0&&v.plan.pages.length===3);
  await p.locator('.ap2-plus-ep-page summary').nth(1).click();await wait(400);await shot('page');ok('펼치면 원문',/4\. "이 책 찾았어/.test(await p.locator('.ap2-plus-ep-page').nth(1).innerText()));ok('펼친 창도 안 넘침',await top().evaluate(x=>x.scrollWidth<=x.clientWidth+1));
  await p.getByText('NovelAI에 보낼 내용 보기').first().click();await wait(300);ok('보낼 내용',/first panel/i.test(await p.locator('.ap2-plus-ep-sent').first().innerText()),(await p.locator('.ap2-plus-ep-sent').first().innerText()).slice(0,140));
  // 새로 열기: 저장된 콘티로
  await p.evaluate(()=>document.querySelectorAll('dialog[open]').forEach(d=>d.close()));await p.evaluate(async()=>{await SillyTavern.getContext().reloadCurrentChat();await w(900);});await openIt();ok('다시 열면 저장된 콘티, 요청 없음',await pages()===3&&await asks()===1);
  // 정확한 장수
  await btn('구성 변경').click();await wait(500);await top().locator('.ap2-segment',{hasText:/^2장$/}).click();await top().locator('.ap2-segment',{hasText:'컬러 만화'}).click();await btn('AI로 컷 나누기').click();await wait(400);ok('덮어쓰기 전에 물음',/새 콘티로 바꿀까요/.test(await top().innerText()));await btn('새로 만들기').click();await wait(1500);
  ok('2장 지시',/write exactly 2 scenes/.test(await p.evaluate(()=>window.asks[1]))&&await asks()===2);ok('장수가 안 맞으면 생성 잠금',/2장을 골랐는데 지금 3장/.test(await top().innerText())&&await top().locator('footer button').last().isDisabled());await shot('short');
  await btn('3장으로 그리기').click();await wait(300);ok('이대로 고르면 풀림',!await top().locator('footer button').last().isDisabled());ok('형식 이름',/컬러 만화/.test(await top().innerText()));ok('끝까지 그림 요청 0',st.gens.length===0);
 }
 if(part==='make'){
  await openIt();await btn('AI로 컷 나누기').click();await wait(1500);
  st.slow=500;let n=0;const fail=async()=>{};await p.route('**/api/plugins/autopic2/generate',async r=>{n++;if(n===2)return r.fulfill({status:500,json:{error:{code:'NAI_500',message:'가짜 오류'}}});return r.fallback();});
  await btn('3장 생성').click();await wait(400);ok('대기 중에도 순서',(await order()).join()==='1p,2p,3p',await order());await shot('wait');await wait(3500);
  ok('그림 요청 3번',n===3);ok('실패한 장이 가운데에',(await order()).join()==='1,2f,3',await order());await shot('failed');ok('이미 된 2장은 남음',(await view()).slots.length===2);
  let g=st.gens;ok('장마다 세로 웹툰 크기',g.every(x=>x.config.height>1300),g.map(x=>x.config.width+'x'+x.config.height));ok('장마다 그 칸만',/moment 1/.test(JSON.stringify(g[0].scene))&&!/moment 4/.test(JSON.stringify(g[0].scene)));ok('등록 외형',/black hair/.test(JSON.stringify(g[0].scene)));
  // 콘티에서 실패한 장만
  await openIt();ok('실패한 1장만 요청',/1장 생성/.test(await top().locator('footer').innerText())&&/실패/.test(await top().innerText()),(await top().locator('footer').innerText()).replace(/\s+/g,' '));await shot('retry');await btn('1장 생성').click();await wait(2200);
  ok('모두 4번 요청',n===4);ok('제자리로 들어감',(await order()).join()==='1,2,3',await order());const v=await view();ok('저장된 순서도',v.slots.map(s=>s.ep.no).join()==='1,2,3',v.slots);ok('AI 요청은 처음 1번뿐',await asks()===1);
  await p.evaluate(()=>document.querySelector('#chat .mes:last-child .mes_text figure')?.scrollIntoView());await wait(300);await shot('done');
  await p.evaluate(async()=>{await SillyTavern.getContext().reloadCurrentChat();await w(900);});ok('새로 열어도 순서',(await order()).join()==='1,2,3');
  // 재생성: 형식 그대로, 한 장만
  await p.evaluate(()=>document.querySelectorAll('#chat .ap2-figure')[1].querySelector('button[title="같은 프롬프트, 새 시드로 다시 그리기"]').click());await wait(1800);ok('재생성도 웹툰 그대로 1번',n===5&&await asks()===1&&/moment 4/.test(JSON.stringify(st.gens.at(-1).scene))&&st.gens.at(-1).config.height>1300);ok('같은 자리에 버전 추가',(await view()).slots[1].n===2&&(await order()).join()==='1,2,3');
  // 콘티에서 한 장만 다시
  await openIt();ok('모두 그림',await top().locator('footer button').last().isDisabled());await p.locator('.ap2-plus-ep-page summary').nth(2).click();await btn('이 장만 다시 생성').click();await wait(1800);ok('한 장만 다시',n===6&&(await view()).slots[2].n===2);
  await p.evaluate(()=>document.querySelectorAll('dialog[open]').forEach(d=>d.close()));
  // 그린 뒤 새 콘티: 예전 그림을 새 장의 그림으로 보지 않음 (빠진 문단 → 전체 다시 구성)
  await setAi(plan([[[1],[2]],[[3],[4]]]));await openIt();await btn('구성 변경').click();await wait(300);await btn('AI로 컷 나누기').click();await wait(300);await btn('새로 만들기').click();await wait(1400);const id1=(await view()).plan.id;await setAi(FULL);await btn('전체 다시 구성').click();await wait(300);await btn('부탁하기').click();await wait(1400);ok('다시 구성하면 새 편',(await view()).plan.id!==id1&&/3장 생성/.test(await top().locator('footer').innerText())&&n===6&&(await view()).slots.length===3);await p.evaluate(()=>document.querySelectorAll('dialog[open]').forEach(d=>d.close()));
  // 본문을 고치면 그림 순서가 남음
  await p.evaluate(async()=>{const c=SillyTavern.getContext(),m=c.chat.at(-1);m.mes=m.mes.replace('해가 지고','노을이 지고');m.swipes[0]=m.mes;await c.eventSource.emit(c.eventTypes.MESSAGE_EDITED,c.chat.length-1);c.updateMessageBlock(c.chat.length-1,m);await c.eventSource.emit(c.eventTypes.MESSAGE_UPDATED,c.chat.length-1);await w(800);});
  const e=await view();ok('고친 뒤에도 그림 3장과 콘티',e.slots.length===3&&e.plan?.pages.length===3&&(await order()).join()==='1,2,3',await order());
 }
 if(part==='missing'){
  await setAi(plan([[[1],[2],[3]],[[4],[5]]]));await openIt();await btn('AI로 컷 나누기').click();await wait(1500);ok('빠진 문단 표시',/안 들어간 문단이 있습니다: 6~8문단/.test(await top().innerText())&&/8문단 중 5문단/.test(await top().innerText()));await shot('missing');
  await setAi(plan([[[6],[7],[8]]]));await btn('이어서 더 나누기').click();await wait(400);ok('누르기 전에 AI 요청을 알림',/AI 요청 1번/.test(await top().innerText()));await btn('부탁하기').click();await wait(1500);ok('6~8만 요청',/TARGET blocks 6 to 8/.test(await p.evaluate(()=>window.asks[1]))&&await asks()===2);ok('앞 장의 옷 · 배경을 이어 줌',/PREVIOUS_SCENE=.*library/.test(await p.evaluate(()=>window.asks[1])));
  ok('3장 8문단',/3장 8칸/.test(await top().innerText())&&/8문단 중 8문단/.test(await top().innerText()));ok('순서',(await p.locator('.ap2-plus-ep-page summary strong').allInnerTexts()).join('|').includes('3장 · 6~8문단'),await p.locator('.ap2-plus-ep-page summary strong').allInnerTexts());
  // 가운데가 빠짐
  await setAi(plan([[[1],[2]],[[7],[8]]]));await btn('구성 변경').click();await wait(400);await btn('AI로 컷 나누기').click();await wait(300);await btn('새로 만들기').click();await wait(1500);ok('가운데 빠짐',/3~6문단/.test(await top().innerText()));await setAi(plan([[[3],[4]],[[5],[6]]]));await btn('3~6문단만 나누기').click();await wait(300);await btn('부탁하기').click();await wait(1500);const t=(await p.locator('.ap2-plus-ep-page summary strong').allInnerTexts()).map(x=>x.split(' · ')[1]).join();ok('사이에 순서대로',t==='1~2문단,3~4문단,5~6문단,7~8문단',t);ok('AI 요청 4번 · 그림 0',await asks()===4&&st.gens.length===0);
  // 잘린 답: 쓸 수 있는 장은 남김
  await setAi(FULL.slice(0,FULL.indexOf('"from":7')+40));await btn('구성 변경').click();await wait(400);await btn('AI로 컷 나누기').click();await wait(300);await btn('새로 만들기').click();await wait(1800);ok('잘린 답도 앞부분은 남고 빠진 문단 표시',await pages()>=2&&/안 들어간 문단/.test(await top().innerText()),await pages());
  // AI가 실패하면 지금 콘티 유지
  await setAi('미안, 못 하겠어.');const had=await pages();await btn('전체 다시 구성').click();await wait(300);await btn('부탁하기').click();await wait(1500);ok('실패해도 콘티 유지',(await view()).plan.pages.length===had&&await asks()===6,await p.evaluate(()=>window.toasts.at(-1)));
  // V5가 아니면
  await p.evaluate(async()=>{document.querySelectorAll('dialog[open]').forEach(d=>d.close());const m=await import(X+'src/addon/host.mjs');m.host.saveSettings({...m.host.settings(),model:'nai-diffusion-4-5-full',transparent:false});await put('짧은 글이다.\n\n끝.',[]);toastr.clear();await w(600);});await openIt();ok('V4.5면 이유를 보이고 잠금',/V5 모델에서만/.test(await top().innerText())&&await top().locator('footer button').last().isDisabled());
 }
 if(part==='edit'){
  await openIt();await btn('AI로 컷 나누기').click();await wait(1500);const page=i=>p.locator('.ap2-plus-ep-page').nth(i),counts=async()=>(await p.locator('.ap2-plus-ep-page summary strong').allInnerTexts()).map(x=>x.split(' · ')[2]).join();
  await page(1).locator('summary').first().click();await page(1).locator('button',{hasText:'뒤 장으로 옮기기'}).click();await wait(300);ok('칸 옮기기',await counts()==='3칸,2칸,3칸',await counts());ok('문단도 따라감',/3장 · 6~8문단/.test(await page(2).innerText()));
  await page(1).locator('button',{hasText:'칸 삭제'}).first().click();await wait(300);await btn('삭제').click();await wait(400);ok('칸을 빼면 빠진 문단 알림',/안 들어간 문단이 있습니다: 4문단/.test(await top().innerText())&&await counts()==='3칸,1칸,3칸');
  await page(1).locator('button',{hasText:'앞 장과 합치기'}).click();await wait(300);ok('합치기',await counts()==='4칸,3칸',await counts());
  await page(0).evaluate(x=>{if(!x.open)x.querySelector('summary').click();});await wait(300);await page(0).locator('button',{hasText:'둘로 나누기'}).click();await wait(300);ok('나누기',await counts()==='2칸,2칸,3칸',await counts());
  // 태그 바꾸면 뒤에도
  await page(0).evaluate(x=>{if(!x.open)x.querySelector('summary').click();});await wait(200);const common=page(0).locator('textarea').first();await common.fill('library, window seat, night');await common.blur();await wait(300);const later=page(0).locator('.ap2-plus-ep-later').first();ok('뒤 배경도 바꿀지 물음',/뒤의 2곳/.test(await later.innerText()),await later.innerText());await later.click();await wait(300);
  await btn('초안 저장').click();await wait(700);let v=await view();ok('저장됨',v.plan.pages.every(x=>/night/.test(x.prompt)&&!/sunset/.test(x.prompt)),v.plan.pages.map(x=>x.prompt));ok('장 번호가 겹치지 않음',new Set(v.plan.pages.map(x=>x.plusEp.no)).size===3&&v.plan.pages.every((x,i,a)=>!i||a[i-1].plusEp.no<x.plusEp.no),v.plan.pages.map(x=>x.plusEp.no));
  // 한 장만 골라 생성
  await page(1).evaluate(x=>{if(!x.open)x.querySelector('summary').click();});await wait(200);await page(1).locator('.ap2-plus-ep-tick input').uncheck();await wait(200);ok('고른 장만',/2장 생성/.test(await top().locator('footer').innerText())&&/고르지 않은 1장/.test(await top().innerText()));await btn('2장 생성').click();await wait(2500);ok('그림 2장',st.gens.length===2);
  await openIt();await btn('1장 생성').click();await wait(1800);v=await view();ok('나중에 그린 장도 가운데로',st.gens.length===3&&v.slots.map(s=>s.ep.no).join()===v.plan.pages.map(x=>x.plusEp.no).join(),v.slots.map(s=>s.ep.no));ok('태그가 그림에',st.gens.every(g=>/night/.test(JSON.stringify(g.scene))));
  // 문단 뒤 배치 + 말풍선
  await p.evaluate(m=>put(m,[]),MES);await openIt();await top().locator('.ap2-segment',{hasText:'문단 뒤'}).click();await top().locator('input[type=checkbox]').first().evaluate(x=>x.click());await btn('AI로 컷 나누기').click();await wait(1500);const b=st.gens.length;await btn('3장 생성').click();for(let k=0;k<12&&(await view()).slots.length<3;k++)await wait(700);await wait(300);const a=(await view()).slots.map(s=>s.a);ok('문단 뒤 자리',st.gens.length===b+3&&a.join()==='3,6,8',a);ok('말풍선 대사',/Text: 이 책 찾았어/.test(JSON.stringify(st.gens.slice(b).map(g=>g.scene))));await shot('inline');const s=await p.evaluate(()=>shot(SillyTavern.getContext().chat.length-1));ok('화면 자리',s.findIndex(x=>x.startsWith('['))===3,s.map(x=>x.slice(0,14)));
  ok('AI 요청 2번',await asks()===2);
 }
 if(part==='away'){
  await p.evaluate(f=>{window.aiReply=async()=>{await w(1500);return f;};},FULL);await openIt();await btn('AI로 컷 나누기').click();await wait(400);
  const file=await p.evaluate(async()=>{const c=SillyTavern.getContext(),f=c.chatId;document.querySelectorAll('dialog[open]').forEach(d=>d.close());await c.executeSlashCommandsWithOptions('/newchat');await w(2500);return f;});ok('다른 채팅으로 감',await p.evaluate(f=>SillyTavern.getContext().chatId!==f,file));
  await p.evaluate(async f=>{const c=SillyTavern.getContext();await c.openCharacterChat(f);await w(1500);window.seen=[...window.toasts];toastr.clear();await w(500);},file);await openIt();ok('돌아오면 받은 콘티가 열림',await pages()===3&&await asks()===1,await p.evaluate(()=>window.toasts.slice(-3)));
  // 콘티가 있어도 새로 부탁한 것을 받음
  {const id=(await view()).plan.id;await btn('구성 변경').click();await wait(300);await btn('AI로 컷 나누기').click();await wait(300);await btn('새로 만들기').click();await wait(400);await p.evaluate(async f=>{const c=SillyTavern.getContext();document.querySelectorAll('dialog[open]').forEach(d=>d.close());await c.executeSlashCommandsWithOptions('/newchat');await w(2500);await c.openCharacterChat(f);await w(1500);toastr.clear();},file);await openIt();ok('다시 부탁한 콘티도 받음',(await view()).plan.id!==id&&await asks()===2);}
  // 그리는 사이 다녀오기
  st.slow=900;await btn('3장 생성').click();await wait(1200);await p.evaluate(async f=>{const c=SillyTavern.getContext();await c.executeSlashCommandsWithOptions('/newchat');await w(3500);await c.openCharacterChat(f);await w(1500);},file);await openIt();const left=/1장 생성/.test(await top().locator('footer').innerText());ok('시작 안 한 장은 취소되고 콘티에 남음',left&&st.gens.length===2,[st.gens.length,await order()]);await shot('away');await btn('1장 생성').click();await wait(2200);const o=await order();ok('이어 그리면 순서대로 3장',o.join()==='1,2,3'&&st.gens.length===3,o);
  // 원문이 바뀌면 생성하지 않음
  st.slow=0;await p.evaluate(m=>put(m,[]),MES);await setAi(FULL);await openIt();await btn('AI로 컷 나누기').click();await wait(1500);const n=st.gens.length;await p.evaluate(()=>{const c=SillyTavern.getContext(),m=c.chat.at(-1);m.mes+=' 더.';m.swipes[0]=m.mes;});await btn('3장 생성').click();await wait(1000);ok('답변이 바뀌면 그리지 않음',st.gens.length===n,await p.evaluate(()=>window.toasts.at(-1)));
 }
 if(part==='fix'){
  // 계산: 번호 다시 쓰지 않기 · 배경 챙기기 · 순서 · 문단 번호 옮기기
  const r=await p.evaluate(async()=>{const m=await import(X+'src/addon/episode.mjs'),pg=(no,prompt,bl)=>({prompt,negative:'n'+no,plusEp:{id:'e',no},page:{panels:bl.map(b=>({text:'t'+b,characters:[]}))},plusSpan:{panels:bl.map(b=>({blocks:[b],beat:'',quote:''}))}});
   const plan={id:'e',pages:[pg(1,'library, day',[1,2]),pg(2,'street, night',[3,4]),pg(3,'street, night',[5,6])]};m.movePanel(plan,1,-1)||0;const a=plan.pages[0].page.panels.length;m.joinPage(plan,1);const joined=plan.pages[0].page.panels.map(x=>x.text),neg=plan.pages[0].negative;m.insertPages(plan,[pg(0,'x',[9])]);const nos=plan.pages.map(x=>x.plusEp.no);
   const three={id:'e',pages:[pg(1,'cafe, day',[1]),pg(2,'street, rain',[2]),pg(3,'bedroom, night',[3])]};m.joinPage(three,2);m.joinPage(three,1);
   const plan2={id:'e',pages:[pg(1,'a',[1]),pg(2,'a',[2])]};m.joinPage(plan2,1);m.insertPages(plan2,[pg(0,'x',[5])]);
   const S=(id,no)=>({id:id+no,episode:no?{id,no}:undefined}),slots=[S('a',1),S('a',3),S('o',0),S('a',2)];m.orderEpisode(slots,slots[3]);
   const B=l=>l.map((content,i)=>({index:i+1,content})),move={id:'e',pages:[pg(1,'a',[1,2]),pg(2,'a',[3,4])]};m.moveEpisode(move,B(['가','나','다','라']),B(['새','가','나','고침','라']));
   return{a,twice:three.pages[0].page.panels.map(x=>x.text).join('|'),joined,neg,nos,nos2:plan2.pages.map(x=>x.plusEp.no),order:slots.map(x=>x.id),moved:move.pages.flatMap(x=>x.plusSpan.panels.map(y=>y.blocks.join())),told:move.textChanged};});
  ok('합치면 뒤 장의 배경과 제외 태그를 챙김',r.joined.join('|')==='t1|t2|street, night, t3|street, night, t4'&&r.neg==='n1, n2',r.joined);ok('두 번 합쳐도 배경이 안 겹침',r.twice==='t1|street, rain, t2|bedroom, night, t3',r.twice);ok('쓴 장 번호는 다시 안 씀',r.nos2.join()==='1,3'&&r.nos.join()==='1,3,4',[r.nos,r.nos2]);ok('늦은 장이 남의 그림을 밀지 않음',r.order.join()==='a1,a2,a3,o0',r.order);ok('문단 번호 옮김(고친 문단도)',r.moved.join()==='2,3,4,5'&&r.told,r.moved);
  // 그린 장을 고치면 다시 그릴 장으로, 같은 자리에
  await openIt();await btn('AI로 컷 나누기').click();await wait(1500);await p.locator('.ap2-plus-ep-page summary').nth(2).click();await p.locator('.ap2-plus-ep-tick input').last().uncheck();await btn('2장 생성').click();for(let k=0;k<12&&(await view()).slots.length<2;k++)await wait(600);await wait(500);
  await openIt();await p.locator('.ap2-plus-ep-page summary').nth(1).click();const tx=p.locator('.ap2-plus-ep-page').nth(1).locator('.ap2-plus-ep-panel textarea').first();await tx.fill('close-up, FIXED');await p.locator('.ap2-plus-ep-page summary').nth(0).click();await btn('초안 저장').click();await wait(600);ok('고친 장 표시',/고침 · 다시 생성 필요/.test(await top().innerText())&&/2장 생성/.test(await top().locator('footer').innerText()),(await top().locator('footer').innerText()).replace(/\s+/g,' '));await shot('stale');
  await btn('2장 생성').click();for(let k=0;k<12&&(await view()).slots.length<3;k++)await wait(600);await wait(600);const v=await view();ok('원래 자리에 새 버전, 순서 그대로',v.slots.map(s=>s.ep.no+':'+s.n).join()==='1:1,2:2,3:1'&&(await order()).join()==='1,2,3',v.slots.map(s=>s.ep.no+':'+s.n));ok('고친 글로 그림',st.gens.some(g=>/FIXED/.test(JSON.stringify(g.scene)))&&st.gens.length===4);
  // 다른 장의 글을 쓰는 동안 그림이 끝나도 잠금이 풀림
  await openIt();await p.locator('.ap2-plus-ep-page > summary').nth(0).click();await p.locator('.ap2-plus-ep-page > summary').nth(1).click();st.slow=900;await p.locator('.ap2-plus-ep-page').nth(0).locator('button',{hasText:'이 장만 다시 생성'}).click();await wait(400);const box=i=>p.locator('.ap2-plus-ep-page').nth(i);const locked=await box(0).locator('textarea').first().isDisabled();await box(1).locator('textarea').first().focus();await p.keyboard.type('a');await wait(2500);st.slow=0;ok('그리는 동안 잠기고, 끝나면 풀림',locked&&!await box(0).locator('textarea').first().isDisabled()&&await box(1).locator('textarea').first().evaluate(x=>x===document.activeElement));await p.evaluate(()=>document.querySelectorAll('dialog[open]').forEach(d=>d.close()));await wait(400);
  // 실패한 카드: 콘티에서 고친 것으로
  await p.evaluate(m=>put(m,[]),MES);await openIt();await btn('AI로 컷 나누기').click();await wait(1500);let cut=true;await p.route('**/api/plugins/autopic2/generate',async r=>{if(cut&&/moment 4/.test(r.request().postData())){cut=false;return r.fulfill({status:500,json:{error:'가짜 오류'}});}return r.fallback();});await btn('3장 생성').click();for(let k=0;k<12&&(await view()).slots.length<2;k++)await wait(600);await wait(500);
  await openIt();await p.locator('.ap2-plus-ep-page summary').nth(1).click();await p.locator('.ap2-plus-ep-page').nth(1).locator('textarea').first().fill('');await p.locator('.ap2-plus-ep-page').nth(1).locator('.ap2-plus-ep-panel textarea').first().fill('wide shot, AGAIN');await p.evaluate(()=>document.querySelectorAll('dialog[open]').forEach(d=>d.close()));await wait(600);await p.evaluate(()=>{toastr.clear();[...document.querySelectorAll('#chat .ap2-failed button')].find(b=>/다시 그리기/.test(b.textContent)).click();});await wait(1800);ok('카드도 고친 장면으로(빈 배경도 그려짐)',/AGAIN/.test(JSON.stringify(st.gens.at(-1).scene))&&(await order()).join()==='1,2,3',await order());
 }
 if(part==='race'){
  // 정밀 분석이어도 AI 요청 1번
  await p.evaluate(async()=>{const m=await import(X+'src/addon/host.mjs');m.host.saveSettings({...m.host.settings(),analysisMode:'precise'});});await setAi(plan([[[3],[4],[5]],[[6],[7],[8]]],{tag:', old'}));await openIt();await btn('AI로 컷 나누기').click();await wait(1500);ok('정밀 분석이어도 1번',await asks()===1);
  // 다시 구성하는 동안 창을 닫고 다시 열면, 끝난 뒤 새 콘티만 남음
  await p.evaluate(f=>{window.aiReply=async()=>{await w(1800);return f;};},FULL);await btn('전체 다시 구성').click();await wait(300);await btn('부탁하기').click();await wait(300);await p.evaluate(()=>document.querySelectorAll('dialog[open]').forEach(d=>d.close()));await openIt();ok('기다리는 동안은 예전 콘티',await pages()===2);await p.locator('.ap2-plus-ep-page summary').first().click();await p.locator('.ap2-plus-ep-page textarea').first().fill('library, EDIT');await wait(2300);ok('새 콘티 하나만 열림',await p.locator('dialog.ap2-plus-episode[open]').count()===1&&await pages()===3);await p.evaluate(()=>document.querySelectorAll('dialog[open]').forEach(d=>d.close()));await wait(500);ok('예전 창이 새 콘티를 덮지 않음',(await view()).plan.pages.length===3);
  // 앞 문단만 나누는 동안 다른 채팅에 다녀오기: 원래 콘티에 끼워 넣음
  await setAi(plan([[[3],[4],[5]],[[6],[7],[8]]]));await openIt();await btn('구성 변경').click();await wait(300);await btn('AI로 컷 나누기').click();await wait(300);await btn('새로 만들기').click();await wait(1400);await p.evaluate(f=>{window.aiReply=async()=>{await w(1200);return f;};},plan([[[1],[2]]]));await btn('1~2문단만 나누기').click();await wait(300);await btn('부탁하기').click();await wait(300);
  const file=await p.evaluate(async()=>{const c=SillyTavern.getContext(),f=c.chatId;document.querySelectorAll('dialog[open]').forEach(d=>d.close());await c.executeSlashCommandsWithOptions('/newchat');await w(2200);return f;});await p.evaluate(async f=>{const c=SillyTavern.getContext();await c.openCharacterChat(f);await w(1500);toastr.clear();await w(400);},file);await openIt();const t=(await p.locator('.ap2-plus-ep-page summary strong').allInnerTexts()).map(x=>x.split(' · ')[1]).join();ok('나머지 장이 안 사라짐',t==='1~2문단,3~5문단,6~8문단',t);ok('그림 요청 0',st.gens.length===0);
  // 결과를 못 받은 장: 콘티에서 다시 눌러도 서버에서 찾음
  await setAi(FULL);await btn('구성 변경').click();await wait(300);await btn('AI로 컷 나누기').click();await wait(300);await btn('새로 만들기').click();await wait(1400);let hold=true;await p.route('**/api/plugins/autopic2/jobs*',r=>hold?r.abort('connectionreset'):r.fallback());st.mode='drop';await btn('3장 생성').click();await p.waitForFunction(()=>document.querySelectorAll('#chat .ap2-failed').length>=1,null,{timeout:40000});
  st.mode='ok';hold=false;for(let k=0;k<30&&(await order()).some(x=>x.endsWith('p'));k++)await wait(700);const n=st.gens.length;/* 찾는 것마저 끊겨도 번호를 잊지 않음 */hold=true;await openIt();await top().locator('footer button').last().click();await wait(2500);ok('찾기도 끊기면 새로 그리지 않음',st.gens.length===n&&(await order()).some(x=>x.endsWith('f')),await order());hold=false;await openIt();const left=(await top().locator('footer button').last().innerText()).match(/(\d+)장/)?.[1]*1;await top().locator('footer button').last().click();await wait(3500);ok('이미 그려진 그림은 다시 안 그림',st.gens.length===n&&n===3&&left>=1&&(await order()).join()==='1,2,3',[n,st.gens.length,left,await order()]);
 }
 ok('오류 없음',!errors.length,errors.join(' / ').slice(0,300));await S.close();console.log(bad?`실패 ${bad}`:'모두 통과');process.exit(bad?1:0);
})().catch(e=>{console.log('ERR',e.message.slice(0,600));process.exit(1);});
