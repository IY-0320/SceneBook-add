// 꾹 눌러 드래그로 순서 바꾸기 확인 (휴대폰 Pixel 7, 진짜 터치 이벤트):
// 메뉴 탭 '갤러리'를 맨 앞으로 → 순서 기억 · 탭 안 열림 · 새로고침/큰 창도 같음, 짧게 밀기는 스크롤만,
// 인물 카드 3번째를 맨 위로 → 바로 저장 · 새로고침 뒤 유지 · 되돌리기. 끝나면 탭 순서와 인물 목록을 되돌림.
// 인자: 스크린샷 폴더
const {chromium,devices}=require('playwright');const path=require('path');
const out=process.argv[2]||'.';
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({...devices['Pixel 7']});const p=await ctx.newPage();
 const errs=[];p.on('pageerror',e=>{if(!/Internal S/.test(e.message))errs.push(e.message)});
 await p.route('**/api/plugins/autopic2/health',r=>r.fulfill({json:{version:'0.5.3',models:{},hasKey:true}}));
 const cdp=await ctx.newCDPSession(p);
 const touch=(type,x,y)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y}]});
 // 꾹 누른 뒤(hold ms) from → to로 끌고 놓기
 const drag=async(from,to,hold=650,steps=12)=>{await touch('touchStart',from.x,from.y);await p.waitForTimeout(hold);await phoneQuirk(from.x,from.y);
   for(let i=1;i<=steps;i++){await touch('touchMove',from.x+(to.x-from.x)*i/steps,from.y+(to.y-from.y)*i/steps);await p.waitForTimeout(30);}
   if(snap)await p.screenshot({path:path.join(out,snap)}),snap=null;
   await touch('touchEnd');await p.waitForTimeout(500);};
 let snap=null;
 // 실제 휴대폰 크롬 흉내: 들어 올린 직후 누른 항목이 손가락 붙잡기를 잃고(lostpointercapture) 브라우저가 포인터를 가져감(pointercancel). 둘 다 위로 올라감(bubbles).
 const phoneQuirk=()=>p.evaluate(()=>{const t=document.querySelector('.ap2-plus-drag-slot');for(const type of ['lostpointercapture','pointercancel'])t?.dispatchEvent(new PointerEvent(type,{bubbles:true,pointerId:1,pointerType:'touch',isPrimary:true}));return !!t;});
 const center=async loc=>{const r=await loc.boundingBox();return{x:r.x+r.width/2,y:r.y+r.height/2};};
 const ready=async()=>{await p.waitForFunction(()=>window.SillyTavern?.getContext?.()?.characters?.length>0,null,{timeout:60000});await p.waitForTimeout(1500);};
 await p.goto('http://127.0.0.1:8000/');await ready();
 const saved=await p.evaluate(async()=>{const c=SillyTavern.getContext(),s=c.extensionSettings.autopic2,old=JSON.stringify(s.library??[]);
   s.library=['가나','다라','마바','사아'].map((name,i)=>({id:`t${i}`,name,appearance:'girl',outfit:'',negative:'',player:false,profiles:[]}));
   delete c.extensionSettings.autopic2_tab_order;c.saveSettingsDebounced();await new Promise(r=>setTimeout(r,2500));return old;});
 await p.reload();await ready();
 const openDrawer=async()=>{await p.locator('#extensions-settings-button').first().click();await p.waitForTimeout(700);await p.locator('#ap2-settings > .inline-drawer-header').click();await p.waitForTimeout(900);};
 await openDrawer();
 const host=p.locator('#ap2-settings'),nav=host.locator('.ap2-nav');await nav.scrollIntoViewIfNeeded();
 const tabs=()=>nav.evaluate(n=>[...n.children].map(t=>t.textContent.trim()).join(' '));
 const active=()=>nav.evaluate(n=>n.querySelector('[aria-selected=true]')?.textContent.trim());
 console.log('처음 탭',await tabs(),'| 열린 탭',await active());
 // 짧게 밀기: 스크롤만
 const first=await center(nav.locator('.ap2-nav-item').first());
 await touch('touchStart',first.x+80,first.y);for(let i=1;i<=6;i++){await touch('touchMove',first.x+80-i*25,first.y);await p.waitForTimeout(20);}await touch('touchEnd');await p.waitForTimeout(400);
 console.log('짧게 밀기 → 순서 그대로',await tabs(),'| 밀린 정도',await nav.evaluate(n=>Math.round(n.scrollLeft)));
 await nav.evaluate(n=>{n.scrollLeft=n.scrollWidth;});await p.waitForTimeout(200);
 // 갤러리를 맨 앞으로 (줄 왼쪽 끝으로 끌어 저절로 밀리게)
 const gal=await center(nav.locator('.ap2-nav-item',{hasText:'갤러리'}));const navBox=await nav.boundingBox();
 snap='reorder-tab-drag.png';
 await touch('touchStart',gal.x,gal.y);await p.waitForTimeout(650);await phoneQuirk(gal.x,gal.y);
 for(let i=1;i<=10;i++){await touch('touchMove',gal.x+(navBox.x+8-gal.x)*i/10,gal.y);await p.waitForTimeout(30);}
 await p.screenshot({path:path.join(out,snap)});snap=null;
 await p.waitForTimeout(1500);await touch('touchEnd');await p.waitForTimeout(600);
 console.log('갤러리 끌기 뒤',await tabs(),'| 열린 탭(안 바뀌어야)',await active(),'| 저장',JSON.stringify(await p.evaluate(()=>SillyTavern.getContext().extensionSettings.autopic2_tab_order)));
 // 인물 탭
 await nav.locator('.ap2-nav-item',{hasText:'인물'}).tap();await p.waitForTimeout(1000);
 const page=host.locator('.ap2-page:not([hidden])'),cards=page.locator('.ap2-stack > details.ap2-character');
 const names=()=>page.evaluate(pg=>[...pg.querySelectorAll('details.ap2-character')].filter(d=>!d.parentElement.closest('details')).map(d=>d.querySelector('summary').textContent).join(' '));
 console.log('인물 처음',await names());
 await cards.nth(2).locator(':scope > summary').scrollIntoViewIfNeeded();
 const c3=await center(cards.nth(2).locator(':scope > summary')),c1=await center(cards.nth(0).locator(':scope > summary'));
 snap='reorder-people-drag.png';await drag(c3,{x:c3.x,y:c1.y-20});await p.waitForTimeout(1500);
 console.log('마바 끌기 뒤',await names(),'| 펼쳐짐(안 돼야)',await cards.nth(0).evaluate(d=>d.open),'| 저장',await p.evaluate(()=>SillyTavern.getContext().extensionSettings.autopic2.library.map(x=>x.name).join(' ')));
 await p.waitForTimeout(1500);await p.reload();await ready();await openDrawer();
 console.log('새로고침 뒤 탭',await tabs());
 await nav.locator('.ap2-nav-item',{hasText:'인물'}).tap();await p.waitForTimeout(1000);
 console.log('새로고침 뒤 인물',await names());
 // 큰 창
 await p.evaluate(async()=>{await SillyTavern.getContext().executeSlashCommandsWithOptions('/scenebook');});await p.waitForTimeout(900);
 console.log('큰 창 탭',await p.locator('dialog.ap2-studio .ap2-nav').evaluate(n=>[...n.children].map(t=>t.textContent.trim()).join(' ')));
 await p.evaluate(()=>document.querySelector('dialog.ap2-studio')?.close());await p.waitForTimeout(400);await cards.nth(3).locator(':scope > summary').scrollIntoViewIfNeeded();
 // 되돌리기 (드래그 바로 뒤에 되돌리기 → 원래 순서)
 const c2=await center(cards.nth(3).locator(':scope > summary')),top=await center(cards.nth(0).locator(':scope > summary'));
 await drag(c2,{x:c2.x,y:top.y-20});await p.waitForTimeout(800);console.log('사아 끌기 뒤',await names());
 await page.getByRole('button',{name:'되돌리기'}).tap();await p.waitForTimeout(800);console.log('되돌리기 뒤',await names());
 // 되돌림
 await p.evaluate(async old=>{const c=SillyTavern.getContext();c.extensionSettings.autopic2.library=JSON.parse(old);delete c.extensionSettings.autopic2_tab_order;c.saveSettingsDebounced();await new Promise(r=>setTimeout(r,2500));},saved);
 console.log('errors',errs);await b.close();})();
