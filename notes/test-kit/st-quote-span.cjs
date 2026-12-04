// 대사가 빈 줄을 넘어가는 답변(“…\n\n…”)에서 문단 뒤(자동) 수동 생성 그림이 그 대사 뒤에 들어가는지(예전엔 답변 맨 끝으로 감).
// (12-04 만들어 두기만 함: 사용자 문제가 이 경우가 아닌 것으로 보여 아직 돌려 보지 않음)
// 끝나면 첫 메시지 글과 그림 위치 설정을 되돌립니다. 인자: 스크린샷 경로(.png, 선택)
const {chromium}=require('playwright');const shot=process.argv[2];
(async()=>{
 const b=await chromium.launch();const p=await b.newPage({viewport:{width:420,height:900}});
 const logs=[];p.on('pageerror',e=>{if(!/Internal S/.test(e.message))logs.push('PAGEERROR '+e.message)});
 await p.route('**/api/plugins/autopic2/health',r=>r.fulfill({json:{version:'0.5.3',models:{},hasKey:true}}));
 await p.route('**/api/plugins/autopic2/jobs',r=>r.fulfill({json:{jobs:[]}}));
 await p.route('**/api/plugins/autopic2/generate',async r=>{const body=r.request().postDataJSON();await r.fulfill({json:{id:body.id,url:'/user/images/autopic2/22222222-2222-4222-8222-222222222222.png',status:'done',created:new Date().toISOString(),scene:body.scene,config:body.config,seed:7}});});
 await p.goto('http://127.0.0.1:8000/');
 await p.waitForFunction(()=>window.SillyTavern?.getContext?.()?.characters?.length>0,null,{timeout:60000});await p.waitForTimeout(2000);
 const layout=()=>p.evaluate(()=>{const text=document.querySelector('#chat .mes[mesid="0"] .mes_text');return[...text.children].map(n=>n.tagName==='FIGURE'?'[그림]':n.textContent.slice(0,5)).join(' ');});
 const cases={
  '대사가 빈 줄을 넘어감 · 그 대사 뒤':['하린은 창가에 섰다.\n\n“오늘은 여기까지야.\n\n내일 또 보자.” 그녀가 말했다.\n\n둘은 언덕 위 벤치에 앉았다.\n\n노을이 천천히 졌다.','내일 또 보자',2],
  '대사가 빈 줄을 넘어감 · 그 뒤 문단':['하린은 창가에 섰다.\n\n“오늘은 여기까지야.\n\n내일 또 보자.” 그녀가 말했다.\n\n둘은 언덕 위 벤치에 앉았다.\n\n노을이 천천히 졌다.','언덕 위 벤치에 앉았다',3],
  '세 문단 넘어감 · 대사 앞부분 인용':['하린은 창가에 섰다.\n\n“오늘은 여기까지야.\n\n바람이 차네.\n\n내일 또 보자.” 그녀가 말했다.\n\n노을이 천천히 졌다.','오늘은 여기까지야',2],
 };
 const saved=await p.evaluate(async()=>{const orig=SillyTavern.getContext.bind(SillyTavern);
   SillyTavern.getContext=()=>{const c=orig();c.generateRaw=async()=>JSON.stringify({scenes:[{camera:'from side',size:'portrait',prompt:'hill bench',after:window.__after,evidence:window.__evidence,characters:[]}]});return c;};
   const c=SillyTavern.getContext();await c.selectCharacterById(0);await new Promise(r=>setTimeout(r,2000));
   const s=c.extensionSettings.autopic2;return{mes:c.chat[0].mes,placement:s.placement,pageFormat:s.pageFormat,maxScenes:s.maxScenes,automatic:s.automatic};});
 for(const [name,[mes,evidence,after]] of Object.entries(cases)){
  await p.evaluate(async ([mes,evidence,after])=>{window.__evidence=evidence;window.__after=after;const c=SillyTavern.getContext();const m=c.chat[0];m.mes=mes;delete m.extra?.autopic2;
    Object.assign(c.extensionSettings.autopic2,{placement:'auto',pageFormat:'single',maxScenes:1,automatic:'off'});c.saveSettingsDebounced();
    await c.saveChat();await c.reloadCurrentChat();await new Promise(r=>setTimeout(r,1500));
    await SillyTavern.getContext().executeSlashCommandsWithOptions('/scenegen mode=ai');},[mes,evidence,after]);
  await p.waitForTimeout(4000);console.log(name,'→',await layout());
 }
 if(shot)await p.screenshot({path:shot,fullPage:true});
 await p.evaluate(async v=>{const c=SillyTavern.getContext();const m=c.chat[0];m.mes=v.mes;delete m.extra?.autopic2;const {mes,...rest}=v;Object.assign(c.extensionSettings.autopic2,rest);c.saveSettingsDebounced();await c.saveChat();await new Promise(r=>setTimeout(r,2500));},saved);
 console.log(logs.join('\n')||'오류 없음');await b.close();
})();
