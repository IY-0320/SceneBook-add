// 큰 창(마법봉 → 씬북+)에서 메뉴 탭 꾹 누르기 확인 (휴대폰 Pixel 7, 진짜 터치 이벤트):
// 1) 가볍게 탭 → 들어 올려지지 않고(점선 빈칸 없음) 그 탭이 열림
// 2) 꾹 눌러 끌어 놓기 → 순서가 바뀌고 드래그 상태가 풀림
// 끝나면 탭 순서를 되돌림. 인자: 스크린샷 폴더
const {chromium,devices}=require('playwright');const path=require('path');
const out=process.argv[2]||'.';
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({...devices['Pixel 7']});const p=await ctx.newPage();
 const errs=[];p.on('pageerror',e=>{if(!/Internal S/.test(e.message))errs.push(e.message)});
 await p.route('**/api/plugins/autopic2/health',r=>r.fulfill({json:{version:'0.5.3',models:{},hasKey:true}}));
 const cdp=await ctx.newCDPSession(p);
 const touch=(type,x,y)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y}]});
 const center=async loc=>{const r=await loc.boundingBox();return{x:r.x+r.width/2,y:r.y+r.height/2};};
 await p.goto('http://127.0.0.1:8000/');await p.waitForFunction(()=>window.SillyTavern?.getContext?.()?.characters?.length>0,null,{timeout:60000});await p.waitForTimeout(1500);
 await p.evaluate(()=>{const c=SillyTavern.getContext();delete c.extensionSettings.autopic2_tab_order;});
 // 마법봉 → 씬북+
 await p.locator('#extensionsMenuButton').click();await p.waitForTimeout(500);await p.locator('#ap2-wand').first().click();await p.waitForTimeout(1200);
 const nav=p.locator('dialog.ap2-studio .ap2-nav');
 const tabs=()=>nav.evaluate(n=>[...n.children].map(t=>t.textContent.trim()).join(' '));
 const active=()=>nav.evaluate(n=>n.querySelector('[aria-selected=true]')?.textContent.trim());
 const lifted=()=>p.evaluate(()=>({slot:!!document.querySelector('.ap2-plus-drag-slot'),float:!!document.querySelector('.ap2-plus-drag-float'),dragging:document.body.classList.contains('ap2-plus-dragging')}));
 console.log('큰 창 탭',await tabs(),'| 열린 탭',await active());
 for(const name of ['참조','갤러리','시작']){
   const c=await center(nav.locator('.ap2-nav-item',{hasText:name}));
   await touch('touchStart',c.x,c.y);await p.waitForTimeout(80);await touch('touchEnd');
   await p.waitForTimeout(800);
   console.log(`'${name}' 가볍게 탭 → 열린 탭`,await active(),'| 들어 올림(없어야)',JSON.stringify(await lifted()));
 }
 await p.screenshot({path:path.join(out,'modal-tap.png')});
 // 꾹 눌러 끌기: 둘째 줄 '작업'을 첫째 줄 '프롬프트' 자리로(위로 · 왼쪽으로 자유롭게)
 const from=await center(nav.locator('.ap2-nav-item',{hasText:'작업'})),to=await center(nav.locator('.ap2-nav-item',{hasText:'프롬프트'}));
 await touch('touchStart',from.x,from.y);await p.waitForTimeout(650);
 const top0=await p.evaluate(()=>document.querySelector('.ap2-plus-drag-float')?.getBoundingClientRect().top);
 for(let i=1;i<=12;i++){await touch('touchMove',from.x+(to.x-20-from.x)*i/12,from.y+(to.y-from.y)*i/12);await p.waitForTimeout(30);}
 const top1=await p.evaluate(()=>document.querySelector('.ap2-plus-drag-float')?.getBoundingClientRect().top);
 console.log('끄는 중 들어 올림',JSON.stringify(await lifted()),'| 떠 있는 복사본 위로 움직임(px, 0보다 커야)',Math.round(top0-top1),'| 탭',await tabs());
 await p.screenshot({path:path.join(out,'modal-drag.png')});
 await touch('touchEnd');await p.waitForTimeout(700);
 console.log('놓은 뒤 탭',await tabs(),'| 들어 올림(풀려야)',JSON.stringify(await lifted()),'| 저장',JSON.stringify(await p.evaluate(()=>SillyTavern.getContext().extensionSettings.autopic2_tab_order)));
 await p.evaluate(async()=>{const c=SillyTavern.getContext();delete c.extensionSettings.autopic2_tab_order;c.saveSettingsDebounced();await new Promise(r=>setTimeout(r,2500));});
 console.log('errors',errs);await b.close();})();
