// 55차 삽화 속 인물 저장. node st-save-person.cjs [make|panels|scope|rows] <폴더>  (가짜 AI · 가짜 그림, 안라스 0)
const {open}=require('./st-lib.cjs');const part=process.argv[2]??'make',out=process.argv[3]??'.';
let bad=0;const ok=(name,pass,more='')=>{if(!pass)bad++;console.log(`${pass?'OK':'FAIL'} ${name}${more!==''?` · ${typeof more==='string'?more:JSON.stringify(more)}`:''}`);};
(async()=>{
 const S=await open(),{p,st}=S,errors=[];p.on('pageerror',e=>errors.push(e.message));const wait=t=>p.waitForTimeout(t);let uploads=0;p.on('request',r=>{if(/images\/upload|\/vertex|user\/images.*analy/.test(r.url()))uploads++;});
 const D='dialog.ap2-plus-person',val=key=>p.locator(`${D} [data-key=${key}]`).inputValue(),set=(key,v)=>p.fill(`${D} [data-key=${key}]`,v);
 const lib=where=>p.evaluate(async where=>{const m=await import(X+'src/addon/host.mjs');return structuredClone(m.host.api.visualSettings(where).library??[]);},where);
 const press=(text,root=D)=>p.locator(`${root} button`,{hasText:text}).last().click();
 const openJob=job=>p.evaluate(async job=>{document.querySelectorAll('dialog[open]').forEach(d=>d.close());const m=await import(X+'src/addon/save-person.mjs');m.openSavePerson(job);},job).then(()=>wait(250));
 const people=list=>p.evaluate(async list=>{const m=await import(X+'src/addon/host.mjs');const s=m.host.settings();m.host.saveSettings({...s,library:list});},list).then(()=>wait(200));
 const lucas={id:'p1',name:'서연',appearance:'girl, black hair',outfit:'grey coat',negative:'',player:false,profiles:[]};
 if(part==='make'){
  await people([lucas]);
  await p.evaluate(()=>{window.aiReply=JSON.stringify({scenes:[{camera:'from side',size:'portrait',prompt:'2girls, cafe, night',after:1,characters:[{id:'p1',name:'서연',action:'girl, smiling, holding umbrella',x:.3,y:.5},{name:'카페 직원',appearance:'girl, blonde hair, brown eyes',outfit:'white shirt, black apron',action:'girl, upper body, smile, looking at viewer, speech bubble, Text: 어서 오세요',negative:'hat',x:.7,y:.5}]}]});return put('서연이 카페에 들어왔다.\n\n직원이 웃었다.',[]);});await wait(500);
  await p.evaluate(()=>document.querySelectorAll('#ap2-wand .list-group-item')[1].click());await p.waitForSelector('dialog[open] footer');await p.locator('dialog[open] footer button',{hasText:'생성'}).click();await wait(4000);
  ok('그림 1장',st.gens.length===1,st.gens.length);
  const made=await p.evaluate(()=>{const v=Object.values(SillyTavern.getContext().chat[0].extra.autopic2.views)[0];return v.slots[0]?.versions[0];});
  ok('합치기 전 값이 남음',made?.plainScene.characters[1].plusLook?.look==='girl, blonde hair, brown eyes'&&made.plainScene.characters[1].plusLook.outfit==='white shirt, black apron',made?.plainScene.characters[1]);
  for(let i=0;i<2&&!await p.locator('dialog.ap2-viewer').count();i++){await p.evaluate(()=>document.querySelector('#chat .ap2-image-open').click());await wait(500);} /* 터치: 첫 누름은 도구 표시 */await wait(900);
  await p.locator('dialog.ap2-viewer').last().getByRole('button',{name:'더 보기'}).click();await wait(300);await p.screenshot({path:`${out}/person-menu.png`});
  await p.locator('dialog.ap2-viewer').last().getByRole('button',{name:'인물로 저장'}).click();await p.waitForSelector(D);await wait(300);
  ok('아직 없는 인물부터',await val('name')==='카페 직원'&&await val('appearance')==='girl, blonde hair, brown eyes'&&await val('outfit')==='white shirt, black apron'&&await val('negative')==='hat',[await val('name'),await val('appearance'),await val('outfit'),await val('negative')]);
  const t=(await p.locator(D).innerText()).replace(/\s+/g,' ');ok('등록 여부 표시',/서연 · 등록됨/.test(t)&&!/어서 오세요/.test(t));
  await p.screenshot({path:`${out}/person-form.png`});ok('가로로 안 넘침',await p.evaluate(D=>{const d=document.querySelector(D);return d.scrollWidth<=d.clientWidth;},D));
  const before=JSON.stringify(made);await set('name','유진');await press('새 인물로 저장');await wait(300);
  const ask=p.locator('dialog[open]').last();ok('캐릭터 목록이 없으면 물어봄',/함께 담을까요/.test(await ask.innerText())&&/1명 \+ 이 인물/.test(await ask.innerText()));await ask.locator('button',{hasText:'+ 이 인물'}).click();await wait(700);
  const c=await lib('character');ok('캐릭터 범위에 저장',c.length===2&&c[1].name==='유진'&&c[1].negative==='hat'&&c[1].outfit==='white shirt, black apron',c.map(x=>x.name));ok('전체 목록은 그대로',(await lib('account')).length===1);
  ok('그림 기록은 그대로',await p.evaluate(()=>JSON.stringify(Object.values(SillyTavern.getContext().chat[0].extra.autopic2.views)[0].slots[0].versions[0]))===before);
  ok('모두 저장하면 창이 닫힘',await p.locator(D).count()===0);
  // AI로 다시 쓰기에 새 값이 섞이지 않는지
  const sent=await p.evaluate(async()=>{const m=await import(X+'src/prompts.mjs');const v=Object.values(SillyTavern.getContext().chat[0].extra.autopic2.views)[0].slots[0].versions[0];return m.renderAnalysis({world:'',library:[],history:[],blocks:[],direction:''},(await import(X+'src/addon/host.mjs')).host.settings(),[v.plainScene]);});ok('AI 요청에는 안 들어감',!/plusLook/.test(sent)&&/blonde hair/.test(sent));
  ok('AI 요청은 그리기 1번뿐',await p.evaluate(()=>window.asks.length)===1&&uploads===0,uploads);
 }
 if(part==='panels'){
  const ch=(name,look,outfit,x={})=>({name,prompt:[look,outfit,'standing, smile'].filter(Boolean).join(', '),negative:'',x:.5,y:.5,plusLook:{look,outfit},...x});
  const job={id:'j1',config:{},pageScene:{prompt:'street',characters:[],page:{panels:[{text:'a',characters:[ch('민지','girl, red hair','school uniform')]},{text:'b',characters:[ch('민지','girl, red hair','raincoat'),ch('','boy, short hair','suit')]},{text:'c',characters:[ch('민지','girl, red hair','school uniform'),ch('','girl, ponytail','dress')]}]}}};
  await openJob(job);let t=(await p.locator(D).innerText()).replace(/\s+/g,' ');ok('사람마다 하나로 묶고 이름 없는 둘은 따로',/민지 이름 없는 인물 1 이름 없는 인물 2/.test(t),t.slice(0,160));
  const options=await p.locator(`${D} select option`).allInnerTexts();ok('칸마다 다른 모습',options.includes('1 · 3칸')&&options.includes('2칸'),options);
  await p.locator(`${D} select`).first().selectOption('1');await wait(200);ok('2칸 모습 고르기',await val('outfit')==='raincoat');await p.screenshot({path:`${out}/person-panels.png`});
  await p.locator(`${D} .ap2-chip-button`,{hasText:'이름 없는 인물 1'}).click();await wait(200);ok('고른 사람으로 바뀜',await val('appearance')==='boy, short hair');
  await press('새 인물로 저장');await wait(300);ok('이름이 없으면 저장 안 함',(await lib('character')).length===0&&/이름을 적어/.test((await p.evaluate(()=>window.toasts)).join()));
  await p.locator(`${D} .ap2-chip-button`,{hasText:'민지'}).click();await wait(150);ok('고치던 값이 남음',await val('outfit')==='raincoat');await press('새 인물로 저장');await wait(600);
  ok('고른 사람 · 고른 칸만 저장',(await lib('character')).map(x=>`${x.name}/${x.outfit}`).join()==='민지/raincoat',await lib('character'));ok('다음 사람으로',await p.locator(D).count()===1&&await val('appearance')==='boy, short hair');
  // 합쳐진 예전 기록
  await openJob({id:'old',config:{},plainScene:{prompt:'x',characters:[{name:'점원',prompt:'girl, blonde hair, black apron, smile, speech bubble, Text: 안녕',negative:'',x:.5,y:.5}]}});
  ok('예전 그림은 낱말로 먼저 채우고 태그를 보여 줌',await val('appearance')==='girl, blonde hair'&&await val('outfit')==='black apron'&&await p.locator(`${D} .ap2-plus-person-tags[open]`).count()===1,[await val('appearance'),await val('outfit')]);
  const chip=text=>p.locator(`${D} .ap2-plus-person-tags .ap2-chip-button`,{hasText:text});ok('들어간 태그가 눌려 보임',await chip('blonde hair').getAttribute('aria-pressed')==='true'&&await chip('smile').getAttribute('aria-pressed')==='false');await p.screenshot({path:`${out}/person-guess.png`});await chip('girl').click();await chip('blonde hair').click();await chip('black apron').click();ok('누르면 빠짐',await val('appearance')===''&&await val('outfit')==='');await chip('girl').click();await chip('blonde hair').click();await p.locator(`${D} .ap2-plus-person-tags .ap2-segment`,{hasText:'복장에'}).click();await chip('black apron').click();await chip('smile').click();await chip('smile').click();
  ok('태그를 눌러 나눠 넣기',await val('appearance')==='girl, blonde hair'&&await val('outfit')==='black apron',[await val('appearance'),await val('outfit')]);ok('대사는 태그에 없음',await chip('안녕').count()===0);await p.screenshot({path:`${out}/person-old.png`});
  await openJob({id:'none',config:{},scene:{prompt:'forest, no humans',characters:[]}});ok('인물 기록이 없으면 까닭과 빈칸',/인물 기록이 없습니다/.test(await p.locator(D).innerText())&&await val('name')==='');
  await openJob({id:'plain'});ok('장면 기록이 아예 없어도 열림',await val('appearance')==='');
  // 나중에 프롬프트에서 지운 태그
  await openJob({id:'ed',config:{},plainScene:{prompt:'x',characters:[{name:'점원',prompt:'girl, blonde hair, smile',negative:'',plusLook:{look:'girl, blonde hair, glasses',outfit:'apron'}}]}});ok('고쳐서 지운 태그는 빠짐',await val('appearance')==='girl, blonde hair'&&await val('outfit')==='');
 }
 if(part==='scope'){
  const job=(name,look='girl, blonde hair',outfit='apron')=>({id:'j',config:{},plainScene:{prompt:'x',characters:[{name,prompt:`${look}, ${outfit}, smile`,negative:'',plusLook:{look,outfit}}]}});
  const seg=text=>p.locator(`${D} .ap2-segment`,{hasText:text}).click();
  await people([{...lucas,folder:'주연',profiles:[{id:'a',name:'교복',condition:'',appearance:'',outfit:'uniform'}]}]);
  await openJob(job('서연','girl, black hair','red dress'));ok('등록된 인물은 다른 외형으로',await p.locator(`${D} [data-key=title]`).count()===1);await seg('계정 전체');await wait(150);await set('title','드레스');await p.screenshot({path:`${out}/person-look.png`});await press('다른 외형으로 추가');await wait(500);
  let a=await lib('account');ok('외형 프로필 추가',a[0].profiles.length===2&&a[0].profiles[1].outfit==='red dress'&&a[0].outfit==='grey coat',a[0].profiles.map(x=>x.name));
  await openJob(job('서연','girl, brown hair','red dress'));await seg('계정 전체');await seg('새 인물');await press('새 인물로 저장');await wait(300);let ask=p.locator('dialog[open]').last();ok('같은 이름은 지금 값과 함께 물음',/black hair/.test(await ask.innerText()));
  await ask.locator('button',{hasText:'취소'}).click();await wait(300);ok('취소하면 그대로',(await lib('account'))[0].appearance==='girl, black hair'&&await p.locator(D).count()===1);
  await press('새 인물로 저장');await wait(300);await p.locator('dialog[open]').last().locator('button',{hasText:'덮어쓰기'}).click();await wait(500);a=await lib('account');ok('덮어써도 프로필 · 폴더는 남음',a[0].appearance==='girl, brown hair'&&a[0].profiles.length===2&&a[0].folder==='주연'&&a[0].id==='p1',a[0]);
  await openJob(job('점원'));await seg('현재 채팅');await press('새 인물로 저장');await wait(300);await p.locator('dialog[open]').last().locator('button',{hasText:'이 인물만'}).click();await wait(600);ok('채팅에 새 목록으로',(await lib('chat')).map(x=>x.name).join()==='점원');
  await openJob(job('손님'));ok('채팅 전용 목록을 쓰면 채팅이 기본',await p.locator(`${D} .ap2-segment[aria-checked=true]`,{hasText:'현재 채팅'}).count()===1);await seg('계정 전체');await wait(150);ok('안 보이는 범위면 알려 줌',/이 채팅에 나오지 않습니다/.test(await p.locator(D).innerText()));
  await p.locator(`${D} button`,{hasText:'폴더에 넣기'}).click();await wait(300);await p.locator('dialog[open]').last().locator('button',{hasText:'주연'}).click();await wait(300);await press('새 인물로 저장');await wait(500);a=await lib('account');ok('폴더에 저장',a.find(x=>x.name==='손님')?.folder==='주연',a.map(x=>x.name));
  await people(Array.from({length:100},(_,i)=>({id:`n${i}`,name:`인물${i}`,appearance:'girl',outfit:'',negative:'',player:false,profiles:[]})));await openJob(job('초과'));await seg('계정 전체');await press('새 인물로 저장');await wait(400);ok('100명 한도',(await lib('account')).length===100&&/100명까지/.test((await p.evaluate(()=>window.toasts)).join()));
  await people([{...lucas,profiles:Array.from({length:10},(_,i)=>({id:`q${i}`,name:`외형${i}`,condition:'',appearance:'',outfit:'x'}))}]);await openJob(job('서연'));await seg('계정 전체');await press('다른 외형으로 추가');await wait(400);ok('외형 10개 한도',(await lib('account'))[0].profiles.length===10&&/이미 10개/.test((await p.evaluate(()=>window.toasts)).join()));
  // 여는 사이 채팅이 바뀐 경우
  await openJob(job('늦은이'));await p.evaluate(async()=>{const m=await import(X+'src/addon/host.mjs');m.host.api.contextKey=()=>'other';});await press('새 인물로 저장');await wait(400);ok('채팅이 바뀌면 저장 안 함',/채팅이 바뀌/.test((await p.evaluate(()=>window.toasts)).join()));
 }
 if(part==='rows'){
  await people([lucas,{...lucas,id:'p2',name:'민지'}]);await p.evaluate(()=>document.querySelectorAll('#ap2-wand .list-group-item')[0].click());await p.waitForSelector('dialog[open] .ap2-nav-item');await p.locator('dialog[open] .ap2-nav-item[data-page=characters]').click();await wait(600);
  const P='dialog[open] .ap2-page[data-page=characters]',card=i=>p.locator(`${P} .ap2-stack>details.ap2-character`).nth(i);
  await p.locator(`${P} button`,{hasText:'인물 추가'}).click();await wait(300);ok('이름 없는 칸 안내',/이름을 적으면 저장됩니다/.test(await card(0).locator('summary').first().innerText()));await card(0).locator('textarea').first().fill('girl, white hair'); /* 66차: 새 칸은 맨 위 */
  await card(1).locator('summary').first().click();await card(1).locator('textarea').nth(1).fill('blue coat');await wait(700);ok('이름 없는 칸이 있어도 다른 인물은 저장',(await lib('account')).map(x=>`${x.name}/${x.outfit}`).join()==='서연/blue coat,민지/grey coat',await lib('account').then(x=>x.length));
  await card(1).locator('input[type=text]').first().fill('');await wait(700);ok('이름을 지우는 중이어도 인물이 안 사라짐',(await lib('account')).map(x=>x.name).join()==='서연,민지');await card(1).locator('input[type=text]').first().fill('서연이');await wait(700);ok('새 이름으로 저장',(await lib('account')).map(x=>x.name).join()==='서연이,민지');
  // 작성 중인 칸을 둔 채 밖에서 저장
  await p.evaluate(async()=>{const s=await import(X+'src/addon/people-store.mjs'),h=await import(X+'src/addon/host.mjs');await s.savePeople({api:h.host.api,where:'account',people:[{name:'유진',appearance:'girl, blonde hair',outfit:'apron',negative:''}]});});await wait(700);
  ok('밖에서 저장한 인물이 들어감',(await lib('account')).map(x=>x.name).join()==='서연이,민지,유진',(await lib('account')).map(x=>x.name));const rows=await p.locator(`${P} .ap2-stack>details.ap2-character`).count();ok('작성 중이던 칸도 남음',rows===4,rows);
  const blank=p.locator(`${P} .ap2-stack>details.ap2-character`,{hasText:'이름을 적으면'}).first();ok('적던 내용 그대로',await blank.locator('textarea').first().inputValue()==='girl, white hair');await blank.locator('input[type=text]').first().fill('하린');await wait(800);ok('이름을 적으면 함께 저장',(await lib('account')).map(x=>x.name).sort().join()===['서연이','민지','유진','하린'].sort().join(),(await lib('account')).map(x=>x.name));
 }
 ok('오류 없음',!errors.length,errors.join(' / ').slice(0,300));await S.close();console.log(bad?`실패 ${bad}`:'모두 통과');process.exit(bad?1:0);
})().catch(e=>{console.log('ERR',e.message);process.exit(1);});
