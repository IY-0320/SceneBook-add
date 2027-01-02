// 50차: 저장이 다른 채팅을 덮지 않는지 · 업데이트 새로고침이 그림을 기다리는지 · 범위 이동 뒤 빈 목록 · 말풍선 그림 파일이 없을 때 원본
// 쓰는 법: node st-deep-fix.cjs [save|reload|move|letter]  (없으면 모두)
const {chromium}=require('playwright');
const only=process.argv[2]||'',run=n=>!only||only===n;let bad=0;
const ok=(name,pass,info='')=>{if(!pass)bad++;console.log(pass?'OK  ':'FAIL',name,info);};
(async()=>{const b=await chromium.launch();
const open=async()=>{
 const p=await (await b.newContext({viewport:{width:400,height:850},hasTouch:true,isMobile:true})).newPage();const st={draws:0,slow:0,navs:0,saves:[]};
 p.on('pageerror',e=>{if(!/Internal S/.test(e.message)){bad++;console.log('PAGEERROR',e.message);}});
 await p.route('**/api/plugins/autopic2/health',r=>r.fulfill({json:{version:'0.5.3',models:{},hasKey:true}}));await p.route('**/api/plugins/autopic2/jobs',r=>r.fulfill({json:{jobs:[]}}));
 await p.route('**/api/plugins/autopic2/generate',async r=>{const x=r.request().postDataJSON();st.draws++;await new Promise(q=>setTimeout(q,st.slow));await r.fulfill({json:{id:x.id,url:'/user/images/autopic2/22222222-2222-4222-8222-222222222222.png',status:'done',created:new Date().toISOString(),scene:x.scene,config:x.config,seed:7}}).catch(()=>{});});
 const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==','base64');
 await p.route('**/user/images/autopic2/**',r=>/7777/.test(r.request().url())?r.fulfill({status:404,body:''}):r.fulfill({contentType:'image/png',body:png}));
 await p.goto('http://127.0.0.1:8000/');await p.waitForFunction(()=>window.SillyTavern?.getContext?.()?.characters?.length>0,null,{timeout:60000});await p.waitForTimeout(1500);
 await p.evaluate(async()=>{window.w=t=>new Promise(r=>setTimeout(r,t));window.X='/scripts/extensions/third-party/SceneBook-add/';const c=SillyTavern.getContext();await c.selectCharacterById(0);await w(1200);
  window.core=await import(X+'plugin/core.mjs');Object.assign(c.extensionSettings.autopic2,{placement:'inline',pageFormat:'single',model:'nai-diffusion-5-full',automatic:'off',photos:'off'});
  window.job=(id,o={})=>({id,url:'/user/images/autopic2/11111111-1111-4111-8111-111111111111.png',status:'done',created:new Date().toISOString(),scene:{title:id,prompt:id,after:1,characters:[]},config:{width:832,height:1216,model:'nai-diffusion-5-full'},seed:1,...o});
  window.put=async versions=>{const c=SillyTavern.getContext(),mes='첫 문단.\n\n둘째 문단.';c.chat.splice(0,c.chat.length,{name:c.name2,is_user:false,is_system:false,send_date:new Date().toISOString(),mes,swipes:[mes],swipe_id:0,swipe_info:[{extra:{}}],extra:{autopic2:{schema:1,id:'x',views:{[core.sourceKey(mes,0)]:{source:mes,draft:[],slots:[{id:'s0',anchor:{index:1,quote:'첫 문단.'},versions,selected:0}]}}}}});await c.saveChat();await c.reloadCurrentChat();await w(1200);};});
 return{p,st};};
const parts=[];
if(run('save'))parts.push((async()=>{const {p,st}=await open();
 await p.evaluate(async()=>{const c=SillyTavern.getContext(),ch=c.characters[c.characterId];
  await fetch('/api/chats/save',{method:'POST',headers:c.getRequestHeaders(),body:JSON.stringify({ch_name:ch.name,file_name:'chat-B',avatar_url:ch.avatar,force:true,chat:[{chat_metadata:{integrity:'b'}},...Array.from({length:12},(_,i)=>({name:'x',is_user:!!(i%2),mes:'대화 '+i,extra:{}}))]})});
  await fetch('/api/chats/save',{method:'POST',headers:c.getRequestHeaders(),body:JSON.stringify({ch_name:ch.name,file_name:'chat-A',avatar_url:ch.avatar,force:true,chat:[{chat_metadata:{integrity:'a'}},{name:ch.name,is_user:false,mes:'첫 문단.',extra:{}}]})});await c.openCharacterChat('chat-A');await w(800);await put([job('v1'),job('v2'),job('v3')]);});
 await p.route('**/api/chats/save',async r=>{await new Promise(q=>setTimeout(q,1200));await r.continue();});await p.route('**/api/chats/get',async r=>{const res=await r.fetch();await new Promise(q=>setTimeout(q,500));await r.fulfill({response:res});});
 const n=await p.evaluate(async()=>{const next=()=>document.querySelector('#chat .mes[mesid="0"] .ap2-image-navigation button:last-child').click();next();await w(900);next();await w(250);await SillyTavern.getContext().openCharacterChat('chat-B');await w(2500);
  const c=SillyTavern.getContext(),ch=c.characters[c.characterId];return[c.chat.length,(await (await fetch('/api/chats/get',{method:'POST',headers:c.getRequestHeaders(),body:JSON.stringify({ch_name:ch.name,file_name:'chat-B',avatar_url:ch.avatar})})).json()).length-1];});
 ok('저장 중 다른 채팅을 열어도 그 채팅 파일이 그대로',n[0]===12&&n[1]===12,n.join('/'));})());
if(run('reload'))parts.push((async()=>{const {p,st}=await open();await p.evaluate(()=>put([job('v1')]));st.slow=5000;
 await p.evaluate(()=>{const c=SillyTavern.getContext();void c.executeSlashCommandsWithOptions('/scenegen rainy street');});await p.waitForTimeout(1500);
 p.on('framenavigated',f=>{if(f===p.mainFrame())st.navs++;});
 await p.evaluate(async()=>{(await import(X+'index.js')).onSceneBookUpdate();});await p.waitForTimeout(2500);ok('그리는 중에는 새로고침하지 않음',st.draws===1&&!st.navs);
 const deadline=Date.now()+12000;while(!st.navs&&Date.now()<deadline)await p.waitForTimeout(300);ok('다 그린 뒤 새로고침',st.navs>0);await p.waitForTimeout(6000);
 await p.waitForFunction(()=>window.SillyTavern?.getContext?.()?.characters?.length>0,null,{timeout:60000});await p.waitForTimeout(1500);
 const n=await p.evaluate(async()=>{const c=SillyTavern.getContext();await c.selectCharacterById(0);await new Promise(r=>setTimeout(r,1500));return SillyTavern.getContext().chat.flatMap(m=>Object.values(m.extra?.autopic2?.views??{}).flatMap(v=>v.slots.flatMap(s=>s.versions))).length;});ok('새로고침 뒤 새 그림도 남음',n===2,n);})());
if(run('move'))parts.push((async()=>{const {p}=await open();
 for(const [name,world,answer] of [['세계관이 같으면 묻지 않고 해제','',null],['세계관이 다르면 물음 → 함께 해제','W','함께 해제'],['세계관이 다르면 물음 → 남기기','W',/^남기기/]]){
  await p.evaluate(async world=>{const c=SillyTavern.getContext(),a=c.extensionSettings.autopic2;a.world='';a.direction='';a.playerMode='auto';a.characterVisuals={};a.library=[];const mk=(id,name)=>({id,name,appearance:'boy',outfit:'',negative:'',player:false,profiles:[]});c.chatMetadata.autopic2={visual:{world,direction:'',playerMode:'auto',library:[mk('c1','민수'),mk('c2','지아')]}};await c.saveMetadata();
   document.querySelectorAll('dialog[open]').forEach(d=>d.close());document.dispatchEvent(new CustomEvent('scenebook-context-changed'));const s=await import(X+'src/studio.mjs');await c.executeSlashCommandsWithOptions('/scenebook').catch(()=>{});},world);
  await p.waitForTimeout(700);let d=p.locator('dialog.ap2-studio');if(!await d.count()){await p.evaluate(()=>document.querySelector('#ap2-menu-open,[id*=scenebook][class*=menu],.ap2-menu')?.click());await p.waitForTimeout(700);}
  await d.locator('.ap2-nav-item',{hasText:'인물'}).click();await p.waitForTimeout(700);const pg=d.locator('.ap2-page:not([hidden])');
  const say=p.locator('dialog[open]').last();await pg.getByRole('button',{name:'고르기'}).click();await pg.getByRole('button',{name:/전체 선택/}).click();await pg.locator('.ap2-plus-cbar').getByRole('button',{name:'다른 범위로'}).click();
  await p.locator('.ap2-action-panel:popover-open').getByRole('button',{name:'현재 캐릭터로 이동'}).click();await p.waitForTimeout(400);/* 함께 담을 인물이 0명이면 '이 인물만'을 묻지 않음 (67차) */ok('담을 인물이 없으면 묻지 않음',await say.getByRole('button',{name:/^이 .*만$/}).count()===0);
  if(answer){await say.getByRole('button',{name:answer}).click();await p.waitForTimeout(600);}
  await p.waitForTimeout(600);const r=await p.evaluate(()=>{const c=SillyTavern.getContext();return{char:Object.values(c.extensionSettings.autopic2.characterVisuals??{})[0]?.library.map(x=>x.name).join(),chat:c.chatMetadata.autopic2?.visual?.library?.length??'해제'};});
  const shown=await pg.locator('.ap2-stack>details.ap2-character>summary').allTextContents();
  const keep=answer instanceof RegExp;ok(name,r.char==='민수,지아'&&r.chat===(keep?0:'해제')&&shown.length===(keep?0:2),JSON.stringify(r)+' 화면 '+shown);
  const bar=pg.getByRole('button',{name:'고르기 끝'});if(await bar.count())await bar.click();}})());
if(run('letter'))parts.push((async()=>{const {p}=await open();
 const src=await p.evaluate(async()=>{await put([job('v1',{lettered:'/user/images/autopic2/77777777-7777-4777-8777-777777777777.png',letters:{boxes:[],texts:[]}})]);await w(800);const i=document.querySelector('#chat .ap2-figure img'),a=i.getAttribute('src');i.closest('.ap2-image-open').click();await w(300);i.closest('.ap2-image-open').click();await w(900);return[a,document.querySelector('dialog.ap2-viewer img.ap2-full')?.getAttribute('src')];});
 ok('말풍선 그림 파일이 없으면 원본을 보여 줌',/1111/.test(src[0])&&/1111/.test(src[1]??''),src.join(' '));
 const save=await p.evaluate(()=>document.querySelector('dialog.ap2-viewer a[download]')?.getAttribute('href'));ok('크게 보기의 저장도 원본',/1111/.test(save??''),save);
 const gone=[];await p.route('**/api/images/delete',r=>{gone.push(r.request().postDataJSON().path);return r.fulfill({json:{ok:true}});});
 const v=p.locator('dialog.ap2-viewer');await v.getByRole('button',{name:'더 보기'}).click();await p.locator('.ap2-action-panel:popover-open button',{hasText:/^삭제$/}).click();await p.waitForTimeout(500);
 const ask=p.locator('dialog[open]',{hasText:'이미지 파일도 삭제'}).last();await ask.locator('footer button',{hasText:'삭제'}).last().click();await p.waitForTimeout(1500);const left=['',await p.locator('#chat .ap2-figure img').count()];
 ok('채팅에서만 지우면 말풍선 그림 파일은 남김',Array.isArray(left)&&left[1]===0&&!gone.length,JSON.stringify([left,gone]));})());
if(run('unsaved'))parts.push((async()=>{const {p}=await open();
 await p.evaluate(async()=>{const c=SillyTavern.getContext(),a=c.extensionSettings.autopic2,g={model:'nai-diffusion-5-full',width:832,height:1216,steps:28,scale:5,sampler:'k_euler_ancestral',scheduler:'karras',cfgRescale:0,quality:false,references:[],useCoords:true,useOrder:true,negative:'',look:''};Object.assign(a,g,{style:'AAA',presets:[{name:'A',config:{...g,style:'AAA'}},{name:'B',config:{...g,style:'BBB',steps:20,sampler:'k_euler'}}]});c.extensionSettings.autopic2_active_style='A';document.dispatchEvent(new Event('scenebook-settings-changed'));await c.executeSlashCommandsWithOptions('/scenebook');});
 await p.waitForTimeout(700);const d=p.locator('dialog.ap2-studio'),tab=async n=>{await d.locator('.ap2-nav-item',{hasText:n}).first().click();await p.waitForTimeout(700);return d.locator('.ap2-page:not([hidden])');};
 const val=pg=>pg.evaluate(x=>[...x.querySelectorAll('input[type=number]')].find(i=>/Steps/.test(i.closest('.ap2-field,label')?.textContent??''))?.value);
 let pg=await tab('그림 설정');await pg.getByLabel(/Steps/).first().evaluate(i=>{i.value='60';i.dispatchEvent(new Event('input',{bubbles:true}));i.dispatchEvent(new Event('change',{bubbles:true}));});await p.waitForTimeout(600);await tab('시작');
 await p.evaluate(async()=>{const h=(await import(X+'src/addon/host.mjs')).host,s=h.settings();h.saveSettings({...s,galleryFavorites:['zz'],style:'AAA, one word'});});await p.waitForTimeout(400);pg=await tab('그림 설정');ok('상관없는 저장으로는 쓰던 값이 안 지워짐',await val(pg)==='60',await val(pg));
 await tab('시작');await p.evaluate(async()=>{const h=(await import(X+'src/addon/host.mjs')).host,s=h.settings();h.saveSettings({...s,...s.presets[1].config});SillyTavern.getContext().extensionSettings.autopic2_active_style='B';});await p.waitForTimeout(400);pg=await tab('그림 설정');ok('다른 곳에서 설정이 바뀌면 새 값으로 다시 그림',await val(pg)==='20',await val(pg));
 await pg.getByLabel(/Steps/).first().evaluate(i=>{i.value='24';i.dispatchEvent(new Event('input',{bubbles:true}));i.dispatchEvent(new Event('change',{bubbles:true}));});await p.waitForTimeout(700);const s=await p.evaluate(()=>{const a=SillyTavern.getContext().extensionSettings.autopic2;return[a.steps,a.sampler,a.style].join();});ok('고친 값만 바뀌고 프리셋 B 그대로',s==='24,k_euler,BBB',s);})());
if(run('export'))parts.push((async()=>{const {p}=await open();
 const r=await p.evaluate(async()=>{const m=await import(X+'src/export.mjs');await put([job('v1',{lettered:'/user/images/autopic2/77777777-7777-4777-8777-777777777777.png',letters:{boxes:[],texts:[]}})]);let html='';const f=URL.createObjectURL;URL.createObjectURL=b=>{window.__b=b;return f.call(URL,b);};await m.downloadChat(SillyTavern.getContext().chat,'t','inline');URL.createObjectURL=f;return(await window.__b.text()).includes('data:image/png');});ok('말풍선 그림 파일이 없어도 채팅 내보내기가 됨',r);})());
for(const r of await Promise.allSettled(parts))if(r.status==='rejected'){bad++;console.log('FAIL',r.reason.message.slice(0,600));}
await b.close();console.log(bad?`실패 ${bad}`:'모두 통과');process.exit(bad?1:0);})();
