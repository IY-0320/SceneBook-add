// 실리태번 번역 버튼(원문 ↔ 번역)으로 답변 글이 새로 그려져도 씬북 그림이 바로 다시 보이는지(22차).
// 번역 버튼은 message.extra.display_text를 넣거나 지운 뒤 updateMessageBlock만 부르고 알림(이벤트)은 보내지 않습니다.
// 여기서는 번역 서버 없이 같은 일을 합니다: 번역 → 원문 → 번역. 끝나면 첫 메시지를 되돌립니다. 인자: 스크린샷 폴더(선택)
const {chromium}=require('playwright');const path=require('path');const out=process.argv[2];
const ART='/user/images/autopic2/aaaaaaa1-0000-4000-8000-000000000001.png';
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:412,height:860},deviceScaleFactor:1});
 await p.route('**/api/plugins/autopic2/health',r=>r.fulfill({json:{version:'0.5.3',models:{},hasKey:true}}));
 await p.goto('http://127.0.0.1:8000/');await p.waitForFunction(()=>window.SillyTavern?.getContext?.()?.characters?.length>0,null,{timeout:60000});await p.waitForTimeout(1500);
 const keep=await p.evaluate(async ART=>{const c=SillyTavern.getContext();await c.selectCharacterById(0);await new Promise(r=>setTimeout(r,1500));
   const {sourceKey}=await import('/scripts/extensions/third-party/SceneBook-add/plugin/core.mjs');
   const m=c.chat[0],k=JSON.stringify({mes:m.mes,extra:m.extra??{}});
   m.mes='창밖으로 노을이 번지고 있었다.\n\n"오늘은 여기까지 걷자." 하린이 조용히 말했다.\n\n둘은 언덕 위 벤치에 나란히 앉았다.';
   const job={id:'tr1',url:ART,status:'done',created:new Date().toISOString(),scene:{title:'',prompt:'sunset',after:1,characters:[]},config:{model:'nai-diffusion-4-5-full',width:832,height:1216,steps:28,scale:5,style:'',negative:''},seed:1};
   m.extra={autopic2:{views:{[sourceKey(m.mes,m.swipe_id??0)]:{source:m.mes,draft:[],slots:[{id:'s1',anchor:{index:1,quote:'',source:m.mes},versions:[job],selected:0}]}}}};
   await c.saveChat();await c.reloadCurrentChat();await new Promise(r=>setTimeout(r,2500));return k;},ART);
 const count=()=>p.evaluate(()=>document.querySelectorAll('#chat .mes[mesid="0"] .ap2-figure').length);
 const flip=translated=>p.evaluate(async translated=>{const {updateMessageBlock}=await import('/script.js');const m=SillyTavern.getContext().chat[0];
   if(translated)m.extra.display_text='The sunset was spreading outside the window.\n\n"Let\'s stop walking here today," Harin said quietly.\n\nThe two sat side by side on the bench.';else delete m.extra.display_text;
   updateMessageBlock(0,m);},translated);
 let ok=true;const check=async(label,want)=>{const now=await count();await p.waitForTimeout(700);const later=await count();console.log(label,'바로',now,'· 0.7초 뒤',later);if(later!==want)ok=false;
   if(out){await p.locator('#chat .mes[mesid="0"]').scrollIntoViewIfNeeded();await p.screenshot({path:path.join(out,`translate-${label}.png`)});}};
 await check('처음',1);
 await flip(true);await check('번역',1);
 await flip(false);await check('원문',1);
 await flip(true);await check('다시번역',1);
 await p.evaluate(async keep=>{const k=JSON.parse(keep),c=SillyTavern.getContext(),m=c.chat[0];m.mes=k.mes;m.extra=k.extra;await c.saveChat();await c.reloadCurrentChat();},keep);
 console.log(ok?'통과':'실패');await b.close();process.exit(ok?0:1);})();
