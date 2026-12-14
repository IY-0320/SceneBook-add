// 그림 삭제 속도: 파일 지우기(한 장 0.4초)와 채팅 저장(1.5초)을 일부러 느리게 해 두고, 한 자리 6장을 파일까지 지울 때
// 그림이 화면에서 사라지기까지 · 끝나기까지 걸린 시간을 잽니다. 끝나면 첫 메시지를 되돌립니다. 인자: 없음
const {chromium}=require('playwright');
(async()=>{
 const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:412,height:915},hasTouch:true,isMobile:true});const p=await ctx.newPage();
 const logs=[];p.on('pageerror',e=>{if(!/Internal S/.test(e.message))logs.push('PAGEERROR '+e.message)});
 await p.route('**/api/plugins/autopic2/health',r=>r.fulfill({json:{version:'0.5.3',models:{},hasKey:true}}));
 await p.route('**/api/plugins/autopic2/jobs',r=>r.fulfill({json:{jobs:[]}}));
 const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==','base64');
 await p.route('**/user/images/autopic2/**',r=>r.fulfill({body:png,contentType:'image/png'}));
 let deletes=0;await p.route('**/api/images/delete',async r=>{deletes++;await new Promise(x=>setTimeout(x,400));await r.fulfill({status:200,body:'ok'});});
 let slowSave=false;await p.route('**/api/chats/save',async r=>{if(slowSave)await new Promise(x=>setTimeout(x,1500));await r.continue();});
 await p.goto('http://127.0.0.1:8000/');
 await p.waitForFunction(()=>window.SillyTavern?.getContext?.()?.characters?.length>0,null,{timeout:60000});await p.waitForTimeout(2000);
 const saved=await p.evaluate(async()=>{const c=SillyTavern.getContext();await c.selectCharacterById(0);await new Promise(r=>setTimeout(r,2000));
   const m=c.chat[0],old={mes:m.mes,extra:JSON.parse(JSON.stringify(m.extra??{}))};
   const {sourceKey}=await import('/scripts/extensions/third-party/SceneBook-add/plugin/core.mjs');
   m.mes='二人は並んで座った。\n\n夜は静かだった。';
   const versions=Array.from({length:6},(_,i)=>({id:`del-${i}-${Date.now()}`,url:`/user/images/autopic2/0000000${i}-1111-4111-8111-111111111111.png`,status:'done',created:new Date().toISOString(),scene:{prompt:'room',characters:[]},config:{model:'nai-diffusion-5-full'},seed:i}));
   m.extra={...(m.extra??{}),autopic2:{views:{[sourceKey(m.mes,m.swipe_id??0)]:{source:m.mes,slots:[{id:'s1',anchor:{index:1,quote:'二人は'},versions,selected:5}]}}}};
   await c.saveChat();await c.reloadCurrentChat();await new Promise(r=>setTimeout(r,2000));return old;});
 const shown=await p.locator('#chat .mes[mesid="0"] .ap2-figure').count();
 slowSave=true;
 const t=await p.evaluate(async()=>{const c=SillyTavern.getContext(),mod=await import('/scripts/extensions/third-party/SceneBook-add/src/addon/gallery-delete.mjs');
   const jobs=c.chat[0].extra.autopic2.views[Object.keys(c.chat[0].extra.autopic2.views)[0]].slots[0].versions.slice();
   const t0=performance.now();let gone=null;
   const watch=setInterval(()=>{if(gone===null&&!document.querySelector('#chat .mes[mesid="0"] .ap2-figure'))gone=performance.now()-t0;},20);
   const r=await mod.deleteIllustrationImages(jobs,true);const end=performance.now()-t0;
   await new Promise(x=>setTimeout(x,300));clearInterval(watch);
   return{gone:Math.round(gone??-1),end:Math.round(end),deleted:r.deleted};});
 console.log('처음 그림 보임',shown,'| 지운 파일',t.deleted,'/ 요청',deletes);
 console.log('그림이 사라질 때까지',t.gone,'ms | 끝날 때까지',t.end,'ms');
 // 채팅 안 그림: 그림 누르기 → 더 보기 → 삭제 → 파일도 삭제 체크 → 스와이프 전체 삭제
 await p.evaluate(async()=>{const c=SillyTavern.getContext();const m=c.chat[0];const {sourceKey}=await import('/scripts/extensions/third-party/SceneBook-add/plugin/core.mjs');
   const versions=Array.from({length:6},(_,i)=>({id:`ui-${i}-${Date.now()}`,url:`/user/images/autopic2/1000000${i}-1111-4111-8111-111111111111.png`,status:'done',created:new Date().toISOString(),scene:{prompt:'room',characters:[]},config:{model:'nai-diffusion-5-full'},seed:i}));
   m.extra.autopic2={views:{[sourceKey(m.mes,m.swipe_id??0)]:{source:m.mes,slots:[{id:'s2',anchor:{index:1,quote:'二人は'},versions,selected:5}]}}};
   await c.saveChat();await c.reloadCurrentChat();await new Promise(r=>setTimeout(r,2000));});
 slowSave=true;
 const open=p.locator('#chat .mes[mesid="0"] .ap2-image-open').first();await open.click();await p.waitForTimeout(300);if(!await p.locator('dialog.ap2-dialog[open]').count()){await open.click();await p.waitForTimeout(300);}
 const view=p.locator('dialog.ap2-dialog[open]').last();
 await view.locator('button',{hasText:/더 보기|⋯/}).last().click().catch(()=>{});await p.waitForTimeout(300);
 await p.locator('button,[role=menuitem]',{hasText:/^\s*삭제\s*$/}).last().click();await p.waitForTimeout(300);
 const ask=p.locator('dialog.ap2-dialog[open]').last();await ask.locator('label.ap2-check').first().click();
 const t1=Date.now();await ask.getByRole('button',{name:'스와이프 전체 삭제'}).click();
 let gone=-1;for(let i=0;i<300;i++){if(!await p.locator('#chat .mes[mesid="0"] .ap2-figure').count()){gone=Date.now()-t1;break;}await p.waitForTimeout(20);}
 await p.waitForFunction(()=>[...document.querySelectorAll('.toast,#toast-container *')].some(e=>/이미지 파일을 삭제/.test(e.textContent)),null,{timeout:15000}).catch(()=>{});
 console.log('채팅 안 그림 삭제 → 그림 사라질 때까지',gone,'ms | 끝(알림)까지',Date.now()-t1,'ms');
 // 채팅 안 그림 1장(파일은 남김): 그림 보기 창이 닫히고 그림이 사라질 때까지
 await p.evaluate(async()=>{const c=SillyTavern.getContext();const m=c.chat[0];const {sourceKey}=await import('/scripts/extensions/third-party/SceneBook-add/plugin/core.mjs');
   m.extra.autopic2={views:{[sourceKey(m.mes,m.swipe_id??0)]:{source:m.mes,slots:[{id:'s3',anchor:{index:1,quote:'二人は'},versions:[{id:`one-${Date.now()}`,url:'/user/images/autopic2/20000000-1111-4111-8111-111111111111.png',status:'done',created:new Date().toISOString(),scene:{prompt:'room',characters:[]},config:{model:'nai-diffusion-5-full'},seed:1}],selected:0}]}}};
   await c.saveChat();await c.reloadCurrentChat();await new Promise(r=>setTimeout(r,2000));});
 slowSave=true;
 {const open=p.locator('#chat .mes[mesid="0"] .ap2-image-open').first();await open.click();await p.waitForTimeout(300);if(!await p.locator('dialog.ap2-dialog[open]').count()){await open.click();await p.waitForTimeout(300);}
 const view=p.locator('dialog.ap2-dialog[open]').last();await view.locator('button',{hasText:/더 보기|⋯/}).last().click().catch(()=>{});await p.waitForTimeout(300);
 await p.locator('button,[role=menuitem]',{hasText:/^\s*삭제\s*$/}).last().click();await p.waitForTimeout(300);
 const ask=p.locator('dialog.ap2-dialog[open]').last();const t1=Date.now();await ask.getByRole('button',{name:'삭제',exact:true}).click();
 let closed=-1,gone=-1;for(let i=0;i<300;i++){if(closed<0&&!await p.locator('dialog.ap2-viewer[open]').count())closed=Date.now()-t1;if(gone<0&&!await p.locator('#chat .mes[mesid="0"] .ap2-figure').count())gone=Date.now()-t1;if(closed>=0&&gone>=0)break;await p.waitForTimeout(20);}
 console.log('채팅 안 그림 1장(파일 남김) → 그림 보기 창 닫힘',closed,'ms | 그림 사라짐',gone,'ms');
 await p.waitForTimeout(2500);const left=await p.evaluate(()=>SillyTavern.getContext().chat[0].extra.autopic2.views[Object.keys(SillyTavern.getContext().chat[0].extra.autopic2.views)[0]].slots[0]);console.log('저장 뒤 자리 지워짐',!!left.deleted);}
 // 여러 장 중 '이 그림만 삭제': 창이 바로 닫혔다가 다음 그림으로 다시 열리는지(파일 남김 · 파일도 삭제)
 for(const files of [false,true]){
 await p.evaluate(async()=>{const c=SillyTavern.getContext();const m=c.chat[0];const {sourceKey}=await import('/scripts/extensions/third-party/SceneBook-add/plugin/core.mjs');
   const versions=Array.from({length:3},(_,i)=>({id:`many-${i}-${Date.now()}`,url:`/user/images/autopic2/3000000${i}-1111-4111-8111-111111111111.png`,status:'done',created:new Date().toISOString(),scene:{prompt:'room',characters:[]},config:{model:'nai-diffusion-5-full'},seed:100+i}));
   m.extra.autopic2={views:{[sourceKey(m.mes,m.swipe_id??0)]:{source:m.mes,slots:[{id:'s4',anchor:{index:1,quote:'二人は'},versions,selected:2}]}}};
   await c.saveChat();await c.reloadCurrentChat();await new Promise(r=>setTimeout(r,2000));});
 slowSave=true;
 {const open=p.locator('#chat .mes[mesid="0"] .ap2-image-open').first();await open.click();await p.waitForTimeout(300);if(!await p.locator('dialog.ap2-viewer[open]').count()){await open.click();await p.waitForTimeout(300);}
 const view=p.locator('dialog.ap2-viewer[open]').last();const seed0=await view.locator('.ap2-header-title p').textContent();
 await view.locator('button',{hasText:/더 보기|⋯/}).last().click().catch(()=>{});await p.waitForTimeout(300);
 await p.locator('button,[role=menuitem]',{hasText:/^\s*삭제\s*$/}).last().click();await p.waitForTimeout(300);
 const ask=p.locator('dialog.ap2-dialog[open]').last();if(files)await ask.locator('label.ap2-check').first().click();
 const t1=Date.now();await ask.getByRole('button',{name:'이 그림만 삭제'}).click();
 let closed=-1,again=-1;for(let i=0;i<400;i++){const n=await p.locator('dialog.ap2-viewer[open]').count();if(closed<0&&!n)closed=Date.now()-t1;if(closed>=0&&n){again=Date.now()-t1;break;}await p.waitForTimeout(15);}
 const seed1=again>=0?await p.locator('dialog.ap2-viewer[open] .ap2-header-title p').last().textContent():'';
 console.log(`여러 장 중 1장(${files?'파일도 삭제':'파일 남김'}) → 창 닫힘`,closed,'ms | 다음 그림으로 다시 열림',again,'ms |',seed0,'→',seed1);
 await p.waitForTimeout(2500);const n=await p.evaluate(()=>{const v=SillyTavern.getContext().chat[0].extra.autopic2.views;return v[Object.keys(v)[0]].slots[0].versions.length;});console.log('저장 뒤 남은 그림',n,'| 열린 창 수',await p.locator('dialog.ap2-viewer[open]').count());
 await p.locator('dialog.ap2-viewer[open] .ap2-close').click().catch(()=>{});await p.waitForTimeout(300);}
 slowSave=false;}
 slowSave=false;
 await p.evaluate(async v=>{const c=SillyTavern.getContext();const m=c.chat[0];m.mes=v.mes;m.extra=v.extra;await c.saveChat();await new Promise(r=>setTimeout(r,1500));},saved);
 console.log(logs.join('\n')||'오류 없음');await b.close();
})();
