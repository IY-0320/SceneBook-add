// 30차 · 프리셋 폴더 · 폴더 ★ · 골라서 여러 개 삭제(적용 중인 프리셋 미리 체크). 인자: 스크린샷 폴더
const {chromium}=require('playwright');
const dir=process.argv[2]||'.';
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:412,height:915}});
 const errs=[];p.on('pageerror',e=>{if(!/Internal S/.test(e.message))errs.push(e.message)});
 await p.route('**/api/plugins/autopic2/health',r=>r.fulfill({json:{version:'0.5.3',models:{},hasKey:true}}));
 await p.goto('http://127.0.0.1:8000/');await p.waitForFunction(()=>window.SillyTavern?.getContext?.()?.characters?.length>0,null,{timeout:60000});await p.waitForTimeout(2000);
 await p.evaluate(async()=>{const c=SillyTavern.getContext();await c.selectCharacterById(0);});await p.waitForTimeout(1500);
 await p.evaluate(()=>{const c=SillyTavern.getContext(),s=c.extensionSettings.autopic2;
  const cfg=n=>({model:s.model,width:s.width,height:s.height,steps:s.steps,scale:s.scale,sampler:s.sampler,scheduler:s.scheduler,cfgRescale:s.cfgRescale,style:`${n} style`,negative:s.negative,quality:s.quality,references:[],useCoords:s.useCoords,useOrder:s.useOrder});
  s.presets=['수채화','흑백 펜','흑백 잉크','애니','유화'].map(n=>({name:n,config:cfg(n)}));s.style='애니 style';
  c.extensionSettings.autopic2_preset_favorites=[];c.extensionSettings.autopic2_preset_folders={};c.extensionSettings.autopic2_preset_folder_favorites=[];c.extensionSettings.autopic2_folds={all:true};c.saveSettingsDebounced();});
 await p.evaluate(async()=>{await SillyTavern.getContext().executeSlashCommandsWithOptions('/scenebook');});await p.waitForTimeout(800);
 const studio=p.locator('dialog.ap2-studio');
 await studio.locator('.ap2-nav-item',{hasText:'프롬프트'}).first().click();await p.waitForTimeout(600);
 const page=studio.locator('.ap2-page:not([hidden])');
 const box=page.locator('.ap2-section',{has:p.locator('h3',{hasText:/^프리셋$/})}).first();
 const picker=()=>p.locator('dialog[open].ap2-plus-picker').last();
 const store=()=>p.evaluate(()=>{const c=SillyTavern.getContext();return{presets:c.extensionSettings.autopic2.presets.map(x=>x.name),folders:c.extensionSettings.autopic2_preset_folders,favF:c.extensionSettings.autopic2_preset_folder_favorites};});
 // 1) ≡ 고르기 창에서 '흑백 펜' · '흑백 잉크'를 폴더 '흑백'에
 const row=n=>picker().locator('.ap2-plus-picker-row',{has:p.locator('.ap2-plus-picker-name',{hasText:new RegExp(`^${n}( · 적용 중)?$`)})}).first();
 await box.locator('.ap2-plus-chooser .ap2-icon-button').click();await p.waitForTimeout(400);
 await row('흑백 펜').locator('.ap2-plus-picker-folder').click();await p.waitForTimeout(300);
 let d=p.locator('dialog[open].ap2-plus-folder-pick').last();await d.locator('input').fill('흑백');await d.getByRole('button',{name:'새 폴더로'}).click();await p.waitForTimeout(400);
 await row('흑백 잉크').locator('.ap2-plus-picker-folder').click();await p.waitForTimeout(300);
 d=p.locator('dialog[open].ap2-plus-folder-pick').last();await d.getByRole('button',{name:'흑백',exact:true}).click();await p.waitForTimeout(400);
 console.log('폴더 뒤',JSON.stringify(await store()));
 console.log('접힌 폴더 줄',await picker().locator('.ap2-plus-folder-head').allTextContents(),'보이는 줄',await picker().locator('.ap2-plus-picker-name').allTextContents());
 // 폴더 ★ → 맨 위 · 펼침
 await picker().locator('.ap2-plus-folder-head .ap2-plus-folder-star').click();await p.waitForTimeout(300);
 console.log('★ 뒤 순서',await picker().locator('.ap2-plus-folder-head .ap2-plus-folder-name, .ap2-plus-picker-group, .ap2-plus-picker-name').allTextContents());
 await picker().screenshot({path:`${dir}/p1-picker.png`});
 // 검색
 await picker().locator('input[type=search]').fill('잉크');await p.waitForTimeout(200);
 console.log('검색 잉크',await picker().locator('.ap2-plus-picker-name').allTextContents());
 await picker().locator('input[type=search]').fill('');await p.waitForTimeout(200);
 // 폴더 이름 바꾸기
 await picker().locator('.ap2-plus-folder-head .ap2-menu-trigger').click();await p.waitForTimeout(300);
 await p.locator('.ap2-action-panel:popover-open').getByRole('button',{name:'폴더 이름 바꾸기'}).click();await p.waitForTimeout(300);
 d=p.locator('dialog[open].ap2-plus-folder-pick').last();await d.locator('input').fill('펜화');await d.getByRole('button',{name:'바꾸기'}).click();await p.waitForTimeout(300);
 console.log('이름 바꾼 뒤',JSON.stringify(await store()));
 // 1-2) 여러 개 폴더로: 수채화 · 유화 → '컬러'
 // 35차: 여러 개 창에서 취소 → 하나씩 고르는 창으로 돌아감
 await picker().getByRole('button',{name:'여러 개 폴더로'}).click();await p.waitForTimeout(400);
 await picker().locator('footer').getByRole('button',{name:'취소'}).click();await p.waitForTimeout(400);
 console.log('여러 개 취소 뒤 창',await picker().locator('h2').textContent(),'열린 창 수',await p.locator('dialog[open].ap2-plus-picker').count());
 await picker().getByRole('button',{name:'여러 개 폴더로'}).click();await p.waitForTimeout(400);
 console.log('여러 개 창 제목',await picker().locator('h2').textContent());
 await row('수채화').locator('.ap2-plus-picker-main').click();await row('유화').locator('.ap2-plus-picker-main').click();await p.waitForTimeout(200);
 await picker().screenshot({path:`${dir}/p1b-multi-folder.png`});
 await picker().locator('footer button').last().click();await p.waitForTimeout(300);
 d=p.locator('dialog[open].ap2-plus-folder-pick').last();await d.getByRole('button',{name:'취소'}).click();await p.waitForTimeout(300);
 console.log('취소해도 창 남음',await picker().locator('h2').textContent(),'고른 수',await picker().locator('footer button').last().textContent());
 await picker().locator('footer button').last().click();await p.waitForTimeout(300);
 d=p.locator('dialog[open].ap2-plus-folder-pick').last();await d.locator('input').fill('컬러');await d.getByRole('button',{name:'새 폴더로'}).click();await p.waitForTimeout(500);
 console.log('여러 개 옮긴 뒤',JSON.stringify(await store()),'창 열림',await p.locator('dialog[open].ap2-plus-picker').count());
 await box.locator('.ap2-plus-chooser .ap2-icon-button').click();await p.waitForTimeout(400);
 await picker().locator('.ap2-close').click();await p.waitForTimeout(300);
 // 2) 삭제: 적용 중(애니)이 있으면 먼저 '애니만 / 여러 개' 묻기 → 여러 개는 미리 고르지 않음
 await box.getByRole('button',{name:'삭제',exact:true}).click();await p.waitForTimeout(400);
 let ask=p.locator('dialog[open]',{has:p.locator('h2',{hasText:'프리셋 삭제'})}).last();
 console.log('묻기',await ask.locator('p').first().textContent(),await ask.locator('footer button').allTextContents());
 await ask.screenshot({path:`${dir}/p2a-ask.png`});
 await ask.getByRole('button',{name:'여러 개 삭제'}).click();await p.waitForTimeout(400);
 const checked=async()=>picker().locator('.ap2-plus-picker-row').evaluateAll(rs=>rs.filter(r=>r.dataset.picked==='true').map(r=>r.querySelector('.ap2-plus-picker-name').textContent));
 console.log('미리 체크',await checked(),'버튼',await picker().locator('footer button').last().textContent());
 await row('유화').locator('.ap2-plus-picker-main').click();await row('흑백 펜').locator('.ap2-plus-picker-main').click();await p.waitForTimeout(200);
 console.log('고른 뒤',await checked(),'버튼',await picker().locator('footer button').last().textContent(),'전체버튼',await picker().locator('.ap2-plus-picker-bulk button').textContent());
 await picker().screenshot({path:`${dir}/p2-delete.png`});
 await picker().locator('footer button').last().click();await p.waitForTimeout(300);
 d=p.locator('dialog[open]',{has:p.locator('h2',{hasText:'프리셋 삭제'})}).last();console.log('확인',await d.locator('p').first().textContent());
 await d.getByRole('button',{name:'삭제',exact:true}).click();await p.waitForTimeout(1200);
 console.log('삭제 뒤',JSON.stringify(await store()));
 // 2-2) 적용 중인 것만 삭제
 await box.getByRole('button',{name:'삭제',exact:true}).click();await p.waitForTimeout(400);
 ask=p.locator('dialog[open]',{has:p.locator('h2',{hasText:'프리셋 삭제'})}).last();await ask.getByRole('button',{name:'“애니”만 삭제'}).click();await p.waitForTimeout(1200);
 console.log('애니만 삭제 뒤',JSON.stringify(await store()),'창 남음',await p.locator('dialog[open].ap2-plus-picker').count());
 await page.screenshot({path:`${dir}/p3-after.png`});
 // 3) 전체 선택 → 삭제 버튼 개수
 await studio.locator('.ap2-page:not([hidden])').locator('.ap2-section',{has:p.locator('h3',{hasText:/^프리셋$/})}).first().getByRole('button',{name:'삭제',exact:true}).click();await p.waitForTimeout(400);
 console.log('적용 중 없을 때 미리 체크',await checked());
 await picker().locator('.ap2-plus-picker-bulk button').click();await p.waitForTimeout(200);
 console.log('전체 선택 뒤',await picker().locator('footer button').last().textContent(),await picker().locator('.ap2-plus-picker-bulk button').textContent());
 await picker().locator('.ap2-close').click();
 // 4) 그림 설정 '프리셋 · 백업': ★ 폴더가 기본으로 보임
 await studio.locator('.ap2-nav-item',{hasText:'그림 설정'}).first().click();await p.waitForTimeout(600);
 const back=studio.locator('.ap2-page:not([hidden])').locator('details',{has:p.locator(':scope>summary',{hasText:'프리셋 · 백업'})});
 await back.locator(':scope>summary').click();await p.waitForTimeout(400);
 console.log('백업 목록',await back.locator('.ap2-plus-backup-list').evaluate(n=>[...n.children].map(c=>c.textContent.replace(/\s+/g,' ').trim().slice(0,40))));
 await back.screenshot({path:`${dir}/p4-backup.png`});
 await back.locator('.ap2-plus-backup-top .ap2-menu-trigger').click();await p.waitForTimeout(300);console.log('백업 ⋯ 메뉴',await p.locator('.ap2-action-panel:popover-open button').allTextContents());
 await p.locator('.ap2-action-panel:popover-open').getByRole('button',{name:'여러 개 폴더로 옮기기'}).click();await p.waitForTimeout(400);console.log('백업에서 연 창',await picker().locator('h2').textContent());
 console.log(errs);await b.close();})();
