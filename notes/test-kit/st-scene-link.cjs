// 59차 같은 장면 자동 이어 그리기. node st-scene-link.cjs [auto|manual|ui] <폴더>  (가짜 AI · 가짜 그림, 안라스 0)
const {open}=require('./st-lib.cjs');const part=process.argv[2]??'auto',out=process.argv[3]??'.';
let bad=0;const ok=(name,pass,more='')=>{if(!pass)bad++;console.log(`${pass?'OK':'FAIL'} ${name}${more!==''?` · ${typeof more==='string'?more:JSON.stringify(more)}`:''}`);};
(async()=>{
 const S=await open(),{p,st}=S,errors=[];p.on('pageerror',e=>errors.push(e.message));const wait=t=>p.waitForTimeout(t),top=()=>p.locator('dialog[open]').last(),text=x=>JSON.stringify(x?.scene??''),asks=()=>p.evaluate(()=>window.asks.length);
 await p.evaluate(async()=>{const m=await import(X+'src/addon/host.mjs');m.host.saveSettings({...m.host.settings(),maxScenes:3,automatic:'generate',library:[{id:'a',name:'서연',appearance:'girl, black hair',outfit:'school uniform',negative:'',player:false,profiles:[]}]});
  window.inject=[];const C=SillyTavern.getContext.bind(SillyTavern);SillyTavern.getContext=()=>{const c=C(),f=c.setExtensionPrompt;c.setExtensionPrompt=(k,v,...a)=>{if(v&&/image_generation/.test(v))window.inject.push(v);return f(k,v,...a);};return c;};});
 const plan=(link,prompt,outfit='',q='')=>`<!--scenebook\nscene\n${link?`link: ${link}\n`:''}camera: from side, upper body\nprompt: 1girl, ${prompt}\n${q?`quote: ${q}\n`:''}char: 서연\n${outfit?`outfit: ${outfit}\n`:''}action: girl, smiling\npos: 0.5, 0.5\n-->`;
 const reply=async(mes,type)=>{const n=st.gens.length;await p.evaluate(([m,t])=>reply(m,t),[mes,type]);await wait(1300);return st.gens[n];},inject=()=>p.evaluate(()=>window.inject.at(-1)??''),prev=s=>s.match(/PREVIOUS_SCENE=(\{.*?\}\})/)?.[1]??'';
 await p.evaluate(()=>put('첫 글이다.',[]));await wait(300);
 if(part==='auto'){
  let g=await reply(`서연이 카페에 들어와 우산을 접었다.\n\n${plan('new 비 오는 카페','cafe, rain, window seat, red umbrella','black coat, scarf')}`);ok('첫 장면에는 앞 장면이 없음',!/PREVIOUS_SCENE=/.test(await inject())&&/SCENE CONTINUITY/.test(await inject()));ok('첫 그림의 옷',/black coat/.test(text(g)));
  ok('답변에 지시가 안 남음',!/link:|scenebook/.test(await p.evaluate(()=>SillyTavern.getContext().chat.at(-1).mes)));
  g=await reply(`창가에 앉으며 웃었다.\n\n${plan('same','cafe, rain, window seat')}`);ok('다음 지시에 앞 장면의 배경 · 옷',/cafe, rain, window seat, red umbrella/.test(prev(await inject()))&&/black coat/.test(prev(await inject())),prev(await inject()));ok('같은 장면이면 옷이 이어짐',/black coat, scarf/.test(text(g))&&!/school uniform/.test(text(g)));
  let n=st.gens.length;await p.evaluate(async()=>{const m=await import(X+'src/addon/host.mjs');m.host.saveSettings({...m.host.settings(),promptInjection:false});});await p.evaluate(()=>reply('그림 없는 답변. 코트를 벗어 의자에 걸었다.'));await p.evaluate(async()=>{const m=await import(X+'src/addon/host.mjs');m.host.saveSettings({...m.host.settings(),promptInjection:true});});ok('그림 없는 답변은 그대로',st.gens.length===n);
  g=await reply(`차를 마셨다.\n\n${plan('same','cafe, rain, coat on chair','white blouse, skirt')}`);ok('그림 없는 답변을 건너 기준을 찾음',/black coat/.test(prev(await inject())));ok('바뀐 옷은 AI가 쓴 대로',/white blouse/.test(text(g))&&!/black coat/.test(text(g)));
  g=await reply(`한 모금 더 마셨다.\n\n${plan('same','cafe, rain')}`);ok('벗은 코트가 되살아나지 않음',/white blouse/.test(text(g))&&!/black coat/.test(text(g)));
  // 다시 쓰는 답변: 자기 자신이 아니라 앞 답변을 봄
  await p.evaluate(async()=>{const c=SillyTavern.getContext();await c.eventSource.emit(c.eventTypes.GENERATION_STARTED,'swipe',{},false);});ok('스와이프는 그 앞 답변 기준',/coat on chair/.test(prev(await inject())),prev(await inject()));
  g=await reply(`다음 날 아침, 집에서 눈을 떴다.\n\n${plan('new 집 침실','bedroom, morning')}`);ok('새 장면은 등록된 기본 복장',/school uniform/.test(text(g))&&!/white blouse/.test(text(g)));
  g=await reply(`무언가를 떠올렸다.\n\n${plan('unsure','dim light')}`);ok('불확실하면 이어 쓰지 않음',/school uniform/.test(text(g)));
  // 한 답변 안에서 장면 전환
  n=st.gens.length;const two=plan('new 옥상','rooftop, sunset','red dress','옥상이다.').replace('\n-->','')+'\n'+plan('same','rooftop, sunset','','바람이 분다.').replace('<!--scenebook\n','').replace('\n-->','')+'\n'+plan('new 복도','hallway','','복도로 왔다.').replace('<!--scenebook\n','');await p.evaluate(m=>reply(m),`옥상이다.\n\n바람이 분다.\n\n복도로 왔다.\n\n${two}`);await wait(2000);const three=st.gens.slice(n).map(text);ok('한 답변 안에서도 이어지고 끊김',three.length===3&&/red dress/.test(three[0])&&/red dress/.test(three[1])&&!/red dress/.test(three[2]),three.length);
  // 기본 복장으로 갈아입음
  g=await reply(`교복으로 갈아입었다.\n\n${plan('same','hallway','school uniform')}`);g=await reply(`걸었다.\n\n${plan('same','hallway')}`);ok('기본 복장으로 돌아오면 그대로',/school uniform/.test(text(g)));
  // 답변을 지우면 그 앞을 봄, 꺼 두면 지시 없음
  await p.evaluate(()=>{const c=SillyTavern.getContext();c.extensionSettings.autopic2_scene_link=false;});g=await reply(`끔.\n\n${plan('','hallway')}`);ok('끄면 지시에 안 들어감',!/SCENE CONTINUITY|link:/.test(await inject()));ok('AI 추가 요청 없음',await asks()===0);
 }
 if(part==='manual'){
  await reply(`서연이 카페에 들어왔다.\n\n${plan('new 비 오는 카페','cafe, rain, window seat','black coat')}`);await p.evaluate(()=>reply('창가에 앉아 웃었다.\n\n손을 흔들었다.'));
  const wandItem=async()=>{await p.evaluate(()=>document.querySelectorAll('#ap2-wand .list-group-item')[1].click());await p.waitForSelector('dialog.ap2-manual footer');await p.locator('dialog.ap2-manual .ap2-segment',{hasText:'AI가 장면 쓰기'}).click();};await wandItem();const row=p.locator('dialog.ap2-manual .ap2-plus-link-row');ok('수동 생성 창에 기준이 보임',/비 오는 카페/.test(await row.innerText())&&/자동 연결 중/.test(await row.innerText()),(await row.innerText()).replace(/\s+/g,' '));await p.screenshot({path:`${out}/link-manual.png`});
  await p.evaluate(()=>{window.aiReply=JSON.stringify({scenes:[{link:'same',camera:'from side',prompt:'1girl, cafe, rain',after:1,characters:[{name:'서연',action:'girl, smiling',x:.5,y:.5}]}]});});let n=st.gens.length;await p.locator('dialog.ap2-manual .ap2-segment',{hasText:'AI가 장면 쓰기'}).click();await p.locator('dialog.ap2-manual footer button',{hasText:'생성'}).click();await wait(2000);ok('수동도 옷이 이어짐',st.gens.length===n+1&&/black coat/.test(text(st.gens.at(-1))));ok('AI 요청은 원래의 1번',await asks()===1);ok('요청에 앞 장면',/PREVIOUS_SCENE=/.test(await p.evaluate(()=>window.asks[0])));
  // 해제하고 그리기
  await wandItem();await row.locator('button',{hasText:'해제'}).click();await wait(700);ok('해제 표시',/연결을 끊었습니다/.test(await row.innerText()));await p.evaluate(()=>{window.aiReply=JSON.stringify({scenes:[{link:'same',camera:'from side',prompt:'1girl, cafe',after:1,characters:[{name:'서연',action:'girl'}]}]});});n=st.gens.length;await p.locator('dialog.ap2-manual .ap2-segment',{hasText:'AI가 장면 쓰기'}).click();await p.locator('dialog.ap2-manual footer button',{hasText:'생성'}).click();await wait(2000);ok('해제하면 이어 쓰지 않음',/school uniform/.test(text(st.gens.at(-1)))&&!/PREVIOUS_SCENE=/.test(await p.evaluate(()=>window.asks[1])));
  // 직접 쓰기
  await wandItem();await row.locator('button',{hasText:'되돌리기'}).click();await wait(600);await p.locator('dialog.ap2-manual .ap2-segment',{hasText:'직접 쓰기'}).click();await row.locator('button',{hasText:'배경 태그 넣기'}).click();ok('직접 쓰기에는 눌렀을 때만 배경 태그',await p.locator('dialog.ap2-manual textarea').inputValue()==='cafe, rain, window seat',await p.locator('dialog.ap2-manual textarea').inputValue());await p.evaluate(()=>document.querySelectorAll('dialog[open]').forEach(d=>d.close()));
  // 다시 그리기(재생성)는 그 그림 그대로
  n=st.gens.length;const a=await asks();await p.evaluate(()=>[...document.querySelectorAll('#chat .ap2-figure button')].find(x=>x.title==='같은 프롬프트, 새 시드로 다시 그리기').click());await wait(1500);ok('재생성은 AI 요청 없이 그대로',st.gens.length===n+1&&await asks()===a);
  // 만화: 칸마다
  await p.evaluate(async()=>{const m=await import(X+'src/addon/host.mjs');m.host.saveSettings({...m.host.settings(),pageFormat:'comic'});window.aiReply=JSON.stringify({scenes:[{link:'same',prompt:'cafe, rain',after:1,panels:[{text:'a',characters:[{name:'서연',action:'girl, sitting'}]},{text:'b',characters:[{name:'서연',outfit:'white blouse',action:'girl, taking off coat'}]},{text:'c',characters:[{name:'서연',action:'girl, smiling'}]}]}]});});await wandItem();await p.locator('dialog.ap2-manual .ap2-segment',{hasText:'AI가 장면 쓰기'}).click();await p.locator('dialog.ap2-manual footer button',{hasText:'생성'}).click();await wait(2000);
  const worn=await p.evaluate(()=>{const v=Object.values(SillyTavern.getContext().chat.at(-1).extra.autopic2.views).at(-1);return v.draft[0].page?.panels.map(x=>x.characters[0].prompt);});ok('만화는 칸 순서대로 옷이 이어짐',!!worn&&/black coat/.test(worn[0])&&/white blouse/.test(worn[1])&&/white blouse/.test(worn[2]),worn);
 }
 if(part==='ui'){
  await reply(`서연이 카페에 들어왔다.\n\n${plan('new 비 오는 카페','cafe, rain, window seat','black coat')}`);await p.evaluate(()=>document.querySelectorAll('#ap2-wand .list-group-item')[0].click());await p.waitForSelector('dialog[open] .ap2-plus-link');const card=p.locator('dialog[open] .ap2-plus-link');await wait(500);
  ok('처음부터 켜져 있음',await card.locator('input[type=checkbox]').isChecked());ok('기준이 보임',/비 오는 카페/.test(await card.innerText())&&/자동 연결 중/.test(await card.innerText()));await card.scrollIntoViewIfNeeded();await p.screenshot({path:`${out}/link-home.png`});ok('가로로 안 넘침',await card.evaluate(x=>x.scrollWidth<=x.clientWidth+1));
  await card.locator('button',{hasText:'변경'}).click();await wait(500);ok('변경 창에 배경과 옷',/black coat/.test(await top().locator('textarea').nth(1).inputValue())&&await top().locator('textarea').first().inputValue()==='cafe, rain, window seat');await p.screenshot({path:`${out}/link-edit.png`});
  await top().locator('textarea').nth(1).fill('blue dress');await top().locator('button',{hasText:'기준으로 저장'}).click();await wait(700);ok('직접 정한 기준',/직접 정한 기준/.test(await card.innerText()));await p.evaluate(()=>document.querySelectorAll('dialog[open]').forEach(d=>d.close()));
  let g=await reply(`웃었다.\n\n${plan('same','cafe, rain')}`);ok('고친 옷으로 이어짐',/blue dress/.test(text(g)));g=await reply(`또 웃었다.\n\n${plan('same','cafe, rain')}`);ok('그다음부터는 자동으로 이어짐',/blue dress/.test(text(g)));
  // 큰 그림 보기 → 이어 그리기 기준으로 (첫 그림)
  for(let k=0;k<2&&!await p.locator('dialog.ap2-viewer').count();k++){await p.evaluate(()=>document.querySelector('#chat .ap2-image-open').scrollIntoView({block:'center'}));await p.locator('#chat .ap2-image-open').first().click();await wait(600);}
  await p.locator('dialog.ap2-viewer').getByRole('button',{name:'더 보기'}).click();await wait(300);await p.getByText('이어 그리기 기준으로').last().click();await wait(600);ok('고른 그림의 값으로 열림',/black coat/.test(await top().locator('textarea').nth(1).inputValue())&&await top().locator('input').first().inputValue()==='비 오는 카페');await top().locator('button',{hasText:'기준으로 저장'}).click();await wait(700);
  g=await reply(`손을 흔들었다.\n\n${plan('same','cafe, rain')}`);ok('고른 그림부터 이어짐',/black coat/.test(text(g)));
  // 끄기
  await p.evaluate(()=>document.querySelectorAll('#ap2-wand .list-group-item')[0].click());await wait(600);await card.locator('input[type=checkbox]').evaluate(x=>x.click());await wait(300);ok('끄면 줄이 숨고 저장됨',!await card.locator('.ap2-plus-link-row').isVisible()&&await p.evaluate(()=>SillyTavern.getContext().extensionSettings.autopic2_scene_link===false));ok('AI 요청 0',await asks()===0);
 }
 ok('오류 없음',!errors.length,errors.join(' / ').slice(0,300));await S.close();console.log(bad?`실패 ${bad}`:'모두 통과');process.exit(bad?1:0);
})().catch(e=>{console.log('ERR',e.message.slice(0,600));process.exit(1);});
