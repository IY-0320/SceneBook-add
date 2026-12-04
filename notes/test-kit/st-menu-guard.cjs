// ⋯ 메뉴(아래에서 올라오는 창) 확인 (휴대폰 Pixel 7, 진짜 터치):
// 1) 메뉴가 떠 있을 때 뒤로가기(Escape) → 메뉴만 닫히고 확장 칸은 그대로
// 2) 메뉴가 떠 있을 때 어두운 배경을 눌러 닫기 → 그 아래 '수동 분석'이 펼쳐지지 않음
// 3) 메뉴 안 항목(전체 보기)은 그대로 눌림
// 인자: 스크린샷 폴더
const {chromium,devices}=require('playwright');const path=require('path');
const out=process.argv[2]||'.';
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({...devices['Pixel 7']});const p=await ctx.newPage();
 const errs=[];p.on('pageerror',e=>{if(!/Internal S/.test(e.message))errs.push(e.message)});
 await p.route('**/api/plugins/autopic2/health',r=>r.fulfill({json:{version:'0.5.3',models:{},hasKey:true}}));
 const ready=async()=>{await p.waitForFunction(()=>window.SillyTavern?.getContext?.()?.characters?.length>0,null,{timeout:60000});await p.waitForTimeout(1500);};
 await p.goto('http://127.0.0.1:8000/');await ready();
 const saved=await p.evaluate(async()=>{const c=SillyTavern.getContext(),s=c.extensionSettings.autopic2,old=JSON.stringify(s.presets??[]);
   if(!(s.presets??[]).length){s.presets=['하나','둘','셋'].map(name=>({name,config:{...s,presets:undefined}}));c.saveSettingsDebounced();await new Promise(r=>setTimeout(r,2500));}return old;});
 await p.reload();await ready();
 await p.locator('#extensions-settings-button').first().click();await p.waitForTimeout(700);await p.locator('#ap2-settings > .inline-drawer-header').click();await p.waitForTimeout(900);
 const host=p.locator('#ap2-settings');
 await host.locator('.ap2-nav-item',{hasText:'그림 설정'}).tap();await p.waitForTimeout(1200);
 const page=host.locator('.ap2-page:not([hidden])');
 const backup=page.locator('details.ap2-group',{has:p.locator('summary',{hasText:'프리셋 · 백업'})});
 const manual=page.locator('details.ap2-group',{has:p.locator('summary',{hasText:'수동 분석'})});
 if(!await backup.evaluate(d=>d.open)){await backup.locator(':scope > summary').tap();await p.waitForTimeout(500);}
 const drawerOpen=()=>p.evaluate(()=>{const d=document.querySelector('#rm_extensions_block');return !!d&&getComputedStyle(d).display!=='none'&&d.getBoundingClientRect().height>0;});
 const menuOpen=()=>p.evaluate(()=>!!document.querySelector('.ap2-action-panel:popover-open'));
 const trigger=backup.locator('.ap2-plus-backup-top .ap2-menu-trigger');
 // 1) 뒤로가기(Escape)
 await trigger.scrollIntoViewIfNeeded();await trigger.tap();await p.waitForTimeout(500);
 console.log('메뉴 열림',await menuOpen());
 await p.keyboard.press('Escape');await p.waitForTimeout(700);
 console.log('뒤로가기 뒤 → 메뉴',await menuOpen(),'| 확장 칸 열림(그대로여야)',await drawerOpen());
 if(!await drawerOpen()){await p.locator('#extensions-settings-button').first().click();await p.waitForTimeout(900);}
 // 2) 배경 눌러 닫기: '수동 분석' 제목 자리를 누름
 if(await manual.evaluate(d=>d.open)){await manual.locator(':scope > summary').tap();await p.waitForTimeout(300);}
 await manual.locator(':scope > summary').scrollIntoViewIfNeeded();
 await trigger.scrollIntoViewIfNeeded();await trigger.tap();await p.waitForTimeout(500);
 const sum=await manual.locator(':scope > summary').boundingBox();
 await p.screenshot({path:path.join(out,'menu-open.png')});
 console.log('메뉴 열림',await menuOpen(),'| 수동 분석 자리 보임',!!sum);
 await p.touchscreen.tap(sum.x+sum.width/2,sum.y+sum.height/2);await p.waitForTimeout(600);
 console.log('배경 누른 뒤 → 메뉴',await menuOpen(),'| 수동 분석 펼쳐짐(안 돼야)',await manual.evaluate(d=>d.open));
 await p.screenshot({path:path.join(out,'menu-after-tap.png')});
 // 3) 메뉴 안 항목
 await trigger.scrollIntoViewIfNeeded();await trigger.tap();await p.waitForTimeout(500);
 const before=await backup.locator('.ap2-plus-backup-list .ap2-preset-row').count();
 await p.locator('.ap2-action-panel:popover-open .ap2-button').first().tap();await p.waitForTimeout(600);
 console.log('전체 보기 누름 → 줄 수',before,'→',await backup.locator('.ap2-plus-backup-list .ap2-preset-row').count(),'| 메뉴',await menuOpen());
 // ⋯ 버튼 다시 눌러 닫기
 await trigger.tap();await p.waitForTimeout(400);await trigger.tap();await p.waitForTimeout(500);
 console.log('⋯ 두 번 누름 → 메뉴(닫혀야)',await menuOpen());
 await p.evaluate(async old=>{const c=SillyTavern.getContext();c.extensionSettings.autopic2.presets=JSON.parse(old);c.saveSettingsDebounced();await new Promise(r=>setTimeout(r,2500));},saved);
 console.log('errors',errs);await b.close();})();
