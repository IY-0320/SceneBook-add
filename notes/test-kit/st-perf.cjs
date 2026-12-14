// 부하 점검: 그림 있는 답변 60개(답변마다 그림 2자리 · 버전 3개)를 만들고 CPU를 4배 느리게(폰 흉내) 한 뒤
// ① 그림 다시 넣기 한 바퀴(바뀐 것 없음 / 전부 새로 그림) 시간 ② 글이 스트리밍되듯 바뀔 때 · 스크롤 · 글 고르기 때 50ms 넘는 긴 작업을 잽니다.
// 테스트 사본 index.js 끝에 globalThis.__ap2Render 를 붙여 쓰므로 설치 사본에서만 돌립니다. 끝나면 채팅을 되돌립니다. 인자: 없음
const {chromium}=require('playwright');
(async()=>{
 const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:412,height:915},hasTouch:true,isMobile:true});const p=await ctx.newPage();
 const logs=[];p.on('pageerror',e=>{if(!/Internal S/.test(e.message))logs.push('PAGEERROR '+e.message)});
 await p.route('**/api/plugins/autopic2/health',r=>r.fulfill({json:{version:'0.5.3',models:{},hasKey:true}}));
 await p.route('**/api/plugins/autopic2/jobs',r=>r.fulfill({json:{jobs:[]}}));
 const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==','base64');
 await p.route('**/user/images/autopic2/**',r=>r.fulfill({body:png,contentType:'image/png'}));
 await p.goto('http://127.0.0.1:8000/');
 await p.waitForFunction(()=>window.SillyTavern?.getContext?.()?.characters?.length>0,null,{timeout:60000});await p.waitForTimeout(2000);
 const saved=await p.evaluate(async()=>{const c=SillyTavern.getContext();await c.selectCharacterById(0);await new Promise(r=>setTimeout(r,2000));
   const {sourceKey}=await import('/scripts/extensions/third-party/SceneBook-add/plugin/core.mjs');
   const old={chat:JSON.parse(JSON.stringify(c.chat))};
   const para=i=>Array.from({length:8},(_,k)=>`第${i}話の${k}段落。二人は静かに話し続けた。「そうだね」と彼は笑った。窓の外では雨が降っていた。`.repeat(3)).join('\n\n');
   const mk=(i)=>{const mes=para(i),swipe=0;const v=(s)=>Array.from({length:3},(_,j)=>({id:`perf-${i}-${s}-${j}`,url:`/user/images/autopic2/${String(i).padStart(8,'0')}-${s}${j}11-4111-8111-111111111111.png`,status:'done',created:new Date().toISOString(),scene:{prompt:'2boys, room',characters:[]},config:{model:'nai-diffusion-5-full',width:832,height:1216},seed:j}));
     return{name:c.name2,is_user:false,is_system:false,send_date:'',mes,swipe_id:0,swipes:[mes],extra:{autopic2:{views:{[sourceKey(mes,swipe)]:{source:mes,slots:[{id:`a${i}`,anchor:{index:2,quote:'二人は'},versions:v('a'),selected:2},{id:`b${i}`,anchor:{index:6,quote:'二人は'},versions:v('b'),selected:2}]}}}}};};
   c.chat.length=0;for(let i=0;i<60;i++){c.chat.push({name:'User',is_user:true,mes:`質問${i}`,send_date:'',extra:{}});c.chat.push(mk(i));}
   await c.saveChat();await c.reloadCurrentChat();await new Promise(r=>setTimeout(r,4000));return old;});
 const figs=await p.locator('#chat .ap2-figure').count(),msgs=await p.locator('#chat .mes').count();
 const cdp=await ctx.newCDPSession(p);await cdp.send('Emulation.setCPUThrottlingRate',{rate:4});
 await p.evaluate(()=>{window.__long=[];new PerformanceObserver(l=>{for(const e of l.getEntries())window.__long.push(Math.round(e.duration));}).observe({type:'longtask',buffered:false});});
 const pass=await p.evaluate(async()=>{const ids=[...document.querySelectorAll('#chat .mes[mesid]')].map(n=>Number(n.getAttribute('mesid')));
   const t0=performance.now();for(const i of ids)globalThis.__ap2Render(i);const same=performance.now()-t0;
   document.querySelectorAll('#chat .ap2-figure,#chat .ap2-tools').forEach(x=>x.remove());await new Promise(r=>setTimeout(r,300));window.__long.length=0;
   const t1=performance.now();for(const i of ids)globalThis.__ap2Render(i);const fresh=performance.now()-t1;
   return{same:Math.round(same),fresh:Math.round(fresh),n:ids.length};});
 await p.waitForTimeout(800);const afterFresh=await p.evaluate(()=>window.__long.splice(0));
 // 스트리밍 흉내(그림 없는 메시지 118): 글을 0.05초마다 200번 바꿈. 이 동안 CPU 프로필로 씬북 코드가 쓴 시간을 따로 셉니다.
 await cdp.send('Profiler.enable');await cdp.send('Profiler.setSamplingInterval',{interval:200});await cdp.send('Profiler.start');
 await p.evaluate(async()=>{const t=document.querySelector('#chat .mes[mesid="118"] .mes_text');const base=t.innerHTML;for(let i=0;i<200;i++){t.innerHTML=base+'<p>'+'新しい言葉 '.repeat(i)+'</p>';await new Promise(r=>setTimeout(r,50));}t.innerHTML=base;});
 await p.waitForTimeout(800);const stream=await p.evaluate(()=>window.__long.splice(0));
 {const {profile}=await cdp.send('Profiler.stop');const dt={};const ids=new Map(profile.nodes.map(n=>[n.id,n]));
   const tot={};profile.samples.forEach((id,i)=>{const n=ids.get(id);const u=n.callFrame.url||'('+n.callFrame.functionName+')';const k=/SceneBook-add/.test(u)?'씬북:'+u.split('/SceneBook-add/')[1]+':'+n.callFrame.functionName:/^\(/.test(u)?u:'실리·기타';tot[k]=(tot[k]||0)+(profile.timeDeltas[i]||0);});
   const ms=Object.entries(tot).map(([k,v])=>[k,Math.round(v/1000)]).sort((a,b)=>b[1]-a[1]);
   const ours=ms.filter(([k])=>k.startsWith('씬북')).reduce((n,[,v])=>n+v,0),all=ms.reduce((n,[,v])=>n+v,0);
   console.log('스트리밍 동안 CPU 시간(ms): 전체',all,'| 씬북',ours);console.log(ms.slice(0,8).map(([k,v])=>k+' '+v).join(' / '));}
 await cdp.send('Profiler.start');
 await p.evaluate(async()=>{const t=document.querySelector('#chat .mes:last-child .mes_text');const base=t.innerHTML;for(let i=0;i<60;i++){t.innerHTML=base+'<p>'+'新しい言葉 '.repeat(i)+'</p>';await new Promise(r=>setTimeout(r,50));}t.innerHTML=base;});
 await p.waitForTimeout(800);
 {const {profile}=await cdp.send('Profiler.stop');const ids=new Map(profile.nodes.map(n=>[n.id,n]));let ours=0,tone=0;profile.samples.forEach((id,i)=>{const n=ids.get(id);if(/SceneBook-add/.test(n.callFrame.url)){ours+=profile.timeDeltas[i]||0;if(n.callFrame.functionName==='syncTone')tone+=profile.timeDeltas[i]||0;}});
  console.log('그림 있는 답변 글을 60번 통째로 바꿀 때 씬북 CPU',Math.round(ours/1000),'ms (그중 색 맞추기',Math.round(tone/1000),'ms)');}
 await p.evaluate(async()=>{const chat=document.getElementById('chat');for(let i=0;i<40;i++){chat.scrollTop=chat.scrollHeight*(i%2?0.2:0.8);await new Promise(r=>setTimeout(r,50));}});
 await p.waitForTimeout(500);const scroll=await p.evaluate(()=>window.__long.splice(0));
 await p.evaluate(async()=>{const t=document.querySelector('#chat .mes:last-child .mes_text p');for(let i=0;i<20;i++){const r=document.createRange();r.setStart(t.firstChild,0);r.setEnd(t.firstChild,Math.min(5+i*3,t.firstChild.length));const s=getSelection();s.removeAllRanges();s.addRange(r);await new Promise(x=>setTimeout(x,60));}getSelection().removeAllRanges();});
 await p.waitForTimeout(500);const select=await p.evaluate(()=>window.__long.splice(0));
 console.log('메시지',msgs,'| 그림',figs);
 console.log(`그림 넣기 한 바퀴(메시지 ${pass.n}개, CPU 4배 느림): 바뀐 것 없음 ${pass.same}ms · 전부 새로 그림 ${pass.fresh}ms`);
 console.log('50ms 넘은 작업 → 새로 그림 뒤',afterFresh,'| 스트리밍 200번',stream,'| 스크롤',scroll,'| 글 고르기',select);
 await cdp.send('Emulation.setCPUThrottlingRate',{rate:1});
 await p.evaluate(async v=>{const c=SillyTavern.getContext();c.chat.length=0;c.chat.push(...v.chat);await c.saveChat();await c.reloadCurrentChat();await new Promise(r=>setTimeout(r,1500));},saved);
 console.log(logs.join('\n')||'오류 없음');await b.close();
})();
