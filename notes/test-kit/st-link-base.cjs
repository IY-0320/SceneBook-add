// 65차 후속: 직접 정한 기준이 정말 쓰이는지 · 오래된 그림 고르기. node st-link-base.cjs [manual|episode|comic|ui|old|swipe] <폴더> [pc]  (가짜 AI · 가짜 그림, 안라스 0)
// 1번 답변 = 빨간 후드 + 검은 치마, 그 뒤 그림 = 파란 원피스(잘못 바뀐 옷). 사용자가 1번 그림을 기준으로 저장한 뒤 모든 생성 방법에서 NovelAI에 간 태그를 봅니다.
const {open}=require('./st-lib.cjs');const [part='manual',out='.',size='']=process.argv.slice(2),pc=size==='pc';
let bad=0;const ok=(name,pass,more='')=>{if(!pass)bad++;console.log(`${pass?'OK':'FAIL'} ${name}${more!==''&&!pass?` · ${typeof more==='string'?more:JSON.stringify(more)}`:''}`);};
(async()=>{
 const S=await open(pc?{w:1280,h:860,touch:false}:{}),{p,st}=S,wait=t=>p.waitForTimeout(t),top=()=>p.locator('dialog[open]').last(),sent=x=>JSON.stringify([x?.scene?.prompt,x?.scene?.characters?.map(c=>c.prompt)]),asks=()=>p.evaluate(()=>window.asks.length),shot=n=>p.screenshot({path:`${out}/${n}${pc?'-pc':''}.png`});
 const RED=/red hoodie, black skirt/,BLUE=/blue dress/,red=x=>RED.test(x)&&!BLUE.test(x);
 await p.evaluate(async()=>{const m=await import(X+'src/addon/host.mjs');m.host.saveSettings({...m.host.settings(),maxScenes:1,automatic:'generate',library:[{id:'a',name:'서연',appearance:'girl, black hair',outfit:'school uniform',negative:'',player:false,profiles:[]}]});
  window.setHost=async x=>{const m=await import(X+'src/addon/host.mjs');m.host.saveSettings({...m.host.settings(),...x});};
  window.row=(mes,own=null,user=false)=>({name:user?'나':SillyTavern.getContext().name2,is_user:user,is_system:false,send_date:new Date().toISOString(),mes,swipes:[mes],swipe_id:0,swipe_info:[{extra:{}}],extra:own?{autopic2:own}:{}});
  let n=900;window.pic=(mes,outfit,place='cafe, rain, window seat')=>{const j=job(uid(n++)),ch=(a='smiling')=>({name:'서연',prompt:`girl, black hair, ${outfit}, ${a}`,plusLook:{look:'girl, black hair',outfit}});j.plainScene={title:'',prompt:`1girl, ${place}`,camera:'',negative:'',after:1,evidence:'',characters:[ch()]};j.scene=structuredClone(j.plainScene);return row(mes,{schema:1,id:crypto.randomUUID(),views:{[core.sourceKey(mes,0)]:{source:mes,draft:[],slots:[{id:'s'+n,anchor:{index:1,quote:mes},selected:0,versions:[j]}]}}});};
  window.load=async list=>{const c=SillyTavern.getContext();c.chat.splice(0,c.chat.length,...list);await c.saveChat();await c.reloadCurrentChat();await w(900);};
  window.viewOf=()=>{const m=SillyTavern.getContext().chat.at(-1);return m.extra.autopic2.views[core.sourceKey(m.mes,m.swipe_id??0)];};
  window.slotsOf=i=>{const c=SillyTavern.getContext(),m=c.chat.at(i);return m.extra.autopic2.views[core.sourceKey(m.mes,m.swipe_id??0)]?.slots??[];};});
 const close=()=>p.evaluate(()=>document.querySelectorAll('dialog[open]').forEach(d=>d.close()));
 const plan=(link,prompt,extra='')=>`<!--scenebook\nscene\nlink: ${link}\ncamera: from side, upper body\nprompt: 1girl, ${prompt}\nchar: 서연\n${extra}action: girl, smiling\npos: 0.5, 0.5\n-->`;
 const reply=async(mes,type)=>{const n=st.gens.length;await p.evaluate(([m,t])=>reply(m,t),[mes,type]);for(let i=0;i<30&&st.gens.length===n;i++)await wait(100);await wait(700);return sent(st.gens[n]);};
 const home=async()=>{await close();await p.evaluate(()=>document.querySelectorAll('#ap2-wand .list-group-item')[0].click());const card=p.locator('dialog[open] .ap2-plus-link');await card.waitFor();await wait(400);return card;},flat=async x=>(await x.innerText()).replace(/\s+/g,' ');
 const manual=async(mode='AI가 장면 쓰기')=>{await close();await p.evaluate(()=>document.querySelectorAll('#ap2-wand .list-group-item')[1].click());await p.waitForSelector('dialog.ap2-manual footer');if(mode)await p.locator('dialog.ap2-manual .ap2-segment',{hasText:mode}).click();await wait(200);return p.locator('dialog.ap2-manual .ap2-plus-link-row');};
 const draw=async()=>{const n=st.gens.length;await p.locator('dialog.ap2-manual footer button',{hasText:'생성'}).click();for(let i=0;i<50&&st.gens.length===n;i++)await wait(100);await wait(700);return sent(st.gens[n]);};
 // 시작 탭 → 변경 → 처음 그림(빨간 후드)을 기준으로
 const choose=async(edit=null)=>{const card=await home();await card.locator('button',{hasText:'변경'}).click();await wait(400);await top().locator('.ap2-plus-link-strip [data-job]').last().click();await wait(150);if(edit)await edit(top());await top().locator('button',{hasText:'기준으로 저장'}).click();await wait(500);return card;};
 // 1번 빨간 후드 → 2번 파란 원피스 그림 → 3번 답변을 자동으로 그림(초안에 파란 원피스가 저장됨)
 const setup=async()=>{await p.evaluate(()=>load([pic('서연이 카페에 들어왔다.','red hoodie, black skirt'),pic('창가에 앉았다.','blue dress')]));return reply(`서연이 차를 마셨다.\n\n서연은 창밖을 보았다.\n\n${plan('same','cafe, rain, window seat')}`);};
 const answer=(o={})=>p.evaluate(o=>{window.aiReply=JSON.stringify({scenes:[{link:'same',camera:'from side',prompt:'1girl, cafe, rain, window seat',after:1,characters:[{name:'서연',action:'girl, drinking tea',x:.5,y:.5}],...o}]});},o);
 const cut=(t,a,b=1)=>({text:t,blocks:[b],characters:[{name:'서연',action:`girl, ${a}`}]});

 if(part==='manual'){
  ok('준비: 잘못된 파란 원피스가 저장된 장면에 있음',BLUE.test(await setup()));
  const card=await choose(),label=await flat(card);ok('시작 탭: 직접 정한 기준',/직접 정한 기준/.test(label),label);
  await p.evaluate(async()=>{const c=SillyTavern.getContext();await c.saveChat();await c.reloadCurrentChat();});await wait(1200);ok('다시 불러와도 시작 탭은 그대로',/직접 정한 기준/.test(await flat(await home())));
  let line=await manual(),t=await flat(line);ok('수동 생성 창: 직접 정한 기준',/직접 정한 기준/.test(t),t);const pics=await Promise.all([line.locator('img').getAttribute('src'),p.evaluate(()=>slotsOf(0)[0].versions[0].url)]);ok('수동 생성 창: 고른 그림의 썸네일',pics[0]===pics[1],pics);await shot('base-manual');
  await line.locator('button',{hasText:'변경'}).click();await wait(400);ok('[변경] 창에도 그 옷',RED.test(await top().locator('textarea').nth(1).inputValue()));await top().locator('button',{hasText:'취소'}).click();
  // 저장된 장면: AI 요청 없이, 이어받은 옷만 새 기준으로
  line=await manual('저장된 장면');ok('저장된 장면에서도 기준이 보임',await line.isVisible()&&/직접 정한 기준/.test(await flat(line)));const before=await p.evaluate(()=>JSON.stringify(viewOf().draft));
  let g=await draw();ok('저장된 장면도 고른 옷',red(g),g);ok('저장된 장면은 AI 요청 0',await asks()===0);ok('저장된 초안은 그대로',await p.evaluate(()=>JSON.stringify(viewOf().draft))===before);
  // 사람이 직접 고친 인물은 건드리지 않음
  await p.evaluate(async()=>{const c=SillyTavern.getContext(),d=viewOf().draft[0].characters[0];d.prompt=d.prompt.replace('blue dress','green kimono');await c.saveChat();});await manual('저장된 장면');g=await draw();ok('직접 고쳐 쓴 옷은 그대로',/green kimono/.test(g)&&!RED.test(g),g);
  // AI가 장면 쓰기
  await setup();await choose();await answer();await manual();g=await draw();ok('수동 생성(AI)도 고른 옷',red(g),g);ok('AI 요청 1번',await asks()===1);ok('AI에게도 고른 옷을 알림',/PREVIOUS_SCENE=[^\n]*red hoodie/.test(await p.evaluate(()=>window.asks.at(-1).replaceAll('\\','')))); 
  // 그 그림이 그려진 뒤: 시작 탭은 새 그림에서 자동으로, 같은 답변을 또 그리면 여전히 고른 기준
  t=await flat(await home());ok('제대로 그린 뒤에는 그 그림에서 자동 연결',/자동 연결 중/.test(t),t);t=await flat(await manual());ok('같은 답변을 또 그릴 때는 고른 기준',/직접 정한 기준/.test(t),t);g=await draw();ok('또 그려도 고른 옷',red(g),g);await close();
  g=await reply(`서연이 웃었다.\n\n${plan('same','cafe, rain')}`);ok('다음 답변 자동 생성도 고른 옷',red(g),g);
  g=await reply(`서연은 자리에서 일어나 하얀 원피스로 갈아입었다.\n\n${plan('same','cafe, rain','outfit: white sundress\nchange: replace | white sundress | 하얀 원피스로 갈아입었다\n')}`);ok('이야기에서 갈아입으면 바뀜',/white sundress/.test(g)&&!RED.test(g),g);
  // 수동으로 안 그리고 바로 다음 답변
  await setup();await choose();g=await reply(`서연이 웃었다.\n\n${plan('same','cafe, rain')}`);ok('안 그리고 다음 답변으로 가도 고른 옷',red(g),g);
  // 그 답변의 글에 나온 변화는 고른 기준 위에 얹힘
  await p.evaluate(()=>load([pic('서연이 카페에 들어왔다.','red hoodie, black skirt'),pic('창가에 앉았다.','blue dress'),pic('서연은 후드티를 벗어 의자에 걸었다.','blue dress')]));await choose();await answer({characters:[{name:'서연',action:'girl, sitting',change:[{kind:'remove',tags:'red hoodie',quote:'서연은 후드티를 벗어 의자에 걸었다.'}]}]});await manual();g=await draw();ok('후드티만 벗음',/black skirt/.test(g)&&!/red hoodie/.test(g)&&!BLUE.test(g),g);
  // 되돌리기 · 해제
  await setup();const back=await choose();await back.locator('button',{hasText:'변경'}).click();await wait(300);await top().locator('button',{hasText:'자동으로 되돌리기'}).click();await wait(500);ok('자동으로 되돌리기',/자동 연결 중/.test(await flat(back)));await answer();line=await manual();ok('수동 창도 자동으로 돌아옴',/자동 연결 중/.test(await flat(line)));g=await draw();ok('되돌린 뒤에는 자동 기준의 옷',BLUE.test(g),g);
  await setup();await answer();line=await manual();await line.locator('button',{hasText:'해제'}).click();await wait(500);ok('연결 해제 표시',/연결을 끊었습니다/.test(await flat(line)));g=await draw();ok('해제하면 등록된 기본 복장',/school uniform/.test(g)&&!BLUE.test(g),g);ok('해제도 시작 탭과 같음',!/직접 정한 기준/.test(await flat(await home())));
  // 수동 창에서 바꾼 기준은 시작 탭에도
  await setup();line=await manual();await line.locator('button',{hasText:'변경'}).click();await wait(400);await top().locator('.ap2-plus-link-strip [data-job]').last().click();await top().locator('button',{hasText:'기준으로 저장'}).click();await wait(500);ok('수동 창에서 바꾸면 수동 창에 바로',/직접 정한 기준/.test(await flat(line)));ok('시작 탭에도 바로',/직접 정한 기준/.test(await flat(await home())));
 }
 if(part==='episode'){
  await setup();await choose();await p.evaluate(()=>setHost({pageFormat:'webtoon'}));
  const pages={scenes:[{link:'same',prompt:'cafe, rain',blocks:[1],panels:[cut('a','holding cup'),cut('b','looking down')]},{link:'same',prompt:'cafe, rain',blocks:[2],panels:[cut('c','looking outside',2),cut('d','smiling',2)]}]};await p.evaluate(x=>{window.aiReply=JSON.stringify(x);},pages);
  await manual('');await p.locator('.ap2-plus-whole').click();await wait(500);let t=await flat(top().locator('.ap2-plus-link-row'));ok('답변 전체 창: 직접 정한 기준',/직접 정한 기준/.test(t),t);await shot('base-episode');
  await top().locator('button',{hasText:'AI로 컷 나누기'}).click();await p.waitForSelector('dialog.ap2-plus-episode');await wait(400);const n=st.gens.length,make=()=>top().locator('footer button').last();await make().click();for(let i=0;i<60&&st.gens.length<n+2;i++)await wait(100);await wait(900);
  const g=st.gens.slice(n).map(sent);ok('두 장 모두 고른 옷',g.length===2&&g.every(red),g);ok('AI 요청 1번',await asks()===1);await close();const next=await reply(`서연이 웃었다.\n\n${plan('same','cafe, rain')}`);ok('다음 답변도 고른 옷',red(next)||st.gens.length,next);
  // 콘티를 만든 뒤에 기준을 바꿈
  await p.evaluate(()=>setHost({pageFormat:'single'}));await setup();await p.evaluate(()=>setHost({pageFormat:'webtoon'}));await p.evaluate(x=>{window.aiReply=JSON.stringify(x);},pages);await manual('');await p.locator('.ap2-plus-whole').click();await wait(500);await top().locator('button',{hasText:'AI로 컷 나누기'}).click();await p.waitForSelector('dialog.ap2-plus-episode');await wait(400);
  await p.evaluate(()=>{const v=viewOf(),c=v.plusEpisode.pages[1].page.panels[1].characters[0];c.prompt=c.prompt.replace('blue dress','green kimono');});await choose();const m=st.gens.length,a=await asks();await manual('');await p.locator('.ap2-plus-whole').click();await p.waitForSelector('dialog.ap2-plus-episode');await wait(400);await make().click();for(let i=0;i<60&&st.gens.length<m+2;i++)await wait(100);await wait(900);
  const h=st.gens.slice(m).map(sent);ok('먼저 만든 콘티도 고른 옷(AI 요청 0)',h.length===2&&red(h[0])&&RED.test(h[1])&&!BLUE.test(h[1])&&await asks()===a,h);ok('콘티에서 직접 고친 칸은 그대로',/green kimono/.test(h[1]??''));
 }
 if(part==='comic'){
  await setup();await choose();for(const format of ['cuts','webtoon','manga']){await p.evaluate(f=>setHost({pageFormat:f}),format);await answer({blocks:[1],panels:[cut('a','holding cup'),cut('b','looking outside')]});await manual();const g=await draw();ok(`수동 ${format}: 고른 옷`,red(g),g);await close();}
  ok('AI 요청은 한 번씩',await asks()===3);
 }
 if(part==='ui'){
  // 그림이 아주 많은 채팅에서 오래된 그림 고르기
  await p.evaluate(()=>load(Array.from({length:640},(_,i)=>i%2?row('내가 말했다 '+i,null,true):pic(`서연의 이야기 ${i}. `+'카페에 비가 내린다. '.repeat(30),i===6?'red hoodie, black skirt':'blue dress',i===6?'park, sunset, bench':'cafe, rain'))));await wait(1200);
  let card=await home();const spent=()=>p.evaluate(async()=>{const m=await import(X+'src/addon/scene-link-ui.mjs'),t=performance.now(),d=m.openLinkEdit(),a=performance.now()-t;d.close();return Math.round(a);});await spent();const ms=await spent();ok(`그림 320장에서 창 열기 ${ms}ms`,ms<250);
  const open=async()=>{await card.locator('button',{hasText:'변경'}).click();await wait(400);},strip=()=>top().locator('.ap2-plus-link-strip'),count=()=>strip().locator('button[data-job]').count();
  await open();const first=await count(),more=()=>strip().getByRole('button',{name:'이전 그림 더 보기'});ok('처음에는 조금만',first>0&&first<=24,first);ok('이전 그림 더 보기 버튼',await more().count()===1);await shot('base-list');
  const id=await p.evaluate(()=>slotsOf(6)[0].versions[0].id);let tries=0;while(await more().count()&&!await strip().locator(`[data-job="${id}"]`).count()&&tries++<60){await more().click();await wait(40);}
  ok('12장보다 오래된 그림까지 내려감',await strip().locator(`[data-job="${id}"]`).count()===1,{tries,n:await count()});await strip().locator(`[data-job="${id}"]`).click();await wait(200);
  const form=()=>top().locator('textarea');ok('오래된 그림의 옷 · 배경',RED.test(await form().nth(1).inputValue())&&/park, sunset/.test(await form().first().inputValue()));
  await form().nth(1).fill('red hoodie, black skirt, white scarf');await form().first().fill('park, sunset, bench, red umbrella');await shot('base-old');await top().locator('button',{hasText:'기준으로 저장'}).click();await wait(600);ok('저장하면 바로 표시',/직접 정한 기준/.test(await flat(card)));
  await p.evaluate(async()=>{const c=SillyTavern.getContext();await c.saveChat();await c.reloadCurrentChat();});await wait(1500);card=await home();await open();
  const chosen=strip().locator('button[aria-pressed=true]');ok('다시 열면 고른 그림이 선택되어 보임',await chosen.count()>=1&&await chosen.first().getAttribute('data-job')===id&&await chosen.first().evaluate(x=>{const a=x.getBoundingClientRect(),b=x.closest('.ap2-plus-link-strip').getBoundingClientRect();return a.left>=b.left-1&&a.right<=b.right+1;}));ok('몇 번째 답변인지 보임',/#6\b/.test(await chosen.first().innerText())||/6번/.test(await top().innerText()));
  ok('직접 고친 옷 · 배경이 그대로',/white scarf/.test(await form().nth(1).inputValue())&&/red umbrella/.test(await form().first().inputValue()));await chosen.first().click();await wait(150);ok('이미 고른 그림을 또 눌러도 고친 태그가 안 지워짐',/white scarf/.test(await form().nth(1).inputValue()));await shot('base-reopen');
  const fit=await top().evaluate(d=>{const w=d.getBoundingClientRect();return{over:[...d.querySelectorAll('button,textarea,input,p')].filter(x=>x.offsetParent&&!x.closest('.ap2-plus-link-strip')).filter(x=>{const r=x.getBoundingClientRect();return r.right>w.right+1||r.left<w.left-1;}).length,small:[...d.querySelectorAll('footer button,.ap2-plus-link-strip button')].filter(x=>x.getBoundingClientRect().height<32).length};});ok('잘림 · 작은 버튼 없음',!fit.over&&!fit.small,fit);
  await top().locator('button',{hasText:'취소'}).click();const g=await reply(`서연이 웃었다.\n\n${plan('same','park, sunset')}`);ok('고친 태그로 그려짐',/white scarf/.test(g)&&/red umbrella/.test(g),g);ok('AI 요청 0',await asks()===0);
 }
 if(part==='swipe'){
  await setup();await choose();await answer();
  // 다른 스와이프로 넘기면 그 스와이프에는 기준이 없고, 돌아오면 그대로
  await p.evaluate(async()=>{const c=SillyTavern.getContext(),m=c.chat.at(-1);m.swipe_info[0].extra=structuredClone(m.extra);m.swipes.push('서연이 케이크를 먹었다.');m.swipe_info.push({extra:{}});m.swipe_id=1;m.mes=m.swipes[1];m.extra={};await c.saveChat();await c.reloadCurrentChat();});await wait(1300);
  let t=await flat(await manual());ok('새 스와이프에 기준이 섞이지 않음',/자동 연결 중/.test(t),t);let g=await draw();ok('새 스와이프는 자동 기준의 옷',BLUE.test(g)&&!RED.test(g),g);await close();
  await p.evaluate(async()=>{const c=SillyTavern.getContext(),m=c.chat.at(-1);m.swipe_info[1].extra=structuredClone(m.extra);m.swipe_id=0;m.mes=m.swipes[0];m.extra=structuredClone(m.swipe_info[0].extra);await c.saveChat();await c.reloadCurrentChat();});await wait(1300);
  t=await flat(await manual());ok('돌아오면 고른 기준이 그대로',/직접 정한 기준/.test(t),t);g=await draw();ok('돌아온 스와이프는 고른 옷',red(g),g);await close();
  // 다시 쓰는 답변(스와이프)에 넣는 지시에는 그 답변 자신의 기준이 안 들어감(답이 오면 기준도 새 스와이프에는 없으므로)
  const r=await p.evaluate(async()=>{const L=await import(X+'src/addon/scene-link.mjs'),m=await import(X+'src/addon/host.mjs'),c=SillyTavern.getContext(),lib=m.host.settings().library;return{inject:L.plusLinked({library:lib},c.chat,L.upcomingIndex(c.chat,'swipe'),true).plusLink.base?.worn?.서연?.outfit,own:L.plusLinked({library:lib},c.chat,c.chat.length-1).plusLink.base?.worn?.서연?.outfit};});ok('스와이프 지시와 읽기의 기준이 같음',BLUE.test(r.inject)&&RED.test(r.own),r);
  // 다른 채팅
  await p.evaluate(()=>load([pic('서연이 집에 있다.','blue dress')]));t=await flat(await home());ok('다른 대화에는 기준이 안 따라감',/자동 연결 중/.test(t),t);
 }
 console.log(bad?`실패 ${bad}`:'모두 통과');await S.close();process.exit(bad?1:0);
})().catch(e=>{console.log('ERR',e.message);process.exit(1);});
