// 프리셋을 적용한 뒤 메인 프롬프트를 고치면 그 구역 바로 아래에 "프리셋과 달라졌습니다 [프리셋에 반영] [그대로 두기]"가 뜨는지 (휴대폰 Pixel 7).
// 반영 → 프리셋 메인 프롬프트가 고친 값 · 적용 중 다시 표시. 그대로 두기 → 프리셋 그대로 · 칸 사라짐. 끝나면 되돌림.
// 인자: 스크린샷 폴더
const {chromium,devices}=require('playwright');const path=require('path');
const out=process.argv[2]||'.';
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({...devices['Pixel 7']});const p=await ctx.newPage();
 const errs=[];p.on('pageerror',e=>{if(!/Internal S/.test(e.message))errs.push(e.message)});
 await p.route('**/api/plugins/autopic2/health',r=>r.fulfill({json:{version:'0.5.3',models:{},hasKey:true}}));
 const ready=async()=>{await p.waitForFunction(()=>window.SillyTavern?.getContext?.()?.characters?.length>0,null,{timeout:60000});await p.waitForTimeout(1500);};
 await p.goto('http://127.0.0.1:8000/');await ready();
 const saved=await p.evaluate(async()=>{const c=SillyTavern.getContext(),s=c.extensionSettings.autopic2,old=JSON.stringify({s,a:c.extensionSettings.autopic2_active_style,f:c.extensionSettings.autopic2_folds});
   s.style='pixel art, masterpiece,\n\nsolo, holding apple slices';s.presets=[{name:'픽셀',config:{...s,presets:undefined}},{name:'다른',config:{...s,style:'other',presets:undefined}}];
   c.extensionSettings.autopic2_active_style='픽셀';c.extensionSettings.autopic2_folds={all:true};c.saveSettingsDebounced();await new Promise(r=>setTimeout(r,2500));return old;});
 await p.reload();await ready();
 await p.locator('#extensions-settings-button').first().click();await p.waitForTimeout(700);await p.locator('#ap2-settings > .inline-drawer-header').click();await p.waitForTimeout(1200);
 const host=p.locator('#ap2-settings'),page=host.locator('.ap2-page:not([hidden])');
 await host.locator('.ap2-nav-item',{hasText:'프롬프트'}).tap();await p.waitForTimeout(1200);
 const bar=page.locator('.ap2-plus-drift'),preset=()=>p.evaluate(()=>JSON.stringify(SillyTavern.getContext().extensionSettings.autopic2.presets[0].config.style));
 const where=()=>bar.evaluate(b=>b.previousElementSibling?.querySelector('h3,summary')?.textContent??b.previousElementSibling?.className).catch(()=>'-');
 const state=async()=>`칸 ${await bar.isVisible()?'보임':'없음'}${await bar.isVisible()?` · 위치: ${await where()} 아래`:''}${await bar.isVisible()?` (${await bar.locator('p').first().textContent()})`:''} | 적용 중 기록 ${await p.evaluate(()=>SillyTavern.getContext().extensionSettings.autopic2_active_style)}`;
 console.log('처음',await state());
 const box=()=>{const l=page.locator('textarea.ap2-plus-drift-target');return page.evaluate(pg=>[...pg.querySelectorAll('textarea')].find(t=>t.value.startsWith('pixel art'))?.classList.add('ap2-plus-drift-target')).then(()=>l);};
 await (await box()).fill('pixel art, masterpiece');await p.waitForTimeout(1500);
 console.log('마지막 문단 지운 뒤',await state(),'| 프리셋',await preset());
 await bar.scrollIntoViewIfNeeded();await p.screenshot({path:path.join(out,'drift-bar.png')});
 const uc=page.locator('section.ap2-section',{has:p.locator('h3',{hasText:'제외할 요소'})}).locator('textarea').first();
 await uc.fill((await uc.inputValue())+', extra');await p.waitForTimeout(1500);console.log('UC도 고친 뒤',await state());
 await bar.scrollIntoViewIfNeeded();await p.screenshot({path:path.join(out,'drift-bar-uc.png')});
 await bar.getByRole('button',{name:'프리셋에 반영'}).tap();await p.waitForTimeout(1500);
 console.log('반영 뒤',await state(),'| 프리셋',await preset(),'| 위 칸',await page.locator('.ap2-preset-detail > summary').first().textContent());
 // 다시 고치고 그대로 두기
 await (await box()).fill('pixel art, masterpiece, extra');await p.waitForTimeout(1500);
 console.log('또 고친 뒤',await state());
 await bar.getByRole('button',{name:'그대로 두기'}).tap();await p.waitForTimeout(800);
 console.log('그대로 두기 뒤',await state(),'| 프리셋',await preset());
 // 그림 설정 탭: 모델을 바꿔도
 await p.evaluate(()=>{SillyTavern.getContext().extensionSettings.autopic2_active_style='다른';});
 await p.evaluate(()=>{const c=SillyTavern.getContext();c.extensionSettings.autopic2_active_style='픽셀';const s=c.extensionSettings.autopic2;s.presets[0].config.style=s.style;});
 await host.locator('.ap2-nav-item',{hasText:'그림 설정'}).tap();await p.waitForTimeout(1200);
 await page.locator('select').first().selectOption({index:1}).catch(()=>{});await p.waitForTimeout(1500);
 console.log('그림 설정 탭 모델 바꾼 뒤',await state());
 await p.evaluate(async o=>{o=JSON.parse(o);const c=SillyTavern.getContext();c.extensionSettings.autopic2=o.s;c.extensionSettings.autopic2_active_style=o.a;c.extensionSettings.autopic2_folds=o.f;c.saveSettingsDebounced();await new Promise(r=>setTimeout(r,2500));},saved);
 console.log('errors',errs);await b.close();})();
