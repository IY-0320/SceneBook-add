// 구역 접기 확인 (휴대폰 Pixel 7): 처음엔 모두 접힘 + 지금 값 요약, 눌러서 펼침/접음, 값 바꾸면 요약 바뀜,
// 새로고침해도 펼친 구역 유지, 큰 창에서도 같음. 끝나면 다른 테스트를 위해 '모두 펼침'(autopic2_folds={all:true})으로 돌려 둠.
// 인자: 스크린샷 폴더
const {chromium,devices}=require('playwright');const path=require('path');
const out=process.argv[2]||'.';
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({...devices['Pixel 7']});const p=await ctx.newPage();
 const errs=[];p.on('pageerror',e=>{if(!/Internal S/.test(e.message))errs.push(e.message)});
 await p.route('**/api/plugins/autopic2/health',r=>r.fulfill({json:{version:'0.5.3',models:{},hasKey:true}}));
 const ready=async()=>{await p.waitForFunction(()=>window.SillyTavern?.getContext?.()?.characters?.length>0,null,{timeout:60000});await p.waitForTimeout(1500);};
 await p.goto('http://127.0.0.1:8000/');await ready();
 await p.evaluate(async()=>{const c=SillyTavern.getContext();c.extensionSettings.autopic2_folds={};c.extensionSettings.autopic2.look='';c.saveSettingsDebounced();await new Promise(r=>setTimeout(r,2500));});
 await p.reload();await ready();
 const openDrawer=async()=>{await p.locator('#extensions-settings-button').first().click();await p.waitForTimeout(700);await p.locator('#ap2-settings > .inline-drawer-header').click();await p.waitForTimeout(900);};
 await openDrawer();
 const host=p.locator('#ap2-settings'),page=host.locator('.ap2-page:not([hidden])');
 const state=()=>page.evaluate(pg=>[...pg.querySelectorAll('section.ap2-section')].map(s=>`${s.querySelector('h3')?.textContent}=${s.dataset.plusFold??'-'}${s.dataset.plusFold==='closed'?`(${s.querySelector('.ap2-plus-fold-sum')?.textContent})`:''}`));
 console.log('시작 탭 처음',await state());
 await page.locator('section.ap2-section').first().scrollIntoViewIfNeeded();await p.screenshot({path:path.join(out,'fold-closed.png')});
 // 자동 삽화 펼치기
 const autoHead=page.locator('section.ap2-section',{has:p.locator('h3',{hasText:'자동 삽화'})}).locator('.ap2-section-head');
 await autoHead.tap();await p.waitForTimeout(400);
 console.log('자동 삽화 누름',await state(),'| 안 칸 보임',await page.locator('section[data-plus-fold=open] .ap2-segmented').first().isVisible().catch(()=>false));
 await p.screenshot({path:path.join(out,'fold-open.png')});
 // 프롬프트 탭 그림체: 펼쳐서 수채화 고르고 접기 → 요약
 await host.locator('.ap2-nav-item',{hasText:'프롬프트'}).tap();await p.waitForTimeout(800);
 console.log('프롬프트 탭 처음',await state());
 const looks=page.locator('section.ap2-section',{has:p.locator('h3',{hasText:/^그림체$/})});
 await looks.locator('.ap2-section-head').tap();await p.waitForTimeout(300);
 await looks.locator('.ap2-chip-button',{hasText:'수채화'}).tap();await p.waitForTimeout(500);
 await looks.locator('.ap2-section-head').tap();await p.waitForTimeout(300);
 console.log('그림체 수채화 고른 뒤 요약',await looks.locator('.ap2-plus-fold-sum').textContent(),'| 저장',await p.evaluate(()=>SillyTavern.getContext().extensionSettings.autopic2.look));
 console.log('기억',JSON.stringify(await p.evaluate(()=>SillyTavern.getContext().extensionSettings.autopic2_folds)));
 // 새로고침 뒤 유지
 await p.waitForTimeout(2000);await p.reload();await ready();await openDrawer();
 console.log('새로고침 뒤 시작 탭',await state());
 // 큰 창
 await p.evaluate(async()=>{await SillyTavern.getContext().executeSlashCommandsWithOptions('/scenebook');});await p.waitForTimeout(900);
 console.log('큰 창 시작 탭',await p.locator('dialog.ap2-studio .ap2-page:not([hidden])').evaluate(pg=>[...pg.querySelectorAll('section.ap2-section')].map(s=>`${s.querySelector('h3')?.textContent}=${s.dataset.plusFold}`)));
 await p.screenshot({path:path.join(out,'fold-dialog.png')});
 // 되돌림
 await p.evaluate(async()=>{const c=SillyTavern.getContext();c.extensionSettings.autopic2_folds={all:true};c.extensionSettings.autopic2.look='';c.saveSettingsDebounced();await new Promise(r=>setTimeout(r,2500));});
 console.log('errors',errs);await b.close();})();
