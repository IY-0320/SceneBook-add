// 38차 보강: 멀리 떨어진 답변의 그림으로 '원래 자리로 이동'이 끝까지 가는지. 그림 있는 답변 30개를 만들고 위쪽에서 맨 아래 근처 그림으로 이동.
// 실제 폰처럼 그림 파일이 늦게 도착하게(0.3~0.9초) 만듭니다. 끝나면 채팅을 되돌립니다. 인자: 스크린샷 폴더
const {chromium}=require('playwright');const dir=process.argv[2]||'.';
(async()=>{
 const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:412,height:915},hasTouch:true,isMobile:true});const p=await ctx.newPage();
 const logs=[];p.on('pageerror',e=>{if(!/Internal S/.test(e.message))logs.push('PAGEERROR '+e.message)});
 await p.route('**/api/plugins/autopic2/health',r=>r.fulfill({json:{version:'0.5.3',models:{},hasKey:true}}));
 await p.route('**/api/plugins/autopic2/jobs',r=>r.fulfill({json:{jobs:[]}}));
 await p.route('**/user/images/autopic2/*.png',async r=>{await new Promise(x=>setTimeout(x,300+Math.random()*600));await r.continue();});
 await p.goto('http://127.0.0.1:8000/');
 await p.waitForFunction(()=>window.SillyTavern?.getContext?.()?.characters?.length>0,null,{timeout:60000});await p.waitForTimeout(2000);
 const saved=await p.evaluate(async()=>{const c=SillyTavern.getContext();await c.selectCharacterById(0);await new Promise(r=>setTimeout(r,2000));
   const {sourceKey}=await import('/scripts/extensions/third-party/SceneBook-add/plugin/core.mjs');
   const old={chat:JSON.parse(JSON.stringify(c.chat)),place:c.extensionSettings.autopic2.placement};c.extensionSettings.autopic2.placement='inline';
   const make=i=>{const mes=`答え ${i} の一段落目。\n\n二段落目 ${i}。\n\n三段落目 ${i}。`;const job={id:`far${i}`,url:`/user/images/autopic2/${i%2?'11111111-1111-4111-8111-111111111111':'22222222-2222-4222-8222-222222222222'}.png`,status:'done',created:new Date().toISOString(),scene:{title:'',prompt:`p${i}`,after:2,characters:[]},config:{model:'nai-diffusion-5-full',width:832,height:1216},seed:1};
     return{name:'Seraphina',is_user:false,is_system:false,mes,send_date:Date.now(),swipe_id:0,swipes:[mes],extra:{autopic2:{views:{[sourceKey(mes,0)]:{source:mes,draft:[],slots:[{id:`fs${i}`,anchor:{index:2,quote:`二段落目 ${i}。`},versions:[job],selected:0}]}}}}};};
   c.chat.splice(0,c.chat.length);for(let i=0;i<30;i++){c.chat.push({name:'User',is_user:true,mes:`q${i}`,send_date:Date.now(),extra:{}});c.chat.push(make(i));}
   await c.saveChat();await c.reloadCurrentChat();await new Promise(r=>setTimeout(r,2500));return old;});
 const UP=process.argv[3]==='up';
 // 아래로: 위쪽 답변(mesid 11)에서 55로. 위로: 맨 아래에서 13으로.
 await p.evaluate(up=>{if(up){const c=document.getElementById('chat');c.scrollTop=c.scrollHeight;}else document.querySelector('#chat .mes[mesid="11"]').scrollIntoView({block:'start'});},UP);await p.waitForTimeout(1200);
 const target=UP?13:55;
 // 이동하는 동안 사이 답변들이 늦게 커짐(번역 글 도착 · 다른 확장)
 await p.evaluate(()=>{setTimeout(()=>{for(let i=3;i<59;i+=2){const d=document.createElement('div');d.style.height='120px';d.className='late-grow';document.querySelector(`#chat .mes[mesid="${i}"] .mes_text`)?.append(d);}},250);setTimeout(()=>{const c=document.getElementById('chat');c.scrollTop=c.scrollHeight;},700);/* 다른 무언가가 화면을 맨 아래로 끌어감 */setTimeout(()=>{for(let i=5;i<59;i+=4){const d=document.createElement('div');d.style.height='200px';document.querySelector(`#chat .mes[mesid="${i}"] .mes_text`)?.append(d);}},1200);});
 const r=await p.evaluate(async t=>{const mod=await import('/scripts/extensions/third-party/SceneBook-add/src/addon/goto-picture.mjs');await mod.plusGotoPicture({id:`far${(t-1)/2}`});return true;},target).catch(e=>e.message);
 await p.waitForTimeout(3500);
 const pos=await p.evaluate(t=>{const f=document.querySelector(`#chat .mes[mesid="${t}"] .ap2-figure`);const r=f.getBoundingClientRect();const top=[...document.querySelectorAll('#chat .mes')].find(m=>{const b=m.getBoundingClientRect();return b.bottom>60;});return{top:r.top|0,bottom:r.bottom|0,firstVisible:top?.getAttribute('mesid')};},target);
 console.log('이동 결과',r,'| 목표 그림 화면 안',pos.bottom>0&&pos.top<915,JSON.stringify(pos));
 await p.screenshot({path:`${dir}/far.png`});
 await p.evaluate(async v=>{const c=SillyTavern.getContext();c.chat.splice(0,c.chat.length,...v.chat);c.extensionSettings.autopic2.placement=v.place;c.saveSettingsDebounced();await c.saveChat();await c.reloadCurrentChat();await new Promise(r=>setTimeout(r,1500));},saved);
 console.log(logs.join('\n')||'오류 없음');await b.close();
})();
