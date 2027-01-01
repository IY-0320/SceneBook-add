// 56차 봇카드의 외형 태그. node st-card-people.cjs [share|edit|modes|safe] <폴더>  (가짜 AI, 안라스 0)
const {open}=require('./st-lib.cjs');const fs=require('fs');const part=process.argv[2]??'share',out=process.argv[3]??'.';
let bad=0;const ok=(name,pass,more='')=>{if(!pass)bad++;console.log(`${pass?'OK':'FAIL'} ${name}${more!==''?` · ${typeof more==='string'?more:JSON.stringify(more)}`:''}`);};
(async()=>{
 const S=await open(),{p,st}=S,errors=[];p.on('pageerror',e=>errors.push(e.message));const wait=t=>p.waitForTimeout(t);const B='#scenebook_add_card';
 await p.evaluate(()=>{const C=()=>SillyTavern.getContext();
  window.api=(url,body)=>fetch('/api/characters/'+url,{method:'POST',headers:C().getRequestHeaders(),body:JSON.stringify(body)});
  window.make=async(name,tags)=>{const f=new FormData();for(const[k,v]of Object.entries({ch_name:name,description:`${name} 설명`,first_mes:'안녕',extensions:JSON.stringify(tags===undefined?{}:{scenebook_add:tags})}))f.append(k,v);const h=C().getRequestHeaders();delete h['Content-Type'];const r=await fetch('/api/characters/create',{method:'POST',headers:h,body:f});const a=await r.text();await C().getCharacters();return a;};
  window.at=avatar=>C().characters.findIndex(x=>x.avatar===avatar);window.go=async avatar=>{await C().selectCharacterById(at(avatar));await w(1500);};
  window.disk=async avatar=>(await(await api('get',{avatar_url:avatar})).json()).data.extensions.scenebook_add??null;
  window.kill=async avatar=>{await api('delete',{avatar_url:avatar,delete_chats:true});await C().getCharacters();};
  window.lib=async where=>{const m=await import(X+'src/addon/host.mjs');return structuredClone(m.host.api.visualSettings(where).library??[]);};});
 const made=[];const make=async(name,tags)=>{const a=await p.evaluate(([n,t])=>make(n,t),[name,tags]);made.push(a);return a;},go=a=>p.evaluate(a=>go(a),a),lib=w=>p.evaluate(w=>lib(w),w),disk=a=>p.evaluate(a=>disk(a),a),toasts=()=>p.evaluate(()=>window.toasts.join('\n'));
 const tags={v:1,appearance:'girl, black hair, bob cut',outfit:'black coat',negative:'glasses'};
 try{
 if(part==='share'){ // 새 카드에 적기 → 만들기 → PNG·JSON 내보내기 → 지우고 가져오기 → 채팅 열면 등록
  await p.evaluate(()=>{document.querySelector('#rightNavDrawerIcon').click();});await wait(600);await p.evaluate(()=>document.querySelector('#rm_button_create').click());await wait(600);
  ok('새 캐릭터 창에 칸이 있음',await p.locator(B).count()===1&&await p.evaluate(B=>document.querySelector(B).previousElementSibling.id,B)==='descriptionWrapper');
  await p.fill('#character_name_pole','하린');await p.fill('#description_textarea','비 오는 날 카페에 앉아 있다.');await p.locator(`${B} summary`).click();
  for(const k of ['appearance','outfit','negative'])await p.fill(`${B} [data-sb=${k}]`,tags[k]);
  await p.locator(B).scrollIntoViewIfNeeded();await wait(200);await p.screenshot({path:`${out}/card-edit.png`});
  const box=await p.evaluate(B=>{const b=document.querySelector(B),r=b.getBoundingClientRect();return[r.left>=0,r.right<=innerWidth,b.scrollWidth<=b.clientWidth];},B);ok('화면 밖으로 안 넘침',box.every(Boolean),box);
  await p.evaluate(()=>document.querySelector('#create_button').click());await p.waitForFunction(()=>SillyTavern.getContext().characters.some(x=>x.name==='하린'));await wait(1200);
  const a=await p.evaluate(()=>SillyTavern.getContext().characters.find(x=>x.name==='하린').avatar);made.push(a);ok('만든 카드에 저장됨',(await disk(a))?.outfit==='black coat',await disk(a));
  ok('설명에는 안 섞임',await p.evaluate(async a=>(await(await api('get',{avatar_url:a})).json()).description,a)==='비 오는 날 카페에 앉아 있다.');
  await p.evaluate(()=>document.querySelector('#rm_button_back')?.click());await wait(300);await p.evaluate(()=>document.querySelector('#rm_button_create').click());await wait(500);ok('다음 새 카드는 빈칸',await p.locator(`${B} [data-sb=appearance]`).inputValue()==='');
  const files={};for(const format of ['png','json']){
   const data=await p.evaluate(async([a,format])=>{const r=await api('export',{format,avatar_url:a});return[...new Uint8Array(await r.arrayBuffer())];},[a,format]);const file=`${out}/share-${process.pid}.${format}`;fs.writeFileSync(file,Buffer.from(data));files[format]=file;}
  await p.evaluate(a=>kill(a),a);
  for(const format of ['png','json']){const file=files[format];const before=await p.evaluate(()=>SillyTavern.getContext().characters.map(x=>x.avatar));
   await p.setInputFiles('#character_import_file',file);await p.waitForFunction(n=>SillyTavern.getContext().characters.length>n,before.length,{timeout:15000});await wait(1000);fs.unlinkSync(file);
   const got=await p.evaluate(b=>SillyTavern.getContext().characters.map(x=>x.avatar).find(x=>!b.includes(x)),before);made.push(got);
   ok(`${format} 공유에 태그가 따라감`,(await disk(got))?.appearance===tags.appearance);await p.evaluate(()=>{delete SillyTavern.getContext().extensionSettings.autopic2_card_seen;});
   await go(got);await wait(700);const c=await lib('character');ok(`${format} 카드로 채팅을 열면 인물 등록`,c.length===1&&c[0].name==='하린'&&c[0].negative==='glasses'&&!c[0].player,c);
  }
  ok('알림',/카드에 적힌 “하린”의 외형 태그를/.test(await toasts()));
 }
 if(part==='edit'){ // 있는 카드 고치기
  const a=await make('민지'),b=await make('지우',tags);await go(a);await p.evaluate(()=>{document.querySelector('#rightNavDrawerIcon').click();});await wait(500);await p.evaluate(()=>document.querySelector('#rm_button_selected_ch').click());await wait(500);
  await p.locator(`${B} summary`).click();await p.fill(`${B} [data-sb=appearance]`,'girl, red hair');await wait(1300);ok('있는 카드에 저장',(await disk(a))?.appearance==='girl, red hair');
  // 적자마자 다른 캐릭터로
  await p.locator(`${B} [data-sb=outfit]`).evaluate(x=>{x.value='raincoat';x.dispatchEvent(new Event('input',{bubbles:true}));});await go(b);await wait(900);
  ok('적다가 옮겨도 처음 카드에 저장',(await disk(a))?.outfit==='raincoat'&&(await disk(b)).outfit==='black coat',[await disk(a),await disk(b)]);ok('옮긴 카드 값이 보임',await p.locator(`${B} [data-sb=appearance]`).inputValue()===tags.appearance);
  // 설명과 태그를 이어서 고치기(실리 저장과 겹침)
  await p.evaluate(()=>document.querySelector('#rm_button_selected_ch').click());await wait(300);await p.fill('#description_textarea','새 설명입니다');await p.fill(`${B} [data-sb=outfit]`,'blue dress');await wait(4000);
  const both=await p.evaluate(async b=>{const j=await(await api('get',{avatar_url:b})).json();return[j.description,j.data.extensions.scenebook_add?.outfit];},b);ok('설명과 태그가 둘 다 저장',both.join()==='새 설명입니다,blue dress',both);
  await p.fill(`${B} [data-sb=outfit]`,'green dress');await p.fill('#description_textarea','또 고친 설명');await wait(4000);const rev=await p.evaluate(async b=>{const j=await(await api('get',{avatar_url:b})).json();return[j.description,j.data.extensions.scenebook_add?.outfit];},b);ok('거꾸로 고쳐도 둘 다 저장',rev.join()==='또 고친 설명,green dress',rev);
  for(const k of ['appearance','outfit','negative'])await p.fill(`${B} [data-sb=${k}]`,'');await wait(1300);const empty=await disk(b);ok('비우면 태그가 사라짐',!empty?.appearance&&!empty?.outfit&&!empty?.negative,empty);
 }
 if(part==='modes'){
  const own={id:'x1',name:'지우',appearance:'boy, short hair',outfit:'suit',negative:'',player:false,profiles:[]},other={...own,id:'x2',name:'서연'};
  const a=await make('지우',tags);await p.evaluate(async list=>{const m=await import(X+'src/addon/host.mjs');m.host.saveSettings({...m.host.settings(),library:list});},[own]);
  await go(a);ok('이미 있는 이름은 안 건드림',(await lib('account'))[0].appearance==='boy, short hair'&&!await p.evaluate(async()=>(await import(X+'src/addon/host.mjs')).host.api.hasVisualOverride('character')));
  const b=await make('하나',tags);await p.evaluate(async list=>{const m=await import(X+'src/addon/host.mjs');m.host.saveSettings({...m.host.settings(),library:list});},[other]);await go(b);let c=await lib('character');ok('전체 목록의 인물도 함께 남음',c.map(x=>x.name).sort().join()==='서연,하나',c.map(x=>x.name));ok('전체 목록은 그대로',(await lib('account')).map(x=>x.name).join()==='서연');
  await p.evaluate(async()=>{const h=(await import(X+'src/addon/host.mjs')).host;h.api.saveVisual({...h.api.visualSettings('character'),library:[]},'character');});await go(a);await go(b);ok('지운 인물이 되살아나지 않음',(await lib('character')).length===0,await lib('character'));
  // 묻기 · 직접
  await p.evaluate(()=>{SillyTavern.getContext().extensionSettings.autopic2_people_import={card:'ask'};});const d=await make('보라',tags);await go(d);await wait(300);const ask=p.locator('dialog[open]').last();ok('등록 전 확인',/등록할까요/.test(await ask.innerText()));await p.screenshot({path:`${out}/card-ask.png`});await ask.locator('button',{hasText:'취소'}).click();await wait(300);ok('취소하면 등록 안 함',!(await lib('character')).some(x=>x.name==='보라'));
  await go(a);await go(d);ok('같은 카드는 다시 안 물음',await p.locator('dialog[open]').count()===0);
  await p.evaluate(()=>{SillyTavern.getContext().extensionSettings.autopic2_people_import={card:'manual'};});const e=await make('다솜',tags);await go(e);ok('직접이면 가만히',!(await lib('character')).some(x=>x.name==='다솜')&&await p.locator('dialog[open]').count()===0);
  // 인물 탭에서 직접 가져오기 + 설정
  await p.evaluate(()=>document.querySelectorAll('#ap2-wand .list-group-item')[0].click());await p.waitForSelector('dialog[open] .ap2-nav-item');await p.locator('dialog[open] .ap2-nav-item[data-page=characters]').click();await wait(600);const P='dialog[open] .ap2-page[data-page=characters]';
  await p.locator(`${P} summary`,{hasText:'인물 불러오기'}).click();await p.locator(`${P} [data-plus-import=card]`).selectOption('auto');await p.locator(`${P} [data-plus-import=card]`).scrollIntoViewIfNeeded();await wait(300);await p.screenshot({path:`${out}/card-mode.png`});ok('설정이 저장됨',await p.evaluate(()=>SillyTavern.getContext().extensionSettings.autopic2_people_import.card)==='auto');
  const n=await p.evaluate(()=>window.asks.length);await p.locator(`${P} button`,{hasText:'캐릭터 카드에서'}).first().click();await wait(400);await p.screenshot({path:`${out}/card-menu.png`});await p.locator('button',{hasText:'다솜 · 카드의 외형 태그'}).last().click();await wait(600);
  const dlg=p.locator('dialog[open]').last();if(/새 목록/.test(await dlg.innerText())&&await dlg.locator('button',{hasText:'더하기'}).count())await dlg.locator('button',{hasText:'더하기'}).click();await wait(600);
  const all=[...await lib('character'),...await lib('account')];ok('카드 태그를 AI 없이 가져옴',all.some(x=>x.name==='다솜'&&x.outfit==='black coat')&&await p.evaluate(()=>window.asks.length)===n,all.map(x=>x.name));
  ok('설정 백업에 담김',await p.evaluate(async()=>(await import(X+'src/addon/backup.mjs')).addonBackup().autopic2_people_import?.card)==='auto');
 }
 if(part==='safe'){ // 남이 만든 이상한 카드
  const long='x'.repeat(9000);
  for(const[name,value]of [['가',null],['나','글자'],['다',[1,2]],['라',{appearance:{a:1},outfit:5}],['마',{negative:'only'}],['바',{appearance:'   ',outfit:''}]]){const a=await make(name,value);await go(a);ok(`이상한 값은 무시: ${JSON.stringify(value)}`,!await p.evaluate(async()=>(await import(X+'src/addon/host.mjs')).host.api.hasVisualOverride('character')));}
  const a=await make('사',{appearance:`girl,\n<img src=x onerror="window.hacked=1">${long}`,outfit:'coat',library:[{name:'z'}],extra:'x'});await go(a);const c=await lib('character');ok('길이를 지키고 아는 칸만',c.length===1&&c[0].appearance.length<=4000&&!/\n/.test(c[0].appearance)&&!('extra'in c[0]),[c[0]?.appearance.length,Object.keys(c[0]??{})]);
  await p.evaluate(()=>document.querySelectorAll('#ap2-wand .list-group-item')[0].click());await p.waitForSelector('dialog[open] .ap2-nav-item');await p.locator('dialog[open] .ap2-nav-item[data-page=characters]').click();await wait(700);ok('카드의 HTML이 실행되지 않음',await p.evaluate(()=>!window.hacked));
  await p.evaluate(()=>document.querySelectorAll('dialog[open]').forEach(d=>d.close()));
  const plain=await make('아');await go(plain);ok('태그 없는 카드는 아무 일도 없음',!/“아”/.test(await toasts()));
  // 빨리 옮겨 다니기
  const f1=await make('자',tags),f2=await make('차',tags);await p.evaluate(async([x,y])=>{const c=SillyTavern.getContext();await c.selectCharacterById(at(x));await c.selectCharacterById(at(y));await w(2000);},[f1,f2]);ok('빨리 옮겨도 그 캐릭터 것만',(await lib('character')).map(x=>x.name).join()==='차',(await lib('character')).map(x=>x.name));
 }
 ok('AI · 그림 요청 0',await p.evaluate(()=>window.asks.length)===0&&st.gens.length===0);
 }finally{for(const a of new Set(made))await p.evaluate(a=>api('delete',{avatar_url:a,delete_chats:true}),a).catch(()=>{});}
 ok('오류 없음',!errors.length,errors.join(' / ').slice(0,300));await S.close();console.log(bad?`실패 ${bad}`:'모두 통과');process.exit(bad?1:0);
})().catch(e=>{console.log('ERR',e.message.slice(0,600));process.exit(1);});
