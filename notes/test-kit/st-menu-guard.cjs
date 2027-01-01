// ⋯ 메뉴(아래에서 올라오는 창) 확인 (휴대폰 Pixel 7, 진짜 터치). 실제 휴대폰처럼 흉내 냄:
//  - 뒤로가기(가장자리 밀기)는 Escape 키가 아니라 브라우저 뒤로가기(history). 'popstate가 오면 확장 칸/큰 창을 닫는'
//    처리기를 달아 두고 page.goBack()으로 누름. (Escape만 흉내 낸 옛 테스트는 실제 폰 문제를 못 잡았음)
//  - 바깥 누르기: 휴대폰 브라우저가 누르는 순간 우리보다 먼저 메뉴를 닫는 순서(window capture pointerdown에서 hidePopover).
// 1) 메뉴가 떠 있을 때 뒤로가기 → 메뉴만 닫히고 확장 칸(큰 창)은 그대로 · 메뉴 없을 때 뒤로가기는 평소처럼 닫힘
// 2) 메뉴가 떠 있을 때 바깥('수동 분석' 제목)을 눌러 닫기 → 수동 분석이 펼쳐지지 않음
// 3) 메뉴 안 항목(전체 보기)은 그대로 눌리고, 바로 뒤의 다른 누름도 막히지 않음
// 4) ⋯ 두 번 누르면 닫힘 · history에 메뉴 칸이 남지 않음
// 인자: 스크린샷 폴더 [drawer|modal]
const {chromium,devices}=require('playwright');const path=require('path');
const out=process.argv[2]||'.',mode=process.argv[3]||'drawer';
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({...devices['Pixel 7']});const p=await ctx.newPage();
 const errs=[];p.on('pageerror',e=>{if(!/Internal S/.test(e.message))errs.push(e.message)});
 await p.route('**/api/plugins/autopic2/health',r=>r.fulfill({json:{version:'0.5.3',models:{},hasKey:true}}));
 const ready=async()=>{await p.waitForFunction(()=>window.SillyTavern?.getContext?.()?.characters?.length>0,null,{timeout:60000});await p.waitForTimeout(1500);};
 await p.goto('http://127.0.0.1:8000/');await ready();
 const saved=await p.evaluate(async()=>{const c=SillyTavern.getContext(),s=c.extensionSettings.autopic2,old=JSON.stringify(s.presets??[]);
   if(!(s.presets??[]).length){s.presets=['하나','둘','셋'].map(name=>({name,config:{...s,presets:undefined}}));c.saveSettingsDebounced();await new Promise(r=>setTimeout(r,2500));}return old;});
 await p.reload();await ready();
 // 휴대폰 흉내 (페이지 쪽 처리기는 씬북+보다 먼저 달림 → 실제처럼 '다른 처리기'가 먼저 등록된 경우)
 await p.evaluate(()=>{
   history.pushState({base:1},'');window.__closedByBack=0;
   window.addEventListener('popstate',()=>{
     const studio=document.querySelector('dialog.ap2-studio[open]');if(studio){studio.close();window.__closedByBack++;return;}
     const d=document.querySelector('#rm_extensions_block');if(d&&getComputedStyle(d).display!=='none'){d.closest('.drawer')?.querySelector(':scope > .drawer-toggle .drawer-icon')?.click();window.__closedByBack++;}
   });
   window.addEventListener('pointerdown',e=>{for(const panel of document.querySelectorAll('.ap2-action-panel:popover-open'))if(!panel.contains(e.target))panel.hidePopover();},true);
 });
 let root;
 const openHost=async()=>{
   if(mode==='modal'){await p.locator('#extensionsMenuButton').click();await p.waitForTimeout(500);await p.locator('#ap2-wand').first().click();await p.waitForTimeout(1200);root=p.locator('dialog.ap2-studio');}
   else{await p.locator('#extensions-settings-button').first().click();await p.waitForTimeout(700);if(!await p.locator('#ap2-settings .ap2-nav').isVisible())await p.locator('#ap2-settings > .inline-drawer-header').click();await p.waitForTimeout(900);root=p.locator('#ap2-settings');}
   await root.locator('.ap2-nav-item',{hasText:'그림 설정'}).tap();await p.waitForTimeout(1200);
 };
 await openHost();
 const hostOpen=()=>mode==='modal'?p.evaluate(()=>!!document.querySelector('dialog.ap2-studio[open]')):p.evaluate(()=>{const d=document.querySelector('#rm_extensions_block');return !!d&&getComputedStyle(d).display!=='none'&&d.getBoundingClientRect().height>0;});
 const menuOpen=()=>p.evaluate(()=>!!document.querySelector('.ap2-action-panel:popover-open'));
 const hist=()=>p.evaluate(()=>`${history.length}/${JSON.stringify(history.state)}`);
 const page=root.locator('.ap2-page:not([hidden])');
 const backup=page.locator('details.ap2-group',{has:p.locator('summary',{hasText:'프리셋 · 백업'})});
 const manual=page.locator('details.ap2-group',{has:p.locator('summary',{hasText:'수동 분석'})});
 if(!await backup.evaluate(d=>d.open)){await backup.locator(':scope > summary').tap();await p.waitForTimeout(500);}
 const trigger=backup.locator('.ap2-plus-backup-top .ap2-menu-trigger');
 const tapAt=async loc=>{const r=await loc.boundingBox();await p.touchscreen.tap(r.x+r.width/2,r.y+r.height/2);};
 console.log('모드',mode,'| 처음 history',await hist());
 // 1) 뒤로가기
 await trigger.scrollIntoViewIfNeeded();await trigger.tap();await p.waitForTimeout(500);
 console.log('메뉴 열림',await menuOpen(),'| history',await hist());
 await p.goBack();await p.waitForTimeout(800);
 console.log('뒤로가기 뒤 → 메뉴(닫혀야)',await menuOpen(),'| 확장 칸/큰 창(그대로여야)',await hostOpen(),'| 닫는 처리기 불림(0이어야)',await p.evaluate(()=>window.__closedByBack),'| history',await hist());
 if(!await hostOpen()){await openHost();if(!await backup.evaluate(d=>d.open)){await backup.locator(':scope > summary').tap();await p.waitForTimeout(500);}}
 // 1-2) 실제 휴대폰 뒤로가기: 브라우저가 메뉴를 먼저 닫고, 그다음 Escape 키가 옴(실리는 Escape로 확장 칸/큰 창을 닫음)
 await trigger.scrollIntoViewIfNeeded();await trigger.tap();await p.waitForTimeout(500);
 await p.evaluate(()=>{for(const panel of document.querySelectorAll('.ap2-action-panel:popover-open'))panel.hidePopover();});
 await p.keyboard.press('Escape');await p.waitForTimeout(800);
 console.log('먼저 닫힌 뒤 Escape → 메뉴',await menuOpen(),'| 확장 칸/큰 창(그대로여야)',await hostOpen(),'| history',await hist());
 if(!await hostOpen()){await openHost();if(!await backup.evaluate(d=>d.open)){await backup.locator(':scope > summary').tap();await p.waitForTimeout(500);}}
 // 1-3) 메뉴가 떠 있을 때 검색 칸 누르기 → 메뉴만 닫히고 키보드(입력 칸 선택) 안 뜸
 await page.evaluate(n=>{n.style.paddingBottom='700px';}); /* 큰 창은 아래 여백이 없어 검색 칸이 메뉴 밑에 깔림 → 테스트에서만 여백 */
 const search=backup.getByPlaceholder(/프리셋 검색/).first();await search.evaluate(n=>n.scrollIntoView({block:'start'}));await p.waitForTimeout(300);
 await trigger.tap();await p.waitForTimeout(500);
 console.log('검색 칸이 메뉴 밖에 보임',await search.evaluate(n=>{const r=n.getBoundingClientRect(),m=document.querySelector('.ap2-action-panel:popover-open')?.getBoundingClientRect();return !!m&&r.bottom<m.top;}));
 await tapAt(search);await p.waitForTimeout(700);
 console.log('검색 칸 누름 → 메뉴',await menuOpen(),'| 검색 칸 선택됨(안 돼야)',await search.evaluate(n=>document.activeElement===n));
 await tapAt(search);await p.waitForTimeout(500);
 console.log('메뉴 없을 때 검색 칸 누름 → 선택됨(돼야)',await search.evaluate(n=>document.activeElement===n));
 await p.evaluate(()=>document.activeElement?.blur());await p.waitForTimeout(300);
 // 2) 바깥 누르기
 if(await manual.evaluate(d=>d.open)){await manual.locator(':scope > summary').tap();await p.waitForTimeout(300);}
 await manual.locator(':scope > summary').scrollIntoViewIfNeeded();
 await trigger.scrollIntoViewIfNeeded();await trigger.tap();await p.waitForTimeout(500);
 await p.screenshot({path:path.join(out,`${mode}-menu-open.png`)});
 console.log('메뉴 열림',await menuOpen(),'| history',await hist());
 await tapAt(manual.locator(':scope > summary'));await p.waitForTimeout(700);
 console.log('바깥 누른 뒤 → 메뉴',await menuOpen(),'| 수동 분석 펼쳐짐(안 돼야)',await manual.evaluate(d=>d.open),'| history',await hist());
 await p.screenshot({path:path.join(out,`${mode}-menu-after-tap.png`)});
 // 3) 메뉴 안 항목 + 바로 뒤 다른 누름
 if(await manual.evaluate(d=>d.open)){await manual.locator(':scope > summary').tap();await p.waitForTimeout(700);}
 await trigger.scrollIntoViewIfNeeded();await trigger.tap();await p.waitForTimeout(500);
 const before=await backup.locator('.ap2-plus-backup-list .ap2-preset-row').count();
 await p.locator('.ap2-action-panel:popover-open .ap2-button').first().tap();await p.waitForTimeout(150);
 await manual.locator(':scope > summary').scrollIntoViewIfNeeded();await tapAt(manual.locator(':scope > summary'));await p.waitForTimeout(600);
 console.log('전체 보기 누름 → 줄 수',before,'→',await backup.locator('.ap2-plus-backup-list .ap2-preset-row').count(),'| 메뉴',await menuOpen(),'| 바로 뒤 수동 분석 누름 → 펼쳐짐(돼야)',await manual.evaluate(d=>d.open));
 // 4) ⋯ 두 번
 await trigger.scrollIntoViewIfNeeded();await trigger.tap();await p.waitForTimeout(400);await trigger.tap();await p.waitForTimeout(600);
 console.log('⋯ 두 번 누름 → 메뉴(닫혀야)',await menuOpen(),'| history(메뉴 칸 없어야)',await hist());
 // 메뉴 없을 때 뒤로가기는 평소처럼
 await p.evaluate(()=>{if(!history.state?.base)history.pushState({base:1},'');window.__closedByBack=0;});
 await p.goBack();
 await p.locator(mode==='modal'?'dialog.ap2-studio[open]':'#rm_extensions_block').waitFor({state:'hidden',timeout:5000});
 console.log('메뉴 없이 뒤로가기 → 확장 칸/큰 창(닫혀야)',await hostOpen(),'| 닫는 처리기 불림',await p.evaluate(()=>window.__closedByBack));
 await p.evaluate(async old=>{const c=SillyTavern.getContext();c.extensionSettings.autopic2.presets=JSON.parse(old);c.saveSettingsDebounced();await new Promise(r=>setTimeout(r,2500));},saved);
 console.log('errors',errs);await b.close();})();
