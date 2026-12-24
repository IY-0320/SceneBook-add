// 47차: 스와이프 삭제 · 이어쓰기 · 드래그 두 번 · 실패한 그림 두 장 다시 그리기 · 실패 뒤 다시 누르기. (휴대폰 크기, 가짜 AI · 가짜 NovelAI)
// 줄마다 ✓/✗. 끝나면 채팅과 설정을 되돌립니다. 인자: 없음
const {chromium}=require('playwright');
(async()=>{
 const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:412,height:915},hasTouch:true,isMobile:true});const p=await ctx.newPage();
 const logs=[];p.on('pageerror',e=>{if(!/Internal S/.test(e.message))logs.push('PAGEERROR '+e.message)});
 let hasKey=true,fail=false,slow=0,draws=0;
 await p.route('**/api/plugins/autopic2/health',r=>r.fulfill({json:{version:'0.5.3',models:{},hasKey}}));
 await p.route('**/api/plugins/autopic2/jobs',r=>r.fulfill({json:{jobs:[]}}));
 await p.route('**/api/plugins/autopic2/generate',async r=>{const body=r.request().postDataJSON();draws++;const bad=fail;if(slow)await new Promise(x=>setTimeout(x,slow));
   if(bad)return r.fulfill({status:502,json:{error:'가짜 연결 오류'}});
   await r.fulfill({json:{id:body.id,url:'/user/images/autopic2/22222222-2222-4222-8222-222222222222.png',status:'done',created:new Date().toISOString(),scene:body.scene,config:body.config,seed:7}});});
 let bad=0;const ok=(label,got,want)=>{const same=JSON.stringify(got)===JSON.stringify(want);if(!same)bad++;console.log(same?'✓':'✗',label,'→',JSON.stringify(got),same?'':`(기대 ${JSON.stringify(want)})`);};
 await p.goto('http://127.0.0.1:8000/');await p.waitForFunction(()=>window.SillyTavern?.getContext?.()?.characters?.length>0,null,{timeout:60000});await p.waitForTimeout(1500);
 const saved=await p.evaluate(async()=>{const orig=SillyTavern.getContext.bind(SillyTavern);window.__asks=[];window.__scenes=null;
   SillyTavern.getContext=()=>{const c=orig();c.generateRaw=async o=>{window.__asks.push(JSON.stringify(o));return JSON.stringify({scenes:window.__scenes??[{camera:'',size:'portrait',prompt:'room '+window.__asks.length,after:1,evidence:'',characters:[]}]});};return c;};
   const c=SillyTavern.getContext();await c.selectCharacterById(0);await new Promise(r=>setTimeout(r,1500));
   const s=c.extensionSettings.autopic2,keys=['placement','pageFormat','maxScenes','automatic','model','planSource','promptInjection','every','photos','presets'];
   Object.assign(window,{__wait:t=>new Promise(r=>setTimeout(r,t))});
   window.__core=await import('/scripts/extensions/third-party/SceneBook-add/plugin/core.mjs');window.__st=await import('/script.js');
   window.__pics=(i=0)=>[...document.querySelectorAll(`#chat .mes[mesid="${i}"] figure.ap2-figure:not(.ap2-pending):not(.ap2-failed) img`)].map(x=>({1:'pic-A',2:'새 그림',3:'pic-B'})[(x.getAttribute('src')||x.src).split('/').pop()[0]]??x.src); /* 그림 파일 이름 첫 글자로 구별 */
   window.__job=id=>({id,url:id==='pic-B'?'/user/images/autopic2/33333333-3333-4333-8333-333333333333.png':'/user/images/autopic2/11111111-1111-4111-8111-111111111111.png',status:'done',created:new Date().toISOString(),scene:{title:id,prompt:id,after:1,characters:[]},plainScene:{title:id,prompt:id,camera:'',after:1,evidence:'',characters:[]},config:{width:832,height:1216,model:'nai-diffusion-5-full',steps:28,scale:5,style:'',negative:''},seed:1});
   window.__view=(mes,i,id)=>({[window.__core.sourceKey(mes,i)]:{source:mes,draft:[],slots:[{id:'s'+id,anchor:{index:1,quote:'첫 문단.'},versions:[window.__job('pic-'+id)],selected:0}],automatic:{source:mes,status:'queued'},injected:{found:true,raw:'',value:null}}});
   const old={chat:JSON.parse(JSON.stringify(c.chat)),s:JSON.parse(JSON.stringify(Object.fromEntries(keys.map(k=>[k,s[k]]))))};
   Object.assign(s,{placement:'inline',pageFormat:'single',maxScenes:3,automatic:'off',model:'nai-diffusion-5-full',planSource:'reply',promptInjection:true,every:1,photos:'off',presets:[]});c.saveSettingsDebounced();return old;});
 const setChat=m=>p.evaluate(async m=>{const c=SillyTavern.getContext();c.chat.splice(0,c.chat.length,{name:c.name2,is_user:false,is_system:false,send_date:new Date().toISOString(),...m});await c.saveChat();await c.reloadCurrentChat();await __wait(1300);},m);
 const pics=()=>p.evaluate(()=>__pics());
 try{
 // ① 스와이프 삭제
 for(const withB of [true,false]){
   await p.evaluate(async withB=>{const mes=['첫 문단.\n\n스와이프 0','첫 문단.\n\n답변 A','첫 문단.\n\n답변 B'],c=SillyTavern.getContext();
     const A={autopic2:{schema:1,id:'x',views:__view(mes[1],1,'A')}},AB={autopic2:{schema:1,id:'x',views:{...__view(mes[1],1,'A'),...(withB?__view(mes[2],2,'B'):{})}}};
     c.chat.splice(0,c.chat.length,{name:c.name2,is_user:false,is_system:false,send_date:new Date().toISOString(),mes:mes[1],swipes:mes,swipe_id:1,extra:structuredClone(A),swipe_info:[{extra:{}},{extra:structuredClone(A)},{extra:structuredClone(AB)}]});
     await c.saveChat();await c.reloadCurrentChat();await __wait(1300);await __st.deleteSwipe(1,0);await __wait(2000);},withB);
   ok(`스와이프 A 삭제 뒤 B의 그림(B ${withB?'그림 있음':'그림 없음'})`,await pics(),withB?['pic-B']:[]);
 }
 // ② 이어쓰기: 진짜 실리 알림 순서를 흉내. slowRender: 번역 확장처럼 그리기 처리를 0.5초 기다리게 하는 확장이 있을 때
 await p.evaluate(()=>{SillyTavern.getContext().extensionSettings.autopic2.automatic='generate';});
 for(const slowRender of [true,false])for(const plan of [true,false]){
   const mes='첫 문단.\n\n둘째 문단.';
   await setChat({mes,swipes:[mes],swipe_id:0,swipe_info:[{extra:{}}],extra:{autopic2:{schema:1,id:'y',views:await p.evaluate(m=>__view(m,0,'A'),mes)}}});
   draws=0;await p.evaluate(async({slowRender,plan})=>{const c=SillyTavern.getContext(),E=c.eventTypes,m=c.chat[0];
     const hold=()=>__wait(500);if(slowRender)c.eventSource.makeFirst(E.CHARACTER_MESSAGE_RENDERED,hold);
     await c.eventSource.emit(E.GENERATION_STARTED,'continue',{},false);
     m.mes+='\n\n셋째 문단이 이어진다.'+(plan?'\n\n<!--scenebook\n{"scenes":[{"title":"","prompt":"new moment","after":3,"evidence":"셋째 문단이","characters":[]}]}\n-->':'');m.swipes[0]=m.mes;c.updateMessageBlock(0,m);
     await c.eventSource.emit(E.MESSAGE_RECEIVED,0,'continue');await c.eventSource.emit(E.CHARACTER_MESSAGE_RENDERED,0,'continue');await c.eventSource.emit(E.GENERATION_ENDED,c.chat.length);
     c.eventSource.removeListener(E.CHARACTER_MESSAGE_RENDERED,hold);await __wait(2500);},{slowRender,plan});
   const got=await p.evaluate(()=>({그림:__pics().length,예전그림:__pics().includes('pic-A'),지시남음:SillyTavern.getContext().chat[0].mes.includes('scenebook')}));
   ok(`이어쓰기(${slowRender?'느린 확장 있음':'보통'}, 새 지시 ${plan?'있음':'없음'})`,{...got,새로그림:draws},{그림:plan?2:1,예전그림:true,지시남음:false,새로그림:plan?1:0});
 }
 // ②-2 이어쓰기로 사진을 보냄('사진만'): 예전 사진은 그대로, 새 사진만 그림. 보이는 [photo:] 줄은 숨김
 { const mes='첫 문단.\n\n둘째 문단.';await p.evaluate(()=>{SillyTavern.getContext().extensionSettings.autopic2.photos='photo';});
   await setChat({mes,swipes:[mes],swipe_id:0,swipe_info:[{extra:{}}],extra:{autopic2:{schema:1,id:'y',views:await p.evaluate(m=>{const v=__view(m,0,'A');Object.values(v)[0].automatic.status='none';return v;},mes)}}});
   draws=0;for(const [n,add]of [[1,'\n\n[photo: kind=selfie shows="smile, room"]'],[2,'\n\n이어서 말했다.']]){await p.evaluate(async add=>{const c=SillyTavern.getContext(),E=c.eventTypes,m=c.chat[0];
     await c.eventSource.emit(E.GENERATION_STARTED,'continue',{},false);m.mes+=add;m.swipes[0]=m.mes;c.updateMessageBlock(0,m);
     await c.eventSource.emit(E.MESSAGE_RECEIVED,0,'continue');await c.eventSource.emit(E.CHARACTER_MESSAGE_RENDERED,0,'continue');await c.eventSource.emit(E.GENERATION_ENDED,c.chat.length);await __wait(2500);},add);
   ok(n===1?'이어쓰기로 보낸 사진을 그림':'한 번 더 이어써도 사진을 또 그리지 않음',{...await p.evaluate(()=>({그림:__pics().length,글남음:document.querySelector('#chat .mes[mesid="0"] .mes_text').textContent.includes('[photo')})),새로그림:draws},{그림:2,글남음:false,새로그림:1});}
   await p.evaluate(()=>{SillyTavern.getContext().extensionSettings.autopic2.photos='off';}); }
 // ②-3 똑같은 글의 스와이프가 둘일 때 조용히 바뀐 글에도 그림 유지
 { const mes='첫 문단.\n\n둘째 문단.';await setChat({mes,swipes:[mes,mes],swipe_id:0,swipe_info:[{extra:{}},{extra:{}}],extra:{autopic2:{schema:1,id:'y',views:await p.evaluate(m=>__view(m,0,'A'),mes)}}});
   await p.evaluate(async()=>{const c=SillyTavern.getContext(),m=c.chat[0];m.mes+=' 더 이어진 글.';c.updateMessageBlock(0,m);await __wait(1500);});ok('똑같은 스와이프가 있어도 그림이 안 사라짐',await pics(),['pic-A']); }
 await p.evaluate(()=>{SillyTavern.getContext().extensionSettings.autopic2.automatic='off';});
 // ③ 드래그 두 번: 첫 그림을 그리는 동안 다른 문단
 const TEXT='첫 문단.\n\n둘째 문단입니다.\n\n셋째 문단입니다.\n\n넷째 문단입니다.\n\n다섯째 문단입니다.';
 const fresh=()=>setChat({mes:TEXT,swipes:[TEXT],swipe_id:0,swipe_info:[{extra:{}}],extra:{}});
 const drag=async k=>{await p.evaluate(k=>{const t=document.querySelectorAll('#chat .mes[mesid="0"] .mes_text p')[k].firstChild,r=document.createRange();r.setStart(t,0);r.setEnd(t,5);const s=getSelection();s.removeAllRanges();s.addRange(r);},k);await p.waitForTimeout(450);await p.locator('.ap2-plus-seldraw').tap();await p.waitForTimeout(400);};
 const d=p.locator('dialog.ap2-manual'),go=async()=>{await d.getByRole('radio',{name:'AI가 장면 쓰기'}).click({timeout:1500}).catch(()=>{});await d.getByRole('button',{name:'생성',exact:true}).click();};
 await fresh();slow=2500;draws=0;await drag(1);await go();await p.waitForTimeout(1200);await drag(3);await go();await p.waitForTimeout(6500);
 ok('드래그 두 번 이어서 → 그린 그림 수',{요청:draws,그림:(await pics()).length},{요청:2,그림:2});slow=0;
 // ④부터는 페이지를 다시 열어(서버 확인 결과를 기억하므로) 진행
 hasKey=false;await p.waitForTimeout(500);await p.reload();await p.waitForFunction(()=>window.SillyTavern?.getContext?.()?.characters?.length>0,null,{timeout:60000});
 }catch(e){bad++;console.log('✗ 멈춤',e.message.split('\n')[0]);}
 try{
 await p.waitForTimeout(1500);
 await p.evaluate(async T=>{const orig=SillyTavern.getContext.bind(SillyTavern);window.__asks=[];window.__scenes=null;window.__wait=t=>new Promise(r=>setTimeout(r,t));
   SillyTavern.getContext=()=>{const c=orig();c.generateRaw=async o=>{window.__asks.push(JSON.stringify(o));return JSON.stringify({scenes:window.__scenes??[{camera:'',size:'portrait',prompt:'room '+window.__asks.length,after:1,evidence:'',characters:[]}]});};return c;};
   const c=SillyTavern.getContext();await c.selectCharacterById(0);await __wait(1500);window.__core=await import('/scripts/extensions/third-party/SceneBook-add/plugin/core.mjs');
   window.__pics=(i=0)=>[...document.querySelectorAll(`#chat .mes[mesid="${i}"] figure.ap2-figure:not(.ap2-pending):not(.ap2-failed) img`)].map(x=>x.alt);
   Object.assign(c.extensionSettings.autopic2,{placement:'inline',pageFormat:'single',maxScenes:3,automatic:'off',model:'nai-diffusion-5-full'});
   c.chat.splice(0,c.chat.length,{name:c.name2,is_user:false,is_system:false,send_date:new Date().toISOString(),mes:T,swipes:[T],swipe_id:0,swipe_info:[{extra:{}}],extra:{autopic2:{schema:1,id:'z',views:{[__core.sourceKey(T,0)]:{source:T,slots:[],draft:[{title:'',prompt:'my prepared scene',after:1,evidence:'',characters:[]}]}}}}});await c.saveChat();await c.reloadCurrentChat();await __wait(1300);},'첫 문단.\n\n둘째 문단입니다.\n\n셋째 문단입니다.\n\n넷째 문단입니다.\n\n다섯째 문단입니다.');
 const drag=async k=>{await p.evaluate(k=>{const t=document.querySelectorAll('#chat .mes[mesid="0"] .mes_text p')[k].firstChild,r=document.createRange();r.setStart(t,0);r.setEnd(t,5);const s=getSelection();s.removeAllRanges();s.addRange(r);},k);await p.waitForTimeout(450);await p.locator('.ap2-plus-seldraw').tap();await p.waitForTimeout(400);};
 const d=p.locator('dialog.ap2-manual');
 // ④ 드래그 창에서 실패한 뒤 다시 누르기 → 두 번째도 고른 부분만, 저장된 장면(초안)은 그대로
 await drag(2);await d.getByRole('button',{name:'생성',exact:true}).click();await p.waitForTimeout(6000);hasKey=true; /* 서버 확인 결과를 5초 기억함 */
 const openStill=await d.count();await d.getByRole('button',{name:'생성',exact:true}).click();await p.waitForTimeout(3000);
 ok('실패한 뒤 다시 누르기',await p.evaluate(()=>({AI:__asks.length,둘다고른부분:__asks.every(a=>/SELECTED PASSAGE/.test(a)),초안:Object.values(SillyTavern.getContext().chat[0].extra.autopic2.views)[0].draft?.[0]?.prompt})),{AI:2,둘다고른부분:true,초안:'my prepared scene'});
 if(!openStill)console.log('  (첫 실패 뒤 창이 닫혀 있었음)');
 // ⑤ 실패한 그림 두 장을 이어서 [다시 그리기]
 await p.evaluate(async()=>{const c=SillyTavern.getContext(),m=c.chat[0];m.extra={};await c.saveChat();await c.reloadCurrentChat();await __wait(1200);window.__scenes=[1,2].map(n=>({camera:'',size:'portrait',prompt:'fail '+n,after:n,evidence:'',characters:[]}));});
 fail=true;await p.evaluate(()=>document.querySelector('#chat .mes[mesid="0"] .ap2-mes-button.fa-wand-magic-sparkles').click());await p.waitForTimeout(500);
 await d.getByRole('radio',{name:'AI가 장면 쓰기'}).click({timeout:1500}).catch(()=>{});await d.getByRole('button',{name:'생성',exact:true}).click();await p.waitForTimeout(3000);
 const cards=await p.locator('#chat .ap2-failed').count();fail=false;slow=1500;draws=0;
 for(let i=0;i<2;i++){await p.evaluate(()=>[...document.querySelectorAll('#chat .ap2-failed button')].find(x=>/다시 그리기/.test(x.textContent))?.click());await p.waitForTimeout(350);}
 await p.waitForTimeout(5000);ok('실패한 그림 두 장 다시 그리기',{실패카드:cards,요청:draws,그림:(await p.evaluate(()=>__pics())).length},{실패카드:2,요청:2,그림:2});
 }catch(e){bad++;console.log('✗ 멈춤',e.message.split('\n')[0]);}
 await p.evaluate(async v=>{const c=SillyTavern.getContext();c.chat.splice(0,c.chat.length,...v.chat);Object.assign(c.extensionSettings.autopic2,v.s);c.saveSettingsDebounced();await c.saveChat();await new Promise(r=>setTimeout(r,1500));},saved);
 console.log(logs.join('\n')||'오류 없음');console.log(bad?`실패 ${bad}`:'통과');await b.close();
})();
