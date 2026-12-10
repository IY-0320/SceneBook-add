// 27차: 그림 고치기(연필)에서 형식을 삽화 → 웹툰 컷(또는 다른 형식)으로 바꿔 다시 그리기.
// 최대 장 수가 2 이상이면 웹툰 컷 지시가 '1~N장, 장면 수에 대한 앞 지시는 무시'라서 실제 AI가 여러 장을 써 옴
// → 원본 analyze가 '수정 중 장면 수가 바뀌었습니다'로 멈추던 문제. 가짜 AI도 지시가 허락하는 만큼(최대 2장) 써 옴.
// 인자: 형식(cuts|webtoon|manga|single), 스크린샷 폴더. single이면 웹툰 컷 그림에서 시작해 삽화로 되돌림(예전 삽화 버전 없음 → AI 1번).
const {chromium}=require('playwright');const path=require('path');
const fmt=process.argv[2]||'cuts',out=process.argv[3]||'.';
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
   SillyTavern.getContext=()=>{const c=orig();c.generateRaw=async({prompt})=>{const t=JSON.stringify(prompt);
     const range=t.match(/between 1 and (\d)/),many=range?Math.min(2,Number(range[1])):1; /* 실제 AI처럼: 웹툰 컷 지시가 허락하는 만큼 */
     window.asked.push({many,oneLine:/Rewrite only this one scene/.test(t),range:range?.[0]??''});
     const strip=i=>({camera:'from side',size:'portrait',prompt:`kitchen, strip ${i}`,after:i+1,evidence:i?'she pours the tea':'you wake up',characters:[],panels:[{text:'Alice pours tea',characters:[{name:'Alice',action:'girl, pouring tea',x:.5,y:.5}]},{text:'cup close-up',characters:[]}]});
     return JSON.stringify({scenes:Array.from({length:many},(_,i)=>strip(i))});};return c;};});
 await p.evaluate(async FMT=>{
   const c=SillyTavern.getContext();await c.selectCharacterById(0);await new Promise(r=>setTimeout(r,1500));
   const {sourceKey}=await import('/scripts/extensions/third-party/SceneBook-add/plugin/core.mjs');
   const m=c.chat[0];m.mes='First paragraph: you wake up.\n\nSecond paragraph: she pours the tea.';
   const plainScene={title:'',prompt:'삽화 지시 cottage kitchen',camera:'upper body',after:2,evidence:'',characters:[{name:'Alice',prompt:'girl, pouring tea'}]};
   const fromCuts=FMT==='single';
   const job={...(fromCuts?{cut:true,pageScene:{title:'',prompt:'kitchen',camera:'from side',after:2,evidence:'',characters:[],pageFormat:'webtoon',cut:true,page:{panels:[{text:'Alice pours tea',characters:[{name:'Alice',prompt:'girl, pouring tea',x:.5,y:.5}]},{text:'cup',characters:[]}]}}}:{}),id:'v1',url:'/user/images/autopic2/11111111-1111-4111-8111-111111111111.png',status:'done',created:new Date().toISOString(),scene:{title:'',prompt:'p',after:2,characters:[]},...(fromCuts?{}:{plainScene}),config:{model:'nai-diffusion-5-full',width:832,height:1216,steps:28,scale:5,style:'',negative:''},seed:1};
   m.extra={autopic2:{views:{[sourceKey(m.mes,m.swipe_id??0)]:{source:m.mes,draft:[],slots:[{id:'s1',anchor:{index:2,quote:'Second paragraph: she pours the tea.'},versions:[job],selected:0}]}}}};
   const s=c.extensionSettings.autopic2;Object.assign(s,{placement:'auto',model:'nai-diffusion-5-full',pageFormat:'single',automatic:'off',maxScenes:3});
   c.saveSettingsDebounced();await c.saveChat();await c.reloadCurrentChat();},fmt);
 await p.waitForTimeout(2000);
 const info=()=>p.evaluate(()=>{const m=SillyTavern.getContext().chat[0];const s=Object.values(m.extra.autopic2.views)[0].slots[0];const j=s.versions[s.selected];return{versions:s.versions.length,format:j.cut?'cuts':j.pageScene?.pageFormat??'single'};});
 const toasts=()=>p.evaluate(()=>[...document.querySelectorAll('#toast-container .toast')].map(t=>t.textContent.trim().replace(/\s+/g,' ')).filter(t=>/장면 수|씬북/.test(t)));
 await p.locator('#chat .ap2-image-open').first().click();await p.waitForTimeout(700);await p.locator('dialog.ap2-viewer .ap2-viewer-footer button',{hasText:'수정'}).click();await p.waitForTimeout(900);
 let qe=p.locator('dialog.ap2-quick-edit').last();
 await qe.locator('section',{hasText:'그림 형식'}).locator('select').selectOption(fmt);await p.waitForTimeout(500);qe=p.locator('dialog.ap2-quick-edit').last();
 await qe.getByRole('button',{name:'다시 그리기'}).click();await p.waitForTimeout(4500);
 await p.screenshot({path:path.join(out,`format-switch-${fmt}.png`)});
 console.log('형식',fmt,'| AI 요청',JSON.stringify(await p.evaluate(()=>window.asked)),'| NovelAI 요청',sent.length,'| 그림',JSON.stringify(await info()));
 console.log('알림',JSON.stringify(await toasts()));
 console.log('그 뒤 설정 최대 장 수(3이어야)',await p.evaluate(()=>SillyTavern.getContext().extensionSettings.autopic2.maxScenes),'| 보낸 그림 설정 maxScenes',sent[0]?.config?.maxScenes);
 await p.evaluate(()=>{const s=SillyTavern.getContext().extensionSettings.autopic2;Object.assign(s,{maxScenes:2,pageFormat:'single'});SillyTavern.getContext().saveSettingsDebounced();});
 console.log(logs.join('\n'));await b.close();
})();
