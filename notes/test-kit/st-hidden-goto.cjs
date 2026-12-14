// 38차: 숨긴(눈 감긴) 답변에도 그림 · 갤러리 더 보기 '원래 자리로 이동' · 갤러리 편집 안내 줄.
// 수동 생성으로 그림 2장 → 실리 방식으로 숨김(is_system) → 그림 · 수정 창 → 진짜 시스템 메시지엔 버튼 없음 → 메시지 붙이고 chat_truncation 2 → 갤러리에서 이동.
// 끝나면 첫 메시지 · 채팅 길이 · 설정을 되돌립니다. 인자: 스크린샷 폴더
const {chromium}=require('playwright');const dir=process.argv[2]||'.';
(async()=>{
 const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:412,height:915},hasTouch:true,isMobile:true});const p=await ctx.newPage();
 const logs=[];p.on('pageerror',e=>{if(!/Internal S/.test(e.message))logs.push('PAGEERROR '+e.message)});
 await p.route('**/api/plugins/autopic2/health',r=>r.fulfill({json:{version:'0.5.3',models:{},hasKey:true}}));
 await p.route('**/api/plugins/autopic2/jobs',r=>r.fulfill({json:{jobs:[]}}));
 let n=0;await p.route('**/api/plugins/autopic2/generate',async r=>{const body=r.request().postDataJSON();n++;await r.fulfill({json:{id:body.id,url:`/user/images/autopic2/${n%2?'11111111-1111-4111-8111-111111111111':'22222222-2222-4222-8222-222222222222'}.png`,status:'done',created:new Date().toISOString(),scene:body.scene,config:body.config,seed:7}});});
 await p.goto('http://127.0.0.1:8000/');
 await p.waitForFunction(()=>window.SillyTavern?.getContext?.()?.characters?.length>0,null,{timeout:60000});await p.waitForTimeout(2000);
 const JA=['地下室の空気は冷たく、湿った石の匂いがした。','「ここで待っていろ」と彼は言った。','少年は黙って頷いた。','階段の上から足音が近づいてくる。','「誰だ？」','返事はない。'];
 const studio=p.locator('dialog.ap2-studio'),viewer=p.locator('dialog.ap2-viewer');
 const saved=await p.evaluate(async({JA})=>{const orig=SillyTavern.getContext.bind(SillyTavern);
   SillyTavern.getContext=()=>{const c=orig();c.generateRaw=async()=>JSON.stringify({scenes:[{camera:'',size:'portrait',prompt:'basement',after:2,evidence:'「ここで待っていろ」',characters:[]},{camera:'',size:'portrait',prompt:'stairs',after:4,evidence:'階段の上から',characters:[]}]});return c;};
   const c=SillyTavern.getContext();await c.selectCharacterById(0);await new Promise(r=>setTimeout(r,2000));
   const s=c.extensionSettings.autopic2,keys=['placement','pageFormat','maxScenes','automatic','model'];
   const old={mes:c.chat[0].mes,swipes:c.chat[0].swipes?[...c.chat[0].swipes]:null,sys:c.chat[0].is_system,extra:JSON.parse(JSON.stringify(c.chat[0].extra??{})),len:c.chat.length,trunc:c.powerUserSettings.chat_truncation,s:Object.fromEntries(keys.map(k=>[k,s[k]]))};
   const m=c.chat[0];m.mes=JA.join('\n\n');m.is_system=false;if(Array.isArray(m.swipes))m.swipes[m.swipe_id??0]=m.mes;delete m.extra?.autopic2;if(m.extra)delete m.extra.display_text;
   Object.assign(s,{placement:'inline',pageFormat:'single',maxScenes:3,automatic:'off',model:'nai-diffusion-5-full'});c.saveSettingsDebounced();
   await c.saveChat();await c.reloadCurrentChat();await new Promise(r=>setTimeout(r,1500));return old;},{JA});
 const layout=(i=0)=>p.evaluate(i=>{const t=document.querySelector(`#chat .mes[mesid="${i}"] .mes_text`);return t?[...t.children].map(n=>n.tagName==='FIGURE'?'[그림]':n.textContent.slice(0,5)).join(' | '):'(답변 안 보임)';},i);
 await p.evaluate(()=>document.querySelector('#chat .mes[mesid="0"] .ap2-mes-button.fa-wand-magic-sparkles').click());await p.waitForTimeout(700);
 const d=p.locator('dialog.ap2-manual');await d.getByRole('radio',{name:'AI가 장면 쓰기'}).click().catch(()=>{});await d.getByRole('button',{name:'생성'}).click();await p.waitForTimeout(6000);
 console.log('처음 →',await layout());
 // 실리 방식으로 숨기기(눈 감기) + 진짜 시스템 메시지 하나
 await p.evaluate(async()=>{const c=SillyTavern.getContext();c.chat[0].is_system=true;c.chat.push({name:'System',is_user:false,is_system:true,force_avatar:'img/five.png',mes:'system note',send_date:Date.now(),extra:{isSmallSys:true}});await c.saveChat();await c.reloadCurrentChat();await new Promise(r=>setTimeout(r,1800));});
 const sysIndex=await p.evaluate(()=>SillyTavern.getContext().chat.length-1);
 console.log('숨긴 뒤 →',await layout(),'| 답변 숨김 표시',await p.evaluate(()=>document.querySelector('#chat .mes[mesid="0"]')?.getAttribute('is_system')));
 console.log('진짜 시스템 메시지에 씬북 버튼 없음',await p.evaluate(i=>!document.querySelector(`#chat .mes[mesid="${i}"] .ap2-mes-button`),sysIndex));
 await p.evaluate(()=>document.querySelector('#chat .mes[mesid="0"] .ap2-image-actions button[aria-label="수정"]').click());await p.waitForTimeout(900);
 const errs=await p.evaluate(()=>[...document.querySelectorAll('.toast-error,.ap2-notice-error')].map(x=>x.textContent).join(' / '));
 console.log('숨긴 답변 그림 수정 창 열림',await p.evaluate(()=>!!document.querySelector('dialog.ap2-dialog[open]')),'| 오류',errs||'없음');
 await p.evaluate(()=>document.querySelectorAll('dialog.ap2-dialog[open]').forEach(x=>x.close()));
 await p.screenshot({path:`${dir}/h1-hidden.png`,fullPage:false});
 // 숨김 풀기
 await p.evaluate(async()=>{const c=SillyTavern.getContext();c.chat[0].is_system=false;await c.saveChat();await c.reloadCurrentChat();await new Promise(r=>setTimeout(r,1500));});
 console.log('숨김 푼 뒤 →',await layout());
 // 갤러리 → 편집 안내 줄
 await p.evaluate(async()=>{await SillyTavern.getContext().executeSlashCommandsWithOptions('/scenebook');});await p.waitForTimeout(900);
 await studio.locator('.ap2-nav .ap2-nav-item',{hasText:'갤러리'}).first().click();await p.waitForTimeout(1000);
 await studio.locator('.ap2-gallery-item').first().click();await p.waitForTimeout(700);
 await viewer.getByRole('button',{name:'편집'}).click();await p.waitForTimeout(1500);
 console.log('편집 창 안내',await p.evaluate(()=>document.querySelector('dialog.ap2-editor[open] .ap2-plus-import-note')?.textContent??'(없음)'));
 await p.screenshot({path:`${dir}/h4-edit-note.png`});
 await p.evaluate(()=>document.querySelectorAll('dialog.ap2-dialog[open]').forEach(x=>x.close()));
 // 원래 자리로 이동: 메시지를 붙이고 처음에 2개만 보이게
 await p.evaluate(async()=>{const c=SillyTavern.getContext();c.chat[0].is_system=true;for(let i=0;i<6;i++)c.chat.push({name:'User',is_user:true,mes:`filler ${i}`,send_date:Date.now(),extra:{}});c.powerUserSettings.chat_truncation=2;await c.saveChat();await c.reloadCurrentChat();await new Promise(r=>setTimeout(r,1800));});
 console.log('처음 화면에 답변 0 있음',await p.evaluate(()=>!!document.querySelector('#chat .mes[mesid="0"]')));
 await p.evaluate(async()=>{await SillyTavern.getContext().executeSlashCommandsWithOptions('/scenebook');});await p.waitForTimeout(900);
 await studio.locator('.ap2-nav .ap2-nav-item',{hasText:'갤러리'}).first().click();await p.waitForTimeout(1200);
 await studio.locator('.ap2-gallery-item').first().click();await p.waitForTimeout(800);
 await viewer.locator('.ap2-menu-trigger').last().click();await p.waitForTimeout(300);
 const panel=p.locator('.ap2-action-panel:popover-open');console.log('더 보기 메뉴',await panel.getByRole('button').allTextContents());
 await p.screenshot({path:`${dir}/h2-menu.png`});
 await panel.getByRole('button',{name:/원래 자리로 이동/}).click();await p.waitForTimeout(500);
 const flashed=await p.waitForFunction(()=>!!document.querySelector('.ap2-figure.ap2-plus-flash'),null,{timeout:6000}).then(()=>true,()=>false);await p.waitForTimeout(900);
 const pos=await p.evaluate(()=>{const f=document.querySelector('.ap2-figure.ap2-plus-flash')??document.querySelector('#chat .mes[mesid="0"] .ap2-figure');if(!f)return null;const r=f.getBoundingClientRect();return{top:r.top|0,bottom:r.bottom|0};});
 console.log('창 모두 닫힘',await p.evaluate(()=>!document.querySelector('dialog.ap2-dialog[open]')),'| 답변 0 불러옴',await p.evaluate(()=>!!document.querySelector('#chat .mes[mesid="0"]')),'| 반짝임',flashed,'| 그림 화면 안',pos&&pos.bottom>0&&pos.top<915,JSON.stringify(pos));
 await p.screenshot({path:`${dir}/h3-goto.png`});
 // 다른 스와이프 그림
 const other=await p.evaluate(async()=>{const c=SillyTavern.getContext();c.chat[0].extra.autopic2.views['9-x']={source:'other',slots:[{id:'zz',versions:[{id:'zzjob'}],selected:0}]};const mod=await import('/scripts/extensions/third-party/SceneBook-add/src/addon/goto-picture.mjs');try{await mod.plusGotoPicture({id:'zzjob'});return'이동함(틀림)';}catch(e){return e.message;}});
 console.log('다른 스와이프 그림 →',other);
 await p.evaluate(async v=>{const c=SillyTavern.getContext();c.chat.splice(v.len);c.powerUserSettings.chat_truncation=v.trunc;const m=c.chat[0];m.mes=v.mes;m.is_system=v.sys;if(v.swipes)m.swipes=v.swipes;m.extra=v.extra;Object.assign(c.extensionSettings.autopic2,v.s);c.saveSettingsDebounced();await c.saveChat();await new Promise(r=>setTimeout(r,2500));},saved);
 console.log(logs.join('\n')||'오류 없음');await b.close();
})();
