// 작게 표시 끔/켬 때 채팅 그림 폭(휴대폰 Pixel 7 · PC 1280). 인자: 스크린샷 저장 폴더
const {chromium,devices}=require('playwright');const S=process.argv[2];
async function run(b,name,ctxOpt){const ctx=await b.newContext(ctxOpt);const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>{if(!/Internal S/.test(e.message))errs.push(e.message)});
 await p.route('**/api/plugins/autopic2/health',r=>r.fulfill({json:{version:'0.5.1',models:{},hasKey:true}}));
 await p.goto('http://127.0.0.1:8000/');await p.waitForFunction(()=>window.SillyTavern?.getContext?.()?.characters?.length>0,null,{timeout:60000});await p.waitForTimeout(1500);
 await p.evaluate(async()=>{const c=SillyTavern.getContext();await c.selectCharacterById(0);await new Promise(r=>setTimeout(r,1500));
   const {sourceKey}=await import('/scripts/extensions/third-party/SceneBook-add/plugin/core.mjs');
   const m=c.chat[0];const job={id:'v1',url:'/user/images/autopic2/11111111-1111-4111-8111-111111111111.png',status:'done',created:new Date().toISOString(),scene:{title:'',prompt:'p'},config:{model:'nai-diffusion-4-5-full',width:832,height:1216},seed:1};
   m.extra={autopic2:{views:{[sourceKey(m.mes,m.swipe_id??0)]:{source:m.mes,draft:[],slots:[{id:'s1',anchor:{index:0,quote:'',source:m.mes},versions:[job],selected:0}]}}}};
   const s=c.extensionSettings.autopic2;s.placement='end';s.compact=false;s.displayWidth=640;await c.saveChat();await c.reloadCurrentChat();});
 await p.waitForTimeout(2000);
 const measure=()=>p.evaluate(()=>{const f=document.querySelector('#chat .ap2-figure'),i=f?.querySelector('img'),t=f?.closest('.mes_text')||f?.parentElement;return{figure:Math.round(f?.getBoundingClientRect().width),img:Math.round(i?.getBoundingClientRect().width),maxWidth:f?.style.maxWidth,chatArea:Math.round(t?.getBoundingClientRect().width)};});
 const before=await measure();await p.locator('#chat .ap2-figure').scrollIntoViewIfNeeded();await p.screenshot({path:`${S}/compact-${name}-off.png`});
 await p.evaluate(async()=>{await SillyTavern.getContext().executeSlashCommandsWithOptions('/scenebook');});await p.waitForTimeout(800);
 const d=p.locator('dialog.ap2-studio');await d.locator('.ap2-nav .ap2-nav-item',{hasText:'표시'}).first().click();await p.waitForTimeout(500);
 const box=d.locator('.ap2-page:not([hidden]) label',{hasText:'작게 표시'}).locator('input[type=checkbox]');
 await box.evaluate(n=>n.click());await p.waitForTimeout(1500);
 const saved=await p.evaluate(()=>SillyTavern.getContext().extensionSettings.autopic2.compact);
 await p.keyboard.press('Escape');await p.waitForTimeout(800);
 const after=await measure();await p.locator('#chat .ap2-figure').scrollIntoViewIfNeeded();await p.screenshot({path:`${S}/compact-${name}-on.png`});
 await p.evaluate(async()=>{const c=SillyTavern.getContext();c.extensionSettings.autopic2.compact=false;c.saveSettingsDebounced();});
 console.log(name,JSON.stringify({before,saved,after}),errs);await ctx.close();}
(async()=>{const b=await chromium.launch();
 await run(b,'phone',{...devices['Pixel 7']});await run(b,'pc',{viewport:{width:1280,height:900}});await b.close();})();
