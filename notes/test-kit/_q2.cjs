// 따옴표 짝이 안 맞는 답변(“…" 등)에서 문단 뒤(자동) 수동 생성(AI가 장면 쓰기) 그림이 고른 문단 뒤에 들어가는지.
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
  '“…" 짝 안 맞음':'하린은 창가에 섰다.\n\n“오늘은 여기까지야." 그녀가 말했다.\n\n둘은 언덕 위 벤치에 앉았다.\n\n노을이 천천히 졌다.',
  '"…” 짝 안 맞음':'하린은 창가에 섰다.\n\n"오늘은 여기까지야.” 그녀가 말했다.\n\n둘은 언덕 위 벤치에 앉았다.\n\n노을이 천천히 졌다.',
  '일본어 「」':'朝の冷たい空気を切って、軽い足音が坂道の向こうへ遠ざかっていく。\n\n角を曲がるまで一度も振り返らなかった背中。それを見送ってから、彼は小さく息を吐いた。\n\n「……行っちまったな」\n\n二人は丘の上のベンチに腰を下ろした。\n\n夕焼けがゆっくりと沈んでいった。',
  '짝 맞음':'하린은 창가에 섰다.\n\n“오늘은 여기까지야.” 그녀가 말했다.\n\n둘은 언덕 위 벤치에 앉았다.\n\n노을이 천천히 졌다.',
 };
 const saved=await p.evaluate(async()=>{const orig=SillyTavern.getContext.bind(SillyTavern);
   SillyTavern.getContext=()=>{const c=orig();c.generateRaw=async(a)=>((window.P??=[]).push(typeof a.prompt==='string'?a.prompt:JSON.stringify(a.prompt)),JSON.stringify({scenes:[{camera:'from side',size:'portrait',prompt:'hill bench',after:window.AFTER??3,evidence:window.EV??'언덕 위 벤치에 앉았다',characters:[]}]}));return c;};
   const c=SillyTavern.getContext();await c.selectCharacterById(0);await new Promise(r=>setTimeout(r,2000));
   const s=c.extensionSettings.autopic2;return{mes:c.chat[0].mes,placement:s.placement,pageFormat:s.pageFormat,maxScenes:s.maxScenes,automatic:s.automatic};});
 for(const [name,mes] of Object.entries(cases)){
  await p.evaluate(async mes=>{const c=SillyTavern.getContext();const m=c.chat[0];m.mes=mes;const jp=/[ぁ-ん]/.test(mes);window.EV=jp?'丘の上のベンチに腰を下ろした':undefined;window.AFTER=jp?4:3;delete m.extra?.autopic2;
    Object.assign(c.extensionSettings.autopic2,{placement:'auto',pageFormat:'single',maxScenes:1,automatic:'off'});c.saveSettingsDebounced();
    await c.saveChat();await c.reloadCurrentChat();await new Promise(r=>setTimeout(r,1500));
    await SillyTavern.getContext().executeSlashCommandsWithOptions('/scenegen mode=ai');},mes);
  await p.waitForTimeout(4000);console.log(name,'→',await layout());
 }
 require('fs').writeFileSync(process.env.W+'/prompt.txt',(await p.evaluate(()=>window.P.at(-2)))||'');
 if(shot)await p.screenshot({path:shot,fullPage:true});
 await p.evaluate(async v=>{const c=SillyTavern.getContext();const m=c.chat[0];m.mes=v.mes;delete m.extra?.autopic2;const {mes,...rest}=v;Object.assign(c.extensionSettings.autopic2,rest);c.saveSettingsDebounced();await c.saveChat();await new Promise(r=>setTimeout(r,2500));},saved);
 console.log(logs.join('\n')||'오류 없음');await b.close();
})();
