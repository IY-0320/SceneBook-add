// 프리셋을 새로 저장하면 시작 탭 '프리셋 빠른 선택'(과 프롬프트 탭 프리셋 칸)에 바로 보이는지 (휴대폰 Pixel 7).
// 시작 탭을 먼저 한 번 연 뒤 → 그림 설정 → 프리셋 · 백업 [+ 새로 저장] → 시작 탭 빠른 선택 팝업 개수.
// 끝나면 프리셋 목록을 되돌림. 인자: 스크린샷 폴더
const {chromium,devices}=require('playwright');const path=require('path');
const out=process.argv[2]||'.';
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({...devices['Pixel 7']});const p=await ctx.newPage();
 const errs=[];p.on('pageerror',e=>{if(!/Internal S/.test(e.message))errs.push(e.message)});
 await p.route('**/api/plugins/autopic2/health',r=>r.fulfill({json:{version:'0.5.3',models:{},hasKey:true}}));
 const ready=async()=>{await p.waitForFunction(()=>window.SillyTavern?.getContext?.()?.characters?.length>0,null,{timeout:60000});await p.waitForTimeout(1500);};
 await p.goto('http://127.0.0.1:8000/');await ready();
 const saved=await p.evaluate(async()=>{const c=SillyTavern.getContext(),s=c.extensionSettings.autopic2,old=JSON.stringify(s.presets??[]);
   s.presets=['하나','둘','셋'].map(name=>({name,config:{...s,presets:undefined}}));c.extensionSettings.autopic2_folds={all:true};c.saveSettingsDebounced();await new Promise(r=>setTimeout(r,2500));return old;});
 await p.reload();await ready();
 await p.locator('#extensions-settings-button').first().click();await p.waitForTimeout(700);await p.locator('#ap2-settings > .inline-drawer-header').click();await p.waitForTimeout(1200);
 const host=p.locator('#ap2-settings'),page=host.locator('.ap2-page:not([hidden])'),tab=name=>host.locator('.ap2-nav-item',{hasText:name}).tap().then(()=>p.waitForTimeout(1200));
 const pickerCount=async()=>{await page.locator('.ap2-plus-chooser-name').first().tap();await p.waitForTimeout(600);const d=p.locator('dialog.ap2-plus-picker');const t=await d.locator('.ap2-header p').textContent();const has=await d.locator('.ap2-plus-picker-name',{hasText:'새 그림체'}).count();await p.screenshot({path:path.join(out,'preset-refresh.png')});await d.locator('.ap2-close').click();await p.waitForTimeout(400);return `${t} | 새 그림체 ${has?'있음':'없음'}`;};
 console.log('시작 탭 처음',await pickerCount());
 await tab('그림 설정');
 const backup=page.locator('details.ap2-group',{has:p.locator('summary',{hasText:'프리셋 · 백업'})});
 if(!await backup.evaluate(d=>d.open)){await backup.locator(':scope > summary').tap();await p.waitForTimeout(500);}
 await backup.getByRole('button',{name:'새로 저장'}).tap();await p.waitForTimeout(500);
 await p.locator('dialog.ap2-dialog input').fill('새 그림체');await p.locator('dialog.ap2-dialog').getByRole('button',{name:'저장'}).tap();await p.waitForTimeout(1500);
 console.log('저장 뒤 프리셋',await p.evaluate(()=>SillyTavern.getContext().extensionSettings.autopic2.presets.map(x=>x.name).join(' ')));
 await tab('시작');console.log('시작 탭 다시',await pickerCount());
 await tab('프롬프트');console.log('프롬프트 탭 프리셋 칸',await pickerCount());
 await p.evaluate(async old=>{const c=SillyTavern.getContext();c.extensionSettings.autopic2.presets=JSON.parse(old);c.saveSettingsDebounced();await new Promise(r=>setTimeout(r,2500));},saved);
 console.log('errors',errs);await b.close();})();
