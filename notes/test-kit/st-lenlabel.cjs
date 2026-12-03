// 그림 설정 → 분석 답 길이 칸 이름(자동 / 직접 정하기, 최대 길이 (토큰))과 저장. 인자: 스크린샷 경로(.png)
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1200,height:900}});const errs=[];p.on('pageerror',e=>{if(!/Internal S/.test(e.message))errs.push(e.message)});
 await p.route('**/api/plugins/autopic2/health',r=>r.fulfill({json:{version:'0.6.0',models:{},hasKey:true}}));
 await p.goto('http://127.0.0.1:8000/');await p.waitForFunction(()=>window.SillyTavern?.getContext?.()?.characters?.length>0,null,{timeout:60000});await p.waitForTimeout(1500);
 await p.evaluate(async()=>{const c=SillyTavern.getContext();delete c.extensionSettings.autopic2_analysis_length;await c.selectCharacterById(0);});await p.waitForTimeout(1200);
 await p.evaluate(async()=>{await SillyTavern.getContext().executeSlashCommandsWithOptions('/scenebook');});await p.waitForTimeout(800);
 const d=p.locator('dialog.ap2-studio');await d.locator('.ap2-nav .ap2-nav-item',{hasText:'그림'}).first().click();await p.waitForTimeout(600);
 const pg=d.locator('.ap2-page:not([hidden])');await pg.locator('details').evaluateAll(ns=>ns.forEach(n=>n.open=true));
 const sel=pg.locator('label',{hasText:'분석 답 길이 (토큰)'}).locator('select');
 console.log('고르기',await sel.locator('option').allTextContents());
 await sel.selectOption('custom');await p.waitForTimeout(300);
 const amt=pg.locator('label',{hasText:'최대 길이 (토큰)'});console.log('숫자 칸 보임',await amt.isVisible());
 await amt.locator('input').fill('24000');await amt.locator('input').dispatchEvent('change');await p.waitForTimeout(400);
 console.log('저장',await p.evaluate(()=>SillyTavern.getContext().extensionSettings.autopic2_analysis_length));
 await sel.scrollIntoViewIfNeeded();await p.screenshot({path:process.argv[2]});
 await p.evaluate(()=>{const c=SillyTavern.getContext();delete c.extensionSettings.autopic2_analysis_length;c.saveSettingsDebounced();});
 console.log('errors',errs);await b.close();})();
