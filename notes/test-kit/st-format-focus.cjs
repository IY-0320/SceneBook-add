// 28차: 한 답변에 그림 A(1문단 뒤) · B(3문단 뒤). B를 연필에서 웹툰 컷으로 바꾸면 A 장면으로 그려지던 문제.
// ① AI 지시 맨 끝에 'B의 문단 순간만'(FORMAT CHANGE) 줄이 있는지 · 웹툰 컷 · 배치 규칙보다 뒤인지
//    가짜 AI는 실제 AI 흉내: FORMAT CHANGE가 가리키는 문단이 있으면 그 문단, 없으면 답변 첫 문단을 그림.
// ② B 자리에 묶음 기록 없는 '잘못된 웹툰'(A 장면)이 있어도 그 지시를 불러오지 않는지
// ③ 같은 그림에서 바꿔 만든 웹툰 ↔ 삽화는 계속 AI 없이 불러오는지
// 인자: 스크린샷 폴더 [wrong] (wrong이면 B 자리에 잘못된 웹툰 버전을 미리 넣음)
const {chromium}=require('playwright');const path=require('path');
const out=process.argv[2]||'.',wrong=process.argv[3]==='wrong';
(async()=>{
 const b=await chromium.launch();const p=await b.newPage({viewport:{width:1100,height:900}});
 const logs=[];p.on('pageerror',e=>{if(!/Internal S/.test(e.message))logs.push('PAGEERROR '+e.message)});
 const sent=[];
 await p.route('**/api/plugins/autopic2/health',r=>r.fulfill({json:{version:'0.5.3',models:{},hasKey:true}}));
 await p.route('**/api/plugins/autopic2/jobs',r=>r.fulfill({json:{jobs:[]}}));
 await p.route('**/api/plugins/autopic2/generate',async r=>{const body=r.request().postDataJSON();sent.push(body);await r.fulfill({json:{id:body.id,url:'/user/images/autopic2/22222222-2222-4222-8222-222222222222.png',status:'done',created:new Date().toISOString(),scene:body.scene,config:body.config,seed:7}});});
 await p.goto('http://127.0.0.1:8000/');await p.waitForFunction(()=>window.SillyTavern?.getContext?.()?.characters?.length>0,null,{timeout:60000});await p.waitForTimeout(1500);
 await p.evaluate(()=>{
   const orig=SillyTavern.getContext.bind(SillyTavern);window.asked=[];
   SillyTavern.getContext=()=>{const c=orig();c.generateRaw=async({prompt})=>{const t=typeof prompt==='string'?prompt:JSON.stringify(prompt);
     const focus=t.match(/FORMAT CHANGE OF ONE PICTURE[^]*?TARGET block (\d+)/),n=focus?Number(focus[1]):1;
     const at=k=>{const i=t.indexOf(k);return i<0?-1:i;};
     window.asked.push({focus:focus?n:null,afterEpisode:at('FORMAT CHANGE')>at('EPISODE MODE'),afterPlacement:at('FORMAT CHANGE')>at('Images are placed between paragraphs'),hasQuote:/FORMAT CHANGE[^]*?"Third paragraph/.test(t)});
     const words={1:'wake up in bed',2:'walk to the kitchen',3:'pour the tea'}[n];
     return JSON.stringify({scenes:[{camera:'from side',size:'portrait',prompt:`strip: ${words}`,after:n,evidence:'',characters:[],panels:[{text:words,characters:[{name:'Alice',action:'girl',x:.5,y:.5}]},{text:'close-up',characters:[]}]}]});};return c;};});
 await p.evaluate(async WRONG=>{
   const c=SillyTavern.getContext();await c.selectCharacterById(0);await new Promise(r=>setTimeout(r,1500));
   const {sourceKey}=await import('/scripts/extensions/third-party/SceneBook-add/plugin/core.mjs');
   const m=c.chat[0];m.mes='First paragraph: you wake up in bed.\n\nSecond paragraph: you walk to the kitchen.\n\nThird paragraph: she pours the tea.';
   const cfg={model:'nai-diffusion-5-full',width:832,height:1216,steps:28,scale:5,style:'',negative:''};
   const single=(id,after,prompt)=>({id,url:'/user/images/autopic2/11111111-1111-4111-8111-111111111111.png',status:'done',created:new Date().toISOString(),scene:{title:'',prompt:'p',after,characters:[]},plainScene:{title:'',prompt,camera:'upper body',after,evidence:'',characters:[{name:'Alice',prompt:'girl'}]},config:cfg,seed:1});
   const A=single('a1',1,'A 장면 bedroom morning'),B=single('b1',3,'B 장면 kitchen tea');
   const bad={id:'bad',cut:true,url:A.url,status:'done',created:new Date().toISOString(),scene:{title:'',prompt:'p',after:3,characters:[]},pageScene:{title:'',prompt:'잘못된 웹툰: wake up in bed',camera:'from side',after:3,evidence:'',characters:[],pageFormat:'webtoon',cut:true,page:{panels:[{text:'wake up in bed',characters:[]},{text:'x',characters:[]}]}},config:{...cfg,width:832,height:1600},seed:2};
   m.extra={autopic2:{views:{[sourceKey(m.mes,m.swipe_id??0)]:{source:m.mes,draft:[],slots:[
     {id:'sA',anchor:{index:1,quote:'First paragraph: you wake up in bed.'},versions:[A],selected:0},
     {id:'sB',anchor:{index:3,quote:'Third paragraph: she pours the tea.'},versions:WRONG?[bad,B]:[B],selected:WRONG?1:0}]}}}};
   const s=c.extensionSettings.autopic2;Object.assign(s,{placement:'auto',model:'nai-diffusion-5-full',pageFormat:'single',automatic:'off',maxScenes:3});
   c.saveSettingsDebounced();await c.saveChat();await c.reloadCurrentChat();},wrong);
 await p.waitForTimeout(2000);
 const slotB=()=>p.evaluate(()=>{const m=SillyTavern.getContext().chat[0];const s=Object.values(m.extra.autopic2.views)[0].slots.find(x=>x.id==='sB');const j=s.versions[s.selected];return{versions:s.versions.length,format:j.cut?'cuts':j.pageScene?.pageFormat??'single',scene:(j.pageScene??j.plainScene)?.prompt,from:j.plusFrom??''};});
 const toasts=()=>p.evaluate(()=>{const t=[...document.querySelectorAll('#toast-container .toast')].map(t=>t.textContent.trim().replace(/\s+/g,' ').replace(/^×씬북\+/,''));document.querySelectorAll('#toast-container .toast').forEach(x=>x.remove());return t;});
 const pencilB=async()=>{await p.locator('#chat .ap2-figure').nth(1).locator('.ap2-image-open').click();await p.waitForTimeout(700);await p.locator('dialog.ap2-viewer .ap2-viewer-footer button',{hasText:'수정'}).click();await p.waitForTimeout(900);return p.locator('dialog.ap2-quick-edit').last();};
 const switchTo=async(fmt,label)=>{
   let qe=await pencilB();await toasts();const before=(await p.evaluate(()=>window.asked.length));
   await qe.locator('section',{hasText:'그림 형식'}).locator('select').selectOption(fmt);await p.waitForTimeout(800);qe=p.locator('dialog.ap2-quick-edit').last();
   const picked=await toasts();
   await qe.getByRole('button',{name:'다시 그리기'}).click();await p.waitForTimeout(4500);
   const asked=(await p.evaluate(()=>window.asked)).slice(before);
   console.log(label,'| 고를 때 알림',JSON.stringify(picked),'| AI',JSON.stringify(asked),'| B 자리',JSON.stringify(await slotB()),'| 그린 뒤 알림',JSON.stringify((await toasts()).filter(t=>/장면 수|오류|못/.test(t))));
 };
 console.log('B 자리 처음',JSON.stringify(await slotB()));
 await switchTo('cuts','B → 웹툰 컷');
 await p.screenshot({path:path.join(out,`focus-${wrong?'wrong':'clean'}.png`)});
 await switchTo('single','B 웹툰 → 삽화(같은 묶음, AI 0번이어야)');
 await switchTo('cuts','B 삽화 → 웹툰 컷 다시(같은 묶음, AI 0번이어야)');
 await p.evaluate(()=>{const s=SillyTavern.getContext().extensionSettings.autopic2;Object.assign(s,{maxScenes:2,pageFormat:'single'});SillyTavern.getContext().saveSettingsDebounced();});
 console.log(logs.join('\n'));await b.close();
})();
