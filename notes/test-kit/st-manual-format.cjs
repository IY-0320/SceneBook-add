// 그림 설정이 웹툰 컷(아래로 쌓기)일 때, 수동 생성 창에서 '삽화'를 고르고 AI가 장면 쓰기 → 문단 뒤(자동)로 고른 문단 뒤에 삽화가 들어가는지.
// (고치기 전: 창에서 고른 형식이 그리기 직전에 설정값으로 돌아가 웹툰 컷 배치 = 답변 아래로 감)
// 끝나면 첫 메시지 글과 설정을 되돌립니다. 인자: 스크린샷 경로(.png, 선택)
const {chromium}=require('playwright');const shot=process.argv[2];
(async()=>{
 const b=await chromium.launch();const p=await b.newPage({viewport:{width:420,height:900}});
 const logs=[];p.on('pageerror',e=>{if(!/Internal S/.test(e.message))logs.push('PAGEERROR '+e.message)});
 const sent=[];
 await p.route('**/api/plugins/autopic2/health',r=>r.fulfill({json:{version:'0.5.3',models:{},hasKey:true}}));
 await p.route('**/api/plugins/autopic2/jobs',r=>r.fulfill({json:{jobs:[]}}));
 await p.route('**/api/plugins/autopic2/generate',async r=>{const body=r.request().postDataJSON();sent.push({cut:!!body.scene?.cut,page:!!body.scene?.page});await r.fulfill({json:{id:body.id,url:'/user/images/autopic2/22222222-2222-4222-8222-222222222222.png',status:'done',created:new Date().toISOString(),scene:body.scene,config:body.config,seed:7}});});
 await p.goto('http://127.0.0.1:8000/');
 await p.waitForFunction(()=>window.SillyTavern?.getContext?.()?.characters?.length>0,null,{timeout:60000});await p.waitForTimeout(2000);
 const layout=()=>p.evaluate(()=>{const text=document.querySelector('#chat .mes[mesid="0"] .mes_text');return[...text.children].map(n=>n.tagName==='FIGURE'?'[그림]':n.textContent.slice(0,5)).join(' ');});
 const saved=await p.evaluate(async()=>{const orig=SillyTavern.getContext.bind(SillyTavern);
   SillyTavern.getContext=()=>{const c=orig();c.generateRaw=async()=>JSON.stringify({scenes:[{camera:'from side',size:'portrait',prompt:'hill bench',after:4,evidence:'丘の上のベンチに腰を下ろした',characters:[]}]});return c;};
   const c=SillyTavern.getContext();await c.selectCharacterById(0);await new Promise(r=>setTimeout(r,2000));
   const s=c.extensionSettings.autopic2,keys=['placement','pageFormat','cutLayout','maxScenes','automatic','model'];const old={mes:c.chat[0].mes,s:Object.fromEntries(keys.map(k=>[k,s[k]]))};
   const m=c.chat[0];m.mes='朝の冷たい空気を切って、軽い足音が坂道の向こうへ遠ざかっていく。\n\n角を曲がるまで一度も振り返らなかった背中。\n\n「……行っちまったな」\n\n二人は丘の上のベンチに腰を下ろした。\n\n夕焼けがゆっくりと沈んでいった。';delete m.extra?.autopic2;
   Object.assign(s,{placement:'auto',pageFormat:'cuts',cutLayout:'stack',maxScenes:1,automatic:'off',model:'nai-diffusion-5-full'});c.saveSettingsDebounced();
   await c.saveChat();await c.reloadCurrentChat();await new Promise(r=>setTimeout(r,1500));return old;});
 const mes=p.locator('#chat .mes[mesid="0"]');await mes.hover();
 await mes.locator('.extraMesButtonsHint').click().catch(()=>{});await p.waitForTimeout(300);
 await mes.locator('.ap2-mes-button.fa-wand-magic-sparkles').click();await p.waitForTimeout(700);
 const d=p.locator('dialog.ap2-manual');
 console.log('창을 열 때 그림 형식:',await d.locator('[role=radiogroup][aria-label="그림 형식"] [aria-checked=true]').textContent());
 await d.getByRole('radio',{name:'AI가 장면 쓰기'}).click();await d.getByRole('radio',{name:'삽화',exact:true}).click();
 await d.getByRole('button',{name:'생성'}).click();await p.waitForTimeout(5000);
 console.log('삽화 골라 생성 →',await layout(),'| 웹툰 컷으로 그렸나',JSON.stringify(sent));
 if(shot)await p.screenshot({path:shot,fullPage:true});
 await p.evaluate(async v=>{const c=SillyTavern.getContext();const m=c.chat[0];m.mes=v.mes;delete m.extra?.autopic2;Object.assign(c.extensionSettings.autopic2,v.s);c.saveSettingsDebounced();await c.saveChat();await new Promise(r=>setTimeout(r,2500));},saved);
 console.log(logs.join('\n')||'오류 없음');await b.close();
})();
