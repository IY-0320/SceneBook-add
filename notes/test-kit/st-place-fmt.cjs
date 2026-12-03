// 문단 뒤(자동)에서 만화·웹툰 형식 그림이 문단 사이에 들어가는지, 연필로 한 그림만 형식을 바꿔도 다른 그림 자리가 그대로인지.
// 인자: 그림 형식(webtoon|cuts|manga|comic), 스크린샷 경로(.png)
const {chromium}=require('playwright');
const fmt=process.argv[2]||'webtoon',shot=process.argv[3];
(async()=>{
 const b=await chromium.launch();const p=await b.newPage({viewport:{width:420,height:900}});
 const logs=[];p.on('pageerror',e=>{if(!/Internal S/.test(e.message))logs.push('PAGEERROR '+e.message)});
 await p.route('**/api/plugins/autopic2/health',r=>r.fulfill({json:{version:'0.5.3',models:{},hasKey:true}}));
 await p.route('**/api/plugins/autopic2/jobs',r=>r.fulfill({json:{jobs:[]}}));
 await p.route('**/api/plugins/autopic2/generate',async r=>{const body=r.request().postDataJSON();await r.fulfill({json:{id:body.id,url:'/user/images/autopic2/22222222-2222-4222-8222-222222222222.png',status:'done',created:new Date().toISOString(),scene:body.scene,config:body.config,seed:7}});});
 await p.goto('http://127.0.0.1:8000/');
 await p.waitForFunction(()=>window.SillyTavern?.getContext?.()?.characters?.length>0,null,{timeout:60000});
 await p.waitForTimeout(2000);
 const layout=()=>p.evaluate(()=>{const text=document.querySelector('#chat .mes[mesid="0"] .mes_text');return[...text.children].map(n=>n.tagName==='FIGURE'?'[그림'+(n.classList.contains('ap2-cut')?' 컷':'')+']':n.textContent.slice(0,6)).join(' ');});
 await p.evaluate(async fmt=>{
   const orig=SillyTavern.getContext.bind(SillyTavern);window.prompts=[];
   const ev=['she pours the tea','rain starts outside'];
   SillyTavern.getContext=()=>{const c=orig();c.generateRaw=async({prompt})=>{const t=JSON.stringify(prompt);window.prompts.push(t);const page=/panel/i.test(t);const one=/scene-writing|existing|keep/i.test(t)&&window.oneScene;
     const make=(i)=>({camera:'from side, upper body',size:'portrait',prompt:'cottage',after:i===0?2:3,evidence:ev[i],characters:[{name:'Alice',action:'girl, pouring tea'}],...(page?{panels:[{text:'Alice pours tea',characters:[{name:'Alice',action:'girl, pouring tea',x:.5,y:.5}]},{text:'cup close-up',characters:[]}]}:{})});
     return JSON.stringify({scenes:window.oneScene?[make(window.oneScene-1)]:[make(0),make(1)]});};return c;};
   const c=SillyTavern.getContext();await c.selectCharacterById(0);await new Promise(r=>setTimeout(r,2000));
   const m=c.chat[0];m.mes='First paragraph: you wake up in a cottage.\n\nSecond paragraph: she pours the tea and smiles.\n\nThird paragraph: rain starts outside.\n\nFourth paragraph: the end.';delete m.extra?.autopic2;
   const s=c.extensionSettings.autopic2;Object.assign(s,{placement:'auto',model:'nai-diffusion-5-full',pageFormat:fmt,maxScenes:2,automatic:'off',cutLayout:'story'});
   c.saveSettingsDebounced();await c.saveChat();await c.reloadCurrentChat();await new Promise(r=>setTimeout(r,1500));
   await SillyTavern.getContext().executeSlashCommandsWithOptions('/scenegen mode=ai');
 },fmt);
 await p.waitForTimeout(5000);
 console.log(fmt,'형식으로 새로 그림:',await layout());
 // 삽화 두 장을 문단 사이에 그린 뒤, 연필로 첫 그림만 형식 바꾸기
 await p.evaluate(async()=>{const c=SillyTavern.getContext();const m=c.chat[0];delete m.extra.autopic2;c.extensionSettings.autopic2.pageFormat='single';c.saveSettingsDebounced();await c.saveChat();await c.reloadCurrentChat();await new Promise(r=>setTimeout(r,1500));await SillyTavern.getContext().executeSlashCommandsWithOptions('/scenegen mode=ai');});
 await p.waitForTimeout(5000);
 console.log('삽화 두 장:',await layout());
 await p.evaluate(()=>{window.oneScene=1;});
 await p.locator('#chat .ap2-image-open').first().click();await p.waitForTimeout(700);
 await p.locator('dialog.ap2-viewer .ap2-viewer-footer button',{hasText:'수정'}).click();await p.waitForTimeout(900);
 const qe=p.locator('dialog',{hasText:'다시 그리기'}).last();
 await qe.locator('section',{hasText:'그림 형식'}).locator('select').selectOption(fmt);
 await qe.getByRole('button',{name:'다시 그리기'}).click();await p.waitForTimeout(5000);
 console.log('연필로 첫 그림만',fmt,':',await layout());
 // 채팅의 재생성 아이콘: n번째 그림
 const info=n=>p.evaluate(n=>{const m=SillyTavern.getContext().chat[0];const s=Object.values(m.extra.autopic2.views)[0].slots[n];const j=s.versions[s.selected];return{versions:s.versions.length,format:j.pageScene?.pageFormat??'single',panels:j.pageScene?.page?.panels?.length??0,chars:(j.pageScene?.page?.panels??[]).reduce((a,x)=>a+(x.characters?.length??0),0)+((j.plainScene??j.scene)?.characters?.length??0),picked:s.plusFormat??''};},n);
 const regen=async(n,label)=>{const asked=await p.evaluate(()=>window.prompts.length);const f=p.locator('#chat .ap2-figure').nth(n);await f.hover();await f.locator('.ap2-image-actions button[aria-label="재생성"]').click();await p.waitForTimeout(5000);
   console.log(label,'| AI 요청',await p.evaluate(()=>window.prompts.length)-asked,'|',JSON.stringify(await info(n)),'|',await layout());};
 await p.evaluate(()=>{window.oneScene=1;});
 await regen(0,'연필로 웹툰 바꾼 첫 그림 재생성 (설정은 삽화)');
 await p.evaluate(fmt=>{window.oneScene=2;const c=SillyTavern.getContext();c.extensionSettings.autopic2.pageFormat=fmt;c.saveSettingsDebounced();},fmt);
 await regen(1,`설정을 ${fmt}로 바꾸고 둘째 그림 재생성`);
 await p.evaluate(()=>{const c=SillyTavern.getContext();c.extensionSettings.autopic2.pageFormat='single';c.saveSettingsDebounced();});
 await regen(1,'설정을 삽화로 되돌리고 둘째 그림 재생성');
 await regen(0,'첫 그림 재생성 (연필 형식 유지)');
 const op=await p.evaluate(()=>getComputedStyle(document.querySelector('#chat .ap2-image-actions .ap2-button')).opacity);console.log('아이콘 불투명도',op);
 if(shot)await p.screenshot({path:shot,fullPage:true});
 console.log(logs.join('\n'));await b.close();
})();
