// 29차: 갤러리에서 그림을 고르고 내리면 위에 붙은 선택 바 위로 ✓ 동그라미가 비쳐 보이던 문제 (휴대폰 Pixel 7).
// 고른 그림 3장 → 내려서 바가 위에 붙게 → 바와 겹친 ✓ 자리의 맨 위 요소가 바인지, 바 밖 ✓는 그대로 보이는지.
// 인자: 스크린샷 폴더 [drawer|modal] (사용자는 확장 칸에서 봄). ✓는 pointer-events:none이라 검사할 때만 잠깐 auto로 바꿈.
const {chromium,devices}=require('playwright');const path=require('path');
const out=process.argv[2]||'.',mode=process.argv[3]||'drawer';
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({...devices['Pixel 7']});const p=await ctx.newPage();
 const errs=[];p.on('pageerror',e=>{if(!/Internal S/.test(e.message))errs.push(e.message)});
 await p.route('**/api/plugins/autopic2/health',r=>r.fulfill({json:{version:'0.5.3',models:{},hasKey:true}}));
 await p.route('**/api/plugins/autopic2/jobs',r=>r.fulfill({json:{jobs:[]}}));
 await p.goto('http://127.0.0.1:8000/');await p.waitForFunction(()=>window.SillyTavern?.getContext?.()?.characters?.length>0,null,{timeout:60000});await p.waitForTimeout(1500);
 await p.evaluate(async()=>{const c=SillyTavern.getContext();await c.selectCharacterById(0);await new Promise(r=>setTimeout(r,1500));
   const {sourceKey}=await import('/scripts/extensions/third-party/SceneBook-add/plugin/core.mjs');
   const m=c.chat[0];m.mes='First paragraph.\n\nSecond paragraph.';
   const job=i=>({id:`g${i}`,url:`/user/images/autopic2/${i%2?'11111111-1111-4111-8111-111111111111':'22222222-2222-4222-8222-222222222222'}.png`,status:'done',created:new Date(Date.now()-i*1000).toISOString(),scene:{title:'',prompt:`p${i}`,after:1,characters:[]},config:{model:'nai-diffusion-5-full',width:832,height:1216},seed:i});
   m.extra={autopic2:{views:{[sourceKey(m.mes,m.swipe_id??0)]:{source:m.mes,draft:[],slots:Array.from({length:60},(_,i)=>({id:`s${i}`,anchor:{index:1,quote:'First paragraph.'},versions:[job(i)],selected:0}))}}}};
   c.extensionSettings.autopic2.galleryHidden=[];c.extensionSettings.autopic2_hidden_jobs=[];
   c.saveSettingsDebounced();await c.saveChat();await c.reloadCurrentChat();});
 await p.waitForTimeout(2000);
 let d;
 if(mode==='modal'){await p.evaluate(async()=>{await SillyTavern.getContext().executeSlashCommandsWithOptions('/scenebook');});await p.waitForTimeout(900);d=p.locator('dialog.ap2-studio');}
 else{await p.locator('#extensions-settings-button').first().click();await p.waitForTimeout(700);if(!await p.locator('#ap2-settings .ap2-nav').isVisible())await p.locator('#ap2-settings > .inline-drawer-header').click();await p.waitForTimeout(900);d=p.locator('#ap2-settings');}
 const page=d.locator('.ap2-page:not([hidden])');
 await p.addStyleTag({content:'.ap2-gallery-check{pointer-events:auto!important}'});
 await d.locator('.ap2-nav .ap2-nav-item',{hasText:'갤러리'}).first().click();await p.waitForTimeout(1200);
 await page.getByRole('button',{name:'고르기',exact:true}).click();await p.waitForTimeout(300);
 const items=page.locator('.ap2-gallery-item');for(let i=0;i<3;i++){await items.nth(i).locator('img').click();await p.waitForTimeout(150);}
 await page.evaluate(n=>{n.style.paddingBottom='1500px';}); /* 확장 칸은 갤러리 아래가 짧아 충분히 못 내림 → 테스트에서만 아래 여백 */
 console.log('내리기',await p.evaluate(async()=>{ /* 첫 줄의 ✓가 위에 붙은 바 한가운데 오도록 내림 */
   const tray=document.querySelector('.ap2-page:not([hidden]) .ap2-gallery-tray'),check=document.querySelector('.ap2-page:not([hidden]) .ap2-gallery-item[aria-pressed=true] .ap2-gallery-check');
   let n=tray.parentElement;while(n&&!(n.scrollHeight>n.clientHeight+2&&/(auto|scroll)/.test(getComputedStyle(n).overflowY)))n=n.parentElement;n??=document.scrollingElement;const log=[];
   for(let k=0;k<25;k++){const t=tray.getBoundingClientRect(),c=check.getBoundingClientRect();n.scrollTo({top:n.scrollTop+(c.top+c.height/2)-(t.top+t.height/2),behavior:'instant'});await new Promise(r=>setTimeout(r,120));log.push(`${Math.round(n.scrollTop)}:${Math.round(t.top)}:${Math.round(c.top)}`);}
 return `${n.id||n.className} ${log.join(' ')}`;}));await p.waitForTimeout(400);
 const r=await p.evaluate(()=>{
   const tray=document.querySelector('.ap2-page:not([hidden]) .ap2-gallery-tray'),tr=tray.getBoundingClientRect();
   const checks=[...document.querySelectorAll('.ap2-page:not([hidden]) .ap2-gallery-item[aria-pressed=true] .ap2-gallery-check')].map(c=>{const r=c.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;const inTray=y>tr.top&&y<tr.bottom;const top=document.elementFromPoint(x,y);return{inTray,y:Math.round(y),shows:top===c||c.contains(top),trayOnTop:tray.contains(top),top:top?.className?.toString().slice(0,30)};});
   return{trayTop:`${Math.round(tr.top)}~${Math.round(tr.bottom)}`,checks};});
 console.log('스크롤 칸',await p.evaluate(()=>{const tray=document.querySelector('.ap2-page:not([hidden]) .ap2-gallery-tray');const out=[];for(let n=tray.parentElement;n;n=n.parentElement){const cs=getComputedStyle(n);if(n.scrollHeight>n.clientHeight+2)out.push(`${n.id||n.className.toString().slice(0,30)}:${cs.overflowY}:${n.scrollTop}/${n.scrollHeight-n.clientHeight}:${getComputedStyle(tray).position}`);}return out;}));
 console.log('바 위치',r.trayTop,'| ✓들',JSON.stringify(r.checks));
 console.log('바와 겹친 ✓가 바 밑에 깔림(돼야)',r.checks.filter(c=>c.inTray).every(c=>c.trayOnTop&&!c.shows),'| 겹친 개수',r.checks.filter(c=>c.inTray).length);
 await p.screenshot({path:path.join(out,`gallery-sticky-${mode}.png`)});
 await p.evaluate(()=>{const tray=document.querySelector('.ap2-page:not([hidden]) .ap2-gallery-tray');for(let n=tray.parentElement;n;n=n.parentElement)n.scrollTop=0;});await p.waitForTimeout(400);
 console.log('맨 위로 올리면 ✓ 보임(돼야)',await p.evaluate(()=>[...document.querySelectorAll('.ap2-page:not([hidden]) .ap2-gallery-item[aria-pressed=true] .ap2-gallery-check')].map(c=>{const r=c.getBoundingClientRect(),t=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);return getComputedStyle(c).display!=='none'&&(t===c||c.contains(t));})));
 console.log('errors',errs);await b.close();})();
