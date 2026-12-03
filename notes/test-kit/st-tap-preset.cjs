// 큰 그림 화면에서 한 번 톡 → 정보·버튼 숨김/다시 보임, 두 번 톡톡은 확대만. 빠른 선택 프리셋이 표시·그림 형식을 바꾸지 않는지.
// 인자: 스크린샷 폴더
const {chromium,devices}=require('playwright');const path=require('path');
const out=process.argv[2]||'.';
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({...devices['Pixel 7']});const p=await ctx.newPage();
 const errs=[];p.on('pageerror',e=>{if(!/Internal S/.test(e.message))errs.push(e.message)});
 await p.route('**/api/plugins/autopic2/health',r=>r.fulfill({json:{version:'0.5.3',models:{},hasKey:true}}));
 await p.goto('http://127.0.0.1:8000/');await p.waitForFunction(()=>window.SillyTavern?.getContext?.()?.characters?.length>0,null,{timeout:60000});await p.waitForTimeout(1500);
 await p.evaluate(async()=>{const c=SillyTavern.getContext();await c.selectCharacterById(0);await new Promise(r=>setTimeout(r,1500));
   const {sourceKey}=await import('/scripts/extensions/third-party/SceneBook-add/plugin/core.mjs');
   const m=c.chat[0];m.mes='First paragraph.\n\nSecond paragraph.';
   const job={id:'t1',url:'/user/images/autopic2/11111111-1111-4111-8111-111111111111.png',status:'done',created:new Date().toISOString(),scene:{title:'',prompt:'p',after:1,characters:[]},config:{model:'nai-diffusion-5-full',width:832,height:1216,steps:28,scale:5,style:'',negative:''},seed:3};
   m.extra={autopic2:{views:{[sourceKey(m.mes,m.swipe_id??0)]:{source:m.mes,draft:[],slots:[{id:'s1',anchor:{index:1,quote:'First paragraph.'},versions:[job],selected:0}]}}}};
   const s=c.extensionSettings.autopic2;Object.assign(s,{placement:'auto',pageFormat:'single',maxScenes:3,model:'nai-diffusion-4-5-full',imageTools:'tap'});
   s.presets=[{name:'V5 웹툰 프리셋',config:{...s,model:'nai-diffusion-5-full',style:'v5 style',placement:'end',pageFormat:'webtoon',maxScenes:1,presets:undefined}}];
   c.saveSettingsDebounced();await c.saveChat();await c.reloadCurrentChat();});
 await p.waitForTimeout(2000);
 const img=p.locator('#chat .ap2-image-open').first();await img.click();await p.waitForTimeout(400);await img.click();await p.waitForTimeout(900);
 const v=p.locator('dialog.ap2-plus-viewer');const vis=()=>v.evaluate(d=>['.ap2-header','.ap2-viewer-footer','.ap2-zoom-tools'].map(s=>getComputedStyle(d.querySelector(s)).opacity).join(','));
 console.log('처음 보임',await vis());
 const box=await v.locator('.ap2-body').boundingBox();const cx=box.x+box.width/2,cy=box.y+box.height/2;
 await p.touchscreen.tap(cx,cy);await p.waitForTimeout(700);console.log('한 번 톡 뒤',await vis(),'| 숨김',await v.evaluate(d=>d.classList.contains('ap2-plus-bare')));
 await p.screenshot({path:path.join(out,'viewer-bare.png')});
 await p.touchscreen.tap(cx,cy);await p.waitForTimeout(700);console.log('다시 톡 뒤',await vis());
 await p.touchscreen.tap(cx,cy);await p.waitForTimeout(120);await p.touchscreen.tap(cx,cy);await p.waitForTimeout(700);
 console.log('두 번 톡톡: 확대',await v.locator('.ap2-full').evaluate(i=>i.style.transform||'없음'),'| 숨김',await v.evaluate(d=>d.classList.contains('ap2-plus-bare')));
 // 연필에서 프리셋 고르기 → 표시·형식 유지
 await v.evaluate(d=>d.close());await p.waitForTimeout(300);
 await p.evaluate(async()=>{const m=await import('/scripts/extensions/third-party/SceneBook-add/src/addon/style-presets.mjs');m.applyStylePreset(0);});await p.waitForTimeout(500);
 console.log('프리셋 적용 뒤',JSON.stringify(await p.evaluate(()=>{const s=SillyTavern.getContext().extensionSettings.autopic2;return{model:s.model,style:s.style,placement:s.placement,pageFormat:s.pageFormat,maxScenes:s.maxScenes};})));
 console.log('errors',errs);await b.close();})();
