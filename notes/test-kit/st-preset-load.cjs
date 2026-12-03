// 프리셋 개수(30/100/300/1000)에 따른 속도: 설정 정리(cleanSettings 포함 저장), 씬북 창 열기, 탭 이동, 설정 파일 크기·서버 저장 시간.
// 확장 복사본의 상한을 잠시 풀고 돌려야 합니다(index.js 'v.length>30').
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1200,height:900}});
 const errs=[];p.on('pageerror',e=>{if(!/Internal S/.test(e.message))errs.push(e.message)});
 await p.route('**/api/plugins/autopic2/health',r=>r.fulfill({json:{version:'0.5.3',models:{},hasKey:true}}));
 await p.goto('http://127.0.0.1:8000/');await p.waitForFunction(()=>window.SillyTavern?.getContext?.()?.characters?.length>0,null,{timeout:60000});await p.waitForTimeout(1500);
 await p.evaluate(async()=>{await SillyTavern.getContext().selectCharacterById(0);});await p.waitForTimeout(1500);
 const saveTimes=[];p.on('requestfinished',async r=>{if(r.url().includes('/api/settings/save')){const t=r.timing();saveTimes.push({ms:Math.round(t.responseEnd),kb:Math.round((r.postData()?.length??0)/1024)});}});
 const d=p.locator('dialog.ap2-studio');
 for(const n of [30,100,300,1000]){
   await p.evaluate(n=>{const c=SillyTavern.getContext(),s=c.extensionSettings.autopic2;
     const long='masterpiece, best quality, '+Array.from({length:60},(_,i)=>`artist tag ${i}, style ${i}`).join(', ');
     s.presets=Array.from({length:n},(_,i)=>({name:`프리셋 ${i+1}`,config:{model:'nai-diffusion-4-5-full',steps:28,scale:5,style:`${long} #${i}`,negative:'lowres, bad anatomy, '+long.slice(0,400),look:'',references:[]}}));
     c.saveSettingsDebounced();},n);
   await p.waitForTimeout(2500);saveTimes.length=0;
   const t0=Date.now();await p.evaluate(async()=>{await SillyTavern.getContext().executeSlashCommandsWithOptions('/scenebook');});await d.locator('.ap2-nav').waitFor();await p.waitForTimeout(50);const open=Date.now()-t0;
   const tabs={};for(const t of ['프롬프트','그림 설정','시작']){const s=Date.now();await d.locator('.ap2-nav .ap2-nav-item',{hasText:t}).first().click();await d.locator('.ap2-page:not([hidden]) :is(section,details):not([hidden])').first().waitFor();await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>setTimeout(r,0))));tabs[t]=Date.now()-s;}
   // 설정 한 번 바꾸기(씬북 저장 경로: 설정 정리 → 실리 저장)
   await d.locator('.ap2-nav .ap2-nav-item',{hasText:'그림 설정'}).first().click();await p.waitForTimeout(400);
   const steps=d.locator('.ap2-page:not([hidden]) .ap2-field',{hasText:'Steps'}).locator('input').first();
   const s1=Date.now();await steps.fill('27');await steps.dispatchEvent('change');await p.waitForTimeout(30);const edit=Date.now()-s1;
   await p.waitForTimeout(3000);
   const size=await p.evaluate(()=>Math.round(JSON.stringify(SillyTavern.getContext().extensionSettings).length/1024));
   console.log(`${n}개 · 창 열기 ${open}ms · 탭 ${JSON.stringify(tabs)} · 칸 고치기 ${edit}ms · 확장 설정 ${size}KB · 서버 저장`,JSON.stringify(saveTimes.slice(-2)));
   await d.evaluate(x=>x.close());await p.waitForTimeout(500);
 }
 await p.evaluate(()=>{const c=SillyTavern.getContext();c.extensionSettings.autopic2.presets=[];c.saveSettingsDebounced();});await p.waitForTimeout(2000);
 console.log('errors',errs);await b.close();})();
